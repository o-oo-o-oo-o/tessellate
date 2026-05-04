/**
 * Canvas rendering for packed shapes.
 *
 * This is the only impure module — it draws to a Canvas2D context.
 * All shape data comes from the packer as plain objects.
 */

/**
 * Renders a list of shapes onto a Canvas 2D context.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object[]} shapes - Shape descriptors from packShapes()
 * @param {object} config - For seamColor, seamWidth
 */
export function renderShapes(ctx, shapes, config) {
  const { seamColor, seamWidth } = config;

  // Clear canvas
  ctx.clearRect(0, 0, config.width, config.height);

  // Draw each shape
  for (const shape of shapes) {
    switch (shape.type) {
      case 'rect':
        drawRect(ctx, shape);
        break;
      case 'quarter-circle':
        drawQuarterCircle(ctx, shape);
        break;
      case 'corner-fill':
        drawCornerFill(ctx, shape);
        break;
    }
  }

  // Draw seams on top
  if (seamWidth > 0) {
    ctx.strokeStyle = seamColor;
    ctx.lineWidth = seamWidth;
    for (const shape of shapes) {
      switch (shape.type) {
        case 'rect':
          ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
          break;
        case 'quarter-circle':
          strokeQuarterCircle(ctx, shape);
          break;
        case 'corner-fill':
          strokeCornerFill(ctx, shape);
          break;
      }
    }
  }
}

/**
 * Draws a filled rectangle.
 */
function drawRect(ctx, shape) {
  ctx.fillStyle = shape.color;
  ctx.fillRect(shape.x, shape.y, shape.width, shape.height);
}

/**
 * Draws a filled quarter-circle arc.
 * Rotation determines which corner the arc center is at:
 *   0 = top-left, 1 = top-right, 2 = bottom-right, 3 = bottom-left
 */
function drawQuarterCircle(ctx, shape) {
  const { x, y, width, height, color, rotation } = shape;
  const radius = width; // square bounding box
  const { cx, cy, startAngle, endAngle } = getArcParams(x, y, width, height, rotation);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.closePath();
  ctx.fill();
}

/**
 * Draws the corner fill (the region outside the arc within its bounding square).
 * This is rendered as the full square minus the arc.
 */
function drawCornerFill(ctx, shape) {
  const { x, y, width, height, color, rotation } = shape;
  const radius = width;
  const { cx, cy, startAngle, endAngle } = getArcParams(x, y, width, height, rotation);

  ctx.fillStyle = color;
  ctx.beginPath();

  // Draw the full square path
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x, y + height);
  ctx.closePath();

  // Cut out the arc using even-odd fill rule
  ctx.moveTo(cx, cy);
  // Draw arc in reverse to create the cutout
  ctx.arc(cx, cy, radius, endAngle, startAngle, true);
  ctx.closePath();

  ctx.fill('evenodd');
}

/**
 * Strokes the outline of a quarter-circle shape.
 */
function strokeQuarterCircle(ctx, shape) {
  const { x, y, width, height, rotation } = shape;
  const radius = width;
  const { cx, cy, startAngle, endAngle } = getArcParams(x, y, width, height, rotation);

  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.closePath();
  ctx.stroke();
}

/**
 * Strokes the corner fill region.
 */
function strokeCornerFill(ctx, shape) {
  const { x, y, width, height } = shape;
  ctx.strokeRect(x, y, width, height);
}

/**
 * Computes arc center and angles based on rotation.
 *
 * @param {number} x - Bounding box left
 * @param {number} y - Bounding box top
 * @param {number} w - Width
 * @param {number} h - Height
 * @param {number} rotation - 0=TL, 1=TR, 2=BR, 3=BL
 * @returns {{ cx: number, cy: number, startAngle: number, endAngle: number }}
 */
function getArcParams(x, y, w, h, rotation) {
  switch (rotation) {
    case 0: // Top-left corner — arc sweeps from right to bottom
      return { cx: x, cy: y, startAngle: 0, endAngle: Math.PI / 2 };
    case 1: // Top-right corner — arc sweeps from bottom to left
      return { cx: x + w, cy: y, startAngle: Math.PI / 2, endAngle: Math.PI };
    case 2: // Bottom-right corner — arc sweeps from left to top
      return { cx: x + w, cy: y + h, startAngle: Math.PI, endAngle: (3 * Math.PI) / 2 };
    case 3: // Bottom-left corner — arc sweeps from top to right
      return { cx: x, cy: y + h, startAngle: (3 * Math.PI) / 2, endAngle: 2 * Math.PI };
    default:
      return { cx: x, cy: y, startAngle: 0, endAngle: Math.PI / 2 };
  }
}
