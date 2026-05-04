import { describe, it, expect } from 'vitest';
import { packShapes, visuallyMergeTinyShapes } from '../src/packer.js';
import { createConfig } from '../src/config.js';

describe('packShapes', () => {
  const baseConfig = createConfig({
    width: 150,
    height: 120,
    cellSize: 15,
    avgShapeSize: 45,
    shapeSizeStdDev: 15,
    colors: ['#E63946', '#457B9D', '#F1FAEE'],
    colorWeights: [1, 1, 1],
    quarterCircleRatio: 0.3,
    seed: 'packer-test',
  });

  it('returns an array of shapes', () => {
    const shapes = packShapes(baseConfig);
    expect(Array.isArray(shapes)).toBe(true);
    expect(shapes.length).toBeGreaterThan(0);
  });

  it('every shape has required fields', () => {
    const shapes = packShapes(baseConfig);
    for (const shape of shapes) {
      expect(shape).toHaveProperty('type');
      expect(shape).toHaveProperty('x');
      expect(shape).toHaveProperty('y');
      expect(shape).toHaveProperty('width');
      expect(shape).toHaveProperty('height');
      expect(shape).toHaveProperty('color');
      expect(['rect', 'quarter-circle', 'corner-fill']).toContain(shape.type);
    }
  });

  it('shapes cover the full canvas with no gaps', () => {
    const config = createConfig({
      width: 90,
      height: 90,
      cellSize: 15,
      avgShapeSize: 30,
      shapeSizeStdDev: 10,
      colors: ['red'],
      colorWeights: [1],
      quarterCircleRatio: 0,
      seed: 'coverage-test',
    });
    const shapes = packShapes(config);

    // Track which cells are covered
    const gridCols = Math.ceil(config.width / config.cellSize);
    const gridRows = Math.ceil(config.height / config.cellSize);
    const covered = Array.from({ length: gridRows }, () =>
      new Array(gridCols).fill(false)
    );

    for (const shape of shapes) {
      const startCol = Math.round(shape.x / config.cellSize);
      const startRow = Math.round(shape.y / config.cellSize);
      const cols = Math.round(shape.width / config.cellSize);
      const rows = Math.round(shape.height / config.cellSize);
      for (let r = startRow; r < startRow + rows; r++) {
        for (let c = startCol; c < startCol + cols; c++) {
          if (r < gridRows && c < gridCols) {
            covered[r][c] = true;
          }
        }
      }
    }

    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        expect(covered[r][c]).toBe(true);
      }
    }
  });

  it('is deterministic for the same seed', () => {
    const shapes1 = packShapes(baseConfig);
    const shapes2 = packShapes(baseConfig);
    expect(shapes1).toEqual(shapes2);
  });

  it('produces different results for different seeds', () => {
    const config2 = { ...baseConfig, seed: 'different-seed' };
    const shapes1 = packShapes(baseConfig);
    const shapes2 = packShapes(createConfig(config2));
    // They might have different count or positions
    const same = JSON.stringify(shapes1) === JSON.stringify(shapes2);
    expect(same).toBe(false);
  });

  it('uses colors from the config', () => {
    const shapes = packShapes(baseConfig);
    const usedColors = new Set(shapes.map((s) => s.color));
    for (const color of usedColors) {
      expect(baseConfig.colors).toContain(color);
    }
  });

  it('handles 100% rectangles', () => {
    const config = createConfig({ ...baseConfig, quarterCircleRatio: 0 });
    const shapes = packShapes(config);
    for (const shape of shapes) {
      expect(shape.type).toBe('rect');
    }
  });

  it('handles 100% quarter-circles', () => {
    const config = createConfig({ ...baseConfig, quarterCircleRatio: 1 });
    const shapes = packShapes(config);
    const types = new Set(shapes.map((s) => s.type));
    expect(types.has('quarter-circle')).toBe(true);
  });

  it('handles single-cell grid', () => {
    const config = createConfig({
      width: 15,
      height: 15,
      cellSize: 15,
      avgShapeSize: 15,
      shapeSizeStdDev: 0,
      colors: ['red'],
      colorWeights: [1],
      quarterCircleRatio: 0,
      seed: 'tiny',
    });
    const shapes = packShapes(config);
    expect(shapes).toHaveLength(1);
    expect(shapes[0].width).toBe(15);
    expect(shapes[0].height).toBe(15);
  });
});

describe('visuallyMergeTinyShapes', () => {
  it('does nothing if no shapes are smaller than minArea', () => {
    const shapes = [
      { type: 'rect', x: 0, y: 0, width: 30, height: 30, color: 'red' },
      { type: 'rect', x: 30, y: 0, width: 30, height: 30, color: 'blue' }
    ];
    // Min area 400 means 30x30=900 is safe
    const result = visuallyMergeTinyShapes([...shapes], 400);
    expect(result).toEqual(shapes);
  });

  it('changes the color of a tiny shape to match a touching neighbor', () => {
    // 15x15 is 225 area. Min area is 400.
    const shapes = [
      { type: 'rect', x: 0, y: 0, width: 30, height: 30, color: 'red' },
      { type: 'rect', x: 30, y: 0, width: 15, height: 15, color: 'blue' } // touches red on the left
    ];
    const result = visuallyMergeTinyShapes([...shapes], 400);
    expect(result[1].color).toBe('red');
    expect(result[1].originalColor).toBe('blue'); // tracks for debugging
  });

  it('correctly identifies touching neighbors in all directions', () => {
    const targetColor = 'green';
    const shapes = [
      { type: 'rect', x: 15, y: 15, width: 15, height: 15, color: 'blue' }, // tiny, center
      { type: 'rect', x: 15, y: 0, width: 15, height: 15, color: targetColor }, // top
    ];
    let result = visuallyMergeTinyShapes(JSON.parse(JSON.stringify(shapes)), 400);
    expect(result[0].color).toBe(targetColor);

    shapes[1] = { type: 'rect', x: 15, y: 30, width: 15, height: 15, color: targetColor }; // bottom
    result = visuallyMergeTinyShapes(JSON.parse(JSON.stringify(shapes)), 400);
    expect(result[0].color).toBe(targetColor);

    shapes[1] = { type: 'rect', x: 0, y: 15, width: 15, height: 15, color: targetColor }; // left
    result = visuallyMergeTinyShapes(JSON.parse(JSON.stringify(shapes)), 400);
    expect(result[0].color).toBe(targetColor);

    shapes[1] = { type: 'rect', x: 30, y: 15, width: 15, height: 15, color: targetColor }; // right
    result = visuallyMergeTinyShapes(JSON.parse(JSON.stringify(shapes)), 400);
    expect(result[0].color).toBe(targetColor);
  });

  it('ignores shapes that do not physically touch', () => {
    const shapes = [
      { type: 'rect', x: 0, y: 0, width: 15, height: 15, color: 'blue' }, // tiny, top-left
      { type: 'rect', x: 30, y: 30, width: 30, height: 30, color: 'red' } // far away
    ];
    const result = visuallyMergeTinyShapes([...shapes], 400);
    expect(result[0].color).toBe('blue'); // unmodified
  });
});
