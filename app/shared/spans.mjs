// Four integers per horizontal span: first column, row, pixel count, palette index.
export function packSpans(points) {
  const spans = [];
  let previous;
  for (const point of points) {
    if (previous && point.x === previous.x + 1 && point.y === previous.y && point.color === previous.color) {
      spans[spans.length - 2]++;
    } else {
      spans.push(point.x, point.y, 1, point.color);
    }
    previous = point;
  }
  return { spans };
}

export function validSpans(spans, { width, height, colors }) {
  if (!Array.isArray(spans) || spans.length % 4 || spans.length > 4 * width * height) return false;
  let changed = 0;
  for (let i = 0; i < spans.length; i += 4) {
    const x = spans[i], y = spans[i + 1], count = spans[i + 2], color = spans[i + 3];
    if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(count) || !Number.isInteger(color) ||
        x < 0 || y < 0 || y >= height || count < 1 || x + count > width || color < 0 || color >= colors.length) return false;
    changed += count;
    if (changed > width * height) return false;
  }
  return true;
}
