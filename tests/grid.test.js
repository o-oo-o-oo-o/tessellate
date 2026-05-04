import { describe, it, expect } from 'vitest';
import {
  createGrid,
  isInBounds,
  isClaimed,
  claimCells,
  getUnclaimedCells,
  canClaimRect,
} from '../src/grid.js';

describe('createGrid', () => {
  it('creates a grid with correct dimensions', () => {
    const grid = createGrid(3, 4);
    expect(grid.cols).toBe(3);
    expect(grid.rows).toBe(4);
  });

  it('initializes all cells as unclaimed', () => {
    const grid = createGrid(5, 5);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        expect(isClaimed(grid, c, r)).toBe(false);
      }
    }
  });

  it('creates a 1x1 grid', () => {
    const grid = createGrid(1, 1);
    expect(grid.cols).toBe(1);
    expect(grid.rows).toBe(1);
  });
});

describe('isInBounds', () => {
  const grid = createGrid(4, 3);

  it('returns true for valid coordinates', () => {
    expect(isInBounds(grid, 0, 0)).toBe(true);
    expect(isInBounds(grid, 3, 2)).toBe(true);
  });

  it('returns false for out-of-bounds coordinates', () => {
    expect(isInBounds(grid, -1, 0)).toBe(false);
    expect(isInBounds(grid, 0, -1)).toBe(false);
    expect(isInBounds(grid, 4, 0)).toBe(false);
    expect(isInBounds(grid, 0, 3)).toBe(false);
  });
});

describe('claimCells', () => {
  it('marks cells as claimed and returns a new grid', () => {
    const grid = createGrid(3, 3);
    const newGrid = claimCells(grid, 0, 0, 2, 2);
    // Original is unchanged (immutability)
    expect(isClaimed(grid, 0, 0)).toBe(false);
    // New grid has claimed cells
    expect(isClaimed(newGrid, 0, 0)).toBe(true);
    expect(isClaimed(newGrid, 1, 0)).toBe(true);
    expect(isClaimed(newGrid, 0, 1)).toBe(true);
    expect(isClaimed(newGrid, 1, 1)).toBe(true);
    // Unclaimed cells remain
    expect(isClaimed(newGrid, 2, 0)).toBe(false);
  });

  it('claims a single cell', () => {
    const grid = createGrid(3, 3);
    const newGrid = claimCells(grid, 1, 1, 1, 1);
    expect(isClaimed(newGrid, 1, 1)).toBe(true);
    expect(isClaimed(newGrid, 0, 0)).toBe(false);
  });
});

describe('getUnclaimedCells', () => {
  it('returns all cells for a fresh grid', () => {
    const grid = createGrid(2, 2);
    const unclaimed = getUnclaimedCells(grid);
    expect(unclaimed).toHaveLength(4);
    expect(unclaimed).toContainEqual({ col: 0, row: 0 });
    expect(unclaimed).toContainEqual({ col: 1, row: 0 });
    expect(unclaimed).toContainEqual({ col: 0, row: 1 });
    expect(unclaimed).toContainEqual({ col: 1, row: 1 });
  });

  it('excludes claimed cells', () => {
    const grid = createGrid(2, 2);
    const claimed = claimCells(grid, 0, 0, 1, 1);
    const unclaimed = getUnclaimedCells(claimed);
    expect(unclaimed).toHaveLength(3);
    expect(unclaimed).not.toContainEqual({ col: 0, row: 0 });
  });

  it('returns empty array when all claimed', () => {
    const grid = createGrid(2, 2);
    const claimed = claimCells(grid, 0, 0, 2, 2);
    expect(getUnclaimedCells(claimed)).toHaveLength(0);
  });
});

describe('canClaimRect', () => {
  it('returns true for unclaimed area', () => {
    const grid = createGrid(5, 5);
    expect(canClaimRect(grid, 0, 0, 3, 3)).toBe(true);
  });

  it('returns false if any cell is claimed', () => {
    const grid = claimCells(createGrid(5, 5), 1, 1, 1, 1);
    expect(canClaimRect(grid, 0, 0, 3, 3)).toBe(false);
  });

  it('returns false if rect extends out of bounds', () => {
    const grid = createGrid(3, 3);
    expect(canClaimRect(grid, 2, 2, 2, 2)).toBe(false);
  });

  it('returns true for a 1x1 unclaimed cell', () => {
    const grid = createGrid(3, 3);
    expect(canClaimRect(grid, 1, 1, 1, 1)).toBe(true);
  });
});
