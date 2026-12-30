import * as THREE from 'three';
import { TOWERS, SHED, PITCH, TRENCH, DIG, SOUTH_IN, PASSAGE, P, CELLARS, CASTLE_TURN, westLocal, type V2 } from './layout';
import { ground } from './terrain';
import { Tris, ring, at, hash } from './build';
import { Frame } from './solid';
import { southFrame } from './interiors';
import { museumSolids } from './museum';
import { SPOT, type V3 } from './story/quest';

export interface Stone { x: number; y: number; z: number; r: number; seed: number; flat: number; c: THREE.Color }
/** Triangles with a colour each, so many small things share one draw call. */
export class Paint extends Tris {
  private col: number[] = []; private now = new THREE.Color(); /** Boulders: blocky for bumping into, but shown as `boulders` makes them. */ readonly stones: Stone[] = [];
  in(color: string) { this.fill(); this.now.set(color); return this; }
  private fill() { while (this.col.length < this.pos.length) this.col.push(this.now.r, this.now.g, this.now.b); }
  box(f: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) {
    const p = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => f.world(u, v));
    this.loft(at(p, y0), at(p, y1)); return this.under(p, y0);
  }
  drum(c: V2, r0: number, r1: number, y0: number, y1: number, n = 10) { this.loft(at(ring(c, r0, n), y0), at(ring(c, r1, n), y1)); return this; }
  /** A flat face seen from below: eaves, a ceiling. (The caps of a loft all look up.) p: convex, either way round. */
  under(p: readonly V2[], y: number) {
    let area = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; area += a[0] * b[1] - b[0] * a[1]; }); const q = at(area > 0 ? p : [...p].reverse(), y);
    for (let i = 2; i < q.length; i++) this.tri(q[0], q[i - 1], q[i]); return this;
  }
  /** Straight bar between two points. */
  bar(a: number[], b: number[], w: number) {
    const A = new THREE.Vector3(...a as V3), B = new THREE.Vector3(...b as V3), d = B.clone().sub(A).normalize(), s = new THREE.Vector3(0, 1, 0).cross(d);
    if (s.lengthSq() < 0.01) s.set(1, 0, 0); s.normalize(); const t = d.clone().cross(s), c = (o: THREE.Vector3, i: number, j: number) => o.clone().addScaledVector(s, i * w / 2).addScaledVector(t, j * w / 2).toArray();
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    q.forEach(([i, j], k) => { const [m, n] = q[(k + 1) % 4]; this.quad(c(A, i, j), c(A, m, n), c(B, m, n), c(B, i, j)); });
    this.quad(c(A, -1, 1), c(A, 1, 1), c(A, 1, -1), c(A, -1, -1)); this.quad(c(B, -1, -1), c(B, 1, -1), c(B, 1, 1), c(B, -1, 1)); return this;
  }
  /** Lumpy boulder. */
  rock(x: number, y: number, z: number, r: number, seed: number, flat = 0.75) { this.stones.push({ x, y, z, r, seed, flat, c: this.now.clone() }); return this; }
  private lump({ x, y, z, r, seed, flat, c }: Stone) {
    this.fill(); this.now.copy(c);
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.getAttribute('position');
    const v = (i: number) => { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = r * (0.82 + 0.3 * hash(seed + Math.round(a * 7) + Math.round(b * 7) * 13 + Math.round(c * 7) * 29)); return [x + a * k, y + b * k * flat, z + c * k]; };
    for (let i = 0; i < p.count; i += 3) this.tri(v(i), v(i + 1), v(i + 2)); return this;
  }
  painted(stones = true) { if (stones) for (const s of this.stones) this.lump(s); this.fill(); const g = this.geometry(); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); return g; }
}

const WOOD = '#8a745a', DARK = '#5b4a3a', IRON = '#3b3a3a', STONE = '#a9a59a', BOULDER = '#77726d';
export const shedFrame = new Frame(SHED.c, SHED.turn);
export const shedY = ground(...SHED.c);

/** The old doorway at the back of the west cellar: jambs of cut stone and an arch round the dark. `v` runs along the wall. */
export const DOORWAY = { half: 0.55, spring: 1.3, rise: 0.55 };
export function cellarDoor<T extends Tris>(o: T): T {
  const a = SPOT.arch, f = new Frame([a[0], a[2]], CASTLE_TURN), y = CELLARS[0].y, { half, spring, rise } = DOORWAY;
  const block = (q: [number, number][], u0: number, u1: number) => { const at = (u: number, [v, h]: [number, number]): V3 => { const w = f.world(u, v); return [w[0], y + h, w[1]]; }, A = q.map(p => at(u0, p)), B = q.map(p => at(u1, p)), mid = [0, 1, 2].map(k => [...A, ...B].reduce((s, p) => s + p[k], 0) / 8); for (const s of [B, ...q.map((_, i) => [A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]])]) { const e = [0, 1, 2].map(k => s[1][k] - s[0][k]), g = [0, 1, 2].map(k => s[2][k] - s[0][k]), out = (e[1] * g[2] - e[2] * g[1]) * (s[0][0] - mid[0]) + (e[2] * g[0] - e[0] * g[2]) * (s[0][1] - mid[1]) + (e[0] * g[1] - e[1] * g[0]) * (s[0][2] - mid[2]); if (out > 0) o.quad(s[0], s[1], s[2], s[3]); else o.quad(s[3], s[2], s[1], s[0]); } };
  const n = 9, on = (k: number, r: number): [number, number] => { const t = Math.PI * k / n; return [-Math.cos(t) * (half + r), spring + Math.sin(t) * (rise + r)]; };
  // Mortar behind and between the stones, a finger's breadth back from their faces: one piece, so nothing shows through the joints
  for (const s of [-1, 1]) block([[s * (half + 0.006), -0.35], [s * (half + 0.235), -0.35], [s * (half + 0.235), spring + 0.02], [s * (half + 0.006), spring + 0.02]], -0.2, 0.235);
  for (let k = 0; k < n; k++) block([on(k, 0.006), on(k, 0.27), on(k + 1, 0.27), on(k + 1, 0.006)], -0.2, 0.245);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const w = k % 2 ? 0.24 : 0.36, h0 = -0.3 + k * 0.4, d = 0.26 + 0.03 * ((k + (s > 0 ? 1 : 0)) % 2); block([[s * half, h0], [s * (half + w), h0], [s * (half + w), h0 + 0.39], [s * half, h0 + 0.39]], -0.2, d); }
  for (let k = 0; k < n; k++) block([on(k + 0.015, 0), on(k + 0.015, k === 4 ? 0.36 : 0.28), on(k + 0.985, k === 4 ? 0.36 : 0.28), on(k + 0.985, 0)], -0.2, k === 4 ? 0.33 : 0.27 + 0.02 * (k % 2));
  return o;
}
/** The candle's ledge and the serpent's stone, in the rooms off the passage. */
export function caveStones<T extends Tris>(o: T): T {
  const block = (x: number, z: number, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) => { const q: V2[] = [[u0, v0], [u1, v0 + 0.04], [u1 - 0.03, v1], [u0 + 0.05, v1]]; o.prism(q.map(([u, v]): V2 => [x + u, z + v]), y0, y1); };
  { const k = SPOT.candle; block(k[0], k[2], -0.72, 0.7, -0.02, 0.9, k[1] - 0.27, k[1] - 0.1); for (const u of [-0.5, 0.34]) block(k[0], k[2], u, u + 0.2, 0.1, 0.9, k[1] - 0.55, k[1] - 0.26); }
  { const k = SPOT.serpent, y = PASSAGE.rooms[1].floor; block(k[0], k[2], -0.6, 0.6, -0.5, -0.05, y - 0.2, k[1] + 0.4); block(k[0], k[2], -0.78, 0.76, -0.62, 0.1, y - 0.2, y + 0.14); }
  return o;
}
/** Things you can bump into. all: with those that are drawn elsewhere. */
export function solidProps(all = true): Paint {
  const o = new Paint(), f = shedFrame, y = shedY, { a, b, h } = SHED, t = 0.14;
  // Caretaker's shed: door on the south side
  o.in(WOOD).box(f, -a, a, -b, -b + t, y - 0.5, y + h).box(f, -a, -a + t, -b, b, y - 0.5, y + h).box(f, a - t, a, -b, b, y - 0.5, y + h)
    .box(f, -a, -2, b - t, b, y - 0.5, y + h).box(f, -0.8, a, b - t, b, y - 0.5, y + h).box(f, -2, -0.8, b - t, b, y + 2, y + h);
  o.in('#6c6f70'); { const e = 0.35, p = (u: number, v: number, q: number) => f.p3(u, v, y + q); for (const s of [-1, 1]) { const A = p(-a - e, s * (b + e), h - 0.1), B = p(a + e, s * (b + e), h - 0.1), C = p(a + e, 0, h + 1.1), D = p(-a - e, 0, h + 1.1); o.quad(A, B, C, D); o.quad(D, C, B, A); } }
  o.in(DARK).box(f, 0.4, 3.6, -b + t, -b + 0.75, y + 0.7, y + 0.8).box(f, 0.5, 0.6, -b + t, -b + 0.7, y, y + 0.7).box(f, 3.4, 3.5, -b + t, -b + 0.7, y, y + 0.7);
  o.in('#7b5a45').box(f, -3.8, -3, -1.6, -0.6, y, y + 0.55); // paraffin crate
  if (all) museumSolids(o); // drawn by museum.ts
  if (all) cellarDoor(caveStones(o.in(STONE))); // drawn by scene.ts, as stone
  if (all) { const a = SPOT.arch, y = CELLARS[0].y; o.box(new Frame([a[0], a[2]], CASTLE_TURN), -0.2, 0.26, -DOORWAY.half, DOORWAY.half, y - 0.3, y + DOORWAY.spring + DOORWAY.rise); } // the dark in it: you go through with a key, not with your nose
  { const S = SOUTH_IN.room.floor, q = southFrame.world(0, 0); o.in(DARK).drum(q, 0.56, 0.56, S - 0.12, S + 0.05, 14); o.in(IRON).box(southFrame, -0.12, 0.12, -0.03, 0.03, S + 0.05, S + 0.08); } // prison hatch
  // Chest in the dog's room
  const c = SPOT.chest, cf = new Frame([c[0], c[2]], 0.6), cy = PASSAGE.rooms[2].floor;
  o.in(DARK).box(cf, -0.7, 0.7, -0.38, 0.38, cy, cy + 0.55); o.in(IRON);
  for (const u of [-0.62, -0.05, 0.52]) o.box(cf, u, u + 0.1, -0.4, 0.4, cy, cy + 0.57);
  // Goals on the pitch
  const g = new Frame(PITCH.c, PITCH.turn); o.in('#c9c5b8');
  for (const s of [-1, 1]) { const u = s * PITCH.a, q = (v: number, d: number) => { const [x, z] = g.world(u, v); return [x, ground(x, z) + d, z]; }; o.bar(q(-2.6, -0.2), q(-2.6, 2.2), 0.11).bar(q(2.6, -0.2), q(2.6, 2.2), 0.11).bar(q(-2.6, 2.2), q(2.6, 2.2), 0.11); }
  // Big fallen stones around the ruins, and the hill's old cave mouth
  o.in(STONE); for (const [x, z, r] of [[555, 640, 0.6], [520, 660, 0.45], [600, 545, 0.55], [585, 560, 0.4], [500, 470, 0.5], [525, 500, 0.6], [180, 820, 0.7], [205, 840, 0.5]]) { const p = P(x, z); o.rock(p[0], ground(...p) + r * 0.3, p[1], r, x); }
  const M = SPOT.mouth; o.in(BOULDER);
  for (let i = 0; i < 9; i++) { const k = i / 8 * Math.PI, side = Math.cos(k) * 1.5; o.rock(M[0] - 0.6 + 0.36 * side, M[1] + Math.sin(k) * 2 + 0.1, M[2] - 0.93 * side, 0.62, i * 5, 0.9); }
  for (let i = 0; i < 11; i++) { const k = (i - 0.5) / 9 * Math.PI, side = Math.cos(k) * 1.62; o.rock(M[0] + 0.24 + 0.385 * side, M[1] + Math.sin(k) * 1.95 + 0.05, M[2] + 0.1 - 0.923 * side, 0.56 + 0.08 * hash(i + 40), i * 7 + 60, 0.9); } // and more behind them, sunk into the bank
  if (all) { const w = SPOT.out, l = Math.hypot(w[0] - M[0], w[2] - M[2]), n = [(w[0] - M[0]) / l, (w[2] - M[2]) / l], at = (a: number, s: number): V2 => [M[0] + n[0] * a - n[1] * s, M[2] + n[1] * a + n[0] * s]; o.prism([at(-0.3, -1.4), at(0.52, -1.4), at(0.52, 1.4), at(-0.3, 1.4)], M[1] - 0.5, M[1] + 2.1); } // the bars and the dark behind them
  return o;
}

/** The dig and the scaffolding, there only in 1984. */
export function digProps(): Paint {
  const o = new Paint(), t = TRENCH, y = (x: number, z: number) => ground(x, z), post = (x: number, z: number, h: number, w = 0.05) => o.bar([x, y(x, z) - 0.2, z], [x, y(x, z) + h, z], w);
  const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]): V2 => [t.c[0] + i * (t.a + 0.7), t.c[1] + j * (t.b + 0.7)]);
  o.in('#c8b48a'); cs.forEach(c => post(c[0], c[1], 0.6)); o.in('#e6e2d4');
  // The string goes round it, but for a gap to go in by; between the posts it hangs clear of the bank
  { const e = t.c[0] + t.a + 0.7, [g0, g1] = DIG.gap.map((q): V2 => [e, t.c[1] + q]), line = (c: V2, d: V2) => o.bar([c[0], y(...c) + 0.5, c[1]], [d[0], y(...d) + 0.5, d[1]], 0.018); o.in('#c8b48a'); post(...g0, 0.6); post(...g1, 0.6); o.in('#e6e2d4'); line(cs[0], cs[1]); line(cs[1], g0); line(g1, cs[2]); line(cs[2], cs[3]); line(cs[3], cs[0]); }
  o.in('#7d6a52'); for (let i = 0; i < 26; i++) { const x = t.c[0] - 2.8 + 3 * hash(i), z = t.c[1] - 3.4 + 0.9 * hash(i + 40); o.rock(x, y(x, z) + 0.05, z, 0.25 + 0.3 * hash(i + 80), i, 0.7); }
  digging(o);
  // Scaffolding on the North Tower
  const n = TOWERS.north, pt = (a: number, r: number): V2 => [n.c[0] + Math.cos(a) * r, n.c[1] + Math.sin(a) * r];
  for (let i = 0; i <= 6; i++) { const a = 0.35 + i * 0.27; for (const r of [n.r + 0.7, n.r + 2]) { const p = pt(a, r); o.in('#9a8f7c').bar([p[0], y(...p) - 0.3, p[1]], [p[0], 14.6, p[1]], 0.12); }
    if (i < 6) for (const h of [2, 5, 8, 11, 14]) { const b = a + 0.27, q = [pt(a, n.r + 0.6), pt(b, n.r + 0.6), pt(b, n.r + 2.1), pt(a, n.r + 2.1)]; o.in(WOOD); o.loft(at(q, h - 0.06), at(q, h)); o.loft(at([...q].reverse(), h - 0.06), at([...q].reverse(), h - 0.06)); const A = pt(a, n.r + 2), B = pt(b, n.r + 2); o.in('#9a8f7c').bar([A[0], h + 1, A[1]], [B[0], h + 1, B[1]], 0.07); } }
  return o;
}
/** What the archaeologist works with and what she has laid bare. */
function digging(o: Paint) {
  const [cx, cz] = TRENCH.c, [low, high] = TRENCH.floors, h = high;
  // An old wall showing in the floor of the upper step, and more of it below
  for (let i = 0; i < 11; i++) o.in(i % 3 ? '#a59c8a' : '#8f897b').rock(cx - 2.35 + 0.16 * (hash(i + 5) - 0.5) + (i % 2) * 0.34, h - 0.085 + 0.03 * hash(i), cz + 0.35 + Math.floor(i / 2) * 0.27, 0.2 + 0.05 * hash(i + 3), i + 300, 0.62);
  for (let i = 0; i < 9; i++) o.in('#978f7f').rock(cx - 2.2 + (i % 2) * 0.36, low - 0.09 + 0.03 * hash(i + 60), cz - 0.4 - Math.floor(i / 2) * 0.3, 0.22, i + 330, 0.6);
  // A pot, half out of the ground, and two pieces of it
  { const c: V2 = [DIG.brush[0], DIG.brush[1] + 0.68], p = (r0: number, r1: number, y0: number, y1: number) => o.drum(c, r0, r1, h + y0, h + y1, 20); o.in('#8d5a3c'); p(0.15, 0.16, -0.05, 0.02); p(0.16, 0.135, 0.02, 0.07); p(0.135, 0.09, 0.07, 0.11); o.in('#7a4b31'); p(0.09, 0.085, 0.11, 0.15); p(0.085, 0.105, 0.15, 0.17); o.in('#3a2a20'); p(0.08, 0.08, 0.165, 0.1705); o.in('#8d5a3c').box(new Frame([c[0] + 0.28, c[1] - 0.08], 0.7), -0.05, 0.05, -0.035, 0.035, h, h + 0.014).box(new Frame([c[0] - 0.27, c[1] + 0.05], 2.1), -0.04, 0.04, -0.03, 0.03, h, h + 0.012); }
  // Labels on nails, and the red and white pole that shows the size of things
  for (const [x, z] of [[-1.9, 1.75], [1.25, 1.5], [-0.2, 1.7]]) { o.in('#6e6a64').bar([cx + x, h - 0.05, cz + z], [cx + x, h + 0.13, cz + z], 0.008); o.in('#efe9d6').box(new Frame([cx + x, cz + z - 0.01], 0.2), -0.045, 0.045, -0.004, 0.004, h + 0.07, h + 0.13); }
  for (let i = 0; i < 4; i++) o.in(i % 2 ? '#e9e6dc' : '#b8392c').bar([cx - 0.9 + i * 0.25, h + 0.022, cz + 0.42], [cx - 0.65 + i * 0.25, h + 0.022, cz + 0.42], 0.035);
  // The spade, stuck in the heap
  { const [x, z] = [DIG.heap.c[0] - 0.55, DIG.heap.c[1] + 0.25], y = ground(x, z); o.in(WOOD).bar([x, y + 0.18, z], [x - 0.16, y + 1.02, z + 0.1], 0.036).bar([x - 0.21, y + 1.02, z + 0.02], [x - 0.11, y + 1.02, z + 0.18], 0.034).in('#6d7172').box(new Frame([x + 0.02, z - 0.01], 0.6), -0.1, 0.1, -0.008, 0.012, y - 0.28, y + 0.22); }
  // The table for the finds: a board on two trestles
  const f = new Frame(DIG.table, 0), g = ground(...DIG.table), T = g + 0.8; o.in('#9a7f5a'); for (let i = 0; i < 4; i++) o.box(f, -0.75, 0.75, -0.34 + i * 0.172, -0.176 + i * 0.172, T - 0.03, T);
  o.in(DARK); for (const u of [-0.55, 0.55]) { for (const s of [-1, 1]) { const at = (v: number, q: number) => f.p3(u, s * v, q); o.bar(at(0.32, ground(...f.world(u, s * 0.32)) - 0.04), at(0.05, T - 0.04), 0.045); } o.bar(f.p3(u, -0.33, T - 0.055), f.p3(u, 0.33, T - 0.055), 0.05).bar(f.p3(u, -0.21, g + 0.32), f.p3(u, 0.21, g + 0.32), 0.03); }
  // On it: a tray of pieces in rows, a box with paper bags, a jar of pencils and brushes, a ball of string
  o.in('#6b5a44').box(f, -0.2, 0.38, -0.02, 0.32, T, T + 0.012); for (const [a, b, c, d] of [[-0.2, 0.38, -0.02, -0.005], [-0.2, 0.38, 0.305, 0.32], [-0.2, -0.185, -0.02, 0.32], [0.365, 0.38, -0.02, 0.32]]) o.box(f, a, b, c, d, T, T + 0.035);
  for (let i = 0; i < 14; i++) { const c = f.world(-0.13 + (i % 5) * 0.108, 0.05 + Math.floor(i / 5) * 0.1), a = 0.025 + 0.014 * hash(i + 2), n = 5, y = T + 0.013; const p = Array.from({ length: n }, (_, k): V2 => { const w = k / n * 6.283 + hash(i), q = a * (0.75 + 0.5 * hash(i * 7 + k)); return [c[0] + Math.cos(w) * q, c[1] + Math.sin(w) * q]; }); o.in(['#a5623f', '#8b5a43', '#c9b58f', '#5f6f5a', '#76706a'][i % 5]).prism(p, y, y + 0.009); }
  o.in('#8a6f4c').box(f, 0.45, 0.72, -0.05, 0.28, T, T + 0.15).in('#cbb48a'); for (let i = 0; i < 5; i++) o.box(f, 0.475 + i * 0.048, 0.49 + i * 0.048, -0.02, 0.25, T + 0.1, T + 0.19 + 0.02 * hash(i));
  { const c = f.world(-0.58, 0.18); o.in('#a9bdb8').drum(c, 0.04, 0.042, T, T + 0.1, 12); for (let i = 0; i < 5; i++) { const a = i * 1.3; o.in(['#d9a441', '#b8392c', '#3f5f8a', '#c8a878', '#2e2a28'][i]).bar([c[0] + 0.01 * Math.cos(a), T + 0.02, c[1] + 0.01 * Math.sin(a)], [c[0] + 0.045 * Math.cos(a), T + 0.18 + 0.02 * hash(i), c[1] + 0.045 * Math.sin(a)], 0.008); } }
  { const c = f.world(-0.4, 0.22); o.in('#d8cfb4').drum(c, 0.025, 0.045, T, T + 0.025, 12).drum(c, 0.045, 0.045, T + 0.025, T + 0.05, 12).drum(c, 0.045, 0.02, T + 0.05, T + 0.075, 12); }
  o.in(WOOD).box(f, -0.35, 0.2, -0.1, 0.25, g - 0.03, g + 0.28).in(DARK).box(f, -0.32, 0.17, -0.07, 0.22, g + 0.281, g + 0.285); // a crate under it
}
/** Things you can see but not touch. */
export function softProps(): Paint {
  const o = new Paint();
  // Prison: straw, a hatch ladder, and the hatch rim above
  const s = southFrame, S = SOUTH_IN; o.in('#a8965f'); for (let i = 0; i < 60; i++) { const a = 1.5 + 1.8 * hash(i), r = 0.9 + 0.9 * hash(i + 9), k = hash(i + 5) * 6; const q = s.world(Math.cos(a) * r, Math.sin(a) * r); o.bar([q[0], S.prison.floor + 0.03, q[1]], [q[0] + Math.cos(k) * 0.35, S.prison.floor + 0.06, q[1] + Math.sin(k) * 0.35], 0.02); }
  o.in(WOOD); for (const v of [-0.22, 0.22]) o.bar(s.p3(-0.2, v, S.prison.floor), s.p3(0.25, v, S.room.floor - 0.1), 0.06); for (let i = 1; i < 14; i++) { const k = i / 14, h = S.prison.floor + k * (S.room.floor - 0.1 - S.prison.floor); o.bar(s.p3(-0.2 + 0.45 * k, -0.22, h), s.p3(-0.2 + 0.45 * k, 0.22, h), 0.04); }
  // The passage: gold, old props, bones of a door
  const G = SPOT.gold; for (let i = 0; i < 46; i++) { const a = hash(i) * 6.3, r = 0.75 * Math.sqrt(hash(i + 60)); o.in(i % 4 ? '#d6a734' : '#f0cf62').drum([G[0] + Math.cos(a) * r, G[2] + Math.sin(a) * r], 0.035, 0.035, PASSAGE.rooms[2].floor, PASSAGE.rooms[2].floor + 0.02 + 0.09 * (1 - r) * hash(i + 11), 8); }
  // Where the passage was closed, at the castle and at the hill: fallen stones against the end
  for (const [e, f, seed] of [[0, 1, 700], [6, 5, 800]]) { const a = PASSAGE.path[e], b = PASSAGE.path[f], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; o.in(BOULDER); for (let i = 0; i < 34; i++) { const h = i / 34, s = -0.75 + (1.25 - 1.1 * h) * hash(i + seed), v = (hash(i + seed + 50) - 0.5) * 1.7 * (1 - 0.35 * h), r = 0.34 - 0.14 * h + 0.08 * hash(i + seed + 90); o.rock(a[0] + u[0] * s - u[1] * v, a[2] + 0.1 + h * 1.75, a[1] + u[1] * s + u[0] * v, r, i + seed, 0.8); } }
  // Pit props: two legs leaning in under a cap, wedged to the roof. They keep clear of the openings into the side rooms.
  for (const [i, p] of PASSAGE.path.slice(1, 6).entries()) for (const t of [0.17, 0.83]) {
    const q = PASSAGE.path[i + 2], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d], at = (e: number, y: number, s = 0) => [p[0] + (q[0] - p[0]) * (t + s / d) + n[0] * e, p[2] + (q[2] - p[2]) * t + y, p[1] + (q[1] - p[1]) * (t + s / d) + n[1] * e];
    o.in(DARK); for (const e of [-1, 1]) o.bar(at(0.86 * e, -0.25), at(0.5 * e, 1.9), 0.15); o.bar(at(-0.74, 1.955), at(0.74, 1.955), 0.16); o.in(WOOD); for (const e of [-0.36, 0.05, 0.4]) o.bar(at(e, 2.07, -0.2), at(e + 0.03, 2.07, 0.2), 0.09).bar(at(e, 2.0), at(e, 2.4), 0.08);
  }
  // Stones that fell in the courtyard cloister
  o.in(STONE); for (let i = 0; i < 90; i++) { const a = westLocal(9 + 34 * hash(i + 500), -18 + 34 * hash(i + 700)); o.rock(a[0], ground(...a) + 0.02, a[1], 0.08 + 0.16 * hash(i + 900), i + 31); }
  return o;
}
