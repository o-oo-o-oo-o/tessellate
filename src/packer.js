/**
 * Packing algorithm — fills a grid with shapes, assigns colors.
 *
 * This is the main orchestrator that combines grid, shapes, color,
 * and random modules to produce a list of placed shapes.
 * Pure function: same config → same output.
 */

import { createRng } from './random.js';
import { createGrid, claimCells, getUnclaimedCells } from './grid.js';
import { chooseShapeType, growRectShape, growQuarterCircleShape } from './shapes.js';
import { sampleColor, normalizeWeights } from './color.js';

/**
 * Packs shapes into the canvas area defined by config.
 * Returns a flat list of shape descriptors with pixel positions and colors.
 *
 * @param {object} config - Validated config from createConfig()
 * @returns {Array<{ type: string, x: number, y: number, width: number, height: number, color: string, rotation?: number }>}
 */
export function packShapes(config) {
  const rng = createRng(config.seed);
  const gridCols = Math.ceil(config.width / config.cellSize);
  const gridRows = Math.ceil(config.height / config.cellSize);

  let grid = createGrid(gridCols, gridRows);
  const shapes = [];

  // Process unclaimed cells until the grid is fully covered.
  // Shuffle the unclaimed list each pass for randomness.
  while (true) {
    const unclaimed = getUnclaimedCells(grid);
    if (unclaimed.length === 0) break;

    // Shuffle unclaimed cells
    shuffle(unclaimed, rng);

    // Pick the first unclaimed cell and grow a shape from it
    const { col, row } = unclaimed[0];
    const shapeType = chooseShapeType(rng, config.quarterCircleRatio);

    if (shapeType === 'quarter-circle') {
      const result = growQuarterCircleShape(
        grid, col, row, rng,
        config.avgShapeSizeCells, config.shapeSizeStdDevCells,
        config.minAreaCells
      );

      const arc = result.arc;
      grid = claimCells(grid, arc.col, arc.row, arc.width, arc.height);

      // Add the arc shape
      shapes.push({
        type: 'quarter-circle',
        x: arc.col * config.cellSize,
        y: arc.row * config.cellSize,
        width: arc.width * config.cellSize,
        height: arc.height * config.cellSize,
        rotation: arc.rotation,
      });

      // Add corner fills with their own color
      for (const fill of result.cornerFills) {
        shapes.push({
          type: 'corner-fill',
          x: fill.col * config.cellSize,
          y: fill.row * config.cellSize,
          width: fill.width * config.cellSize,
          height: fill.height * config.cellSize,
          rotation: fill.rotation,
        });
      }
    } else {
      const rect = growRectShape(
        grid, col, row, rng,
        config.avgShapeSizeCells, config.shapeSizeStdDevCells,
        config.minAreaCells, config.minSquareness
      );

      grid = claimCells(grid, rect.col, rect.row, rect.width, rect.height);

      shapes.push({
        type: 'rect',
        x: rect.col * config.cellSize,
        y: rect.row * config.cellSize,
        width: rect.width * config.cellSize,
        height: rect.height * config.cellSize,
      });
    }
  }

  // Second pass: dynamically assign colors to reduce same-color neighbor probability
  assignColors(shapes, config.colors, config.colorWeights, rng);

  // Post-processing: visually merge tiny shapes with neighbors
  const processedShapes = visuallyMergeTinyShapes(shapes, config.minArea, rng);

  return processedShapes;
}

/**
 * Identifies shapes with area less than minAreaPx and changes their
 * color to match a touching neighbor. This visually hides the tiny shape.
 *
 * @param {object[]} shapes
 * @param {number} minAreaPx
 * @param {() => number} [rng]
 * @returns {object[]} Mutated shapes array
 */
export function visuallyMergeTinyShapes(shapes, minAreaPx, rng = Math.random) {
  if (minAreaPx <= 0) return shapes;

  for (const shape of shapes) {
    const area = shape.width * shape.height;
    if (area < minAreaPx) {
      // Find neighbors
      const neighbors = getNeighbors(shape, shapes);

      if (neighbors.length > 0) {
        // Pick a random neighbor to match colors with
        const idx = Math.floor(rng() * neighbors.length);
        const neighbor = neighbors[idx];
        shape.originalColor = shape.color; // track for debugging/tests
        shape.color = neighbor.color;
      }
    }
  }

  return shapes;
}

/**
 * Assigns colors to all shapes, applying a penalty weight to colors
 * already used by neighboring shapes.
 *
 * @param {object[]} shapes 
 * @param {string[]} colors 
 * @param {number[]} baseWeights 
 * @param {() => number} [rng] 
 */
export function assignColors(shapes, colors, baseWeights, rng = Math.random) {
  for (const shape of shapes) {
    if (shape.color) continue; // Skip if already colored (useful for tests or pinned colors)

    const neighbors = getNeighbors(shape, shapes);
    const neighborColors = neighbors.map(n => n.color).filter(Boolean); // only shapes with assigned colors

    // Create temporary weights, penalizing neighbor colors by 90%
    let adjustedWeights = [...baseWeights];
    for (const color of neighborColors) {
      const idx = colors.indexOf(color);
      if (idx !== -1) {
        adjustedWeights[idx] *= 0.1; 
      }
    }

    // Normalize weights since we mutated them
    adjustedWeights = normalizeWeights(adjustedWeights);

    shape.color = sampleColor(rng, colors, adjustedWeights);
  }
}

/**
 * Returns an array of shapes that physically touch the target shape.
 * 
 * @param {object} shape 
 * @param {object[]} allShapes 
 * @returns {object[]}
 */
export function getNeighbors(shape, allShapes) {
  return allShapes.filter(other => {
    if (other === shape) return false;
    
    // Bounding box collision detection. Touch includes overlapping or exactly adjacent.
    const touchesX = shape.x <= other.x + other.width && shape.x + shape.width >= other.x;
    const touchesY = shape.y <= other.y + other.height && shape.y + shape.height >= other.y;
    
    return touchesX && touchesY;
  });
}

/**
 * Fisher-Yates shuffle (in-place, uses provided rng).
 *
 * @param {any[]} arr
 * @param {() => number} rng
 */
function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
