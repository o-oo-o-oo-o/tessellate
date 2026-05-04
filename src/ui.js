/**
 * UI wiring — reads DOM inputs, builds config, triggers generation and rendering.
 * This is a thin shell over the pure modules.
 */

import { createConfig, validateConfig } from './config.js';
import { packShapes } from './packer.js';
import { renderShapes } from './renderer.js';

let currentShapes = [];
let currentConfig = null;

/**
 * Initializes the UI: binds event listeners and runs the first generation.
 */
export function initUI() {
  const generateBtn = document.getElementById('generate-btn');
  const exportBtn = document.getElementById('export-btn');
  const addColorBtn = document.getElementById('add-color-btn');
  const randomSeedBtn = document.getElementById('random-seed-btn');

  generateBtn.addEventListener('click', () => {
    randomizeSeed();
    generate();
  });
  exportBtn.addEventListener('click', exportPNG);
  addColorBtn.addEventListener('click', addColorRow);
  randomSeedBtn.addEventListener('click', randomizeSeed);

  // Delegate remove-color clicks
  document.getElementById('color-list').addEventListener('click', (e) => {
    if (e.target.classList.contains('remove-color-btn')) {
      const row = e.target.closest('.color-row');
      if (document.querySelectorAll('.color-row').length > 1) {
        row.remove();
      }
    }
  });

  // Live-update displayed values when sliders move
  bindSliderDisplay('input-cell-size', 'cell-size-display', (v) => `${v}px`);
  bindSliderDisplay('input-avg-size', 'avg-size-display', (v) => `${v}px`);
  bindSliderDisplay('input-std-dev', 'std-dev-display', (v) => `${v}px`);
  bindSliderDisplay('input-qc-ratio', 'qc-ratio-display', (v) => `${v}%`);
  bindSliderDisplay('input-min-area', 'min-area-display', (v) => `${v}px²`);
  bindSliderDisplay('input-min-square', 'min-square-display', (v) => `${v}%`);

  // Generate on load
  generate();
}

/**
 * Reads all inputs, creates config, packs shapes, and renders.
 */
function generate() {
  const overrides = readInputs();
  try {
    currentConfig = createConfig(overrides);
    validateConfig(currentConfig);
  } catch (err) {
    showError(err.message);
    return;
  }
  clearError();

  const canvas = document.getElementById('pattern-canvas');
  canvas.width = currentConfig.width;
  canvas.height = currentConfig.height;

  currentShapes = packShapes(currentConfig);

  const ctx = canvas.getContext('2d');
  renderShapes(ctx, currentShapes, currentConfig);

  updateStats(currentShapes);
}

/**
 * Reads all form inputs and returns a partial config object.
 */
function readInputs() {
  const width = parseInt(document.getElementById('input-width').value, 10);
  const height = parseInt(document.getElementById('input-height').value, 10);
  const cellSize = parseInt(document.getElementById('input-cell-size').value, 10);
  const avgShapeSize = parseInt(document.getElementById('input-avg-size').value, 10);
  const shapeSizeStdDev = parseInt(document.getElementById('input-std-dev').value, 10);
  const quarterCircleRatio = parseInt(document.getElementById('input-qc-ratio').value, 10) / 100;
  const minArea = parseInt(document.getElementById('input-min-area').value, 10);
  const minSquareness = parseInt(document.getElementById('input-min-square').value, 10) / 100;
  const seed = document.getElementById('input-seed').value || 'tessellate-default';
  const seamWidth = parseFloat(document.getElementById('input-seam-width').value);
  const seamColor = document.getElementById('input-seam-color').value;

  // Read colors and weights from dynamic rows
  const colorRows = document.querySelectorAll('.color-row');
  const colors = [];
  const colorWeights = [];
  colorRows.forEach((row) => {
    colors.push(row.querySelector('.color-picker').value);
    colorWeights.push(parseFloat(row.querySelector('.color-weight').value) || 1);
  });

  // Update displayed values for range inputs
  document.getElementById('cell-size-display').textContent = `${cellSize}px`;
  document.getElementById('avg-size-display').textContent = `${avgShapeSize}px`;
  document.getElementById('std-dev-display').textContent = `${shapeSizeStdDev}px`;
  document.getElementById('qc-ratio-display').textContent = `${Math.round(quarterCircleRatio * 100)}%`;
  document.getElementById('min-area-display').textContent = `${minArea}px²`;
  document.getElementById('min-square-display').textContent = `${Math.round(minSquareness * 100)}%`;

  return {
    width, height, cellSize, avgShapeSize, shapeSizeStdDev,
    minArea, minSquareness,
    colors, colorWeights, quarterCircleRatio, seed, seamWidth, seamColor,
  };
}

/**
 * Adds a new color row to the color list.
 */
function addColorRow() {
  const list = document.getElementById('color-list');
  const row = document.createElement('div');
  row.className = 'color-row';
  const hue = Math.floor(Math.random() * 360);
  row.innerHTML = `
    <input type="color" class="color-picker" value="${hslToHex(hue, 70, 60)}">
    <input type="number" class="color-weight" value="1" min="0" step="0.1">
    <button class="remove-color-btn" title="Remove color">✕</button>
  `;
  list.appendChild(row);
}

/**
 * Randomizes the seed input.
 */
function randomizeSeed() {
  const adjectives = ['bold', 'soft', 'warm', 'cool', 'bright', 'dark', 'vivid', 'calm', 'wild', 'sleek'];
  const nouns = ['curtain', 'patch', 'quilt', 'mosaic', 'fabric', 'weave', 'stitch', 'bloom', 'wave', 'grid'];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 1000);
  document.getElementById('input-seed').value = `${adj}-${noun}-${num}`;
}

/**
 * Exports the canvas as a PNG download.
 */
function exportPNG() {
  const canvas = document.getElementById('pattern-canvas');
  const link = document.createElement('a');
  link.download = `tessellate-${currentConfig?.seed || 'pattern'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/**
 * Updates the stats display below the canvas.
 */
function updateStats(shapes) {
  const rects = shapes.filter((s) => s.type === 'rect').length;
  const qcs = shapes.filter((s) => s.type === 'quarter-circle').length;
  const fills = shapes.filter((s) => s.type === 'corner-fill').length;
  document.getElementById('stats').textContent =
    `${shapes.length} shapes: ${rects} rectangles, ${qcs} quarter-circles, ${fills} corner fills`;
}

function showError(msg) {
  const el = document.getElementById('error-msg');
  el.textContent = msg;
  el.style.display = 'block';
}

function clearError() {
  const el = document.getElementById('error-msg');
  el.textContent = '';
  el.style.display = 'none';
}

/**
 * Converts HSL to hex color string.
 */
function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/**
 * Binds a range input to live-update a display element on every input event.
 *
 * @param {string} sliderId - ID of the range input
 * @param {string} displayId - ID of the element to update
 * @param {(value: string) => string} formatter - Formats the raw value for display
 */
function bindSliderDisplay(sliderId, displayId, formatter) {
  const slider = document.getElementById(sliderId);
  const display = document.getElementById(displayId);
  slider.addEventListener('input', () => {
    display.textContent = formatter(slider.value);
  });
}

