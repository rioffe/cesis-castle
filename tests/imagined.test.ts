import { describe, expect, it } from 'vitest';
import { imagine } from '../src/imagined';
import { TOWERS } from '../src/layout';
import { SPOT } from '../src/story/quest';

describe('the castle seen with knights’ eyes', () => {
  const I = imagine(), all = [I.stone, I.painted];
  it('is made of sound triangles', () => {
    for (const g of all) { const p = g.getAttribute('position'); expect(p.count).toBeGreaterThan(300); for (let i = 0; i < p.count * 3; i++) if (!Number.isFinite(p.array[i])) throw new Error(`bad number at ${i}`); }
  });
  it('keeps its roofs and walls out of the rooms and stairs of the towers', () => {
    for (const [t, r, top] of [[TOWERS.south, 5.8, 21], [TOWERS.west, 6.6, 20]] as const) for (const g of all) { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 3) for (const w of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.34, .33, .33], [.5, .5, 0], [0, .5, .5], [.5, 0, .5]]) { const [x, y, z] = [p.getX(i) * w[0] + p.getX(i + 1) * w[1] + p.getX(i + 2) * w[2], p.getY(i) * w[0] + p.getY(i + 1) * w[1] + p.getY(i + 2) * w[2], p.getZ(i) * w[0] + p.getZ(i + 1) * w[1] + p.getZ(i + 2) * w[2]]; if (y < top && Math.hypot(x - t.c[0], z - t.c[1]) < r) throw new Error(`${t.name}: something at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`); } }
  });
  it('has a pillar behind the shield', () => { expect(Math.min(...I.pillars.map(p => Math.hypot(p[0] - SPOT.shield[0], p[1] - SPOT.shield[2])))).toBeLessThan(0.05); });
});
