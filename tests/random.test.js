import { describe, it, expect } from 'vitest';
import { createRng, sampleNormal, sampleUniformInt } from '../src/random.js';

describe('createRng', () => {
  it('returns a function', () => {
    const rng = createRng('test-seed');
    expect(typeof rng).toBe('function');
  });

  it('produces values between 0 and 1', () => {
    const rng = createRng('seed-123');
    for (let i = 0; i < 100; i++) {
      const val = rng();
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(1);
    }
  });

  it('is deterministic for the same seed', () => {
    const rng1 = createRng('deterministic');
    const rng2 = createRng('deterministic');
    const seq1 = Array.from({ length: 20 }, () => rng1());
    const seq2 = Array.from({ length: 20 }, () => rng2());
    expect(seq1).toEqual(seq2);
  });

  it('produces different sequences for different seeds', () => {
    const rng1 = createRng('seed-a');
    const rng2 = createRng('seed-b');
    const seq1 = Array.from({ length: 10 }, () => rng1());
    const seq2 = Array.from({ length: 10 }, () => rng2());
    expect(seq1).not.toEqual(seq2);
  });

  it('has reasonable distribution uniformity', () => {
    const rng = createRng('uniformity-test');
    const n = 10000;
    const buckets = [0, 0, 0, 0, 0]; // 5 buckets: [0,0.2), [0.2,0.4), etc.
    for (let i = 0; i < n; i++) {
      const val = rng();
      const bucket = Math.min(4, Math.floor(val * 5));
      buckets[bucket]++;
    }
    const expected = n / 5;
    for (const count of buckets) {
      // Each bucket should be within 10% of expected
      expect(count).toBeGreaterThan(expected * 0.85);
      expect(count).toBeLessThan(expected * 1.15);
    }
  });
});

describe('sampleNormal', () => {
  it('returns a number', () => {
    const rng = createRng('normal-test');
    const val = sampleNormal(rng, 10, 2);
    expect(typeof val).toBe('number');
  });

  it('returns integer values', () => {
    const rng = createRng('integer-test');
    for (let i = 0; i < 50; i++) {
      const val = sampleNormal(rng, 10, 3);
      expect(val).toBe(Math.round(val));
    }
  });

  it('clamps to minimum of 1', () => {
    const rng = createRng('clamp-test');
    for (let i = 0; i < 200; i++) {
      const val = sampleNormal(rng, 1, 5); // high stddev relative to mean
      expect(val).toBeGreaterThanOrEqual(1);
    }
  });

  it('produces values centered around the mean', () => {
    const rng = createRng('mean-test');
    const mean = 50;
    const stddev = 5;
    const n = 5000;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += sampleNormal(rng, mean, stddev);
    }
    const observedMean = sum / n;
    expect(observedMean).toBeGreaterThan(mean - 2);
    expect(observedMean).toBeLessThan(mean + 2);
  });

  it('respects standard deviation', () => {
    const rng = createRng('stddev-test');
    const mean = 50;
    const stddev = 10;
    const n = 5000;
    const values = Array.from({ length: n }, () => sampleNormal(rng, mean, stddev));
    const observedMean = values.reduce((a, b) => a + b, 0) / n;
    const variance = values.reduce((sum, v) => sum + (v - observedMean) ** 2, 0) / n;
    const observedStddev = Math.sqrt(variance);
    // Should be roughly within 30% of target stddev
    expect(observedStddev).toBeGreaterThan(stddev * 0.6);
    expect(observedStddev).toBeLessThan(stddev * 1.4);
  });

  it('returns the mean when stddev is 0', () => {
    const rng = createRng('zero-stddev');
    for (let i = 0; i < 20; i++) {
      expect(sampleNormal(rng, 7, 0)).toBe(7);
    }
  });
});

describe('sampleUniformInt', () => {
  it('returns integers in the given range', () => {
    const rng = createRng('uniform-int');
    for (let i = 0; i < 100; i++) {
      const val = sampleUniformInt(rng, 3, 10);
      expect(val).toBeGreaterThanOrEqual(3);
      expect(val).toBeLessThanOrEqual(10);
      expect(val).toBe(Math.floor(val));
    }
  });

  it('returns min when min === max', () => {
    const rng = createRng('single');
    expect(sampleUniformInt(rng, 5, 5)).toBe(5);
  });

  it('covers the full range', () => {
    const rng = createRng('coverage');
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
      seen.add(sampleUniformInt(rng, 0, 4));
    }
    expect(seen).toEqual(new Set([0, 1, 2, 3, 4]));
  });
});
