// A stroke is { color, size, copies, points }. Points go from 0 to 1 across the
// drawing area, so a drawing can be replayed at any size.

// Where one point appears once the pattern is applied.
export function repeat(point, copies, aspect) {
  if (copies === 1) return [point];
  if (copies === 2) return [point, { x: 1 - point.x, y: point.y }];
  const x = (point.x - 0.5) * aspect, y = point.y - 0.5;
  return Array.from({ length: copies }, (_, i) => {
    const angle = (i * 2 * Math.PI) / copies, cos = Math.cos(angle), sin = Math.sin(angle);
    return { x: (x * cos - y * sin) / aspect + 0.5, y: x * sin + y * cos + 0.5 };
  });
}

// Hands shake a little. Moving part of the way to each new point hides that.
export function smooth(previous, next, amount = 0.55) {
  if (!previous) return next;
  return { x: previous.x + (next.x - previous.x) * amount, y: previous.y + (next.y - previous.y) * amount };
}

const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Draws the newest piece of a stroke: a curve between the middles of the last three points.
export function drawPiece(pen, stroke, i = stroke.points.length - 1) {
  const { width, height } = pen.canvas;
  const at = (n) => repeat(stroke.points[Math.max(0, n)], stroke.copies, width / height);
  const now = at(i), before = at(i - 1), older = at(i - 2);
  pen.globalCompositeOperation = stroke.color ? 'source-over' : 'destination-out';
  pen.strokeStyle = stroke.color ?? '#000';
  pen.lineWidth = stroke.size * (stroke.color ? 1 : 3);
  pen.lineCap = pen.lineJoin = 'round';
  now.forEach((point, k) => {
    const from = middle(older[k], before[k]), to = middle(before[k], point);
    pen.beginPath();
    pen.moveTo(from.x * width, from.y * height);
    pen.quadraticCurveTo(before[k].x * width, before[k].y * height, to.x * width, to.y * height);
    pen.stroke();
  });
}

export function redraw(pen, strokes) {
  pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
  for (const stroke of strokes) stroke.points.forEach((_, i) => drawPiece(pen, stroke, i));
}
