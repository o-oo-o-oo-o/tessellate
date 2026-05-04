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
 * @param {{ cols: number, rows: number, cells: boolean[][] }} grid
 * @param {number} col - Starting column
 * @param {number} row - Starting row
 * @param {() => number} rng
 * @param {number} avgSize - Mean size in cells
 * @param {number} stdDev - Standard deviation in cells
 * @returns {{ type: 'rect', col: number, row: number, width: number, height: number }}
 */
export function growRectShape(grid, col, row, rng, avgSize, stdDev) {
  const targetWidth = sampleNormal(rng, avgSize, stdDev);
  const targetHeight = sampleNormal(rng, avgSize, stdDev);

  // Find max width we can grow to
  const maxWidth = findMaxExtent(grid, col, row, targetWidth, 'horizontal');
  // Find max height we can grow to (across full width)
  const maxHeight = findMaxExtentRect(grid, col, row, maxWidth, targetHeight);

  return {
    type: 'rect',
    col,
    row,
    width: maxWidth,
    height: maxHeight,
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
 * @returns {{ arc: object, cornerFills: object[] }}
 */
export function growQuarterCircleShape(grid, col, row, rng, avgSize, stdDev) {
  const targetSize = sampleNormal(rng, avgSize, stdDev);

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
