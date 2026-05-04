/**
 * Configuration defaults, merging, and validation.
 * All functions are pure.
 */

import { normalizeWeights } from './color.js';

/** Default configuration values. */
export const DEFAULTS = {
  width: 800,
  height: 600,
  cellSize: 15,
  avgShapeSize: 60,        // in px (converted to cells internally)
  shapeSizeStdDev: 20,     // in px
  colors: ['#E63946', '#457B9D', '#F1FAEE', '#A8DADC', '#1D3557'],
  colorWeights: [1, 1, 1, 1, 1],
  quarterCircleRatio: 0.3,
  seed: 'tessellate-default',
  seamColor: '#333333',
  seamWidth: 1.5,
  minArea: 0,            // in px² (converted to cells internally), 0 = no constraint
  minSquareness: 0,        // 0 = any aspect ratio, 1 = perfect square
};

/**
 * Creates a complete config by merging user overrides with defaults.
 * Normalizes color weights and computes derived values.
 *
 * @param {object} overrides - Partial config to override defaults
 * @returns {object} Complete config object
 */
export function createConfig(overrides) {
  const merged = { ...DEFAULTS, ...overrides };

  // Normalize color weights
  merged.colorWeights = normalizeWeights(merged.colorWeights);

  // Compute cell-based sizes
  merged.avgShapeSizeCells = Math.max(1, Math.round(merged.avgShapeSize / merged.cellSize));
  merged.shapeSizeStdDevCells = Math.max(0, merged.shapeSizeStdDev / merged.cellSize);
  merged.minAreaCells = Math.max(0, Math.round(merged.minArea / (merged.cellSize * merged.cellSize)));

  return merged;
}

/**
 * Validates a config object, throwing descriptive errors for invalid values.
 *
 * @param {object} config
 * @throws {Error} If any config value is invalid
 */
export function validateConfig(config) {
  if (!config.width || config.width <= 0) {
    throw new Error('width must be a positive number');
  }
  if (!config.height || config.height <= 0) {
    throw new Error('height must be a positive number');
  }
  if (!config.cellSize || config.cellSize <= 0) {
    throw new Error('cellSize must be a positive number');
  }
  if (config.avgShapeSize < 0) {
    throw new Error('avgShapeSize must be non-negative');
  }
  if (!config.colors || config.colors.length === 0) {
    throw new Error('At least one color must be provided');
  }
  if (config.colors.length !== config.colorWeights.length) {
    throw new Error('colors and weights arrays must have the same length');
  }
  if (config.quarterCircleRatio < 0 || config.quarterCircleRatio > 1) {
    throw new Error('quarterCircleRatio must be between 0 and 1');
  }
  if (config.minArea < 0) {
    throw new Error('minArea must be non-negative');
  }
  if (config.minSquareness < 0 || config.minSquareness > 1) {
    throw new Error('minSquareness must be between 0 and 1');
  }
}
