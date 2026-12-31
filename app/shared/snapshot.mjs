// Each integer stores a run length in the high bits and a palette index in the low three.
const paletteSize = 8;

export function packSnapshot(rows) {
  const maxRuns = Math.floor(rows.length * rows[0].length / 4);
  const runs = [];
  let previous = rows[0][0], count = 0;
  for (const row of rows) {
    for (const pixel of row) {
      if (pixel !== previous) {
        runs.push(count * paletteSize + previous);
        if (runs.length >= maxRuns) return rows;
        previous = pixel;
        count = 0;
      }
      count++;
    }
  }
  runs.push(count * paletteSize + previous);
  return { runs };
}

export function unpackSnapshot(data, width, height) {
  const total = width * height;
  if (!Array.isArray(data?.runs) || !data.runs.length || data.runs.length > total) return null;
  const pixels = new Uint8Array(total);
  let offset = 0;
  for (const run of data.runs) {
    if (!Number.isSafeInteger(run) || run < paletteSize) return null;
    const end = offset + Math.floor(run / paletteSize);
    if (end > total) return null;
    pixels.fill(run % paletteSize, offset, end);
    offset = end;
  }
  if (offset !== total) return null;
  return Array.from({ length: height }, (_, y) => pixels.subarray(y * width, (y + 1) * width));
}
