/**
 * Seeded pseudo-random number generator and sampling utilities.
 *
 * All functions that need randomness accept an `rng` function parameter
 * (a no-arg function returning a float in [0, 1)) for determinism and testability.
 */

/**
 * Creates a seeded PRNG using the mulberry32 algorithm.
 * Accepts a string seed which is hashed to a 32-bit integer.
 *
 * @param {string} seed
 * @returns {() => number} A function that returns a float in [0, 1)
 */
export function createRng(seed) {
  let hash = hashString(seed);
  return function mulberry32() {
    hash |= 0;
    hash = (hash + 0x6d2b79f5) | 0;
    let t = Math.imul(hash ^ (hash >>> 15), 1 | hash);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Samples from a normal distribution using the Box-Muller transform.
 * Returns an integer clamped to a minimum of 1.
 *
 * @param {() => number} rng - PRNG function returning [0, 1)
 * @param {number} mean
 * @param {number} stddev
 * @returns {number} Integer >= 1
 */
export function sampleNormal(rng, mean, stddev) {
  if (stddev === 0) return Math.max(1, Math.round(mean));

  // Box-Muller transform
  let u1 = rng();
  let u2 = rng();
  // Avoid log(0)
  while (u1 === 0) u1 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(1, Math.round(mean + z * stddev));
}

/**
 * Samples a uniform random integer in [min, max] (inclusive).
 *
 * @param {() => number} rng
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function sampleUniformInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/**
 * Hashes a string to a 32-bit integer using a simple djb2-style hash.
 *
 * @param {string} str
 * @returns {number}
 */
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }
  return hash;
}
