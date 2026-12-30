import type * as THREE from 'three';
import type { Manifold } from 'manifold-3d';
import { TOWERS, SOUTH_IN as S, MUSEUM as U, NEW_CASTLE, PASSAGE, CASTLE_TURN, type V2, CASTLE_WINDOWS } from './layout';
import { Tris, hash } from './build';
import { kit, Frame, stairProfile, spiral, TAU, type Stair } from './solid';

export const southFrame = new Frame(TOWERS.south.c, CASTLE_TURN);
export const museumFrame = new Frame(U.c, U.turn);
export const SOUTH_STAIR = stairProfile([S.crawl.floor, S.middle.floor, S.upper.floor], Math.PI / 2);
const mt = U.tower;
export const studyStair: Stair = { u: mt.u + Math.cos(mt.stair.a) * mt.stair.d, v: mt.v + Math.sin(mt.stair.a) * mt.stair.d, r: mt.stair.r, face: mt.stair.a + Math.PI };
export const STUDY_STAIR = stairProfile([U.floor, mt.study]);

export interface Interiors { south: THREE.BufferGeometry; plaster: THREE.BufferGeometry; treads: THREE.BufferGeometry; /** Of the stair to the count's study. */ steps: THREE.BufferGeometry; cave: THREE.BufferGeometry; ramps: THREE.BufferGeometry }

export async function buildInteriors(url?: string): Promise<Interiors> {
  const k = await kit(url), treads = new Tris(), steps = new Tris(), ramps = new Tris();

  // ---- South Tower
  const T = TOWERS.south, body: Manifold[] = [k.cyl(0, 0, T.r + 0.6, -6.5, 1, 48, T.r), k.cyl(0, 0, T.r, 0.9, T.top, 48)];
  for (const y of T.bands) { // two rows of blind arches
    const band = k.cyl(0, 0, T.r + 0.32, y - 1.3, y + 0.5, 48).subtract(k.cyl(0, 0, T.r - 0.5, y - 2, y + 1, 48));
    body.push(band.subtract(k.M.union(Array.from({ length: 26 }, (_, i) => k.arch([0, 0], i / 26 * TAU, T.r + 0.08, T.r + 1, 1.15, 1.25, y - 2, y + 0.1)))));
  }
  const cut: Manifold[] = [k.cyl(0, 0, S.prison.r, S.prison.floor, S.prison.top), k.cyl(0, 0, 0.45, S.prison.top - 0.2, S.room.floor + 0.2, 16)];
  for (const r of [S.room, S.middle, S.upper]) cut.push(k.cyl(0, 0, r.r, r.floor, r.top, 6)); // six-sided rooms
  cut.push(k.arch([0, 0], S.entrance.dir, S.room.r * 0.7, 12, S.entrance.w, S.entrance.w, S.room.floor, S.room.floor + S.entrance.h));
  const c = S.crawl, polar = (a: number, r: number): V2 => [Math.cos(a) * r, Math.sin(a) * r];
  cut.push(k.arch([0, 0], c.from, S.room.r * 0.75, c.r + 0.3, 0.95, 0.95, S.room.floor, S.room.floor + c.h + 0.15, c.floor, c.floor + c.h));
  const disc = (a: number) => { const [u, v] = polar(a, c.r); return k.ringAt(u, v, 0.48, 10); };
  for (let i = 0, n = 16; i < n; i++) {
    const a = c.from + (c.to - c.from) * i / n, b = c.from + (c.to - c.from) * (i + 1) / n;
    cut.push(k.hull([a, b].flatMap(q => [...k.lift(disc(q), c.floor), ...k.lift(disc(q), c.floor + c.h)])));
  }
  for (const a of S.chambers) { const [u, v] = polar(a, c.r); cut.push(k.cyl(u, v, 0.95, c.floor, c.floor + 1.9, 16), k.arch([u, v], a, 0.6, 5, 0.6, 0.25, c.floor + 0.7, c.floor + 1.5)); }
  const st = S.stair, dist = Math.hypot(st.u, st.v);
  cut.push(k.cyl(st.u, st.v, st.r, S.room.floor, S.upper.floor + 2.4));
  for (const r of [S.middle, S.upper]) cut.push(k.arch([st.u, st.v], st.face, st.r * 0.6, dist - r.r * 0.8, 0.95, 0.95, r.floor, r.floor + 2.05));
  for (const [a, y] of [[-1.2, 6], [0.6, 6], [1.9, 6], [-1.2, 15.6], [0.4, 15.6], [1.6, 15.6]]) cut.push(k.arch([0, 0], a, 2, 12, 1.2, 0.5, y, y + 1.6)); // gun ports
  for (const y of [7.6, 10.4, 12.8]) cut.push(k.arch([st.u, st.v], st.face + Math.PI, 0.5, 5, 0.4, 0.15, y, y + 0.7));
  const south = new Tris();
  k.emit(k.M.union(body).subtract(k.M.union(cut)).add(k.cyl(st.u, st.v, 0.12, S.room.floor - 0.1, S.upper.floor + 2.4, 12)), southFrame, south);
  spiral(treads, ramps, southFrame, st, SOUTH_STAIR);

  // ---- New Castle: museum rooms, tower and the count's study
  const L = TOWERS.lademacher, mf = museumFrame, walls = NEW_CASTLE.p.map(p => mf.local(p)), solid: Manifold[] = [
    k.prism(walls, -1, NEW_CASTLE.eaves), k.cyl(mt.u, mt.v, L.r, -1, L.lowerTop, 44), k.cyl(mt.u, mt.v, L.upperR, L.lowerTop - 0.1, L.top, 40), k.cyl(mt.u, mt.v, L.upperR + 0.4, L.top - 1, L.top, 40),
    k.cyl(mt.u, mt.v, L.r + 0.2, L.lowerTop - 0.4, L.lowerTop, 44),
    ...Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return k.cyl(mt.u + Math.cos(a) * (L.upperR + 0.05), mt.v + Math.sin(a) * (L.upperR + 0.05), 0.48, L.top - 0.1, L.top + 0.9, 4); }),
  ];
  const air: Manifold[] = [U.a, U.hall, U.b].map(([u0, u1]) => k.box(u0, u1, U.v0, U.v1, U.floor, U.top));
  for (const v of U.doors) air.push(k.box(U.a[1] - 0.2, U.hall[0] + 0.2, v - 0.65, v + 0.65, U.floor, U.floor + 2.2), k.box(U.hall[1] - 0.2, U.b[0] + 0.2, v - 0.65, v + 0.65, U.floor, U.floor + 2.2));
  air.push(k.box(-0.95, 0.95, -12, U.v0 + 0.2, U.floor, U.floor + 3)); // door from the yard
  for (const { side, below, above } of CASTLE_WINDOWS) {
    for (const u of below) air.push(side > 0 ? k.box(u - 0.6, u + 0.6, U.v1 - 0.1, 12, 1.1, 2.9) : k.box(u - 0.6, u + 0.6, -12, U.v0 + 0.1, 1.1, 2.9));
    for (const u of above) { const e = edgeV(walls, u, side); if (e !== undefined) air.push(k.box(u - 0.55, u + 0.55, e - 0.22, e + 0.22, 4.9, 6.7)); } // blind upper windows: a shallow recess
  }
  const tc: V2 = [mt.u, mt.v];
  air.push(k.cyl(...tc, mt.r, U.floor, U.top, 32), k.cyl(...tc, mt.studyR, mt.study, mt.studyTop, 32), k.arch(tc, mt.dir, mt.r * 0.8, 7.4, 1.2, 1.2, U.floor, U.floor + 2.1));
  air.push(k.cyl(studyStair.u, studyStair.v, studyStair.r, U.floor, mt.study + 2.4));
  for (const [r, y] of [[mt.r, U.floor], [mt.studyR, mt.study]]) air.push(k.arch([studyStair.u, studyStair.v], studyStair.face, 0.6, mt.stair.d - r * 0.85, 0.95, 0.95, y, y + 2.05));
  for (const a of [-1.75, 0.9]) air.push(k.arch(tc, a, 2.6, 9, 1.3, 0.8, mt.study + 1, mt.study + 2.6));
  const plaster = new Tris();
  k.emit(k.M.union(solid).subtract(k.M.union(air)).add(k.cyl(studyStair.u, studyStair.v, 0.12, 0, mt.study + 2.4, 12)), mf, plaster);
  spiral(steps, ramps, mf, studyStair, STUDY_STAIR);

  // ---- The passage: build the air, then turn it inside out
  const cave = new Tris(), W = new Frame([0, 0], 0), hollow: Manifold[] = [];
  const rough = (x: number, z: number, y: number, r: number, h: number, seed: number) => Array.from({ length: 10 }, (_, i) => {
    const a = i / 10 * TAU, q = r * (0.88 + 0.24 * hash(seed + i)); return [[x + Math.cos(a) * q, z + Math.sin(a) * q, y], [x + Math.cos(a) * q, z + Math.sin(a) * q, y + h * 0.62], [x + Math.cos(a) * q * 0.55, z + Math.sin(a) * q * 0.55, y + h]];
  }).flat();
  const tunnel = (a: readonly number[], b: readonly number[], w: number, h: number, seed: number) => {
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5));
    const p = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return rough(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, w / 2, h * (0.95 + 0.12 * hash(seed + i * 7)), seed + (i === 0 || i === n ? 0 : i * 31)); });
    for (let i = 0; i < n; i++) hollow.push(k.hull([...p[i], ...p[i + 1]]));
  };
  PASSAGE.path.slice(1).forEach((p, i) => tunnel(PASSAGE.path[i], p, PASSAGE.w * 1.25, PASSAGE.h, 11));
  for (const r of PASSAGE.rooms) {
    hollow.push(k.hull(rough(r.c[0], r.c[1], r.floor, r.r, r.id === 'chest' ? 3 : 2.3, 90 + r.r * 10)));
    // From the passage's own floor down to the room's, so that there is no step at either end
    let y = r.floor as number; PASSAGE.path.slice(1).forEach((q, i) => { const p = PASSAGE.path[i], d = [q[0] - p[0], q[1] - p[1]], t = ((r.from[0] - p[0]) * d[0] + (r.from[1] - p[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2); if (t >= 0 && t <= 1 && Math.hypot(p[0] + d[0] * t - r.from[0], p[1] + d[1] * t - r.from[1]) < 1) y = p[2] + (q[2] - p[2]) * t; });
    const L = Math.hypot(r.c[0] - r.from[0], r.c[1] - r.from[1]), far = 1 - (r.r * 0.8) / L, door = [r.from[0] + (r.c[0] - r.from[0]) * far, r.from[1] + (r.c[1] - r.from[1]) * far, r.floor]; tunnel([r.from[0], r.from[1], y], door, 1.5, 2, 40 + r.r * 10); tunnel(door, [r.c[0], r.c[1], r.floor], 1.5, 2, 40 + r.r * 10);
  }
  k.emit(k.M.union(hollow), W, cave, true);
  return { south: south.geometry(), plaster: plaster.geometry(), treads: treads.geometry(), steps: steps.geometry(), cave: cave.geometry(), ramps: ramps.geometry() };
}
/** Where the wall line of a four-sided building crosses a given u, on the near (-1) or far (1) side. */
function edgeV(p: V2[], u: number, side: number) {
  const hits: number[] = [];
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[0] > u) !== (b[0] > u)) hits.push(a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])); });
  return hits.length < 2 ? undefined : side < 0 ? Math.min(...hits) : Math.max(...hits);
}
export const interiorSolids = (i: Interiors) => [i.south, i.plaster, i.cave, i.ramps];
