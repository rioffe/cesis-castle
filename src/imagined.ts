import * as THREE from 'three';
import { P, WALLS, segDist, TOWERS, PITCH, CASTLE_TURN, CELLARS, type V2, type Wall, type Opening } from './layout';
import { ground } from './terrain';
import { Tris, wall, ring, at } from './build';
import { Paint } from './props';
import { Frame } from './solid';
import { SPOT, type V3 } from './story/quest';

/** Cuts round shafts out of flat-shaded geometry: whatever is inside a ring and below its top goes. */
export function hollow(g: THREE.BufferGeometry, shafts: { p: V2[]; top: number }[]) {
  const P = g.getAttribute('position'), C = g.getAttribute('color'), pos: number[] = [], col: number[] = [];
  const cut = (q: V3[], side: (p: V3) => number): [V3[], V3[]] => { const out: V3[] = [], inn: V3[] = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], s = side(a), t = side(b); if (s >= 0) out.push(a); if (s <= 0) inn.push(a); if (s * t < 0) { const k = s / (s - t), m: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; out.push(m); inn.push(m); } }); return [out, inn]; };
  for (let i = 0; i < P.count; i += 3) {
    let left: V3[][] = [[0, 1, 2].map(k => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)] as V3)];
    for (const { p, top } of shafts) { const n = p.length, m = [p.reduce((s, a) => s + a[0], 0) / n, p.reduce((s, a) => s + a[1], 0) / n], r = Math.hypot(p[0][0] - m[0], p[0][1] - m[1]);
      left = left.flatMap(q => { if (q.every(a => a[0] < m[0] - r) || q.every(a => a[0] > m[0] + r) || q.every(a => a[2] < m[1] - r) || q.every(a => a[2] > m[1] + r) || q.every(a => a[1] >= top)) return [q];
        const keep: V3[][] = []; let rest = q; const sides = [(a: V3) => a[1] - top, ...p.map((a, k) => { const b = p[(k + 1) % n]; return (v: V3) => (b[1] - a[1]) * (v[0] - a[0]) - (b[0] - a[0]) * (v[2] - a[1]); })];
        for (const s of sides) { const [out, inn] = cut(rest, s); if (out.length > 2) keep.push(out); rest = inn; if (rest.length < 3) break; } return rest.length < 3 ? [q] : keep; }); }
    for (const q of left) for (let k = 1; k + 1 < q.length; k++) { pos.push(...q[0], ...q[k], ...q[k + 1]); if (C) for (let v = 0; v < 3; v++) col.push(C.getX(i), C.getY(i), C.getZ(i)); }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (C) o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.computeVertexNormals(); return o;
}
/** The five wings: outer A, outer B, inner B, inner A. */
const WINGS: [V2, V2, V2, V2][] = [
  [P(424, 691), P(536, 736), P(497, 680), P(433, 648)], [P(556, 730), P(610, 588), P(545, 560), P(497, 680)], [P(545, 560), P(646, 604), P(666, 542), P(564, 505)],
  [P(470, 416), P(566, 507), P(543, 548), P(441, 446)], [P(376, 622), P(444, 422), P(472, 440), P(412, 630)],
];
const OUTER = 2.7, INNER = 2.3, ROOMS = [{ c: TOWERS.south.c, r: 6.2, top: TOWERS.south.top - 0.6 }, { c: TOWERS.west.c, r: 7, top: TOWERS.west.eaves - 0.6 }];
const OLD = WALLS.flatMap(w => w.pts.slice(1).map((b, i) => { const a = w.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, t: w.t / 2, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; }));
const SLABS = WINGS.flatMap(([a, b, c, d]) => ([[a, b, OUTER], [d, c, INNER]] as [V2, V2, number][]).map(([p, q, t]) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, L, t, ux: (q[0] - p[0]) / L, uz: (q[1] - p[1]) / L }; }));
/** Whether a bit of the ruin stands inside a wall of the whole castle, which is drawn round it: there it has to make way, or it fills the windows and sticks out under the roof. Its rough face may stand well out of the drawn one; but an old wall that only runs up to this one stays, up to its surface. */
export function walledIn(x: number, y: number, z: number) {
  if (y > 18) return false;
  for (const { p, L, t, ux, uz } of SLABS) {
    const dx = x - p[0], dz = z - p[1], out = Math.abs(dz * ux - dx * uz) - t / 2, s = dx * ux + dz * uz; if (out > 0.9 || s <= -0.2 || s >= L + 0.2) continue;
    if (t === INNER && Math.abs(s - L / 2) < 0.8 && y < ground(x, z) + 2.6) continue; // what blocks a doorway stays to be seen
    if (out >= 0.15) { let near = Infinity, own = OLD[0]; for (const w of OLD) { const e = segDist(x, z, w.a, w.b) - w.t; if (e < near) { near = e; own = w; } } if (Math.abs(own.u[0] * ux + own.u[1] * uz) <= 0.9) continue; }
    return y >= ground(x, z) - 0.2 && !ROOMS.some(r => y < r.top + 1 && Math.hypot(x - r.c[0], z - r.c[1]) < r.r - 0.3);
  }
  return false;
}
/** The castle as three children agree it was: whole, roofed and full of flags. Not collision. */
export function imagine() {
  const stone = new Tris(), o = new Paint(), E = 14.2;
  /** A pointed roof, closed underneath: from below you look up at its eaves. */
  const cone = (c: V2, r: number, tip: number, y0: number, y1: number, n: number) => o.drum(c, r, tip, y0, y1, n).in('#6b4c33').under(ring(c, r, n), y0);
  const row = (n: number, w: number, s: number, h: number): Opening[] => Array.from({ length: n }, (_, i) => ({ at: (i + 0.5) / n, w, sill: s, head: h }));
  const W = (id: string, pts: V2[], t: number, open: Opening[]): Wall => ({ id, pts, t, top: E, open });
  const outer = (n: number) => [...row(n, 1.3, 6.4, 10), ...row(n, 0.7, 2, 3.2)], inner = (n: number) => [...row(n, 1.1, 8.6, 11), { at: 0.5, w: 1.6, sill: 0, head: 2.6 }];
  const wings = WINGS;
  const hi = (v: V2, y: number): V3 => [v[0], y, v[1]], CREAM = '#e8dcc0', SAND = '#d9c08a', TIMBER = '#7a5636', TILE = '#b9502f', RIDGE = '#9c4128';
  /** A flat piece, turned to face `out`. */
  const face = (q: V3[], out: V3) => { const [a, b, c] = q, n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], k = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [...q].reverse() : q; for (let i = 1; i + 1 < k.length; i++) o.tri(k[0], k[i], k[i + 1]); };
  /** Dressed stone round each window and door on both faces of a wall, and a leaded pane in the window. */
  const dressed = (a: V2, b: V2, t: number, open: Opening[]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(b[1] - a[1], b[0] - a[0]); for (const w of open) { const f = new Frame([a[0] + (b[0] - a[0]) * w.at, a[1] + (b[1] - a[1]) * w.at], turn), h = w.w / 2, big = w.w > 1; if (h > L / 2) continue; for (const s of [-1, 1]) { const v = (p: number, q: number): [number, number] => s > 0 ? [t / 2 + p, t / 2 + q] : [-t / 2 - q, -t / 2 - p], [v0, v1] = v(-0.06, 0.1); if (w.sill === 0) continue; o.in(CREAM).box(f, -h - 0.2, -h + 0.03, v0, v1, w.sill, w.head).box(f, h - 0.03, h + 0.2, v0, v1, w.sill, w.head).box(f, -h - 0.26, h + 0.26, v0, v1 + 0.04, w.head - 0.03, w.head + 0.24).box(f, -h - 0.3, h + 0.3, v0, v1 + 0.1, w.sill - 0.18, w.sill + 0.03); }
    if (w.sill > 0) for (const s of [-1, 1]) { const v = s * (t / 2 - 0.42), y = w.sill + (w.head - w.sill) * 0.62; o.in('#8fb0bd').box(f, -h, h, v - 0.03, v + 0.03, w.sill, w.head).in(CREAM); if (big) o.box(f, -0.07, 0.07, v - 0.12, v + 0.12, w.sill, w.head).box(f, -h, h, v - 0.1, v + 0.1, y, y + 0.12); } /* one behind each face: in the middle of so thick a wall you would only see them from straight ahead */ } };
  wings.forEach(([a, b, c, d], i) => { dressed(a, b, OUTER, outer(5)); dressed(d, c, INNER, inner(4));
    wall(stone, W(`imagined ${i} a`, [a, b], OUTER, outer(5))); wall(stone, W(`imagined ${i} b`, [d, c], INNER, inner(4))); wall(stone, W(`imagined ${i} c`, [b, c], 1.6, [])); wall(stone, W(`imagined ${i} d`, [a, d], 1.6, []));
    const m = (p: V2, q: V2): V2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r0 = m(a, d), r1 = m(b, c), up = (p: V2, y: number, k = 1.07): V3 => { const x = m(m(a, b), m(c, d)); return [x[0] + (p[0] - x[0]) * k, y, x[1] + (p[1] - x[1]) * k]; };
    o.in('#b9502f'); const A = up(a, E - 0.4), B = up(b, E - 0.4), C = up(c, E - 0.4), D = up(d, E - 0.4), R = up(r0, 20.5, 1), S = up(r1, 20.5, 1);
    for (const [p, q, r, s] of [[A, B, S, R], [C, D, R, S]]) { o.quad(p, q, r, s); o.quad(s, r, q, p); } for (const [p, q, r] of [[B, C, S], [D, A, R]]) { o.tri(p, q, r); o.tri(r, q, p); }
    // Eaves with a board and a soffit back to the wall; ridge and hip tiles
    o.in(TIMBER); for (const [p, q, v, w] of [[A, B, a, b], [B, C, b, c], [C, D, c, d], [D, A, d, a]] as [V3, V3, V2, V2][]) { o.bar([p[0], p[1] - 0.06, p[2]], [q[0], q[1] - 0.06, q[2]], 0.26); const x = m(m(a, b), m(c, d)), inn = (k: V2): V3 => hi([x[0] + (k[0] - x[0]) * 0.96, x[1] + (k[1] - x[1]) * 0.96], E - 0.19); face([[p[0], p[1] - 0.17, p[2]], [q[0], q[1] - 0.17, q[2]], inn(w), inn(v)], [0, -1, 0]); } o.in(RIDGE).bar(R, S, 0.34); for (const [p, q] of [[A, R], [D, R], [B, S], [C, S]]) o.bar(p, q, 0.28);
    o.in('#a9824f'); o.loft(at([a, b, c, d], 5.2), at([a, b, c, d], 5.5)); // upper floor: not there from below, so the hall is open to its roof
  });
  // The corners between the wings, and a wall with an arch where the way in from the gate comes through
  { const [w0, w1, w2, w3, w4] = wings, m = (p: V2, q: V2, y = 20.5): V3 => [(p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2]; const both = (...q: V3[]) => { face(q, [0, 1, 0]); face(q, [0, -1, 0]); }, e = E - 0.4;
    stone.prism([w0[2], w0[1], w1[0]], -1, E); stone.prism([w3[2], w3[1], w2[3], w2[0]], -1, E); o.in(TILE); both(hi(w0[2], e), m(w0[1], w0[2]), m(w1[0], w1[3])); both(hi(w0[1], e), hi(w1[0], e), m(w1[0], w1[3]), m(w0[1], w0[2])); both(hi(w3[2], e), m(w3[1], w3[2]), m(w2[0], w2[3]), hi(w2[0], e)); both(hi(w3[1], e), m(w3[1], w3[2]), m(w2[0], w2[3]), hi(w2[3], e)); o.in(RIDGE).bar(m(w0[1], w0[2]), m(w1[0], w1[3]), 0.34).bar(m(w3[1], w3[2]), m(w2[0], w2[3]), 0.34);
    wall(stone, W('imagined gate arch', [w4[3], w0[3]], 1.8, [{ at: 0.5, w: 3.4, sill: 0, head: 3.1 }])); const g = new Frame([(w4[3][0] + w0[3][0]) / 2, (w4[3][1] + w0[3][1]) / 2], Math.atan2(w0[3][1] - w4[3][1], w0[3][0] - w4[3][0])); for (let k = -2; k <= 2; k++) o.in(CREAM).box(g, k * 1.2 - 0.36, k * 1.2 + 0.36, -0.9, 0.9, E - 0.02, E + 0.9); o.box(g, -3.1, 3.1, -1.02, 1.02, E - 0.3, E); }
  // The cloister: two storeys of arches, standing against the faces of the four wings round the court
  const mitre = (p: readonly V2[], by: number[]): V2[] => { const n = p.length, L = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: V2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v: V2 = [-u[1], u[0]]; return { q: [a[0] + v[0] * by[i], a[1] + v[1] * by[i]] as V2, u }; }); return p.map((_, i) => { const A = L[(i + n - 1) % n], B = L[i], k = A.u[0] * B.u[1] - A.u[1] * B.u[0], t = ((B.q[0] - A.q[0]) * B.u[1] - (B.q[1] - A.q[1]) * B.u[0]) / k; return [A.q[0] + A.u[0] * t, A.q[1] + A.u[1] * t]; }); };
  const lines = [[wings[3][3], wings[3][2]], [wings[1][2], wings[1][3]], [wings[0][2], wings[0][3]], [wings[4][3], wings[4][2]]] as [V2, V2][], crossing = ([a, b]: [V2, V2], [c, d]: [V2, V2]): V2 => { const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]], t = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / (u[0] * v[1] - u[1] * v[0]); return [a[0] + u[0] * t, a[1] + u[1] * t]; };
  const yard = mitre(lines.map((l, i) => crossing(lines[(i + 3) % 4], l)), [1.13, 1.13, 1.13, 1.13]), shield: V2 = [SPOT.shield[0], SPOT.shield[2]];
  const off = (i: number, q: V2) => { const a = yard[i], b = yard[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return (-(b[1] - a[1]) * (q[0] - a[0]) + (b[0] - a[0]) * (q[1] - a[1])) / l; }, deep = [2.9, 2.9, off(2, shield), 2.9]; // the pillar with the shield is one of its pillars
  const ringAt = (e: number) => mitre(yard, deep.map(d => d + e)), axis = ringAt(0), pillars: V2[] = [], FLOOR = 3.6, EAVE = 6.72, TOP = 8.1;
  axis.forEach((a, i) => {
    const j = (i + 1) % 4, b = axis[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: V2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], v: V2 = [-u[1], u[0]], court: V3 = [v[0], 0, v[1]], back: V3 = [-v[0], 0, -v[1]], P2 = (s: number, e: number): V2 => [a[0] + u[0] * s + v[0] * e, a[1] + u[1] * s + v[1] * e], G = new Frame(a, Math.atan2(u[1], u[0]));
    /** A strip running the whole side, mitred at the corners. */
    const strip = (e0: number, e1: number, y0: number, y1: number, under = true) => { const A = ringAt(e0), B = ringAt(e1), q: V2[] = [A[i], A[j], B[j], B[i]]; o.loft(at(q, y0), at(q, y1)); if (under) o.under(q, y0); }, roofY = (e: number) => TOP - (e + deep[i]) / (deep[i] + 0.65) * (TOP - EAVE);
    const stops = i === 2 ? (() => { const s = (shield[0] - a[0]) * u[0] + (shield[1] - a[1]) * u[1], n = Math.max(1, Math.round(s / 2.7)), m = Math.max(1, Math.round((L - s) / 2.7)); return [...Array.from({ length: n }, (_, k) => s * k / n), ...Array.from({ length: m + 1 }, (_, k) => s + (L - s) * k / m)]; })() : (() => { const n = Math.max(2, Math.round(L / 2.7)); return Array.from({ length: n + 1 }, (_, k) => L * k / n); })();
    const T = 0.24; // half the thickness of an arcade
    for (const [spring, rise, top] of [[2.35, 0.78, 3.32], [5.5, 0.72, 0]]) for (let k = 0; k + 1 < stops.length; k++) {
      const s0 = stops[k], s1 = stops[k + 1], half = 0.26, w = s1 - s0 - half * 2, lid = (e: number) => top || roofY(e) - 0.12, N = 8, M = 1.2, curve: [number, number][] = Array.from({ length: 2 * N + 1 }, (_, n) => { const h = n <= N ? n / N : (2 * N - n) / N, q = h * M, x = (1 - Math.cos(q)) / (1 - Math.cos(M)) * w / 2; return [n <= N ? s0 + half + x : s1 - half - x, spring + rise * Math.sin(q) / Math.sin(M)]; });
      const run: [number, number][] = [[k ? s0 : 0, spring], ...curve, [k + 2 < stops.length ? s1 : L, spring]]; o.in(CREAM);
      for (let n = 0; n + 1 < run.length; n++) { const [p, y] = run[n], [q, z] = run[n + 1]; face([hi(P2(p, T), y), hi(P2(q, T), z), hi(P2(q, T), lid(T)), hi(P2(p, T), lid(T))], court); face([hi(P2(p, -T), y), hi(P2(q, -T), z), hi(P2(q, -T), lid(-T)), hi(P2(p, -T), lid(-T))], back); face([hi(P2(p, T), y), hi(P2(q, T), z), hi(P2(q, -T), z), hi(P2(p, -T), y)], [0, -1, 0]); }
      o.in(SAND); for (const e of [T + 0.02, -T - 0.02]) for (let n = 0; n < 2 * N; n++) o.bar(hi(P2(curve[n][0], e), curve[n][1] + 0.05), hi(P2(curve[n + 1][0], e), curve[n + 1][1] + 0.05), 0.12);
    }
    // Columns: on the ground with a base and a spreading capital, above on the parapet
    stops.slice(0, -1).forEach((s, k) => { const q = P2(s, 0), y = ground(...q), here = Math.hypot(q[0] - shield[0], q[1] - shield[1]) < 0.3, c = new Frame(q, G.turn); pillars.push(q); const wide = k ? 0 : 0.1;
      o.in(SAND).box(c, -0.34 - wide, 0.34 + wide, -0.34 - wide, 0.34 + wide, y - 0.5, y + 0.16); o.in(CREAM).drum(q, 0.31 + wide, 0.23 + wide, y + 0.16, y + 0.32, 16).drum(q, 0.19 + wide, 0.18 + wide, y + 0.32, 2.02, 16); if (here) o.drum(q, 0.235, 0.235, y + 0.32, 2.02, 16); o.in(SAND).drum(q, 0.24 + wide, 0.24 + wide, 1.98, 2.06, 16).in(CREAM).drum(q, 0.19 + wide, 0.33 + wide, 2.06, 2.24, 16).box(c, -0.35 - wide, 0.35 + wide, -0.33 - wide, 0.33 + wide, 2.22, 2.37);
      const f = FLOOR + 0.92; o.in(SAND).box(c, -0.21 - wide, 0.21 + wide, -0.19 - wide, 0.19 + wide, f - 0.02, f + 0.1).in(CREAM).drum(q, 0.14 + wide, 0.13 + wide, f + 0.1, 5.24, 14).drum(q, 0.14 + wide, 0.26 + wide, 5.24, 5.4, 14).box(c, -0.29 - wide, 0.29 + wide, -0.27 - wide, 0.27 + wide, 5.38, 5.52); if (!k) o.box(c, -0.36, 0.36, -0.36, 0.36, 2.3, 3.4).box(c, -0.32, 0.32, -0.32, 0.32, 5.5, 6.6); });
    // Floor of the gallery on its joists, a moulding along its edge, and the parapet
    o.in(SAND); strip(-deep[i], T + 0.12, 3.3, FLOOR); o.in(CREAM); strip(T, T + 0.22, 3.16, 3.34); strip(-0.12, 0.12, FLOOR, FLOOR + 0.8, false); o.in(SAND); strip(-0.2, 0.2, FLOOR + 0.8, FLOOR + 0.94);
    o.in(TIMBER); const beams = Math.round(L / 0.9); for (let k = 1; k < beams; k++) { const s = L * k / beams; o.bar(hi(P2(s, -deep[i] - 0.1), 3.22), hi(P2(s, -T), 3.22), 0.18).bar(hi(P2(s, -deep[i] - 0.05), roofY(-deep[i]) - 0.2), hi(P2(s, 0.55), roofY(0.55) - 0.2), 0.13); }
    // The roof: tiles above, boards below, a thick edge
    const lo = ringAt(0.65), A = hi(yard[i], TOP), B = hi(yard[j], TOP), C = hi(lo[j], EAVE), D = hi(lo[i], EAVE), down = (p: V3): V3 => [p[0], p[1] - 0.14, p[2]]; o.in(TILE); face([A, B, C, D], [0, 1, 0]); o.in('#a9824f'); face([down(A), down(B), down(C), down(D)], [0, -1, 0]); o.in(TIMBER).bar([C[0], C[1] - 0.05, C[2]], [D[0], D[1] - 0.05, D[2]], 0.2); o.in(RIDGE).bar(A, D, 0.2); o.in(CREAM).bar([A[0], A[1] + 0.02, A[2]], [B[0], B[1] + 0.02, B[2]], 0.24);
  });
  // Pointed roofs and flags on the towers
  for (const [t, y] of [[TOWERS.south, TOWERS.south.top], [TOWERS.north, TOWERS.north.top]] as const) { o.in('#b9502f'); cone([...t.c], t.r + 0.9, 0.1, y - 0.4, y + 9, 24); o.in('#6b4c33').bar([t.c[0], y + 8, t.c[1]], [t.c[0], y + 13, t.c[1]], 0.14); }
  { const t = TOWERS.west; o.in('#6b4c33').bar([t.c[0], t.tip - 1, t.c[1]], [t.c[0], t.tip + 5, t.c[1]], 0.16); }
  o.drum([...TOWERS.outer.c], 0.1, 0.1, 0, 0.1); stone.prism(ring([...TOWERS.outer.c], TOWERS.outer.r + 0.2, 32), -9, 15); o.in('#b9502f'); cone([...TOWERS.outer.c], TOWERS.outer.r + 1, 0.1, 14.6, 23, 24);
  // Tournament on the sports pitch: tents and a rail
  const f = new Frame(PITCH.c, PITCH.turn);
  [[-14, -10, '#c8432f'], [-7, -12, '#e8dcc0'], [2, -12, '#2f5d8a'], [11, -11, '#d9a733'], [16, 9, '#c8432f'], [-15, 10, '#2f5d8a']].forEach(([u, v, c]) => { const q = f.world(u as number, v as number), y = ground(...q); o.in(c as string).drum(q, 2, 2.1, y, y + 2.1, 12).in('#f1e6cd'); cone(q, 2.4, 0.06, y + 2.1, y + 4.6, 12); o.in('#6b4c33').bar([q[0], y + 4.5, q[1]], [q[0], y + 5.8, q[1]], 0.07); });
  { const [a, b] = [f.world(-9, 4), f.world(9, 4)]; o.in('#c8432f').bar([a[0], ground(...a) + 0.9, a[1]], [b[0], ground(...b) + 0.9, b[1]], 0.16); for (let i = 0; i <= 6; i++) { const q = f.world(-9 + 3 * i, 4), y = ground(...q); o.in('#f1e6cd').bar([q[0], y, q[1]], [q[0], y + 1, q[1]], 0.16); } }
  // West cellar: the great stove, and the door behind it
  { const s = SPOT.stove, g = new Frame([s[0], s[2]], CASTLE_TURN), y = CELLARS[0].y, GREEN = '#3f7a5c', DEEP = '#2d5c45', LIGHT = '#5a9a74';
    /** One storey of the stove: its body, and glazed tiles standing out from the three sides you can see. */
    const storey = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, rows: number, fire = false) => { o.in(DEEP).box(g, u0, u1, v0, v1, y0, y1); const n = Math.round((v1 - v0) / 0.4), m = Math.round((u1 - u0) / 0.4), h = (y1 - y0) / rows, tile = (a0: number, a1: number, b0: number, b1: number, r: number, k: number) => o.in((r + k) % 2 ? GREEN : LIGHT).box(g, a0, a1, b0, b1, y0 + r * h + 0.025, y0 + (r + 1) * h - 0.025);
      for (let r = 0; r < rows; r++) { for (let k = 0; k < n; k++) { const a = v0 + (v1 - v0) * k / n + 0.025, b = v0 + (v1 - v0) * (k + 1) / n - 0.025; if (fire && r < 2 && b > -0.88 && a < -0.02) continue; tile(u1 - 0.02, u1 + 0.05, a, b, r, k); } for (let k = 0; k < m; k++) { const a = u0 + (u1 - u0) * k / m + 0.025, b = u0 + (u1 - u0) * (k + 1) / m - 0.025; tile(a, b, v1 - 0.02, v1 + 0.05, r, k); tile(a, b, v0 - 0.05, v0 + 0.02, r, k); } } };
    const step = (out: number, y0: number, y1: number, c: string) => o.in(c).box(g, -0.9 - out, 0.5 + out, -1.4 - out, 0.5 + out, y0, y1);
    step(0.2, y - 0.5, y + 0.22, '#b9ad94'); step(0.1, y + 0.22, y + 0.34, DEEP); storey(-0.9, 0.5, -1.4, 0.5, y + 0.34, y + 1.62, 3, true); step(0.09, y + 1.62, y + 1.7, DEEP); step(0.15, y + 1.7, y + 1.8, GREEN); step(0.02, y + 1.8, y + 1.88, DEEP);
    storey(-0.72, 0.32, -1.22, 0.32, y + 1.88, y + 3.02, 3); step(-0.1, y + 3.02, y + 3.1, DEEP); step(0, y + 3.1, y + 3.22, GREEN); step(0.06, y + 3.22, y + 3.32, DEEP); for (let k = 0; k < 5; k++) o.in(LIGHT).box(g, 0.4, 0.54, -1.42 + k * 0.4, -1.12 + k * 0.4, y + 3.32, y + 3.52);
    // The mouth of the fire: a frame of brick with the glow inside it
    o.in('#a4553a').box(g, 0.44, 0.6, -0.88, -0.72, y + 0.34, y + 1.1).box(g, 0.44, 0.6, -0.18, -0.02, y + 0.34, y + 1.1).box(g, 0.44, 0.62, -0.92, 0.02, y + 1.08, y + 1.24).in('#b9ad94').box(g, 0.44, 0.72, -0.92, 0.02, y + 0.3, y + 0.42).in('#2a1a14').box(g, 0.48, 0.52, -0.73, -0.17, y + 0.42, y + 1.09).in('#ff9a3a').box(g, 0.5, 0.55, -0.66, -0.24, y + 0.43, y + 0.62).in('#ffd36a').box(g, 0.52, 0.565, -0.54, -0.36, y + 0.43, y + 0.78); }
  // The towers have real rooms and stairs inside: no roof or wall of the wings may cut through them
  const rooms = ROOMS.map(t => ({ p: ring([...t.c], t.r, 20), top: t.top }));
  return { stone: hollow(stone.geometry(), rooms), painted: hollow(o.painted(), rooms), pillars };
}
