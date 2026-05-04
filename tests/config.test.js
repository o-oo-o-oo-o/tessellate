import { describe, it, expect } from 'vitest';
import { validateConfig, createConfig, DEFAULTS } from '../src/config.js';

describe('DEFAULTS', () => {
  it('has all required fields', () => {
    expect(DEFAULTS).toHaveProperty('width');
    expect(DEFAULTS).toHaveProperty('height');
    expect(DEFAULTS).toHaveProperty('cellSize');
    expect(DEFAULTS).toHaveProperty('avgShapeSize');
    expect(DEFAULTS).toHaveProperty('shapeSizeStdDev');
    expect(DEFAULTS).toHaveProperty('colors');
    expect(DEFAULTS).toHaveProperty('colorWeights');
    expect(DEFAULTS).toHaveProperty('quarterCircleRatio');
    expect(DEFAULTS).toHaveProperty('seed');
    expect(DEFAULTS).toHaveProperty('seamColor');
    expect(DEFAULTS).toHaveProperty('seamWidth');
    expect(DEFAULTS).toHaveProperty('minArea');
    expect(DEFAULTS).toHaveProperty('minSquareness');
  });
});

describe('createConfig', () => {
  it('returns defaults when given empty overrides', () => {
    const config = createConfig({});
    expect(config.width).toBe(DEFAULTS.width);
    expect(config.height).toBe(DEFAULTS.height);
    expect(config.colors).toEqual(DEFAULTS.colors);
  });

  it('merges overrides with defaults', () => {
    const config = createConfig({ width: 1200, height: 900 });
    expect(config.width).toBe(1200);
    expect(config.height).toBe(900);
    expect(config.cellSize).toBe(DEFAULTS.cellSize); // not overridden
  });

  it('normalizes color weights automatically', () => {
    const config = createConfig({
      colors: ['red', 'blue'],
      colorWeights: [3, 1],
    });
    expect(config.colorWeights[0]).toBeCloseTo(0.75);
    expect(config.colorWeights[1]).toBeCloseTo(0.25);
  });

  it('converts avgShapeSize from px to cells', () => {
    const config = createConfig({ avgShapeSize: 60, cellSize: 15 });
    expect(config.avgShapeSizeCells).toBe(4);
  });

  it('converts shapeSizeStdDev from px to cells', () => {
    const config = createConfig({ shapeSizeStdDev: 30, cellSize: 15 });
    expect(config.shapeSizeStdDevCells).toBe(2);
  });

  it('converts minArea from px² to cells', () => {
    const config = createConfig({ minArea: 900, cellSize: 15 });
    // 900px² / (15px * 15px) = 4 cells
    expect(config.minAreaCells).toBe(4);
  });

  it('passes through minSquareness unchanged', () => {
    const config = createConfig({ minSquareness: 0.6 });
    expect(config.minSquareness).toBe(0.6);
  });
});

describe('validateConfig', () => {
  it('accepts a valid config', () => {
    expect(() => validateConfig(createConfig({}))).not.toThrow();
  });

  it('rejects non-positive width', () => {
    expect(() => validateConfig({ ...createConfig({}), width: 0 })).toThrow(/width/i);
  });

  it('rejects non-positive height', () => {
    expect(() => validateConfig({ ...createConfig({}), height: -5 })).toThrow(/height/i);
  });

  it('rejects mismatched colors and weights lengths', () => {
    expect(() =>
      validateConfig({
        ...createConfig({}),
        colors: ['red', 'blue'],
        colorWeights: [0.5],
      })
    ).toThrow(/colors.*weights/i);
  });

  it('rejects empty colors array', () => {
    expect(() =>
      validateConfig({
        ...createConfig({}),
        colors: [],
        colorWeights: [],
      })
    ).toThrow(/color/i);
  });

  it('rejects quarterCircleRatio outside [0, 1]', () => {
    expect(() =>
      validateConfig({ ...createConfig({}), quarterCircleRatio: 1.5 })
    ).toThrow(/quarterCircleRatio/i);
  });

  it('rejects non-positive cellSize', () => {
    expect(() =>
      validateConfig({ ...createConfig({}), cellSize: 0 })
    ).toThrow(/cellSize/i);
  });

  it('rejects negative avgShapeSize', () => {
    expect(() =>
      validateConfig({ ...createConfig({}), avgShapeSize: -1 })
    ).toThrow(/avgShapeSize/i);
  });

  it('rejects negative minArea', () => {
    expect(() =>
      validateConfig({ ...createConfig({}), minArea: -100 })
    ).toThrow(/minArea/i);
  });

  it('rejects minSquareness outside [0, 1]', () => {
    expect(() =>
      validateConfig({ ...createConfig({}), minSquareness: 1.5 })
    ).toThrow(/minSquareness/i);
    expect(() =>
      validateConfig({ ...createConfig({}), minSquareness: -0.1 })
    ).toThrow(/minSquareness/i);
  });
});
