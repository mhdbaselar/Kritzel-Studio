import { expect, it } from 'vitest';
import { packSpans, validSpans } from '../../shared/spans.mjs';
import { board } from '../../shared/protocol.json';

it('merges adjacent pixels of one color and splits at gaps, row and color changes', () => {
  const values = [[0,0,1],[1,0,1],[3,0,1],[4,0,2],[0,1,2]];
  const { spans } = packSpans(values.map(([x,y,color]) => ({x,y,color})));
  expect(spans).toEqual([0,0,2,1, 3,0,1,1, 4,0,1,2, 0,1,1,2]);
  expect(validSpans(spans, board)).toBe(true);
});

it('bounds each write and total repaint work before passing spans to the renderer', () => {
  for (const invalid of [[0,0,2], [599,0,2,1], [0,400,1,1], [0,0,0,1], [0,0,2,8], [0,0,0.5,1]]) {
    expect(validSpans(invalid, board)).toBe(false);
  }
  expect(validSpans(Array(401).fill([0,0,600,1]).flat(), board)).toBe(false);
});
