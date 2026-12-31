import { describe, expect, it } from 'vitest';
import { packSnapshot, unpackSnapshot } from '../../shared/snapshot.mjs';
import { readMessage } from '../../client/network/messages.js';
import { board, responses } from '../../shared/protocol.json';

describe('compact canvas transfer', () => {
  it('round-trips runs across row boundaries, including every palette index', () => {
    const rows = Array.from({length: 8}, (_, y) => Array.from({length: 100}, (_, x) => (y + Number(x > 70)) % 8));
    expect(unpackSnapshot(packSnapshot(rows), 100, 8).map(row => [...row])).toEqual(rows);
  });
  it('uses the row format when a noisy snapshot has too many runs', () => {
    const rows = [Array.from({ length: 60 }, (_, i) => i % 8)];
    expect(packSnapshot(rows)).toBe(rows);
  });
  it('accepts a compact, correctly sized snapshot and rejects malformed runs', () => {
    const frame = runs => readMessage(JSON.stringify({ type: responses.canvas2D, data: { runs } }));
    const count = board.width * board.height;
    const blank = frame([count * 8]);
    expect(blank.data).toHaveLength(board.height);
    expect(blank.data[board.height-1][board.width-1]).toBe(0);
    for (const runs of [[], [0], [1.1], [8], [(count+1)*8], ['8']]) expect(frame(runs)).toBeNull();
  });
});
