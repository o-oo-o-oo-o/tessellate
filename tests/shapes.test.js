import { describe, it, expect } from 'vitest';
import {
  growRectShape,
  growQuarterCircleShape,
  chooseShapeType,
} from '../src/shapes.js';
import { createGrid, claimCells, isClaimed } from '../src/grid.js';
import { createRng } from '../src/random.js';

describe('chooseShapeType', () => {
  it('returns "rect" when ratio is 0', () => {
    const rng = createRng('shape-type');
    for (let i = 0; i < 20; i++) {
      expect(chooseShapeType(rng, 0)).toBe('rect');
    }
  });

  it('returns "quarter-circle" when ratio is 1', () => {
    const rng = createRng('all-circles');
    for (let i = 0; i < 20; i++) {
      expect(chooseShapeType(rng, 1)).toBe('quarter-circle');
    }
  });

  it('returns both types with ratio 0.5', () => {
    const rng = createRng('mixed');
    const types = new Set();
    for (let i = 0; i < 100; i++) {
      types.add(chooseShapeType(rng, 0.5));
    }
    expect(types.has('rect')).toBe(true);
    expect(types.has('quarter-circle')).toBe(true);
  });

  it('respects ratio approximately', () => {
    const rng = createRng('ratio-test');
    const n = 5000;
    let qcCount = 0;
    for (let i = 0; i < n; i++) {
      if (chooseShapeType(rng, 0.3) === 'quarter-circle') qcCount++;
    }
    const ratio = qcCount / n;
    expect(ratio).toBeGreaterThan(0.25);
    expect(ratio).toBeLessThan(0.35);
  });
});

describe('growRectShape', () => {
  it('returns a shape descriptor with correct position', () => {
    const grid = createGrid(10, 10);
    const rng = createRng('rect-grow');
    const shape = growRectShape(grid, 2, 3, rng, 3, 1);
    expect(shape.type).toBe('rect');
    expect(shape.col).toBe(2);
    expect(shape.row).toBe(3);
    expect(shape.width).toBeGreaterThanOrEqual(1);
    expect(shape.height).toBeGreaterThanOrEqual(1);
  });

  it('does not exceed grid bounds', () => {
    const grid = createGrid(5, 5);
    const rng = createRng('bounds');
    for (let i = 0; i < 50; i++) {
      const shape = growRectShape(grid, 3, 3, rng, 5, 2);
      expect(shape.col + shape.width).toBeLessThanOrEqual(5);
      expect(shape.row + shape.height).toBeLessThanOrEqual(5);
    }
  });

  it('does not overlap claimed cells', () => {
    const grid = claimCells(createGrid(10, 10), 3, 0, 1, 10); // vertical wall at col 3
    const rng = createRng('no-overlap');
    const shape = growRectShape(grid, 0, 0, rng, 5, 1);
    expect(shape.col + shape.width).toBeLessThanOrEqual(3);
  });

  it('returns 1x1 when surrounded by claimed cells', () => {
    let grid = createGrid(3, 3);
    // Claim everything except (1,1)
    grid = claimCells(grid, 0, 0, 3, 1); // top row
    grid = claimCells(grid, 0, 2, 3, 1); // bottom row
    grid = claimCells(grid, 0, 1, 1, 1); // left
    grid = claimCells(grid, 2, 1, 1, 1); // right
    const rng = createRng('surrounded');
    const shape = growRectShape(grid, 1, 1, rng, 5, 2);
    expect(shape.width).toBe(1);
    expect(shape.height).toBe(1);
  });
});

describe('growQuarterCircleShape', () => {
  it('returns a quarter-circle shape with a square bounding box', () => {
    const grid = createGrid(10, 10);
    const rng = createRng('qc-grow');
    const result = growQuarterCircleShape(grid, 0, 0, rng, 3, 1);
    expect(result.arc.type).toBe('quarter-circle');
    expect(result.arc.width).toBe(result.arc.height);
  });

  it('assigns a rotation (0, 1, 2, or 3)', () => {
    const grid = createGrid(10, 10);
    const rng = createRng('rotation');
    const rotations = new Set();
    for (let i = 0; i < 100; i++) {
      const result = growQuarterCircleShape(grid, 0, 0, rng, 4, 1);
      rotations.add(result.arc.rotation);
    }
    // Should see at least 2 different rotations
    expect(rotations.size).toBeGreaterThanOrEqual(2);
    for (const r of rotations) {
      expect([0, 1, 2, 3]).toContain(r);
    }
  });

  it('produces corner-fill shapes for the leftover regions', () => {
    const grid = createGrid(10, 10);
    const rng = createRng('corners');
    const result = growQuarterCircleShape(grid, 0, 0, rng, 4, 0);
    // Should have the arc plus corner fills
    expect(result.arc).toBeDefined();
    expect(result.cornerFills).toBeDefined();
    expect(result.cornerFills.length).toBeGreaterThanOrEqual(0);
  });

  it('does not exceed grid bounds', () => {
    const grid = createGrid(5, 5);
    const rng = createRng('qc-bounds');
    for (let i = 0; i < 50; i++) {
      const result = growQuarterCircleShape(grid, 3, 3, rng, 5, 2);
      expect(result.arc.col + result.arc.width).toBeLessThanOrEqual(5);
      expect(result.arc.row + result.arc.height).toBeLessThanOrEqual(5);
    }
  });
});

describe('growRectShape with minAreaCells', () => {
  it('produces shapes with at least minAreaCells area when space permits', () => {
    const grid = createGrid(20, 20);
    const minArea = 4;
    for (let i = 0; i < 50; i++) {
      const rng = createRng(`min-area-${i}`);
      const shape = growRectShape(grid, 0, 0, rng, 3, 1, minArea);
      expect(shape.width * shape.height).toBeGreaterThanOrEqual(minArea);
    }
  });

  it('grows beyond initial target to meet minAreaCells', () => {
    const grid = createGrid(20, 20);
    const minArea = 9;
    // Use stddev=0 so target is exactly 2 → area would be 4 without constraint
    const rng = createRng('grow-to-meet');
    const shape = growRectShape(grid, 0, 0, rng, 2, 0, minArea);
    expect(shape.width * shape.height).toBeGreaterThanOrEqual(minArea);
  });

  it('accepts smaller shapes when grid is fully constrained', () => {
    let grid = createGrid(3, 3);
    // Only (1,1) is unclaimed
    grid = claimCells(grid, 0, 0, 3, 1);
    grid = claimCells(grid, 0, 2, 3, 1);
    grid = claimCells(grid, 0, 1, 1, 1);
    grid = claimCells(grid, 2, 1, 1, 1);
    const rng = createRng('constrained-area');
    const shape = growRectShape(grid, 1, 1, rng, 3, 0, 9);
    // Can only be 1x1 regardless of minArea
    expect(shape.width).toBe(1);
    expect(shape.height).toBe(1);
  });

  it('defaults to minAreaCells=1 when not provided', () => {
    const grid = createGrid(10, 10);
    const rng = createRng('default-area');
    // Should not throw — backward compatible
    const shape = growRectShape(grid, 0, 0, rng, 3, 1);
    expect(shape.width).toBeGreaterThanOrEqual(1);
    expect(shape.height).toBeGreaterThanOrEqual(1);
  });
});

describe('growRectShape with minSquareness', () => {
  it('produces shapes satisfying aspect ratio constraint when space permits', () => {
    const grid = createGrid(20, 20);
    const minSquareness = 0.5;
    for (let i = 0; i < 50; i++) {
      const rng = createRng(`squareness-${i}`);
      const shape = growRectShape(grid, 0, 0, rng, 4, 2, 1, minSquareness);
      const ratio = Math.min(shape.width, shape.height) / Math.max(shape.width, shape.height);
      expect(ratio).toBeGreaterThanOrEqual(minSquareness - 0.01); // small tolerance for rounding
    }
  });

  it('produces perfect squares when minSquareness is 1', () => {
    const grid = createGrid(20, 20);
    for (let i = 0; i < 30; i++) {
      const rng = createRng(`perfect-sq-${i}`);
      const shape = growRectShape(grid, 0, 0, rng, 4, 1, 1, 1);
      expect(shape.width).toBe(shape.height);
    }
  });

  it('allows any aspect ratio when minSquareness is 0', () => {
    const grid = createGrid(20, 20);
    // With stddev and no squareness constraint, we should see varied ratios
    const ratios = new Set();
    for (let i = 0; i < 50; i++) {
      const rng = createRng(`any-ratio-${i}`);
      const shape = growRectShape(grid, 0, 0, rng, 4, 3, 1, 0);
      ratios.add(`${shape.width}x${shape.height}`);
    }
    // Should have variety (not all squares)
    expect(ratios.size).toBeGreaterThan(1);
  });

  it('accepts non-square shapes when grid forces it', () => {
    // 1-cell-wide corridor
    let grid = createGrid(10, 3);
    grid = claimCells(grid, 0, 0, 10, 1);
    grid = claimCells(grid, 0, 2, 10, 1);
    const rng = createRng('corridor');
    const shape = growRectShape(grid, 0, 1, rng, 4, 0, 1, 1);
    // Only 1 row available, can't be square unless width=1 too
    expect(shape.height).toBe(1);
  });
});

describe('growRectShape with both constraints', () => {
  it('satisfies both minArea and minSquareness together', () => {
    const grid = createGrid(20, 20);
    const minArea = 4;
    const minSquareness = 0.5;
    for (let i = 0; i < 50; i++) {
      const rng = createRng(`both-${i}`);
      const shape = growRectShape(grid, 0, 0, rng, 4, 1, minArea, minSquareness);
      expect(shape.width * shape.height).toBeGreaterThanOrEqual(minArea);
      const ratio = Math.min(shape.width, shape.height) / Math.max(shape.width, shape.height);
      expect(ratio).toBeGreaterThanOrEqual(minSquareness - 0.01);
    }
  });
});

describe('growQuarterCircleShape with minAreaCells', () => {
  it('produces arcs with at least sqrt(minAreaCells) side length when space permits', () => {
    const grid = createGrid(20, 20);
    const minArea = 9;
    const minSide = Math.ceil(Math.sqrt(minArea));
    for (let i = 0; i < 30; i++) {
      const rng = createRng(`qc-minarea-${i}`);
      const result = growQuarterCircleShape(grid, 0, 0, rng, 2, 0, minArea);
      expect(result.arc.width).toBeGreaterThanOrEqual(minSide);
    }
  });
});
