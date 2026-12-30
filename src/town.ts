import * as THREE from 'three';
import data from './town.json';
import { LITE } from './device';
import { Tris, hash } from './build';
import { Paint } from './props';
import { ground } from './terrain';
import { Frame } from './solid';
import { NEW_CASTLE, LINK_BUILDING, inside, edgeDist, type V2, CASTLE_WINDOWS } from './layout';
import { museumFrame } from './interiors';

/**
 * The town of Cēsis round the castle. Where each house stands, and how big it is, comes from OpenStreetMap; how it looks is made up,
 * in the manner of the place: plastered houses with tiled roofs, painted timber ones, a brick brewery, sheds, and St. John's church.
 */
type P3 = [number, number, number];
export type Stuff = 'house' | 'board' | 'brick' | 'wood' | 'stone' | 'tile' | 'sheet' | 'paint';
export type Thing = 'window' | 'glass' | 'casing' | 'shutter' | 'door' | 'lancet' | 'lancetGlass';
/** Many copies of one small thing. */
export interface Copies { at: THREE.Matrix4[]; tint: THREE.Color[] }
export interface Town { skin: Record<Stuff, Paint>; things: Record<Thing, Copies>; /** What you bump into. */ solid: THREE.BufferGeometry }

const mid = (a: V2, b: V2, t = 0.5): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], len = (a: V2, b: V2) => Math.hypot(b[0] - a[0], b[1] - a[1]), up = (p: V2, y: number): P3 => [p[0], y, p[1]];
const area2 = (p: readonly V2[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

/** The way most of a building's walls run. */
function grain(p: readonly V2[]) { let c = 0, s = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = len(a, b), t = Math.atan2(b[1] - a[1], b[0] - a[0]) * 4; c += l * Math.cos(t); s += l * Math.sin(t); }); return Math.atan2(s, c) / 4; }
/** Corners a, b, c, d with a-b and c-d the long sides. The ridge runs between the middles of the short ones. */
type Quad = [V2, V2, V2, V2];
const longways = (q: V2[]): Quad => (len(q[0], q[1]) + len(q[2], q[3]) >= len(q[1], q[2]) + len(q[3], q[0]) ? q : [q[1], q[2], q[3], q[0]]) as Quad;
/** Cuts a footprint into a main house and up to three wings that run into it, as a carpenter would to roof it. */
export function wings(poly: V2[]): Quad[] {
  let p = [...poly]; for (let go = true; go && p.length > 4;) { go = false; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length], t = Math.atan2(b[1] - a[1], b[0] - a[0]), u = Math.atan2(c[1] - b[1], c[0] - b[0]); if (len(a, b) < 0.8 || Math.abs(Math.atan2(Math.sin(u - t), Math.cos(u - t))) < 0.2) { p.splice(i, 1); go = true; break; } } }
  if (p.length === 4 && p.every((a, i) => { const b = p[(i + 1) % 4], c = p[(i + 2) % 4]; return ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) * area2(p) > 0; })) return [longways(p)];
  p = [...poly]; const f = new Frame([p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], grain(p)), l = p.map(q => f.local(q)), C = 0.5, u0 = Math.min(...l.map(q => q[0])), v0 = Math.min(...l.map(q => q[1])), n = Math.ceil((Math.max(...l.map(q => q[0])) - u0) / C), m = Math.ceil((Math.max(...l.map(q => q[1])) - v0) / C);
  const free = new Uint8Array(n * m), taken = new Uint8Array(n * m), out: Quad[] = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) free[j * n + i] = +inside(u0 + (i + 0.5) * C, v0 + (j + 0.5) * C, l);
  for (let k = 0; k < 4; k++) {
    let best = 0, R = [0, 0, 0, 0]; const run = new Int32Array(n);
    for (let j = 0; j < m; j++) { for (let i = 0; i < n; i++) run[i] = free[j * n + i] ? run[i] + 1 : 0; for (let i = 0; i < n; i++) { let h = run[i]; for (let e = i; e < n && run[e]; e++) { h = Math.min(h, run[e]); const s = h * (e - i + 1); if (s > best && Math.min(h, e - i + 1) * C >= 3) { best = s; R = [i, j - h + 1, e + 1, j + 1]; } } } }
    if (best * C * C < (k ? 14 : 1)) break; let [a, b, c, d] = R; for (let j = b; j < d; j++) for (let i = a; i < c; i++) free[j * n + i] = 0;
    // A wing reaches in as far as the ridge of the house it leans on.
    let reach: 'u' | 'v' | null = null; if (k) { const on = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < m && taken[j * n + i], depth = (i: number, j: number, di: number, dj: number) => { let q = 0; while (on(i + di * q, j + dj * q)) q++; return q; }, ci = (a + c) >> 1, cj = (b + d) >> 1, D = [depth(a - 1, cj, -1, 0), depth(c, cj, 1, 0), depth(ci, b - 1, 0, -1), depth(ci, d, 0, 1)], w = D.indexOf(Math.max(...D)), h = Math.round(D[w] / 2); if (D[w]) { reach = w < 2 ? 'u' : 'v'; if (w === 0) a -= h; if (w === 1) c += h; if (w === 2) b -= h; if (w === 3) d += h; } }
    for (let j = b; j < d; j++) for (let i = a; i < c; i++) taken[j * n + i] = 1; const e = k ? 0.06 : 0, q = [[a, b], [c, b], [c, d], [a, d]].map(([i, j], z): V2 => f.world(u0 + i * C + (z === 0 || z === 3 ? e : -e), v0 + j * C + (z < 2 ? e : -e)));
    out.push(reach === 'v' ? [q[1], q[2], q[3], q[0]] : reach === 'u' ? q as Quad : longways(q));
  }
  return out;
}

interface Style { skin: Stuff; wall: string; trim: string; roof: 'tile' | 'sheet'; top: string; storeys: number; storey: number; win: [number, number]; sill: number; gap: number; pitch: number; extra: number; casing: boolean; shutters: string | null; attic: boolean; dormers: number; chimneys: number; ends: number; plinth: string }
const pick = <T>(a: readonly T[], k: number) => a[Math.floor(k * a.length) % a.length];
const PLASTER = ['#d6bc86', '#c79f62', '#dcd2bd', '#b4bda2', '#c98c6a', '#cbb795', '#a7b2b4', '#d3ac98', '#e2d6b4'], TIMBER = ['#a98660', '#87a07f', '#c79d56', '#9c5a46', '#a3b4ba', '#8f7a63', '#c2ab84'], CLAY = ['#d58a66', '#c87c5a', '#bd8068', '#d9977a', '#b57460'], GREY = ['#a2a39e', '#8f918e', '#ada79b'], WHITE = ['#eee9dc', '#e2dccb', '#d9d8d0'];
function style(i: number, a: number, at: V2): Style {
  const h = (k: number) => hash(i * 17.3 + k), west = at[0] < -60, r = h(1);
  if (a > 1500) return { skin: 'brick', wall: '#ffffff', trim: '#b9aa90', roof: 'sheet', top: '#8e6256', storeys: 3, storey: 3.5, win: [1.35, 2.05], sill: 0.95, gap: 3.5, pitch: 0.5, extra: 0.5, casing: false, shutters: null, attic: true, dormers: 0, chimneys: 1, ends: 1, plinth: '#8d897f' };
  if (a < 135 && r < 0.75) return { skin: r < 0.5 ? 'wood' : 'brick', wall: '#cfc6b8', trim: '#6b5a48', roof: h(2) < 0.5 ? 'sheet' : 'tile', top: pick(h(2) < 0.5 ? GREY : CLAY, h(3)), storeys: 1, storey: 2.7, win: [0.75, 0.7], sill: 1.3, gap: 4.6, pitch: 0.72, extra: 0, casing: false, shutters: null, attic: false, dormers: 0, chimneys: 0, ends: 1, plinth: '#8d897f' };
  if (r < (west ? 0.7 : 0.27)) { const two = a > 230 && h(4) < 0.55, tile = h(2) < 0.35; return { skin: 'board', wall: pick(TIMBER, h(3)), trim: pick(WHITE, h(5)), roof: tile ? 'tile' : 'sheet', top: pick(tile ? CLAY : GREY, h(6)), storeys: two ? 2 : 1, storey: 2.85, win: [1, 1.35], sill: 0.85, gap: 2.5, pitch: 0.86, extra: two ? 0.2 : 0.55, casing: true, shutters: h(7) < 0.5 ? pick(['#5d7568', '#6d4a3c', '#56707f'], h(8)) : null, attic: true, dormers: h(9) < 0.4 ? 1 : 0, chimneys: 1 + +(a > 200), ends: h(10) < 0.45 ? 0.55 : 1, plinth: '#8a867c' }; }
  const brick = r > 0.94, three = a > 420 && h(4) < 0.35; return { skin: brick ? 'brick' : 'house', wall: brick ? '#ffffff' : pick(PLASTER, h(3)), trim: brick ? '#c9bfa9' : pick(WHITE, h(5)), roof: h(2) < 0.86 ? 'tile' : 'sheet', top: h(2) < 0.86 ? pick(CLAY, h(6)) : '#93604f', storeys: a < 170 ? 1 : three ? 3 : 2, storey: 3.05, win: [1.08, 1.6], sill: 0.82, gap: 2.75, pitch: 0.98, extra: 0.45, casing: h(7) < 0.55, shutters: null, attic: true, dormers: h(9) < 0.5 ? 1 + +(a > 300) : 0, chimneys: 2 + +(a > 350), ends: h(10) < 0.3 ? 0 : h(10) < 0.55 ? 0.55 : 1, plinth: '#8d887d' };
}

class Builder {
  skin = Object.fromEntries((['house', 'board', 'brick', 'wood', 'stone', 'tile', 'sheet', 'paint'] as const).map(k => [k, new Paint()])) as Record<Stuff, Paint>;
  things = Object.fromEntries((['window', 'glass', 'casing', 'shutter', 'door', 'lancet', 'lancetGlass'] as const).map(k => [k, { at: [], tint: [] }])) as unknown as Record<Thing, Copies>;
  solid = new Tris();
  /** A flat piece, turned to face `out`. */
  flat(o: Tris, p: number[][], out: readonly number[]) { const [a, b, c] = p, n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], q = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [...p].reverse() : p; for (let i = 1; i + 1 < q.length; i++) o.tri(q[0], q[i], q[i + 1]); }
  thing(k: Thing, at: P3, along: V2, out: V2, sx: number, sy: number, tint: string) { this.things[k].at.push(new THREE.Matrix4().makeBasis(new THREE.Vector3(along[0], 0, along[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(out[0], 0, out[1])).setPosition(...at).scale(new THREE.Vector3(sx, sy, 1))); this.things[k].tint.push(new THREE.Color(tint)); }
}
/** One wall seen from outside: s metres along it, d metres out from it. */
class Side {
  readonly u: V2; readonly out: V2; readonly L: number;
  constructor(readonly b: Builder, readonly a: V2, z: V2, from: V2) { this.L = len(a, z); this.u = [(z[0] - a[0]) / this.L, (z[1] - a[1]) / this.L]; const n: V2 = [-this.u[1], this.u[0]], k = Math.sign((a[0] - from[0]) * n[0] + (a[1] - from[1]) * n[1]) || 1; this.out = [n[0] * k, n[1] * k]; if (n[1] * k * this.u[0] - n[0] * k * this.u[1] < 0) { /* the wall runs left to right as you look at it */ this.a = z; this.u = [-this.u[0], -this.u[1]]; } }
  p(s: number, d: number): V2 { return [this.a[0] + this.u[0] * s + this.out[0] * d, this.a[1] + this.u[1] * s + this.out[1] * d]; }
  /** A block standing on the wall. */
  slab(o: Paint, s0: number, s1: number, d0: number, d1: number, y0: number, y1: number) { const q = [this.p(s0, d0), this.p(s1, d0), this.p(s1, d1), this.p(s0, d1)]; o.loft(q.map(v => up(v, y0)), q.map(v => up(v, y1))); this.b.flat(o, q.map(v => up(v, y0)), [0, -1, 0]); }
  /** The wall itself, in bands, with holes left for the windows. `edge`: where it starts and stops at each height, for gables. */
  wall(o: Paint, y0: number, y1: number, rows: { y: number; h: number; w: number; at: number[] }[], edge: (y: number) => [number, number] = () => [0, this.L]) {
    const band = (a: number, b: number, holes: { w: number; at: number[] } | null) => { if (b - a < 1e-3) return; const [p, q] = edge(a), [r, t] = edge(b), cut: [number, number][] = [[p, r]]; for (const s of holes?.at ?? []) cut.push([s - holes!.w / 2, s - holes!.w / 2], [s + holes!.w / 2, s + holes!.w / 2]); cut.push([q, t]); for (let i = 0; i < cut.length; i += 2) this.b.flat(o, [up(this.p(cut[i][0], 0), a), up(this.p(cut[i + 1][0], 0), a), up(this.p(cut[i + 1][1], 0), b), up(this.p(cut[i][1], 0), b)], [this.out[0], 0, this.out[1]]); };
    let y = y0; for (const r of rows) { if (!r.at.length) continue; band(y, r.y, null); band(r.y, r.y + r.h, r); y = r.y + r.h; } band(y, y1, null);
  }
}

const all = data.buildings.map(b => b.p as V2[]);
function house(b: Builder, i: number, poly: V2[], S: Style, fixed?: { floor: number; eaves: number; bare: boolean }) {
  const h = (k: number) => hash(i * 31.7 + k * 1.37), W = wings(poly), hs = poly.map(q => ground(...q)), low = Math.min(...hs), floor = fixed?.floor ?? low + Math.min(1.3, Math.max(...hs) - low) + 0.32, eaves = fixed?.eaves ?? floor + S.storeys * S.storey + S.extra, o = b.skin[S.skin].in(S.wall), trim = b.skin.paint, roof = b.skin[S.roof];
  const others = all.filter(p => p !== poly && Math.abs(p[0][0] - poly[0][0]) + Math.abs(p[0][1] - poly[0][1]) < 150), blind = (q: V2, w: number) => W.some((r, k) => k !== w && inside(...q, r)) || others.some(p => inside(...q, p)); let doors = 0, main = 0;
  W.forEach((q, w) => {
    const c = mid(mid(q[0], q[1]), mid(q[2], q[3])), hw = (len(q[1], q[2]) + len(q[3], q[0])) / 4, L = (len(q[0], q[1]) + len(q[2], q[3])) / 2, pitch = Math.min(S.pitch, 8 / hw, w ? (main - 0.35) / hw : 9), rise = pitch * hw, f = w ? 1 : S.ends, ax: V2 = [(q[1][0] + q[2][0] - q[0][0] - q[3][0]) / 2 / L, (q[1][1] + q[2][1] - q[0][1] - q[3][1]) / 2 / L]; if (!w) main = rise;
    const inner = (k: number) => w > 0 && W.some((r, j) => j < w && inside(...mid(q[k ? 1 : 0], q[k ? 2 : 3]), r));
    // ---- Walls
    [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([m, n], k) => {
      const s = new Side(b, q[m], q[n], c), end = k % 2 === 1; if (end && inner(k === 1 ? 1 : 0)) return; const shut = (t: number, d = 1.4) => blind(s.p(t, d), w) || blind(s.p(t, 0.1), w), n0 = Math.max(0, Math.floor((s.L - 0.9) / S.gap)), row = Array.from({ length: n0 }, (_, j) => s.L / 2 + (j - (n0 - 1) / 2) * Math.min(S.gap * 1.25, (s.L - 0.6) / n0)), clear = row.filter(t => !shut(t) && !shut(t - S.win[0] * 0.8, 0.1) && !shut(t + S.win[0] * 0.8, 0.1)), bare = fixed?.bare;
      let door = -1; if (!end && !bare && doors < (L > 24 ? 2 : 1) && clear.length && s.L > 5) { doors++; door = clear[Math.floor(clear.length * (0.2 + 0.6 * h(k + w * 5)))]; }
      const rows = bare ? [] : Array.from({ length: S.storeys }, (_, j) => ({ y: floor + j * S.storey + S.sill, h: S.win[1] * (j && S.storeys > 1 ? 0.92 : 1), w: S.win[0], at: clear.filter(t => (j || t !== door) && !(S.skin === 'wood' && h(t) < 0.3)) }));
      s.wall(o, low - 1, eaves, rows); for (const r of rows) for (const t of r.at) window(b, s, t, r.y, r.w, r.h, S, h(t + r.y));
      if (!bare) { b.skin.stone.in('#ffffff'); if (S.skin !== 'wood') s.slab(b.skin.stone, -0.05, s.L + 0.05, -0.02, 0.07, low - 1, floor); }
      if (door >= 0) { const D = s.p(door, 0); b.thing('door', up(D, floor), s.u, s.out, S.skin === 'wood' ? 1.5 : 1, 1, S.skin === 'board' ? S.shutters ?? '#6d4a3c' : pick(['#5b4632', '#4c5a4c', '#6e3f30', '#4d5c68'], h(90))); trim.in('#9c978b'); const g = Math.min(ground(...s.p(door, 0.9)), floor - 0.1), steps = Math.min(6, Math.ceil((floor - g) / 0.18)); for (let e = 0; e < steps; e++) s.slab(trim, door - 0.8 - 0.05 * e, door + 0.8 + 0.05 * e, 0, 0.55 + 0.3 * e, g - 0.5, floor - 0.02 - 0.18 * e); }
      trim.in(S.trim); const free = !shut(s.L / 2, 0.3); if (S.skin === 'house' || S.skin === 'brick') { if (!end && free) { s.slab(trim, -0.1, s.L + 0.1, 0, 0.16, eaves - 0.34, eaves - 0.12); s.slab(trim, -0.18, s.L + 0.18, 0, 0.27, eaves - 0.14, eaves + 0.02); } if (S.storeys > 1 && free && !bare) s.slab(trim, 0, s.L, 0, 0.055, floor + S.storey - 0.12, floor + S.storey + 0.04); if (S.skin === 'house' && h(60) < 0.5 && free) for (const t of [0, s.L - 0.45]) s.slab(trim, t, t + 0.45, 0, 0.045, floor, eaves - 0.3); }
      if (S.skin === 'board' && free) { for (const t of [-0.04, s.L - 0.12]) s.slab(trim, t, t + 0.16, -0.02, 0.045, floor, eaves); s.slab(trim, 0, s.L, 0, 0.06, floor - 0.02, floor + 0.12); }
      if (!end && free && S.skin !== 'wood') { const t = h(k + 70) < 0.5 ? 0.25 : s.L - 0.25; trim.in('#8f8c84').bar(up(s.p(t, 0.12), floor - 0.2), up(s.p(t, 0.12), eaves - 0.35), 0.1).bar(up(s.p(t, 0.12), eaves - 0.4), up(s.p(t, 0.42), eaves - 0.12), 0.1); }
      // ---- Gable
      if (end && f > 0) { const H = rise * f, edge = (y: number): [number, number] => { const t = Math.max(0, y - eaves) / rise * s.L / 2; return [t, s.L - t]; }, wy = eaves + 0.75, wh = Math.min(1.25, H * 0.42), fits = !bare && S.attic && wh > 0.7 && !shut(s.L / 2), at = !fits ? [] : hw > 4.6 && H > 3.4 ? [s.L / 2 - 1.15, s.L / 2 + 1.15] : [s.L / 2], ww = Math.min(1, wh * 0.8); o.in(S.wall); s.wall(o, eaves, eaves + H, at.length ? [{ y: wy, h: wh, w: ww, at }] : [], edge); for (const t of at) window(b, s, t, wy, ww, wh, S, h(t)); if (S.skin === 'board' && free) s.slab(trim.in(S.trim), -0.05, s.L + 0.05, 0, 0.07, eaves - 0.1, eaves + 0.08); }
    });
    b.solid.prism(area2(q) > 0 ? q : [...q].reverse(), low - 1, eaves);
    // ---- Roof
    const over = S.skin === 'wood' ? 0.35 : 0.45, ends = [0, 1].map(k => inner(k) ? 0 : 0.32), O: V2[] = q.map((p, k): V2 => { const m = k < 2 ? 1 : -1, z = mid(q[(k === 0 || k === 3) ? 0 : 1], q[(k === 0 || k === 3) ? 3 : 2]), a: V2 = [(p[0] - z[0]) / hw, (p[1] - z[1]) / hw], e = k === 0 || k === 3 ? -ends[0] : ends[1]; void m; return [p[0] + a[0] * over + ax[0] * e, p[1] + a[1] * over + ax[1] * e]; });
    const ye = eaves + 0.06 - over * pitch, yt = eaves + 0.06 + rise, m0 = mid(O[0], O[3]), m1 = mid(O[1], O[2]), at = (e: V2, r: V2, t: number): P3 => [e[0] + (r[0] - e[0]) * t, ye + (yt - ye) * t, e[1] + (r[1] - e[1]) * t], half = hw + over, F = f >= 1 ? 1 : f * (rise / (rise + over * pitch)) + (f ? over * pitch / (rise + over * pitch) : 0), pull = Math.min((1 - F) * half * 0.85, L * 0.42);
    const r0: V2 = [m0[0] + ax[0] * pull, m0[1] + ax[1] * pull], r1: V2 = [m1[0] - ax[0] * pull, m1[1] - ax[1] * pull], R0 = up(r0, yt), R1 = up(r1, yt); roof.in(S.top);
    for (const [e0, e1] of [[0, 1], [3, 2]]) { const a = up(O[e0], ye), d = up(O[e1], ye), a1 = at(O[e0], m0, F), d1 = at(O[e1], m1, F), pts = F < 1 ? (F > 0 ? [a, d, d1, R1, R0, a1] : [a, d, R1, R0]) : [a, d, R1, R0]; b.flat(roof, pts, [0, 1, 0]); b.flat(b.solid, pts, [0, 1, 0]); }
    if (F < 1) for (const [e0, e1, m, R] of [[0, 3, m0, R0], [1, 2, m1, R1]] as [number, number, V2, P3][]) { const p = F > 0 ? [at(O[e0], m, F), at(O[e1], m, F)] : [up(O[e0], ye), up(O[e1], ye)]; b.flat(roof, [...p, R], [0, 1, 0]); b.flat(b.solid, [...p, R], [0, 1, 0]); }
    trim.in('#77736a'); for (const [e0, e1] of [[0, 1], [3, 2]]) trim.bar(up(O[e0], ye - 0.03), up(O[e1], ye - 0.03), 0.13); // gutters
    trim.in(S.skin === 'house' ? '#8a6f58' : S.trim); if (F > 0) for (const [k, m] of [[0, m0], [1, m1]] as [number, V2][]) if (!inner(k)) for (const e of k ? [1, 2] : [0, 3]) { const p = up(O[e], ye - 0.09), t = at(O[e], m, F); t[1] -= 0.09; trim.bar(p, t, 0.13); }
    if (F === 0) for (const [k, m] of [[0, m0], [1, m1]] as [number, V2][]) if (!inner(k)) trim.in('#77736a').bar(up(O[k ? 1 : 0], ye - 0.03), up(O[k ? 2 : 3], ye - 0.03), 0.13), void m;
    const ridge = S.roof === 'tile' ? '#a8664c' : '#7f7f7a'; trim.in(ridge).bar([R0[0], R0[1] + 0.02, R0[2]], [R1[0], R1[1] + 0.02, R1[2]], 0.24); if (F < 1) for (const [e0, m, R] of [[0, m0, R0], [3, m0, R0], [1, m1, R1], [2, m1, R1]] as [number, V2, P3][]) trim.bar(F > 0 ? at(O[e0], m, F) : up(O[e0], ye), R, 0.2);
    // ---- Chimneys and dormers
    if (fixed && !w) return; const free = (p: V2) => !W.some((r, k) => k < w && inside(...p, r)), nc = w ? +(S.chimneys > 1 && L > 9) : S.chimneys;
    for (let k = 0; k < nc; k++) { const t = nc === 1 ? 0.35 + 0.3 * h(k + 40 + w) : 0.18 + 0.64 * (k + 0.25 * h(k + 40)) / Math.max(1, nc - 1), z = mid(r0, r1, Math.min(0.92, t)), big = S.skin === 'brick' && S.storeys === 3; if (!free(z)) continue; const g = new Frame(z, Math.atan2(ax[1], ax[0])), wide = 0.3 + 0.25 * h(k + 50), top = yt + 0.75 + 0.5 * h(k + 45), v = (h(k + 48) - 0.5) * 1.2; if (big) { const y = mid(q[0], q[3], 0.5), c: V2 = [y[0] - ax[0] * 4.5, y[1] - ax[1] * 4.5]; b.skin.brick.in('#ffffff').drum(c, 1.6, 1.0, low - 1, 27, 20).drum(c, 1.3, 1.3, 26, 26.6, 20); b.solid.loft(Array.from({ length: 12 }, (_, j) => [c[0] + 1.6 * Math.cos(j / 12 * 6.2832), low - 1, c[1] + 1.6 * Math.sin(j / 12 * 6.2832)]), Array.from({ length: 12 }, (_, j) => [c[0] + 1.0 * Math.cos(j / 12 * 6.2832), 27, c[1] + 1.0 * Math.sin(j / 12 * 6.2832)])); }
      const shaft = S.skin === 'house' && h(k + 52) < 0.4 ? b.skin.house.in('#d8cfbd') : b.skin.brick.in('#ffffff'); shaft.box(g, -wide, wide, v - 0.27, v + 0.27, yt - 1.4, top).box(g, -wide - 0.06, wide + 0.06, v - 0.33, v + 0.33, top - 0.32, top - 0.18); trim.in('#8b867b').box(g, -wide - 0.08, wide + 0.08, v - 0.35, v + 0.35, top, top + 0.07).in('#2a2725').box(g, -wide + 0.1, wide - 0.1, v - 0.13, v + 0.13, top + 0.07, top + 0.09); }
    if (LITE || !S.dormers || rise < 3.6 || L < 8) return;
    for (const k of [0, 2]) { const s = new Side(b, q[k], q[k + 1], c), n = Math.max(1, Math.min(S.dormers + +(L > 20), Math.floor(L / 5))); for (let j = 0; j < n; j++) { const t = s.L * (j + 1) / (n + 1), d0 = -0.75, y0 = eaves + 0.06 + 0.75 * pitch, wide = 0.78, tall = Math.min(1.35, rise * 0.3), peak = tall + 0.55, back = (y: number) => -y / pitch, P = (x: number, d: number, y: number): P3 => up(s.p(t + x, d), y); if (blind(s.p(t, 0.2), w) || y0 + peak > yt - 0.15) continue;
      const skin = b.skin[S.skin === 'brick' ? 'house' : S.skin].in(S.skin === 'brick' ? '#cbb795' : S.wall), Y = (y: number) => y - eaves - 0.06, fr = new Side(b, s.p(t - wide, d0), s.p(t + wide, d0), s.p(t, d0 - 3)), ww = 0.85, wh = tall - 0.35, wy = y0 + 0.22; fr.wall(skin, y0 - 0.15, y0 + tall, [{ y: wy, h: wh, w: ww, at: [wide] }]); b.flat(skin, [P(-wide, d0, y0 + tall), P(wide, d0, y0 + tall), P(0, d0, y0 + peak)], [s.out[0], 0, s.out[1]]); window(b, fr, wide, wy, ww, wh, { ...S, casing: false, shutters: null }, h(t + j));
      for (const e of [-1, 1]) { b.flat(skin, [P(e * wide, d0, y0), P(e * wide, d0, y0 + tall), P(e * wide, back(Y(y0 + tall)), y0 + tall)], [s.u[0] * e, 0, s.u[1] * e]); const g = 0.22, sl = (peak - tall) / wide, yo = y0 + tall - g * sl; roof.in(S.top); b.flat(roof, [P(e * (wide + g), d0 + 0.25, yo), P(0, d0 + 0.25, y0 + peak), P(0, back(Y(y0 + peak)) - 0.1, y0 + peak), P(e * (wide + g), back(Y(yo)) - 0.1, yo)], [0, 1, 0]); trim.in(S.trim).bar(P(e * (wide + g), d0 + 0.26, yo - 0.06), P(0, d0 + 0.26, y0 + peak - 0.06), 0.1); } } }
  });
}
function window(b: Builder, s: Side, t: number, y: number, w: number, h: number, S: Style, r: number) {
  const at = up(s.p(t, 0), y), sx = w / 1.05, sy = h / 1.5, frame = S.skin === 'brick' && S.storeys === 3 ? '#8f9a8c' : S.skin === 'board' ? '#efeadd' : pick(['#efeadd', '#e6dfcf', '#a98f72', '#efeadd'], r); b.thing('window', at, s.u, s.out, sx, sy, frame); b.thing('glass', at, s.u, s.out, sx, sy, '#ffffff');
  if (S.casing) b.thing('casing', at, s.u, s.out, sx, sy, S.trim); if (S.shutters && !LITE) b.thing('shutter', at, s.u, s.out, sx, sy, S.shutters);
}

/** St. John's: a tower 65 m to the tip, a high nave between low aisles, buttresses, a choir with a many-sided end. */
function church(b: Builder) {
  const f = new Frame([100, 138], -0.5438960219149788), M = 2.2, lime = '#ddd6c4', w = b.skin.house, t = b.skin.paint, g = Math.min(...(data.church as V2[]).map(q => ground(...q))) - 1, R = (u0: number, u1: number, v0: number, v1: number): V2[] => [f.world(u0, v0), f.world(u1, v0), f.world(u1, v1), f.world(u0, v1)], P = (u: number, v: number, y: number): P3 => up(f.world(u, v), y), tile = '#c9805e';
  const block = (q: V2[], y0: number, y1: number, c = lime) => { w.in(c).prism(q, y0, y1); b.solid.prism(q, y0, y1); }, roof = (...p: P3[]) => { b.flat(b.skin.tile.in(tile), p, [0, 1, 0]); b.flat(b.solid, p, [0, 1, 0]); }, gable = (o: Paint, p: P3[], out: V2) => b.flat(o, p, [out[0], 0, out[1]]), east = f.world(1, 0), o0 = f.world(0, 0), E: V2 = [east[0] - o0[0], east[1] - o0[1]], SO: V2 = [-E[1], E[0]], no = (v: V2): V2 => [-v[0], -v[1]];
  const lancet = (u: number, v: number, y: number, out: V2, sx = 1, sy = 1) => { const along: V2 = [out[1], -out[0]]; b.thing('lancet', P(u, v, y), along, out, sx, sy, '#cfc6b2'); b.thing('lancetGlass', P(u, v, y), along, out, sx, sy, '#ffffff'); };
  const buttress = (u: number, v: number, out: V2, y: number, d = 2.2, wide = 1.3) => { const c = f.world(u, v), a: V2 = [-out[1], out[0]], q = (s: number, e: number): V2 => [c[0] + a[0] * s + out[0] * e, c[1] + a[1] * s + out[1] * e]; for (const [e, h] of [[d, y * 0.55], [d * 0.6, y]]) { const r = [q(-wide / 2, -0.2), q(wide / 2, -0.2), q(wide / 2, e), q(-wide / 2, e)]; const B = area2(r) > 0 ? r : [...r].reverse(); block(B, g, h); const p = [up(q(-wide / 2 - 0.08, -0.1), h + e * 0.75), up(q(wide / 2 + 0.08, -0.1), h + e * 0.75), up(q(wide / 2 + 0.08, e + 0.12), h - 0.05), up(q(-wide / 2 - 0.08, e + 0.12), h - 0.05)]; b.flat(b.skin.tile.in(tile), p, [0, 1, 0]); for (const s of [-1, 1]) b.flat(w.in(lime), [up(q(s * wide / 2, 0), h - 0.02), up(q(s * wide / 2, e), h - 0.02), up(q(s * wide / 2, 0), h + e * 0.72)], [a[0] * s, 0, a[1] * s]); } };
  // Nave and aisles
  const N0 = M - 5.8, N1 = M + 5.8, A0 = -9.9, A1 = 13.9, U0 = -21, U1 = 15; block(R(U0, U1, N0, N1), g, 16.5); block(R(U0, U1, A0, N0 + 0.1), g, 8.2); block(R(U0, U1, N1 - 0.1, A1), g, 8.2);
  roof(P(U0 - 0.3, N0 - 0.5, 16), P(U1 + 0.4, N0 - 0.5, 16), P(U1 + 0.4, M, 25), P(U0 - 0.3, M, 25)); roof(P(U0 - 0.3, N1 + 0.5, 16), P(U1 + 0.4, N1 + 0.5, 16), P(U1 + 0.4, M, 25), P(U0 - 0.3, M, 25));
  roof(P(U0 - 0.3, A0 - 0.5, 7.9), P(U1 + 0.3, A0 - 0.5, 7.9), P(U1 + 0.3, N0, 13.2), P(U0 - 0.3, N0, 13.2)); roof(P(U0 - 0.3, A1 + 0.5, 7.9), P(U1 + 0.3, A1 + 0.5, 7.9), P(U1 + 0.3, N1, 13.2), P(U0 - 0.3, N1, 13.2));
  for (const [u, e] of [[U0, no(E)], [U1, E]] as [number, V2][]) { gable(w.in(lime), [P(u, N0, 16.4), P(u, N1, 16.4), P(u, M, 24.7)], e); gable(w, [P(u, A0, 8.1), P(u, N0, 8.1), P(u, N0, 13)], e); gable(w, [P(u, A1, 8.1), P(u, N1, 8.1), P(u, N1, 13)], e); }
  for (let k = 0; k < 6; k++) { const u = U0 + 3 + 6 * k; for (const [v, e] of [[A0, no(SO)], [A1, SO]] as [number, V2][]) if (!(v < 0 && u > 2)) { lancet(u, v, 2.2, e, 1.25, 1); if (k < 6) buttress(u + 3, v, e, 7); } lancet(u, N0, 13.4, no(SO), 0.75, 0.5); lancet(u, N1, 13.4, SO, 0.75, 0.5); }
  // Chapels along the town side
  { block(R(2.6, 20.4, -14.8, -6.4), g, 6.2); roof(P(2.2, -15.2, 5.9), P(20.8, -15.2, 5.9), P(20.8, -9.9, 10.4), P(2.2, -9.9, 10.4)); roof(P(15.1, -6, 7), P(20.8, -6, 7), P(20.8, -9.9, 10.4), P(15.1, -9.9, 10.4)); for (const [u, e] of [[2.6, no(E)], [20.4, E]] as [number, V2][]) gable(w.in(lime), [P(u, -14.8, 6.1), P(u, -6.4, 6.1), P(u, -6.4, 7), P(u, -9.9, 10.2)], e); for (const u of [5.5, 11.5, 17.5]) lancet(u, -14.8, 1.8, no(SO), 1.1, 0.72); }
  // Choir with its five-sided end
  const c0 = -3.8, c1 = 8.2, apse: V2[] = [[15, c0], [26, c0], [31, c0 + 2.8], [33, M], [31, c1 - 2.8], [26, c1], [15, c1]], world = apse.map(q => f.world(...q)); block(area2(world) > 0 ? world : [...world].reverse(), g, 14.5);
  { const e = apse.map(([u, v]): V2 => u < 20 ? [u, v + Math.sign(v - M) * 0.5] : [u + 0.45, v + Math.sign(v - M) * 0.45]), tip: V2 = [26.5, M]; roof(P(...e[0], 14.1), P(...e[1], 14.1), P(...tip, 22.4), P(15, M, 22.4)); roof(P(...e[6], 14.1), P(...e[5], 14.1), P(...tip, 22.4), P(15, M, 22.4)); for (const [a, c] of [[1, 2], [2, 3], [3, 4], [4, 5]]) roof(P(...e[a], 14.1), P(...e[c], 14.1), P(...tip, 22.4)); }
  for (const [a, c] of [[1, 2], [2, 3], [3, 4], [4, 5]]) { const m = mid(apse[a], apse[c]), d: V2 = [m[0] - 26, m[1] - M], l = len(apse[a], apse[c]), n: V2 = [Math.abs(apse[c][1] - apse[a][1]) / l, Math.sign(d[1]) * Math.abs(apse[c][0] - apse[a][0]) / l], out: V2 = [E[0] * n[0] + SO[0] * n[1], E[1] * n[0] + SO[1] * n[1]]; lancet(...m, 3.6, out, 1, 1.5); }
  for (const u of [18, 23]) { lancet(u, c1, 3.6, SO, 1.15, 1.5); if (u > 20) lancet(u, c0, 3.6, no(SO), 1.15, 1.5); } for (const [u, v, x, y] of [[26, c1, 0.4, 0.9], [26, c0, 0.4, -0.9], [31, c1 - 2.8, 0.85, 0.5], [31, c0 + 2.8, 0.85, -0.5]]) { const l = Math.hypot(x, y); buttress(u, v, [(E[0] * x + SO[0] * y) / l, (E[1] * x + SO[1] * y) / l], 11.5, 2); } buttress(20.5, c1, SO, 11.5);
  // The tower
  const T0 = -30, T1 = -20.8, S0 = M - 5.2, S1 = M + 5.2, tc: V2 = [(T0 + T1) / 2, M], ring4 = (k: number) => R(tc[0] - 4.6 * k, tc[0] + 4.6 * k, M - 5.2 * k, M + 5.2 * k); block(R(T0, T1, S0, S1), g, 34); block(ring4(0.93), 34, 45); for (const [y, k] of [[13, 1.03], [24, 1.03], [34, 1.05], [45, 1.0]]) t.in('#c9c0ab').prism(ring4(k), y - 0.25, y + 0.3);
  for (const [u, v, e] of [[T0, M, no(E)], [tc[0], S0, no(SO)], [tc[0], S1, SO], [T1, M, E]] as [number, number, V2][]) { const far = (k: number): [number, number] => [tc[0] + (u - tc[0]) * k, M + (v - M) * k], sidew = Math.abs(u - tc[0]) > 1 ? [0, 1.75] : [1.6, 0]; if (e !== E as V2 || u !== T1) lancet(u, v, 15.5, e, 0.9, 1); if (u !== T1) { lancet(u, v, 26, e, 0.8, 0.95); } for (const s of [-1, 1]) lancet(far(0.93)[0] + sidew[0] * s, far(0.93)[1] + sidew[1] * s, 35.6, e, 1.1, 1.35); }
  { const at = up(f.world(T0, M), 0); b.thing('door', [at[0], ground(at[0], at[2]) + 0.1, at[2]], [no(E)[1], -no(E)[0]], no(E), 2.2, 1.7, '#5b4632'); lancet(T0, M, 6.5, no(E), 1.4, 0.9); } for (const v of [S0 + 0.7, S1 - 0.7]) buttress(T0, v, no(E), 20, 2.6, 1.5); for (const u of [T0 + 0.7, T1 - 0.8]) { buttress(u, S0, no(SO), 20, 2.4, 1.5); buttress(u, S1, SO, 20, 2.4, 1.5); }
  // Four little towers, and the spire between them
  const metal = '#6d7f78', spike = (c: V2, r: number, y0: number, y1: number, y2: number, n = 8) => { if (y1 > y0) t.in('#cfc6b2').drum(c, r, r, y0, y1, n); t.in(metal).drum(c, r * 1.15, 0.03, y1, y2, n); }; for (const u of [-1, 1]) for (const v of [-1, 1]) spike(f.world(tc[0] + u * 3.9, M + v * 4.45), 0.62, 44, 48.2, 52.5);
  for (let k = 0; k < 4; k++) { const e = [no(E), E, no(SO), SO][k], along: V2 = [-e[1], e[0]], r = k < 2 ? 4.25 : 4.8, wd = k < 2 ? 3.4 : 2.9, c = f.world(...tc), q = (s: number, y: number, d = 0): P3 => [c[0] + e[0] * (r + d) + along[0] * s, y, c[1] + e[1] * (r + d) + along[1] * s]; b.flat(w.in(lime), [q(-wd, 45), q(wd, 45), q(0, 49)], [e[0], 0, e[1]]); b.flat(w, [q(-wd, 45, -0.3), q(wd, 45, -0.3), q(0, 49, -0.3)], [-e[0], 0, -e[1]]); t.in('#cfc6b2').bar(q(-wd, 45.1), q(0, 49.1), 0.34).bar(q(wd, 45.1), q(0, 49.1), 0.34); }
  { const c = f.world(...tc), n = 8, q = (r: number, y: number) => Array.from({ length: n }, (_, i): P3 => { const a = f.turn + (i + 0.5) / n * Math.PI * 2; return [c[0] + Math.cos(a) * r, y, c[1] + Math.sin(a) * r]; }); const lo = q(4.5, 45), hi = q(0.12, 64); t.in(metal).loft(lo, hi); b.solid.loft(lo, hi); for (let i = 0; i < n; i++) t.in('#5d6e68').bar(lo[i], hi[i], 0.12); t.in('#c9a24a').drum(c, 0.32, 0.32, 63.8, 64.3, 8).bar([c[0], 64, c[1]], [c[0], 66.4, c[1]], 0.12).bar([c[0] - E[0] * 0.6, 65.5, c[1] - E[1] * 0.6], [c[0] + E[0] * 0.6, 65.5, c[1] + E[1] * 0.6], 0.12); }
}

let made: Town | null = null;
export function buildTown(): Town {
  if (made) return made; const b = new Builder(); data.buildings.forEach((h, i) => { const p = h.p as V2[], a = Math.abs(area2(p)) / 2; house(b, i, p, style(i, a, p[0])); }); church(b);
  // The low range beside the New Castle gets the roof it lacked; the New Castle gets glass in its windows, a cornice and chimneys.
  const base = style(3, 300, [100, 0]); house(b, 900, LINK_BUILDING.p, { ...base, skin: 'house', storeys: 1, roof: 'tile', top: CLAY[2], pitch: 0.7, ends: 1, dormers: 0, chimneys: 1, wall: '#d9c79c', trim: '#e2dccb' }, { floor: 0, eaves: LINK_BUILDING.eaves + 0.05, bare: true });
  { const F = museumFrame, wall = NEW_CASTLE.p.map(p => F.local(p)), edge = (u: number, side: number) => { const hit: number[] = []; wall.forEach((a, i) => { const c = wall[(i + 1) % 4]; if ((a[0] > u) !== (c[0] > u)) hit.push(a[1] + (c[1] - a[1]) * (u - a[0]) / (c[0] - a[0])); }); return side < 0 ? Math.min(...hit) : Math.max(...hit); }, o = F.world(0, 0), X = F.world(1, 0), Y = F.world(0, 1), u: V2 = [X[0] - o[0], X[1] - o[1]], v: V2 = [Y[0] - o[0], Y[1] - o[1]], put = (q: number, side: number, d: number, y: number, w: number, h: number, glass: boolean) => { const out: V2 = [v[0] * side, v[1] * side], along: V2 = side > 0 ? u : no2(u), at = up(F.world(q, edge(q, side) + side * d), y); b.thing('window', at, along, out, w / 1.05, h / 1.5, '#e9e3d4'); if (glass) b.thing('glass', at, along, out, w / 1.05, h / 1.5, '#ffffff'); b.thing('casing', up(F.world(q, edge(q, side)), y), along, out, w / 1.05, h / 1.5, '#e2dac6'); };
    for (const { side, below, above } of CASTLE_WINDOWS) { for (const q of above) put(q, side, -0.008, 4.9, 1.1, 1.8, true); for (const q of below) put(q, side, -0.008, 1.1, 1.2, 1.8, false); }
    const n = NEW_CASTLE.p, c = mid(mid(n[0], n[1]), mid(n[2], n[3])), t = b.skin.paint; for (let k = 0; k < 4; k++) { const s = new Side(b, n[k], n[(k + 1) % 4], c); t.in('#e2dac6'); s.slab(t, -0.2, s.L + 0.2, 0, 0.2, NEW_CASTLE.eaves - 0.5, NEW_CASTLE.eaves - 0.25); s.slab(t, -0.4, s.L + 0.4, 0, 0.42, NEW_CASTLE.eaves - 0.26, NEW_CASTLE.eaves - 0.02); if (k === 0 || k === 2) s.slab(t, 0, s.L, 0, 0.07, 4.05, 4.25); }
    for (const q of [-7, 0.5, 6]) { const g = new Frame(F.world(q, -0.6), F.turn); b.skin.brick.in('#ffffff').box(g, -0.5, 0.5, -0.3, 0.3, 11, 16.3).box(g, -0.58, 0.58, -0.38, 0.38, 15.8, 16); t.in('#8b867b').box(g, -0.6, 0.6, -0.4, 0.4, 16.3, 16.4); } }
  return made = { skin: b.skin, things: b.things, solid: b.solid.geometry() };
}
const no2 = (v: V2): V2 => [-v[0], -v[1]];
/** How paved the ground is here: 0 meadow, 1 trodden earth, 2 cobbles. */
export function paving(x0: number, z0: number, x1: number, z1: number, set: (x: number, z: number, k: number) => void, step: number) {
  [...all, data.church as V2[]].forEach(p => { const xs = p.map(q => q[0]), zs = p.map(q => q[1]), east = xs[0] > 20, R = east ? 11 : 4; for (let x = Math.max(x0, Math.ceil((Math.min(...xs) - R - x0) / step) * step + x0); x <= Math.min(x1, Math.max(...xs) + R); x += step) for (let z = Math.max(z0, Math.ceil((Math.min(...zs) - R - z0) / step) * step + z0); z <= Math.min(z1, Math.max(...zs) + R); z += step) { const d = inside(x, z, p) ? 0 : edgeDist(x, z, p); if (d < R) set(x, z, (east ? 2 : 1.1) * Math.min(1, (R - d) / 4)); } });
}

/** The small things, each made once. Widths and heights are for a window of 1.05 by 1.5 m. */
export function models(): Record<Thing, THREE.BufferGeometry> {
  const F = new Frame([0, 0], 0), w = 0.525, h = 1.5, win = new Paint(), box = (o: Paint, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => o.box(F, x0, x1, z0, z1, y0, y1), D = 0.17, B = 0.012;
  // The lining stands a finger inside the hole in the wall, and the casing a little further in: two faces in one place would flicker.
  win.in('#d8d2c4'); for (const s of [-1, 1]) box(win, s < 0 ? -w : w - B, s < 0 ? -w + B : w, 0, h, 0.01 - D, -0.002); { const y = h - B, a = 0.01 - D, b = -0.002; win.quad([-w, y, a], [w, y, a], [w, y, b], [-w, y, b]); win.quad([-w, y, b], [w, y, b], [w, h, b], [-w, h, b]); }
  win.in('#ffffff'); const z0 = -D, z1 = -0.09; for (const s of [-1, 1]) box(win, s < 0 ? -w : w - 0.065, s < 0 ? -w + 0.065 : w, 0, h, z0, z1); box(win, -w, w, 0, 0.07, z0, z1); box(win, -w, w, h - 0.065, h, z0, z1); box(win, -0.04, 0.04, 0, h, z0, z1 + 0.012); box(win, -w, w, 1.02, 1.085, z0, z1 + 0.012); if (!LITE) for (const s of [-1, 1]) box(win, s < 0 ? -w : 0, s < 0 ? 0 : w, 0.52, 0.55, z0, z1 - 0.03); win.in('#8d8a84'); box(win, -w - 0.06, w + 0.06, -0.05, 0.012, -0.1, 0.075);
  const cas = new Paint().in('#ffffff'); for (const s of [-1, 1]) box(cas, s < 0 ? -w - 0.14 : w - 0.02, s < 0 ? -w + 0.02 : w + 0.14, -0.05, h + 0.02, -0.01, 0.04); box(cas, -w - 0.17, w + 0.17, h - 0.02, h + 0.16, -0.01, 0.05); box(cas, -w - 0.24, w + 0.24, h + 0.16, h + 0.21, -0.01, 0.12); box(cas, -w - 0.17, w + 0.17, -0.17, -0.05, -0.01, 0.045);
  const sh = new Paint(); for (const s of [-1, 1]) { const a = s < 0 ? -w - 0.68 : w + 0.16, b = a + 0.52; sh.in('#ffffff'); box(sh, a, b, 0, h, 0.01, 0.05); sh.in('#d2d2d2'); for (const y of [0.09, 0.8]) box(sh, a + 0.07, b - 0.07, y, y + 0.6, 0.05, 0.062); }
  const door = new Paint().in('#e8e2d4'); for (const s of [-1, 1]) box(door, s < 0 ? -0.72 : 0.56, s < 0 ? -0.56 : 0.72, -0.02, 2.62, -0.01, 0.09); box(door, -0.78, 0.78, 2.56, 2.74, -0.01, 0.13); box(door, -0.56, 0.56, 2.08, 2.16, 0, 0.07); door.in('#ffffff'); box(door, -0.56, 0.56, 0, 2.1, 0, 0.035); door.in('#cfcfcf'); for (const s of [-1, 1]) for (const [a, b] of [[0.14, 0.8], [0.95, 1.95]]) box(door, s * 0.28 - 0.19, s * 0.28 + 0.19, a, b, 0.035, 0.055); door.in('#1b1f22'); box(door, -0.56, 0.56, 2.16, 2.56, 0, 0.02); door.in('#e8e2d4'); for (const x of [-0.2, 0.2]) box(door, x - 0.018, x + 0.018, 2.16, 2.56, 0.02, 0.04); door.in('#b99a55'); box(door, 0.06, 0.1, 1.02, 1.16, 0.035, 0.09);
  // A pointed church window, 1.4 by 4.4 m
  const half = 0.7, spring = 3.2, arch = (n: number, r = half) => Array.from({ length: n + 1 }, (_, i): V2 => { const a = Math.PI / 3 * (i / n), R = 2 * half + (r - half); return [-half + R * Math.cos(a), spring + R * Math.sin(a)]; }), lan = new Paint().in('#ffffff'), n = LITE ? 4 : 8, A = arch(n, half + 0.08); for (const s of [-1, 1]) { lan.bar([s * (half + 0.08), 0, 0.02], [s * (half + 0.08), spring, 0.02], 0.2); for (let i = 0; i < n; i++) lan.bar([s * Math.max(0, A[i][0]), A[i][1], 0.02], [s * Math.max(0, A[i + 1][0]), A[i + 1][1], 0.02], 0.2); } box(lan, -half - 0.22, half + 0.22, -0.16, 0, 0, 0.2); lan.in('#b9b09c'); box(lan, -0.045, 0.045, 0, spring + 0.7, 0, 0.06); for (const y of [1.05, 2.1, spring]) box(lan, -half, half, y - 0.025, y + 0.025, 0, 0.045);
  const pane = (pts: V2[], z: number, W: number, H: number, dark = 0) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))), p = g.attributes.position; g.translate(0, 0, z); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) / W + 0.5, p.getY(i) / H]).flat(), 2)); g.setAttribute('high', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(dark), 1)); return g; }, a = arch(n);
  return { window: win.painted(), casing: cas.painted(), shutter: sh.painted(), door: door.painted(), lancet: lan.painted(), glass: pane([[-w, 0], [w, 0], [w, h], [-w, h]], -0.135, 1.05, 1.5), lancetGlass: pane([[-half, 0], [half, 0], ...a, ...[...a].reverse().slice(1).map(([x, y]): V2 => [-x, y])], 0.012, 1.4, 4.4, 1) };
}
