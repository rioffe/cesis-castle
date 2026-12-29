import * as THREE from 'three';
import { TOWERS, SHED, PITCH, TRENCH, SOUTH_IN, MUSEUM, PASSAGE, P, westLocal, type V2 } from './layout';
import { ground } from './terrain';
import { Tris, ring, at, hash } from './build';
import { Frame } from './solid';
import { southFrame, museumFrame } from './interiors';
import { SPOT, type V3 } from './story/quest';

export interface Stone { x: number; y: number; z: number; r: number; seed: number; flat: number; c: THREE.Color }
/** Triangles with a colour each, so many small things share one draw call. */
export class Paint extends Tris {
  private col: number[] = []; private now = new THREE.Color(); /** Boulders: blocky for bumping into, but shown as `boulders` makes them. */ readonly stones: Stone[] = [];
  in(color: string) { this.fill(); this.now.set(color); return this; }
  private fill() { while (this.col.length < this.pos.length) this.col.push(this.now.r, this.now.g, this.now.b); }
  box(f: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) {
    const p = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => f.world(u, v));
    this.loft(at(p, y0), at(p, y1)); this.loft(at([...p].reverse(), y0), at([...p].reverse(), y0)); return this;
  }
  drum(c: V2, r0: number, r1: number, y0: number, y1: number, n = 10) { this.loft(at(ring(c, r0, n), y0), at(ring(c, r1, n), y1)); return this; }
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

const WOOD = '#8a745a', DARK = '#5b4a3a', IRON = '#3b3a3a', GLASS = '#b9cfcc', STONE = '#a9a59a', BOULDER = '#77726d';
export const shedFrame = new Frame(SHED.c, SHED.turn);
export const shedY = ground(...SHED.c);

/** Things you can bump into. */
export function solidProps(): Paint {
  const o = new Paint(), f = shedFrame, y = shedY, { a, b, h } = SHED, t = 0.14;
  // Caretaker's shed: door on the south side
  o.in(WOOD).box(f, -a, a, -b, -b + t, y - 0.5, y + h).box(f, -a, -a + t, -b, b, y - 0.5, y + h).box(f, a - t, a, -b, b, y - 0.5, y + h)
    .box(f, -a, -2, b - t, b, y - 0.5, y + h).box(f, -0.8, a, b - t, b, y - 0.5, y + h).box(f, -2, -0.8, b - t, b, y + 2, y + h);
  o.in('#6c6f70'); { const e = 0.35, p = (u: number, v: number, q: number) => f.p3(u, v, y + q); for (const s of [-1, 1]) { const A = p(-a - e, s * (b + e), h - 0.1), B = p(a + e, s * (b + e), h - 0.1), C = p(a + e, 0, h + 1.1), D = p(-a - e, 0, h + 1.1); o.quad(A, B, C, D); o.quad(D, C, B, A); } }
  o.in(DARK).box(f, 0.4, 3.6, -b + t, -b + 0.75, y + 0.7, y + 0.8).box(f, 0.5, 0.6, -b + t, -b + 0.7, y, y + 0.7).box(f, 3.4, 3.5, -b + t, -b + 0.7, y, y + 0.7);
  o.in('#7b5a45').box(f, -3.8, -3, -1.6, -0.6, y, y + 0.55); // paraffin crate
  // Museum: Soviet-era cases, a front desk, benches
  const m = museumFrame, F = MUSEUM.floor;
  for (const [u0, u1, v0, v1] of [[-10.4, -7.2, -2.2, -1.3], [-10.4, -7.2, 1.4, 2.3], [6.6, 9.4, 0.6, 1.4], [6.6, 9.4, -2.2, -1.4]]) {
    o.in(DARK).box(m, u0, u1, v0, v1, F, F + 0.85); o.in(GLASS).box(m, u0 + 0.04, u1 - 0.04, v0 + 0.04, v1 - 0.04, F + 0.85, F + 1.2);
  }
  o.in(WOOD).box(m, -1.2, 1.2, -0.4, 0.4, F, F + 1).box(m, -2.8, -2.2, 0.6, 2.8, F, F + 0.45).box(m, -12.7, -11.9, 5.9, 6.7, F, F + 2.2);
  const T = MUSEUM.tower, S = T.study; // the count's study
  o.in(DARK).box(m, T.u - 2.5, T.u - 1.3, T.v - 1.85, T.v - 1.15, S, S + 0.82).box(m, T.u - 0.6, T.u + 0.5, T.v + 2.3, T.v + 2.8, S, S + 2);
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
  return o;
}

/** The dig and the scaffolding, there only in 1984. */
export function digProps(): Paint {
  const o = new Paint(), t = TRENCH, y = (x: number, z: number) => ground(x, z), post = (x: number, z: number, h: number, w = 0.05) => o.bar([x, y(x, z) - 0.2, z], [x, y(x, z) + h, z], w);
  const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]): V2 => [t.c[0] + i * (t.a + 0.7), t.c[1] + j * (t.b + 0.7)]);
  o.in('#c8b48a'); cs.forEach(c => post(c[0], c[1], 0.6)); o.in('#e6e2d4');
  cs.forEach((c, i) => { const d = cs[(i + 1) % 4]; o.bar([c[0], y(...c) + 0.5, c[1]], [d[0], y(...d) + 0.5, d[1]], 0.018); });
  o.in('#7d6a52'); for (let i = 0; i < 26; i++) { const x = t.c[0] - 2.8 + 3 * hash(i), z = t.c[1] - 3.4 + 0.9 * hash(i + 40); o.rock(x, y(x, z) + 0.05, z, 0.25 + 0.3 * hash(i + 80), i, 0.7); }
  { const c: V2 = [t.c[0] + 5.6, t.c[1] - 0.6]; o.in('#8f9698').drum(c, 0.14, 0.18, y(...c), y(...c) + 0.32, 12); o.in(WOOD).bar([c[0] + 0.5, y(...c) + 0.03, c[1]], [c[0] + 1.6, y(...c) + 0.06, c[1] + 0.4], 0.04); } // bucket and spade
  // Scaffolding on the North Tower
  const n = TOWERS.north, pt = (a: number, r: number): V2 => [n.c[0] + Math.cos(a) * r, n.c[1] + Math.sin(a) * r];
  for (let i = 0; i <= 6; i++) { const a = 0.35 + i * 0.27; for (const r of [n.r + 0.7, n.r + 2]) { const p = pt(a, r); o.in('#9a8f7c').bar([p[0], y(...p) - 0.3, p[1]], [p[0], 14.6, p[1]], 0.12); }
    if (i < 6) for (const h of [2, 5, 8, 11, 14]) { const b = a + 0.27, q = [pt(a, n.r + 0.6), pt(b, n.r + 0.6), pt(b, n.r + 2.1), pt(a, n.r + 2.1)]; o.in(WOOD); o.loft(at(q, h - 0.06), at(q, h)); o.loft(at([...q].reverse(), h - 0.06), at([...q].reverse(), h - 0.06)); const A = pt(a, n.r + 2), B = pt(b, n.r + 2); o.in('#9a8f7c').bar([A[0], h + 1, A[1]], [B[0], h + 1, B[1]], 0.07); } }
  return o;
}
/** Things you can see but not touch. */
export function softProps(): Paint {
  const o = new Paint();
  // Prison: straw, a hatch ladder, and the hatch rim above
  const s = southFrame, S = SOUTH_IN; o.in('#a8965f'); for (let i = 0; i < 60; i++) { const a = 1.5 + 1.8 * hash(i), r = 0.9 + 0.9 * hash(i + 9), k = hash(i + 5) * 6; const q = s.world(Math.cos(a) * r, Math.sin(a) * r); o.bar([q[0], S.prison.floor + 0.03, q[1]], [q[0] + Math.cos(k) * 0.35, S.prison.floor + 0.06, q[1] + Math.sin(k) * 0.35], 0.02); }
  o.in(WOOD); for (const v of [-0.22, 0.22]) o.bar(s.p3(-0.2, v, S.prison.floor), s.p3(0.25, v, S.room.floor - 0.1), 0.06); for (let i = 1; i < 14; i++) { const k = i / 14, h = S.prison.floor + k * (S.room.floor - 0.1 - S.prison.floor); o.bar(s.p3(-0.2 + 0.45 * k, -0.22, h), s.p3(-0.2 + 0.45 * k, 0.22, h), 0.04); }
  // Museum odds and ends inside the cases
  const m = museumFrame, F = MUSEUM.floor + 0.86; for (let i = 0; i < 26; i++) { const row = [[-10.1, -1.75], [-10.1, 1.85], [6.9, -1.8]][i % 3], u = row[0] + 0.33 * Math.floor(i / 3), q = m.world(u, row[1] + 0.15 * (hash(i) - 0.5)); if (u < 9.2) o.in(['#7a5b48', '#5c6d62', '#8b8f8f', '#a98d5a'][i % 4]).drum(q, 0.05 + 0.05 * hash(i + 3), 0.03, F, F + 0.06 + 0.12 * hash(i + 7), 7); }
  { const q = m.p3(7.05, 1, F + 0.02), r = m.p3(7.33, 1, F + 0.02); o.in('#3f6b52').box(m, 6.9, 7.5, 0.8, 1.2, F - 0.01, F + 0.01); o.in('#dfe3e4').bar(q, r, 0.018).drum([r[0], r[2]], 0.04, 0.03, F + 0.01, F + 0.03, 8); }
  for (const [u0, u1] of [MUSEUM.a, MUSEUM.hall, MUSEUM.b]) { // worn lino, skirting, and pictures nobody looks at
    const f0 = MUSEUM.floor, [v0, v1] = [MUSEUM.v0, MUSEUM.v1]; for (let u = u0; u < u1 - 0.1; u += 1) for (let v = v0; v < v1 - 0.1; v += 1) o.in((Math.round(u - u0) + Math.round(v - v0)) % 2 ? '#8a5f45' : '#9a7355').box(m, u, Math.min(u + 1, u1), v, Math.min(v + 1, v1), f0 - 0.02, f0 + 0.008);
    o.in('#6f7f74'); for (const [a, b] of [[u0, u0 + 0.02], [u1 - 0.02, u1]]) for (const [c, d] of [[-7.7, -5.3], [-3.9, 3.3], [4.7, 6.8]]) if (!(u0 === MUSEUM.b[0] && a > 5)) o.box(m, a, b, c, d, f0, f0 + 1.15);
    o.in('#3f3a34').box(m, (u0 + u1) / 2 - 0.6, (u0 + u1) / 2 + 0.6, -0.12, 0.12, 3.6, 3.7).in('#fff6da').box(m, (u0 + u1) / 2 - 0.55, (u0 + u1) / 2 + 0.55, -0.09, 0.09, 3.56, 3.61);
  }
  for (const [u, v, c] of [[-3.42, -2, '#8a9a7a'], [-3.42, 1.5, '#a98d5a'], [3.42, -1.5, '#7d92a6'], [3.42, 1.8, '#a86a4e']] as const) { const s = u < 0 ? -1 : 1; o.in('#5b4a3a').box(m, u - 0.03, u + 0.03, v - 0.5, v + 0.5, 1.4, 2.15).in(c).box(m, s < 0 ? u - 0.04 : u, s < 0 ? u : u + 0.04, v - 0.44, v + 0.44, 1.46, 2.09); }
  o.in('#cabf9d').box(m, -12.76, -12.7, -1.15, 0.15, 1.1, 2.9); // portrait frame
  { const T = MUSEUM.tower, S2 = T.study + 0.82; o.in('#6b4c33').box(m, T.u - 2.45, T.u - 1.35, T.v - 1.8, T.v - 1.5, S2, S2 + 0.3); o.in('#c9a14a').box(m, T.u - 2, T.u - 1.8, T.v - 1.5, T.v - 1.48, S2 + 0.1, S2 + 0.2); }
  // The passage: gold, old props, bones of a door
  const G = SPOT.gold; for (let i = 0; i < 46; i++) { const a = hash(i) * 6.3, r = 0.75 * Math.sqrt(hash(i + 60)); o.in(i % 4 ? '#d6a734' : '#f0cf62').drum([G[0] + Math.cos(a) * r, G[2] + Math.sin(a) * r], 0.035, 0.035, PASSAGE.rooms[2].floor, PASSAGE.rooms[2].floor + 0.02 + 0.09 * (1 - r) * hash(i + 11), 8); }
  { const k = SPOT.serpent; o.in(STONE).box(new Frame([k[0], k[2]], 0), -0.6, 0.6, -0.5, -0.05, PASSAGE.rooms[1].floor - 0.2, k[1] + 0.4); }
  { const k = SPOT.candle; o.in(STONE).box(new Frame([k[0], k[2]], 0), -0.7, 0.7, 0, 0.9, k[1] - 0.25, k[1] - 0.1); }
  for (const [i, p] of PASSAGE.path.slice(1, 6).entries()) { if (i === 2) continue; // the way to the dog's room opens here
    const q = PASSAGE.path[i + 2], d = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / d, nz = (q[0] - p[0]) / d, x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, h = (p[2] + q[2]) / 2; o.in(DARK); for (const e of [-0.78, 0.78]) o.bar([x + nx * e, h - 0.3, z + nz * e], [x + nx * e, h + 1.95, z + nz * e], 0.14); o.bar([x + nx * 0.95, h + 1.95, z + nz * 0.95], [x - nx * 0.95, h + 1.95, z - nz * 0.95], 0.15); }
  // Stones that fell in the courtyard cloister
  o.in(STONE); for (let i = 0; i < 90; i++) { const a = westLocal(9 + 34 * hash(i + 500), -18 + 34 * hash(i + 700)); o.rock(a[0], ground(...a) + 0.02, a[1], 0.08 + 0.16 * hash(i + 900), i + 31); }
  return o;
}
