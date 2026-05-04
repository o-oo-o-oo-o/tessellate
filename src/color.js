/**
 * Color weight normalization and weighted color sampling.
 * All functions are pure.
 */

/**
 * Normalizes an array of non-negative weights so they sum to 1.
 *
 * @param {number[]} weights - Non-negative weights (need not sum to 1)
 * @returns {number[]} Normalized weights summing to 1
 * @throws If weights is empty, all-zero, or contains negatives
 */
export function normalizeWeights(weights) {
  if (weights.length === 0) {
    throw new Error('Weights array must not be empty');
  }
  if (weights.some((w) => w < 0)) {
    throw new Error('Weights must be non-negative');
  }
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0) {
    throw new Error('Weights must not all be zero');
  }
  return weights.map((w) => w / sum);
}

/**
 * Samples a color from the given array using weighted probabilities.
 *
 * @param {() => number} rng - PRNG function returning [0, 1)
 * @param {string[]} colors
 * @param {number[]} weights - Must be normalized (sum to 1)
 * @returns {string} A sampled color
 */
export function sampleColor(rng, colors, weights) {
  const r = rng();
  let cumulative = 0;
  for (let i = 0; i < colors.length; i++) {
    cumulative += weights[i];
    if (r < cumulative) return colors[i];
  }
  // Floating point edge case — return last color
  return colors[colors.length - 1];
}
