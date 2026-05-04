/**
 * Shape growing logic for packing algorithm.
 *
 * Shapes grow from a starting cell outward, constrained by grid bounds
 * and already-claimed cells. All functions are pure.
 */

import { canClaimRect } from './grid.js';
import { sampleNormal, sampleUniformInt } from './random.js';

/**
 * Randomly chooses between 'rect' and 'quarter-circle' based on the given ratio.
 *
 * @param {() => number} rng
 * @param {number} quarterCircleRatio - Probability of choosing quarter-circle [0, 1]
 * @returns {'rect' | 'quarter-circle'}
 */
export function chooseShapeType(rng, quarterCircleRatio) {
  return rng() < quarterCircleRatio ? 'quarter-circle' : 'rect';
}

/**
 * Grows a rectangle from (col, row) on the grid.
 * Target size is sampled from a normal distribution, then clamped
 * to fit within available (unclaimed, in-bounds) space.
 *
 * Constraints (best-effort — grid limitations take precedence):
 * - minAreaCells: minimum area in grid cells
 * - minSquareness: min(w,h)/max(w,h) ratio, 0=any, 1=perfect square
 *
 * @param {{ cols: number, rows: number, cells: boolean[][] }} grid
 * @param {number} col - Starting column
 * @param {number} row - Starting row
 * @param {() => number} rng
 * @param {number} avgSize - Mean size in cells
 * @param {number} stdDev - Standard deviation in cells
 * @param {number} [minAreaCells=1] - Minimum shape area in cells
 * @param {number} [minSquareness=0] - Minimum aspect ratio (0-1)
 * @returns {{ type: 'rect', col: number, row: number, width: number, height: number }}
 */
export function growRectShape(grid, col, row, rng, avgSize, stdDev, minAreaCells = 1, minSquareness = 0) {
  // Sample target dimensions with coordinated squareness
  let { targetW, targetH } = sampleRectDimensions(rng, avgSize, stdDev, minSquareness);

  // Enforce min area on targets
  if (targetW * targetH < minAreaCells) {
    const scale = Math.sqrt(minAreaCells / (targetW * targetH));
    targetW = Math.max(1, Math.round(targetW * scale));
    targetH = Math.max(1, Math.round(targetH * scale));
  }

  // Find max extent we can grow to in the grid
  const maxWidth = findMaxExtent(grid, col, row, targetW, 'horizontal');
  const maxHeight = findMaxExtentRect(grid, col, row, maxWidth, targetH);

  let w = maxWidth;
  let h = maxHeight;

  // Post-growth: try harder to meet minArea by growing beyond initial target
  if (w * h < minAreaCells) {
    // Try growing height further
    const neededH = Math.ceil(minAreaCells / w);
    const tryH = findMaxExtentRect(grid, col, row, w, neededH);
    if (w * tryH > w * h) h = tryH;

    // Try growing width further and recompute height
    if (w * h < minAreaCells) {
      const neededW = Math.ceil(minAreaCells / h);
      const tryW = findMaxExtent(grid, col, row, neededW, 'horizontal');
      const tryH2 = findMaxExtentRect(grid, col, row, tryW, Math.ceil(minAreaCells / tryW));
      if (tryW * tryH2 > w * h) {
        w = tryW;
        h = tryH2;
      }
    }
  }

  // Post-growth: enforce squareness by shrinking the longer dimension
  if (minSquareness > 0 && w > 0 && h > 0) {
    const ratio = Math.min(w, h) / Math.max(w, h);
    if (ratio < minSquareness) {
      if (w > h) {
        w = Math.max(1, Math.floor(h / minSquareness));
        // Clamp to what's actually available
        w = Math.min(w, maxWidth);
      } else {
        h = Math.max(1, Math.floor(w / minSquareness));
        h = Math.min(h, findMaxExtentRect(grid, col, row, w, h));
      }
    }
  }

  return {
    type: 'rect',
    col,
    row,
    width: w,
    height: h,
  };
}

/**
 * Grows a quarter-circle from (col, row) on the grid.
 * The bounding box is always square. Returns the arc shape and
 * any corner-fill shapes for the leftover regions.
 *
 * @param {{ cols: number, rows: number, cells: boolean[][] }} grid
 * @param {number} col
 * @param {number} row
 * @param {() => number} rng
 * @param {number} avgSize - Mean size in cells
 * @param {number} stdDev - Standard deviation in cells
 * @param {number} [minAreaCells=1] - Minimum shape area in cells
 * @returns {{ arc: object, cornerFills: object[] }}
 */
export function growQuarterCircleShape(grid, col, row, rng, avgSize, stdDev, minAreaCells = 1) {
  let targetSize = sampleNormal(rng, avgSize, stdDev);

  // Enforce min area: for a square, side >= sqrt(minArea)
  const minSide = Math.ceil(Math.sqrt(minAreaCells));
  targetSize = Math.max(targetSize, minSide);

  // Quarter-circles need a square bounding box — find max possible
  const maxHoriz = findMaxExtent(grid, col, row, targetSize, 'horizontal');
  const maxVert = findMaxExtent(grid, col, row, targetSize, 'vertical');
  const size = Math.min(maxHoriz, maxVert);

  // Verify the full square is claimable
  let finalSize = size;
  while (finalSize > 1 && !canClaimRect(grid, col, row, finalSize, finalSize)) {
    finalSize--;
  }

  const rotation = sampleUniformInt(rng, 0, 3); // 0=TL, 1=TR, 2=BR, 3=BL

  const arc = {
    type: 'quarter-circle',
    col,
    row,
    width: finalSize,
    height: finalSize,
    rotation,
  };

  // Corner fills represent the area outside the arc within the bounding square.
  // For rendering purposes, we track them so they get their own color.
  const cornerFills = [];
  if (finalSize > 1) {
    cornerFills.push({
      type: 'corner-fill',
      col,
      row,
      width: finalSize,
      height: finalSize,
      rotation, // same rotation — renderer knows which corner to fill
    });
  }

  return { arc, cornerFills };
}

/**
 * Samples coordinated width/height dimensions for a rectangle,
 * respecting the minSquareness constraint.
 *
 * Instead of sampling width and height independently (which creates
 * skinny shapes), this samples a single size and derives both dimensions
 * from it with controlled aspect ratio variation.
 *
 * @param {() => number} rng
 * @param {number} avgSize - Mean dimension in cells
 * @param {number} stdDev - Standard deviation in cells
 * @param {number} minSquareness - Min aspect ratio (0 = any, 1 = square)
 * @returns {{ targetW: number, targetH: number }}
 */
function sampleRectDimensions(rng, avgSize, stdDev, minSquareness) {
  const baseSize = sampleNormal(rng, avgSize, stdDev);

  if (minSquareness >= 1) {
    // Perfect square
    return { targetW: baseSize, targetH: baseSize };
  }

  // Sample a second dimension
  const otherSize = sampleNormal(rng, avgSize, stdDev);

  let targetW = baseSize;
  let targetH = otherSize;

  // Enforce squareness constraint on the targets
  if (minSquareness > 0) {
    const ratio = Math.min(targetW, targetH) / Math.max(targetW, targetH);
    if (ratio < minSquareness) {
      // Pull the shorter dimension up to meet the ratio
      if (targetW < targetH) {
        targetW = Math.max(1, Math.round(targetH * minSquareness));
      } else {
        targetH = Math.max(1, Math.round(targetW * minSquareness));
      }
    }
  }

  return { targetW, targetH };
}

/**
 * Finds the maximum extent from (col, row) in one direction
 * without hitting claimed cells or grid bounds.
 *
 * @param {{ cols: number, rows: number, cells: boolean[][] }} grid
 * @param {number} col
 * @param {number} row
 * @param {number} target - Desired extent
 * @param {'horizontal' | 'vertical'} direction
 * @returns {number} Actual extent (>= 1)
 */
function findMaxExtent(grid, col, row, target, direction) {
  const limit = direction === 'horizontal' ? grid.cols - col : grid.rows - row;
  const maxTarget = Math.min(target, limit);

  let extent = 1;
  for (let i = 1; i < maxTarget; i++) {
    const checkCol = direction === 'horizontal' ? col + i : col;
    const checkRow = direction === 'vertical' ? row + i : row;
    if (grid.cells[checkRow][checkCol]) break; // hit a claimed cell
    extent++;
  }
  return extent;
}

/**
 * Finds the maximum height for a rectangle of given width,
 * ensuring all cells in the rectangle are unclaimed.
 *
 * @param {{ cols: number, rows: number, cells: boolean[][] }} grid
 * @param {number} col
 * @param {number} row
 * @param {number} width
 * @param {number} targetHeight
 * @returns {number}
 */
function findMaxExtentRect(grid, col, row, width, targetHeight) {
  const maxRows = Math.min(targetHeight, grid.rows - row);
  let height = 1;

  for (let r = 1; r < maxRows; r++) {
    let blocked = false;
    for (let c = 0; c < width; c++) {
      if (grid.cells[row + r][col + c]) {
        blocked = true;
        break;
      }
    }
    if (blocked) break;
    height++;
  }
  return height;
}
