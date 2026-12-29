import type { Manifold, Vec3 } from 'manifold-3d';
import * as THREE from 'three';
import { TOWERS, WEST_IN as T, CASTLE_TURN, westLocal } from './layout';
import { Tris } from './build';
import { kernel, stairProfile, spiral, Frame, TAU, type Stair } from './solid';

export interface TowerParts {
  stone: THREE.BufferGeometry; vault: THREE.BufferGeometry; ribs: THREE.BufferGeometry;
  treads: THREE.BufferGeometry; wood: THREE.BufferGeometry;
  /** Unseen smooth ramps over the steps. */
  ramps: THREE.BufferGeometry;
}
export const MAIN = stairProfile([T.cellar.floor, T.ground.floor, T.master.floor, T.third.floor, T.attic.floor]);
export const SMALL = stairProfile([T.ground.floor, T.master.floor]);

/** Height of the star vault above (u, v), before ribs. */
const vaultY = (u: number, v: number) => {
  const m = T.master, f = (t: number) => Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(t)) ** 2));
  return m.spring + (m.top - 0.15 - m.spring) * Math.max(f(u / m.a), f(v / m.b));
};

export async function buildWestTower(wasmUrl?: string): Promise<TowerParts> {
  const { Manifold: M } = await kernel(wasmUrl), W = TOWERS.west;
  // Manifold works in (u, -v, height) so that it stays right-handed.
  const hull = (p: number[][]): Manifold => M.hull(p.map(([u, v, y]): Vec3 => [u, -v, y]));
  const box = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) => hull([u0, u1].flatMap(u => [v0, v1].flatMap(v => [[u, v, y0], [u, v, y1]])));
  const cyl = (u: number, v: number, r: number, y0: number, y1: number, n = 40) => M.cylinder(y1 - y0, r, r, n).translate([u, -v, y0]);
  /** Round-headed tunnel along a direction, from distance r0 to r1, able to widen. */
  const arch = (o: readonly [number, number], dir: number, off: number, r0: number, r1: number, w0: number, w1: number, y0: number, y1: number, sill1 = y0, head1 = y1) => {
    const du = Math.cos(dir), dv = Math.sin(dir), su = Math.abs(dv) > 0.5 ? 1 : 0, sv = 1 - su, pts: number[][] = [];
    for (const [r, w, lo, hi] of [[r0, w0, y0, y1], [r1, w1, sill1, head1]]) {
      const put = (s: number, y: number) => pts.push([o[0] + du * r + su * (off + s), o[1] + dv * r + sv * (off + s), y]);
      put(-w / 2, lo); put(w / 2, lo);
      for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; put(Math.cos(a) * w / 2, hi - w / 2 + Math.sin(a) * w / 2); }
    }
    return hull(pts);
  };

  // ---- The solid tower
  const toLocal = ([x, z]: readonly number[]) => { const c = Math.cos(CASTLE_TURN), s = Math.sin(CASTLE_TURN), dx = x - W.c[0], dz = z - W.c[1]; return [dx * c + dz * s, -dx * s + dz * c]; };
  const base = W.base.map(toLocal), circle = Array.from({ length: 56 }, (_, i) => [Math.cos(i / 56 * TAU) * W.r, Math.sin(i / 56 * TAU) * W.r]);
  const lift = (p: number[][], y: number) => p.map(q => [q[0], q[1], y]);
  const body = M.union([hull([...lift(base, -8), ...lift(base, W.squareTop)]), hull([...lift(base, W.squareTop), ...lift(circle, W.roundFrom)]), hull([...lift(circle, W.roundFrom - 0.01), ...lift(circle, W.eaves)])]);

  // ---- What is hollowed out
  const cut: Manifold[] = [], keep: Manifold[] = [];
  for (const r of [T.cellar, T.ground, T.master, T.third]) cut.push(box(-r.a, r.a, -r.b, r.b, r.floor, r.top));
  cut.push(cyl(0, 0, T.attic.r, T.attic.floor, W.eaves + 1, 56));
  const door = (s: Stair, room: { a: number; b: number }, y: number) => {
    const main = Math.abs(Math.cos(s.face)) > 0.5, gap = main ? s.u - room.a : -s.v - room.b;
    cut.push(arch([s.u, s.v], s.face, 0, s.r * 0.6, gap + 0.3, 0.95, 0.95, y, y + 2.05));
  };
  const shaft = (s: Stair, y0: number, y1: number) => { cut.push(cyl(s.u, s.v, s.r, y0, y1)); keep.push(cyl(s.u, s.v, 0.12, y0 - 0.1, y1, 12)); };
  shaft(T.mainStair, T.cellar.floor, W.eaves + 1); shaft(T.smallStair, T.ground.floor, T.master.floor + 2.4);
  for (const r of [T.cellar, T.ground, T.master, T.third]) door(T.mainStair, r, r.floor);
  for (const r of [T.ground, T.master]) door(T.smallStair, r, r.floor);
  const e = T.entrance; cut.push(arch([0, 0], 0, e.v, T.ground.a - 0.2, 14, e.w, e.w, T.ground.floor, T.ground.floor + e.h));

  const ramps = new Tris(), P3 = (u: number, v: number, y: number) => { const [x, z] = westLocal(u, v); return [x, y, z]; };
  const rampQuad = (a: number[], b: number[], c: number[], d: number[]) => ramps.quad(P3(a[0], a[1], a[2]), P3(b[0], b[1], b[2]), P3(c[0], c[1], c[2]), P3(d[0], d[1], d[2]));
  for (const w of T.windows) {
    const ns = Math.abs(Math.sin(w.dir)) > 0.5, floor = w.id.startsWith('master') ? T.master : w.id.startsWith('third') ? T.third : T.ground, wall = ns ? floor.b : floor.a;
    const at = (r: number, s: number, y: number) => ns ? [w.off + s, Math.sin(w.dir) * r, y] : [Math.cos(w.dir) * r, w.off + s, y];
    const block = (r0: number, r1: number, s0: number, s1: number, y0: number, y1: number) => hull([r0, r1].flatMap(r => [s0, s1].flatMap(s => [at(r, s, y0), at(r, s, y1)])));
    if (w.seat) {
      // A deep recess, four steps up from the room, with a seat along each side.
      const wide = w.w + 0.9, up = floor.floor + 0.8, r1 = wall + 2.5;
      cut.push(arch([0, 0], w.dir, w.off, wall - 0.1, r1, wide, wide, floor.floor, w.head + 0.3), arch([0, 0], w.dir, w.off, r1 - 0.1, 14, w.w, w.w, w.sill, w.head));
      for (let i = 0; i < 4; i++) keep.push(block(wall + i * 0.24, r1, -wide / 2, wide / 2, floor.floor - 0.05, floor.floor + 0.2 * (i + 1)));
      if (w.w > 1) for (const s of [-1, 1]) keep.push(block(wall + 1.05, r1, s * (wide / 2 - 0.42), s * wide / 2, up - 0.05, up + 0.42));
      rampQuad(at(wall - 0.27, -wide / 2, floor.floor), at(wall - 0.27, wide / 2, floor.floor), at(wall + 0.69, wide / 2, up), at(wall + 0.69, -wide / 2, up));
    } else cut.push(arch([0, 0], w.dir, w.off, wall - 0.1, 14, w.w + 0.7, w.w * 0.8, w.sill, w.head));
  }
  // Latrine in the wall thickness, at the north end of the west wall
  cut.push(arch([0, 0], Math.PI, -3.2, T.master.a - 0.1, T.master.a + 0.8, 0.8, 0.8, T.master.floor, T.master.floor + 1.9), box(-T.master.a - 2, -T.master.a - 0.7, -3.75, -2.65, T.master.floor, T.master.floor + 2.3));
  // Slits lighting the stair, and small openings under the attic eaves
  for (const y of [7.2, 9.6, 12, 16.8]) cut.push(arch([T.mainStair.u, T.mainStair.v], 0, 0, T.mainStair.r * 0.6, 6, 0.5, 0.2, y, y + 0.9));
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + 0.35, c = Math.cos(a), s = Math.sin(a);
    cut.push(hull([7, 9].flatMap(r => [-0.45, 0.45].flatMap(k => [[c * r - s * k, s * r + c * k, 20], [c * r - s * k, s * r + c * k, W.eaves + 1]]))));
  }
  { // Listening channel
    const { from, to, r } = T.channel;
    cut.push(hull([from, to].flatMap(p => [[-r, -r], [r, -r], [r, r], [-r, r]].flatMap(([a, b]) => [[p[0] + a, p[1], p[2] + b], [p[0], p[1] + a, p[2] + b]]))));
  }
  // Fireplace in the south-west corner: a hood on two cheeks, with an open hearth
  const m = T.master, fire = hull([[-m.a, m.b, 0], [-m.a + 1.9, m.b, 0], [-m.a, m.b - 1.9, 0]].flatMap(([u, v]) => [[u, v, m.floor + 1.35], [u, v, m.floor + 1.75]]).concat([[-m.a, m.b, m.floor + 4.4], [-m.a + 0.7, m.b, m.floor + 4.4], [-m.a, m.b - 0.7, m.floor + 4.4]]));
  keep.push(fire, box(-m.a, -m.a + 0.3, m.b - 1.9, m.b - 1.55, m.floor - 0.05, m.floor + 1.4), box(-m.a + 1.55, -m.a + 1.9, m.b - 0.3, m.b, m.floor - 0.05, m.floor + 1.4));
  // Low wall round the stairhead in the attic, open where you step off
  const ms = T.mainStair;
  keep.push(cyl(ms.u, ms.v, ms.r + 0.22, T.attic.floor - 0.05, T.attic.floor + 0.8).subtract(cyl(ms.u, ms.v, ms.r, T.attic.floor - 1, T.attic.floor + 2)).subtract(arch([ms.u, ms.v], ms.face, 0, 0.2, 2, 1, 1, T.attic.floor - 1, T.attic.floor + 3)));

  const solid = body.subtract(M.union(cut)).add(M.union(keep));
  if (solid.status() !== 'NoError' || solid.isEmpty()) throw new Error(`West Tower did not build: ${solid.status()}`);
  const mesh = solid.getMesh(), stone = new Tris();
  const vert = (i: number) => { const o = i * mesh.numProp, q = mesh.vertProperties; return P3(q[o], -q[o + 1], q[o + 2]); };
  for (let i = 0; i < mesh.triVerts.length; i += 3) stone.tri(vert(mesh.triVerts[i]), vert(mesh.triVerts[i + 1]), vert(mesh.triVerts[i + 2]));

  // ---- Steps: wedges to look at, one smooth ramp to walk on
  const treads = new Tris();
  const f = new Frame(W.c, CASTLE_TURN);
  spiral(treads, ramps, f, T.mainStair, MAIN); spiral(treads, ramps, f, T.smallStair, SMALL);

  // ---- Star vault: brick ribs under a plastered shell
  const vault = new Tris(), ribs = new Tris(), G = 36;
  const vp = (i: number, j: number) => { const u = -m.a + 2 * m.a * i / G, v = -m.b + 2 * m.b * j / G; return P3(u, v, vaultY(u, v)); };
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { // seen from below; split each square along the vault's own creases
    const a = vp(i, j), b = vp(i + 1, j), c = vp(i + 1, j + 1), d = vp(i, j + 1);
    if ((i < G / 2) === (j < G / 2)) vault.quad(a, b, c, d); else vault.quad(b, c, d, a);
  }
  const rib = (a: number[], b: number[], w = 0.13) => {
    const n = Math.max(3, Math.ceil(Math.hypot((b[0] - a[0]) * m.a, (b[1] - a[1]) * m.b) / 0.3)), L = Math.hypot((b[0] - a[0]) * m.a, (b[1] - a[1]) * m.b);
    const nx = -(b[1] - a[1]) * m.b / L * w / 2, nz = (b[0] - a[0]) * m.a / L * w / 2;
    const q = (k: number) => { const t = k / n, u = (a[0] + (b[0] - a[0]) * t) * m.a, v = (a[1] + (b[1] - a[1]) * t) * m.b, y = vaultY(u, v); return [P3(u + nx, v + nz, y + 0.05), P3(u - nx, v - nz, y + 0.05), P3(u - nx * 0.4, v - nz * 0.4, y - 0.16), P3(u + nx * 0.4, v + nz * 0.4, y - 0.16)]; };
    for (let k = 0; k < n; k++) { const s = q(k), e = q(k + 1); for (const [i, j] of [[1, 2], [2, 3], [3, 0]]) { ribs.quad(s[i], s[j], e[j], e[i]); } }
  };
  const boss = (u: number, v: number, r: number) => { const y = vaultY(u * m.a, v * m.b), f = (h: number, k: number) => Array.from({ length: 8 }, (_, i) => P3(u * m.a + Math.cos(i / 8 * TAU) * k, v * m.b + Math.sin(i / 8 * TAU) * k, h)); ribs.loft(f(y - 0.24, r * 0.7), f(y, r), true); ribs.loft(f(y - 0.24, r * 0.7).reverse(), f(y - 0.241, 0.01).reverse(), true); };
  for (let q = 0; q < 4; q++) { // the same quarter, turned four times
    const R = ([u, v]: number[]) => [[u, v], [-v, u], [-u, -v], [v, -u]][q], line = (a: number[], b: number[]) => rib(R(a), R(b));
    const c = [0.98, 0.98], k = [0.5, 0], k2 = [0, 0.5], d = [0.5, 0.5], z = [0.24, 0], z2 = [0, 0.24], zd = [0.3, 0.3];
    line(c, d); line(d, [0, 0]); line(c, k); line(c, k2); line(k, [0, 0]); line(k, d); line(d, k2);
    line(z, zd); line(zd, z2); line([0.8, 0.8], [0.86, 0.66]); line([0.8, 0.8], [0.66, 0.86]);
    for (const [p, r] of [[k, 0.17], [d, 0.17], [zd, 0.11]] as const) { const [u, v] = R([...p]); boss(u, v, r); }
    if (q !== 1) { // corbels in three corners; the fireplace fills the fourth
      const [su, sv] = R([1, 1]).map(Math.sign), f = (h: number, s: number) => [[0, 0], [s, 0], [s * 0.7, s * 0.7], [0, s]].map(([a, b]) => P3(su * (m.a - a), sv * (m.b - b), h));
      ribs.loft(f(m.spring - 0.75, 0.08), f(m.spring - 0.1, 0.42)); ribs.loft(f(m.spring - 0.1, 0.48), f(m.spring + 0.06, 0.48));
    }
  }
  boss(0, 0, 0.3);

  // ---- Attic timbers and the third floor's ceiling beams
  const wood = new Tris();
  const beam = (a: number[], b: number[], w: number) => {
    const A = new THREE.Vector3(...P3(a[0], a[1], a[2])), B = new THREE.Vector3(...P3(b[0], b[1], b[2])), dir = B.clone().sub(A).normalize();
    const s = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(w / 2), t = new THREE.Vector3().crossVectors(s, dir).setLength(w / 2);
    const f = (p: THREE.Vector3) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => p.clone().addScaledVector(s, i).addScaledVector(t, j).toArray()), lo = f(A), hi = f(B);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; wood.quad(lo[i], hi[i], hi[j], lo[j]); }
    wood.quad(lo[0], lo[1], lo[2], lo[3]); wood.quad(hi[3], hi[2], hi[1], hi[0]);
  };
  beam([0, 0, T.attic.floor], [0, 0, W.tip - 0.4], 0.34);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; beam([Math.cos(a) * 8, Math.sin(a) * 8, W.eaves + 0.1], [Math.cos(a) * 0.2, Math.sin(a) * 0.2, W.tip - 0.6], 0.18); }
  for (const a of [0.2, 0.2 + Math.PI / 2]) beam([Math.cos(a) * 5.6, Math.sin(a) * 5.6, W.eaves + 2], [-Math.cos(a) * 5.6, -Math.sin(a) * 5.6, W.eaves + 2], 0.26);
  for (let i = 0; i < 6; i++) { const u = -3.4 + i * 1.36; beam([u, -T.third.b, T.third.top - 0.15], [u, T.third.b, T.third.top - 0.15], 0.28); }

  return { stone: stone.geometry(), vault: vault.geometry(), ribs: ribs.geometry(), treads: treads.geometry(), wood: wood.geometry(), ramps: ramps.geometry() };
}
/** What the player can bump into. */
export const towerSolids = (t: TowerParts) => [t.stone, t.wood, t.ramps];
