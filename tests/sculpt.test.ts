import { expect, test } from 'vitest';
import { Clay } from '../src/sculpt';

test('a sculpted body has no holes, even where many lumps melt together', () => {
  const c = new Clay().in('#fff').egg([0, -0.03, 0.2], [0.192, 0.25, 0.265]).limb([0, 0.02, 0.2], [0, 0.03, -0.32], 0.188, 0.165, 0.08); for (const s of [-1, 1]) c.egg([s * 0.118, -0.04, 0.27], [0.072, 0.17, 0.11], 0.07);
  const i = c.geometry(0.02).index!.array, edges = new Map<string, number>(); for (let t = 0; t < i.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const k = [i[t + a], i[t + b]].sort((x, y) => x - y).join(); edges.set(k, (edges.get(k) ?? 0) + 1); }
  expect([...edges.values()].filter(n => n % 2).length).toBe(0);
});
