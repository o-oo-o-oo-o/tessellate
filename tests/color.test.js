import { describe, it, expect } from 'vitest';
import { normalizeWeights, sampleColor } from '../src/color.js';
import { createRng } from '../src/random.js';

describe('normalizeWeights', () => {
  it('normalizes weights to sum to 1', () => {
    const result = normalizeWeights([3, 2, 1]);
    expect(result[0]).toBeCloseTo(0.5);
    expect(result[1]).toBeCloseTo(1 / 3);
    expect(result[2]).toBeCloseTo(1 / 6);
    expect(result.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it('preserves already-normalized weights', () => {
    const result = normalizeWeights([0.5, 0.3, 0.2]);
    expect(result[0]).toBeCloseTo(0.5);
    expect(result[1]).toBeCloseTo(0.3);
    expect(result[2]).toBeCloseTo(0.2);
  });

  it('handles a single weight', () => {
    expect(normalizeWeights([7])).toEqual([1]);
  });

  it('handles equal weights', () => {
    const result = normalizeWeights([1, 1, 1, 1]);
    for (const w of result) {
      expect(w).toBeCloseTo(0.25);
    }
  });

  it('throws on empty array', () => {
    expect(() => normalizeWeights([])).toThrow();
  });

  it('throws if all weights are zero', () => {
    expect(() => normalizeWeights([0, 0, 0])).toThrow();
  });

  it('throws if any weight is negative', () => {
    expect(() => normalizeWeights([1, -1, 2])).toThrow();
  });
});

describe('sampleColor', () => {
  it('returns a color from the provided list', () => {
    const rng = createRng('sample-color');
    const colors = ['red', 'blue', 'green'];
    const weights = normalizeWeights([1, 1, 1]);
    for (let i = 0; i < 50; i++) {
      const color = sampleColor(rng, colors, weights);
      expect(colors).toContain(color);
    }
  });

  it('returns the only color when there is one', () => {
    const rng = createRng('single-color');
    expect(sampleColor(rng, ['red'], [1])).toBe('red');
  });

  it('respects weight distribution', () => {
    const rng = createRng('distribution-test');
    const colors = ['heavy', 'light'];
    const weights = normalizeWeights([9, 1]);
    const counts = { heavy: 0, light: 0 };
    const n = 5000;
    for (let i = 0; i < n; i++) {
      counts[sampleColor(rng, colors, weights)]++;
    }
    // "heavy" should appear ~90% of the time
    const heavyRatio = counts.heavy / n;
    expect(heavyRatio).toBeGreaterThan(0.85);
    expect(heavyRatio).toBeLessThan(0.95);
  });

  it('never selects a color with zero weight', () => {
    const rng = createRng('zero-weight');
    const colors = ['a', 'b', 'c'];
    const weights = normalizeWeights([5, 0, 5]);
    for (let i = 0; i < 200; i++) {
      expect(sampleColor(rng, colors, weights)).not.toBe('b');
    }
  });

  it('is deterministic with the same rng', () => {
    const colors = ['x', 'y', 'z'];
    const weights = normalizeWeights([1, 2, 3]);
    const rng1 = createRng('deterministic-color');
    const rng2 = createRng('deterministic-color');
    const seq1 = Array.from({ length: 30 }, () => sampleColor(rng1, colors, weights));
    const seq2 = Array.from({ length: 30 }, () => sampleColor(rng2, colors, weights));
    expect(seq1).toEqual(seq2);
  });
});
