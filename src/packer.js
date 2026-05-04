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
import { sampleColor } from './color.js';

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
        config.avgShapeSizeCells, config.shapeSizeStdDevCells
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
        color: sampleColor(rng, config.colors, config.colorWeights),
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
          color: sampleColor(rng, config.colors, config.colorWeights),
          rotation: fill.rotation,
        });
      }
    } else {
      const rect = growRectShape(
        grid, col, row, rng,
        config.avgShapeSizeCells, config.shapeSizeStdDevCells
      );

      grid = claimCells(grid, rect.col, rect.row, rect.width, rect.height);

      shapes.push({
        type: 'rect',
        x: rect.col * config.cellSize,
        y: rect.row * config.cellSize,
        width: rect.width * config.cellSize,
        height: rect.height * config.cellSize,
        color: sampleColor(rng, config.colors, config.colorWeights),
      });
    }
  }

  return shapes;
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
