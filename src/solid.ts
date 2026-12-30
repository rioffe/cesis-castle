import Module, { type Manifold, type Vec3, type ManifoldToplevel } from 'manifold-3d';
import type { V2 } from './layout';
import type { Tris } from './build';

let loading: Promise<ManifoldToplevel> | undefined;
/** The solid-modelling library, loaded once. */
export const kernel = (url?: string) => loading ??= Module(url ? { locateFile: () => url } : undefined).then(w => { w.setup(); return w; });
/** Everything is built: let the library and its memory go. */
export const release = () => { loading = undefined; };

export const TAU = Math.PI * 2;
export const LANDING = Math.PI / 6;
const STEPS = 13;
/** Turning angle of one stair step. */
export const STEP_ANGLE = TAU / STEPS;

/** A turned set of axes: u along the building, v across it. */
export class Frame {
  readonly c: number; readonly s: number;
  constructor(readonly o: V2, readonly turn: number) { this.c = Math.cos(turn); this.s = Math.sin(turn); }
  world(u: number, v: number): V2 { return [this.o[0] + u * this.c - v * this.s, this.o[1] + u * this.s + v * this.c]; }
  local([x, z]: readonly number[]): V2 { const dx = x - this.o[0], dz = z - this.o[1]; return [dx * this.c + dz * this.s, -dx * this.s + dz * this.c]; }
  p3 = (u: number, v: number, y: number) => { const [x, z] = this.world(u, v); return [x, y, z]; };
}

export interface Stair { u: number; v: number; r: number; face: number }
/** Stair height as a function of turning angle, level for a moment at each floor. `from` starts the climb part-way round. */
export function stairProfile(floors: readonly number[], from = 0) {
  const legs = floors.slice(1).map((y1, i) => ({ y0: floors[i], y1, turns: Math.max(1, Math.round((y1 - floors[i]) / 2.4)) }));
  const total = legs.reduce((s, l) => s + l.turns, 0) * TAU;
  const height = (a: number) => {
    for (const l of legs) {
      const span = l.turns * TAU, start = l === legs[0] ? from : 0;
      if (a <= span) return l.y0 + (l.y1 - l.y0) * Math.max(0, Math.min(1, (a - start - LANDING) / (span - start - 2 * LANDING)));
      a -= span;
    }
    return floors[floors.length - 1];
  };
  return { total, height };
}
export type Profile = ReturnType<typeof stairProfile>;

/** Solid stone steps to look at, each a slab with a lip on a block that runs smoothly on into the next underneath, with one smooth ramp to walk on. */
export function spiral(treads: Tris, ramps: Tris, f: Frame, s: Stair, prof: Profile) {
  const pt = (a: number, r: number, y: number) => f.p3(s.u + Math.cos(s.face + a) * r, s.v + Math.sin(s.face + a) * r, y);
  const n = Math.round(prof.total / TAU * STEPS), da = (prof.total + 2 * LANDING) / n, ro = s.r + 0.04, ri = 0.05, SLAB = 0.05, under = (a: number) => prof.height(a) - 0.27;
  /** Four corners, turned so that the face looks towards `to`. */
  const face = (a: number[], b: number[], c: number[], d: number[], to: number[]) => { const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]), k = (u[1] * v[2] - u[2] * v[1]) * to[0] + (u[2] * v[0] - u[0] * v[2]) * to[1] + (u[0] * v[1] - u[1] * v[0]) * to[2]; if (k > 0) treads.quad(a, b, c, d); else treads.quad(d, c, b, a); };
  const across = (a: number, y0: number, y1: number, way: number) => { const p = pt(a, 1, 0), q = pt(a + 0.01 * way, 1, 0); face(pt(a, ri, y0), pt(a, ro, y0), pt(a, ro, y1), pt(a, ri, y1), [q[0] - p[0], 0, q[2] - p[2]]); };
  for (let i = 0; i < n; i++) {
    const a0 = -LANDING + i * da, a1 = a0 + da, am = (a0 + a1) / 2, y = prof.height(am) + 0.012, lip = a0 - (i ? 0.028 / ro : 0); // a landing lies on the floor, not in it: at the same height the two flicker
    const ring = (h: number) => [pt(a0, ri, h), pt(lip, ro, h), pt(am, ro + 0.03, h), pt(a1 + 0.02, ro, h), pt(a1 + 0.02, ri, h)];
    treads.loft(ring(y - SLAB), ring(y)); face(pt(a0, ri, y - SLAB), pt(lip, ro, y - SLAB), pt(a0, ro, y - SLAB), pt(a0, ri, y - SLAB), [0, -1, 0]);
    across(a0, Math.min(under(a0), y - SLAB), y - SLAB, -1); if (i === n - 1) across(a1, under(a1), y, 1);
    for (let j = 0; j < 4; j++) { const b0 = a0 + da * j / 4, b1 = a0 + da * (j + 1) / 4; face(pt(b0, ri, under(b0)), pt(b0, ro, under(b0)), pt(b1, ro, under(b1)), pt(b1, ri, under(b1)), [0, -1, 0]); }
  }
  for (let a = -LANDING, d = Math.PI / 24; a < prof.total + LANDING - 1e-6; a += d) ramps.quad(pt(a, 0.05, prof.height(a)), pt(a, ro, prof.height(a)), pt(a + d, ro, prof.height(a + d)), pt(a + d, 0.05, prof.height(a + d)));
}

/** Shape helpers in (u, v, height). Manifold itself works in (u, -v, height) to stay right-handed. */
export async function kit(url?: string) {
  const { Manifold: M } = await kernel(url);
  const hull = (p: number[][]): Manifold => M.hull(p.map(([u, v, y]): Vec3 => [u, -v, y]));
  const lift = (p: readonly (readonly number[])[], y: number) => p.map(q => [q[0], q[1], y]);
  const ringAt = (u: number, v: number, r: number, n = 12) => Array.from({ length: n }, (_, i) => [u + Math.cos(i / n * TAU) * r, v + Math.sin(i / n * TAU) * r]);
  return {
    M, hull, lift, ringAt,
    prism: (p: readonly (readonly number[])[], y0: number, y1: number) => hull([...lift(p, y0), ...lift(p, y1)]),
    box: (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) => hull([u0, u1].flatMap(u => [v0, v1].flatMap(v => [[u, v, y0], [u, v, y1]]))),
    cyl: (u: number, v: number, r: number, y0: number, y1: number, n = 40, r1 = r) => M.cylinder(y1 - y0, r, r1, n).translate([u, -v, y0]),
    /** Round-headed tunnel from a point along any direction, able to change width and height. */
    arch: (o: readonly number[], dir: number, r0: number, r1: number, w0: number, w1: number, y0: number, y1: number, floor1 = y0, head1 = y1) => {
      const du = Math.cos(dir), dv = Math.sin(dir), pts: number[][] = [];
      for (const [r, w, lo, hi] of [[r0, w0, y0, y1], [r1, w1, floor1, head1]]) {
        const put = (s: number, y: number) => pts.push([o[0] + du * r - dv * s, o[1] + dv * r + du * s, y]);
        put(-w / 2, lo); put(w / 2, lo);
        for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; put(Math.cos(a) * w / 2, hi - w / 2 + Math.sin(a) * w / 2); }
      }
      return hull(pts);
    },
    /** Write a solid into triangles. Inside-out turns a block of air into the walls around it. */
    emit: (solid: Manifold, f: Frame, out: Tris, insideOut = false) => {
      if (solid.status() !== 'NoError' || solid.isEmpty()) throw new Error(`Solid did not build: ${solid.status()}`);
      const m = solid.getMesh(), q = m.vertProperties, at = (i: number) => f.p3(q[i * m.numProp], -q[i * m.numProp + 1], q[i * m.numProp + 2]);
      for (let i = 0; i < m.triVerts.length; i += 3) { const [a, b, c] = [at(m.triVerts[i]), at(m.triVerts[i + 1]), at(m.triVerts[i + 2])]; if (insideOut) out.tri(a, c, b); else out.tri(a, b, c); }
    },
  };
}
