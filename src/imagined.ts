import { P, TOWERS, PITCH, CASTLE_TURN, CELLARS, type V2, type Wall, type Opening } from './layout';
import { ground } from './terrain';
import { Tris, wall, ring, at } from './build';
import { Paint } from './props';
import { Frame } from './solid';
import { SPOT, type V3 } from './story/quest';

/** The castle as three children agree it was: whole, roofed and full of flags. Not collision. */
export function imagine() {
  const stone = new Tris(), o = new Paint(), E = 14.2;
  /** A pointed roof, closed underneath: from below you look up at its eaves. */
  const cone = (c: V2, r: number, tip: number, y0: number, y1: number, n: number) => o.drum(c, r, tip, y0, y1, n).in('#6b4c33').under(ring(c, r, n), y0);
  const row = (n: number, w: number, s: number, h: number): Opening[] => Array.from({ length: n }, (_, i) => ({ at: (i + 0.5) / n, w, sill: s, head: h }));
  const W = (id: string, pts: V2[], t: number, open: Opening[]): Wall => ({ id, pts, t, top: E, open });
  const outer = (n: number) => [...row(n, 1.3, 6.4, 10), ...row(n, 0.7, 2, 3.2)], inner = (n: number) => [...row(n, 1.1, 8.6, 11), { at: 0.5, w: 1.6, sill: 0, head: 2.6 }];
  const wings: [V2, V2, V2, V2][] = [ // outer A, outer B, inner B, inner A
    [P(424, 691), P(536, 736), P(497, 680), P(433, 648)], [P(556, 730), P(610, 588), P(545, 560), P(497, 680)], [P(545, 560), P(646, 604), P(666, 542), P(564, 505)],
    [P(470, 416), P(566, 507), P(543, 548), P(441, 446)], [P(376, 622), P(444, 422), P(472, 440), P(412, 630)],
  ];
  wings.forEach(([a, b, c, d], i) => {
    wall(stone, W(`imagined ${i} a`, [a, b], 2.7, outer(5))); wall(stone, W(`imagined ${i} b`, [d, c], 2.3, inner(4))); wall(stone, W(`imagined ${i} c`, [b, c], 1.6, [])); wall(stone, W(`imagined ${i} d`, [a, d], 1.6, []));
    const m = (p: V2, q: V2): V2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r0 = m(a, d), r1 = m(b, c), up = (p: V2, y: number, k = 1.07): V3 => { const x = m(m(a, b), m(c, d)); return [x[0] + (p[0] - x[0]) * k, y, x[1] + (p[1] - x[1]) * k]; };
    o.in('#b9502f'); const A = up(a, E - 0.4), B = up(b, E - 0.4), C = up(c, E - 0.4), D = up(d, E - 0.4), R = up(r0, 20.5, 1), S = up(r1, 20.5, 1);
    for (const [p, q, r, s] of [[A, B, S, R], [C, D, R, S]]) { o.quad(p, q, r, s); o.quad(s, r, q, p); } for (const [p, q, r] of [[B, C, S], [D, A, R]]) { o.tri(p, q, r); o.tri(r, q, p); }
    o.in('#a9824f'); o.loft(at([a, b, c, d], 5.2), at([a, b, c, d], 5.5)); // upper floor: not there from below, so the hall is open to its roof
  });
  // Cloister: two storeys of arches round the courtyard
  const yard: V2[] = [[0, -19], [11, -6], [2, 14], [-12, 7], [-9, -9]], cx = -1.6, cz = -2.6, inn = yard.map(([x, z]): V2 => { const d = Math.hypot(x - cx, z - cz); return [x - (x - cx) / d * 2.9, z - (z - cz) / d * 2.9]; });
  const pillars: V2[] = [];
  yard.forEach((a, i) => {
    const b = yard[(i + 1) % 5], c = inn[i], d = inn[(i + 1) % 5], L = Math.hypot(d[0] - c[0], d[1] - c[1]), n = Math.max(2, Math.round(L / 2.7)), p = (t: number): V2 => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t];
    o.in('#d9c08a'); for (const [q, y0, y1] of [[[a, b, d, c], 3.3, 3.6]] as [V2[], number, number][]) { o.loft(at(q, y0), at(q, y1)); o.under(q, y0); }
    o.in('#c25a35'); const hi = (v: V2, y: number) => [v[0], y, v[1]]; o.quad(hi(a, 8), hi(b, 8), hi(d, 6.5), hi(c, 6.5)); o.quad(hi(c, 6.5), hi(d, 6.5), hi(b, 8), hi(a, 8));
    for (let k = 0; k < n; k++) {
      const q = p(k / n), e = p((k + 1) / n), mid = p((k + 0.5) / n); pillars.push(q);
      o.in('#e8dcc0').drum(q, 0.2, 0.2, ground(...q), 2.4).drum(q, 0.34, 0.34, 2.3, 2.5).drum(q, 0.15, 0.15, 3.6, 5.6);
      for (const [y, h] of [[2.45, 0.85], [5.55, 0.95]]) for (const [s, t] of [[q, mid], [mid, e]] as [V2, V2][]) { const lo = s === q ? s : t, a0 = hi(lo, y), a1 = hi(mid, y + h - 0.1), a2 = hi(mid, y + h), a3 = hi(lo, y + h); o.quad(a0, a1, a2, a3); o.quad(a3, a2, a1, a0); }
      o.in('#d9c08a').bar(hi(q, 4.5), hi(e, 4.5), 0.1);
    }
  });
  { const s = SPOT.shield; o.in('#e8dcc0').drum([s[0], s[2]], 0.24, 0.24, 0, 3.3).drum([s[0], s[2]], 0.38, 0.38, 2.9, 3.3); }
  // Pointed roofs and flags on the towers
  for (const [t, y] of [[TOWERS.south, TOWERS.south.top], [TOWERS.north, TOWERS.north.top]] as const) { o.in('#b9502f'); cone([...t.c], t.r + 0.9, 0.1, y - 0.4, y + 9, 24); o.in('#6b4c33').bar([t.c[0], y + 8, t.c[1]], [t.c[0], y + 13, t.c[1]], 0.14); }
  { const t = TOWERS.west; o.in('#6b4c33').bar([t.c[0], t.tip - 1, t.c[1]], [t.c[0], t.tip + 5, t.c[1]], 0.16); }
  o.drum([...TOWERS.outer.c], 0.1, 0.1, 0, 0.1); stone.prism(ring([...TOWERS.outer.c], TOWERS.outer.r + 0.2, 32), -9, 15); o.in('#b9502f'); cone([...TOWERS.outer.c], TOWERS.outer.r + 1, 0.1, 14.6, 23, 24);
  // Tournament on the sports pitch: tents and a rail
  const f = new Frame(PITCH.c, PITCH.turn);
  [[-14, -10, '#c8432f'], [-7, -12, '#e8dcc0'], [2, -12, '#2f5d8a'], [11, -11, '#d9a733'], [16, 9, '#c8432f'], [-15, 10, '#2f5d8a']].forEach(([u, v, c]) => { const q = f.world(u as number, v as number), y = ground(...q); o.in(c as string).drum(q, 2, 2.1, y, y + 2.1, 12).in('#f1e6cd'); cone(q, 2.4, 0.06, y + 2.1, y + 4.6, 12); o.in('#6b4c33').bar([q[0], y + 4.5, q[1]], [q[0], y + 5.8, q[1]], 0.07); });
  { const [a, b] = [f.world(-9, 4), f.world(9, 4)]; o.in('#c8432f').bar([a[0], ground(...a) + 0.9, a[1]], [b[0], ground(...b) + 0.9, b[1]], 0.16); for (let i = 0; i <= 6; i++) { const q = f.world(-9 + 3 * i, 4), y = ground(...q); o.in('#f1e6cd').bar([q[0], y, q[1]], [q[0], y + 1, q[1]], 0.16); } }
  // West cellar: the great stove, and the door behind it
  { const s = SPOT.stove, g = new Frame([s[0], s[2]], CASTLE_TURN), y = CELLARS[0].y; o.in('#3f7a5c').box(g, -0.9, 0.5, -1.4, 0.5, y, y + 3.4).in('#2d5c45').box(g, -1, 0.6, -1.5, 0.6, y + 1.5, y + 1.7).box(g, -1, 0.6, -1.5, 0.6, y + 3.2, y + 3.5).in('#ff9a3a').box(g, 0.48, 0.53, -0.8, -0.2, y + 0.3, y + 0.9);
    const a = SPOT.arch, h = new Frame([a[0], a[2]], CASTLE_TURN); o.in('#6b4c33').box(h, -0.1, 0.12, -0.6, 0.6, y, y + 1.9).in('#e8dcc0').box(h, -0.15, 0.2, -0.85, -0.6, y, y + 2.1).box(h, -0.15, 0.2, 0.6, 0.85, y, y + 2.1).box(h, -0.15, 0.2, -0.85, 0.85, y + 1.9, y + 2.2).in('#d9a733').box(h, 0.12, 0.17, 0.3, 0.42, y + 0.9, y + 1.02); }
  return { stone: stone.geometry(), painted: o.painted(), pillars };
}
