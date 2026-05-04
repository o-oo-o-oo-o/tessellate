/**
 * 2D grid operations for the space-filling packing algorithm.
 *
 * The grid is a 2D boolean array where `true` = claimed, `false` = unclaimed.
 * All operations return new grid objects (immutable).
 */

/**
 * Creates a new grid with all cells unclaimed.
 *
 * @param {number} cols - Number of columns
 * @param {number} rows - Number of rows
 * @returns {{ cols: number, rows: number, cells: boolean[][] }}
 */
export function createGrid(cols, rows) {
  const cells = [];
  for (let r = 0; r < rows; r++) {
    cells.push(new Array(cols).fill(false));
  }
  return { cols, rows, cells };
}

/**
 * Checks if (col, row) is within grid bounds.
 *
 * @param {{ cols: number, rows: number }} grid
 * @param {number} col
 * @param {number} row
 * @returns {boolean}
 */
export function isInBounds(grid, col, row) {
  return col >= 0 && col < grid.cols && row >= 0 && row < grid.rows;
}

/**
 * Checks if a cell is claimed.
 *
 * @param {{ cells: boolean[][] }} grid
 * @param {number} col
 * @param {number} row
 * @returns {boolean}
 */
export function isClaimed(grid, col, row) {
  return grid.cells[row][col];
}

/**
 * Claims a rectangular block of cells. Returns a new grid (immutable).
 *
 * @param {{ cols: number, rows: number, cells: boolean[][] }} grid
 * @param {number} col - Top-left column
 * @param {number} row - Top-left row
 * @param {number} width - Width in cells
 * @param {number} height - Height in cells
 * @returns {{ cols: number, rows: number, cells: boolean[][] }}
 */
export function claimCells(grid, col, row, width, height) {
  // Deep clone cells
  const newCells = grid.cells.map((r) => [...r]);
  for (let r = row; r < row + height; r++) {
    for (let c = col; c < col + width; c++) {
      newCells[r][c] = true;
    }
  }
  return { cols: grid.cols, rows: grid.rows, cells: newCells };
}

/**
 * Returns a list of all unclaimed cell coordinates.
 *
 * @param {{ cols: number, rows: number, cells: boolean[][] }} grid
 * @returns {{ col: number, row: number }[]}
 */
export function getUnclaimedCells(grid) {
  const unclaimed = [];
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      if (!grid.cells[r][c]) {
        unclaimed.push({ col: c, row: r });
      }
    }
  }
  return unclaimed;
}

/**
 * Checks if a rectangular region is fully unclaimed and in bounds.
 *
 * @param {{ cols: number, rows: number, cells: boolean[][] }} grid
 * @param {number} col
 * @param {number} row
 * @param {number} width
 * @param {number} height
 * @returns {boolean}
 */
export function canClaimRect(grid, col, row, width, height) {
  if (col + width > grid.cols || row + height > grid.rows) return false;
  if (col < 0 || row < 0) return false;
  for (let r = row; r < row + height; r++) {
    for (let c = col; c < col + width; c++) {
      if (grid.cells[r][c]) return false;
    }
  }
  return true;
}
