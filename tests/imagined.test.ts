import { describe, expect, it } from 'vitest';
import { imagine, walledIn } from '../src/imagined';
import { TOWERS, WALLS } from '../src/layout';
import { SPOT } from '../src/story/quest';

describe('the castle seen with knights’ eyes', () => {
  const I = imagine(), all = [I.stone, I.painted];
  it('is made of sound triangles', () => {
    for (const g of all) { const p = g.getAttribute('position'); expect(p.count).toBeGreaterThan(300); for (let i = 0; i < p.count * 3; i++) if (!Number.isFinite(p.array[i])) throw new Error(`bad number at ${i}`); }
  });
  it('keeps its roofs and walls out of the rooms and stairs of the towers', () => {
    for (const [t, r, top] of [[TOWERS.south, 5.8, 21], [TOWERS.west, 6.6, 20]] as const) for (const g of all) { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 3) for (const w of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.34, .33, .33], [.5, .5, 0], [0, .5, .5], [.5, 0, .5]]) { const [x, y, z] = [p.getX(i) * w[0] + p.getX(i + 1) * w[1] + p.getX(i + 2) * w[2], p.getY(i) * w[0] + p.getY(i + 1) * w[1] + p.getY(i + 2) * w[2], p.getZ(i) * w[0] + p.getZ(i + 1) * w[1] + p.getZ(i + 2) * w[2]]; if (y < top && Math.hypot(x - t.c[0], z - t.c[1]) < r) throw new Error(`${t.name}: something at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`); } }
  });
  it('has no old stone left in its windows: the ruin makes way inside its walls, but not in the rooms of the towers', () => {
    const w = WALLS.find(w => w.id === 'east wing, outer')!, [a, b] = w.pts, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    for (let k = 0.05; k < 0.7; k += 0.05) for (const e of [-1, 0, 1]) for (const y of [2.5, 7, 9.5, 13, 15]) { const x = a[0] + (b[0] - a[0]) * k + n[0] * e * w.t * 0.4, z = a[1] + (b[1] - a[1]) * k + n[1] * e * w.t * 0.4; expect(walledIn(x, y, z), `${k.toFixed(2)} ${e} ${y}`).toBe(true); }
    for (const t of [TOWERS.south, TOWERS.west]) for (let i = 0; i < 24; i++) expect(walledIn(t.c[0] + 5.8 * Math.cos(i), 5, t.c[1] + 5.8 * Math.sin(i))).toBe(false);
  });
  it('has a pillar behind the shield', () => { expect(Math.min(...I.pillars.map(p => Math.hypot(p[0] - SPOT.shield[0], p[1] - SPOT.shield[2])))).toBeLessThan(0.05); });
});
