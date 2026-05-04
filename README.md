# Tessellate

A curtain pattern generator that fills a rectangle with randomly sized and colored patches — rectangles and quarter-circles — to help design patchwork fabric layouts.

![Tessellate screenshot](https://img.shields.io/badge/status-active-brightgreen)

## Quick Start

```bash
# Install dependencies
npm install

# Start a local server
npx serve .

# Open http://localhost:3000 in your browser
```

No build step required — it's vanilla HTML/JS with ES modules.

## Controls

| Parameter | Description |
|-----------|-------------|
| **Width / Height** | Canvas dimensions in pixels |
| **Grid Cell** | Size of the underlying grid cell (smaller = smoother shapes, slower) |
| **Avg Size** | Mean shape size in pixels (normal distribution) |
| **Std Dev** | Standard deviation of shape sizes |
| **Quarter ◔** | Percentage of shapes that are quarter-circles vs rectangles |
| **Colors & Weights** | Add/remove colors with relative weights (auto-normalized) |
| **Seams** | Width and color of the lines between patches |
| **Random Seed** | Text seed for reproducible patterns — same seed = same pattern |

Click **Generate** to create a new pattern, or **Export** to download as PNG.

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch
```

75 unit tests across 6 test files covering all pure logic modules.

## Project Structure

```
tessellate/
├── index.html              # UI + CSS
├── src/
│   ├── random.js           # Seeded PRNG, normal distribution sampling
│   ├── color.js            # Color weight normalization, weighted sampling
│   ├── config.js           # Default config, validation
│   ├── grid.js             # 2D grid creation and cell operations
│   ├── shapes.js           # Shape growing logic (rect, quarter-circle)
│   ├── packer.js           # Main packing algorithm
│   ├── renderer.js         # Canvas 2D rendering
│   └── ui.js               # DOM event wiring
└── tests/
    ├── random.test.js
    ├── color.test.js
    ├── config.test.js
    ├── grid.test.js
    ├── shapes.test.js
    └── packer.test.js
```

All logic modules (`random`, `color`, `config`, `grid`, `shapes`, `packer`) are **pure functions** with dependency-injected randomness for deterministic testing. Only `renderer.js` and `ui.js` have side effects.
