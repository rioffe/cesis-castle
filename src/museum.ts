// The town museum in the New Castle as it might have been in 1984: the counts' furniture, Soviet display cases, things out of the ground, and a big oak door.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { LITE } from './device';
import { bouquet } from './bouquet';
import { Frame } from './solid';
import { MUSEUM as U, NEW_CASTLE, type V2 } from './layout';
import { museumFrame as F } from './interiors';
import { paper } from './look';
import type { Indoors } from './art';
import { figurines, framed, isPainting, paintingAt, modelsFrom, shapeOf, stoveFrom, thing, useThings, type Model, type Painting, type Thing } from './things';
import { BOARD, BOOKS, HUNG, MAPS, PORTRAITS, STUDIES, type Hung, type Study, type OldMap, type Portrait, type Pages, labelSheet, museumSheet, type Piece } from './museumArt';
import type { Paint } from './props';
import { relief, SCALE, SIZE, type Real, type Relief } from './relief';

const TAU = Math.PI * 2, Y = U.floor, T = U.tower, hash = (n: number) => { const s = Math.sin(n * 91.3 + 17.7) * 43758.5; return s - Math.floor(s); };
/** The entrance, half its width and the height of its leaves and of the glass over them; how deep in the wall it hangs. */
const HINGE = 0.035, DOOR = { w: 0.95, leaf: 2.36, top: 3, v: -8.42, out: -8.947 };
const walls = NEW_CASTLE.p.map(p => F.local(p));
/** Where the outside of the wall is, at u: on the yard side (-1) or the other (1). */
const outer = (u: number, side: number) => { const hit: number[] = []; walls.forEach((a, i) => { const b = walls[(i + 1) % 4]; if ((a[0] > u) !== (b[0] > u)) hit.push(a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])); }); return side < 0 ? Math.min(...hit) : Math.max(...hit); };
const WINDOWS: [number, number][] = [...[U.a, U.b].flatMap(([a, b]) => [0.22, 0.5, 0.78].flatMap(k => { const u = a + (b - a) * k; return u < 9 ? [[u, 1], [u, -1]] : [[u, 1]]; })), ...U.hallWindows.map(u => [u, 1])] as [number, number][];

/** Where the model of the castle stands: u0, u1, v0, v1. */
const MODEL = [6.1, 9.22, -2.92, -0.66];
// ---------------------------------------------------------------- What you bump into: u0, u1, v0, v1, height
const SOLID: [number, number, number, number, number, number?][] = [
  [-10.4, -7.2, -2.2, -1.3, 1.2], [-10.4, -7.2, 1.4, 2.3, 1.2], [6.6, 9.4, 0.6, 1.4, 1.2], [MODEL[0], MODEL[1], MODEL[2], MODEL[3], 1.3], // display cases
  [-1.2, 1.2, -0.4, 0.4, 1], [-2.85, -2.35, 0.6, 2.8, 0.45], [-12.8, -11.87, 6.4, 6.8, 1.3], [-12.8, -12.4, 5.87, 6.8, 1.3], [-12.8, -12.05, 6.05, 6.8, 2.9], [-0.34, 0.34, 6.34, 6.8, 2.2], [2.72, 3, 0.45, 2.75, 1.2], [1.98, 2.82, -7.22, -6.58, 0.35], // ticket desk, bench, stove, clock, coats, slippers
  [-12.15, -12.1, -1.4, 0.4, 0.8], [-12.75, -12.1, -6.6, -5.1, 1.2], [-9, -7.2, -7.65, -6.72, 0.95], [-8.5, -7.7, -6.6, -5.8, 0.78], [-9.42, -8.82, -6.35, -5.75, 1], [-7.38, -6.78, -6.3, -5.7, 1], [-4.12, -3.44, -0.34, 0.34, 1.15], [-12.7, -12.3, 2.9, 3.3, 1.5], [-9.75, -9.05, 6.35, 6.8, 0.9], [-7.15, -6.45, 6.35, 6.8, 0.9], // rope, piano, sofa, tea table and its chairs, globe, bust, consoles
  [3.45, 4.5, -1.55, 0.45, 0.9], [5.8, 6.5, 6.18, 6.8, 2], [7.9, 8.6, 6.18, 6.8, 2], [10.2, 10.95, 5.9, 6.75, 2], [10.18, 10.95, -0.42, 0.52, 1.8], [3.45, 4.3, -7.6, -6.8, 1.8], [-2.95, -2.18, -3.42, -2.48, 1.8], [2.18, 2.95, -3.42, -2.48, 1.8], [10.32, 10.97, -6.75, -5.75, 0.7], [10.15, 10.9, 4.75, 5.5, 1], [9.35, 10.45, -7.7, -7.12, 1.1], // cannon, cupboards, costume, armour, chest, spinning wheel, stone
];
/** The library's two bookcases: towards where the middle of each stands, between the doorway and the stair. */
const SHELVES = [1.02, -2.06], TABLE: V2 = [T.u - 0.15, T.v + 1.45];
export function museumSolids(o: Paint) {
  o.in('#8a745a'); for (const [a, b, c, d, h, y = Y] of SOLID) o.box(F, a, b, c, d, y, y + h);
  for (const a of SHELVES) for (let i = 0; i < 9; i++) o.box(new Frame(F.world(T.u, T.v), F.turn + a + (i - 4) * 0.215), 2.52, 2.98, -0.31, 0.31, Y, Y + 2.5); o.box(F, TABLE[0] - 0.4, TABLE[0] + 0.4, TABLE[1] - 0.4, TABLE[1] + 0.4, Y, Y + 0.76);
  o.box(F, DESK.u - 0.72, DESK.u + 0.72, DESK.v - 0.31, DESK.v + 0.31, T.study, T.study + 0.82).box(F, STUDY_GLOBE[0] - 0.27, STUDY_GLOBE[0] + 0.27, STUDY_GLOBE[1] - 0.27, STUDY_GLOBE[1] + 0.27, T.study, T.study + 1.2).box(F, T.u + 0.6, T.u + 1.2, T.v + 1.55, T.v + 2.15, Y, Y + 1.1);
  for (let i = 0; i < 9; i++) o.box(new Frame(F.world(T.u, T.v), F.turn + STUDY_SHELF + (i - 4) * 0.215), 2.88, 3.38, -0.35, 0.35, T.study, T.study + 2.5);
  for (const a of STUDY_WINDOWS) o.box(new Frame(F.world(T.u, T.v), F.turn + a), 3.9, 4, -0.62, 0.62, T.study + 0.95, T.study + 2.65); // glass keeps you in
  o.box(F, -1.55, 1.55, DOOR.out - 0.9, DOOR.out, -0.3, Y - 0.01);
}

// ---------------------------------------------------------------- Building
type Stuff = 'oak' | 'plain' | 'gloss' | 'metal' | 'velvet' | 'glass' | 'glow' | 'art' | 'pic' | 'rug' | 'tag' | 'globe' | 'map' | 'page' | 'notice' | 'face' | 'gallery' | 'prints' | 'study' | 'cloth' | 'model' | 'stove' | 'dress' | 'desk' | 'table' | 'shelf' | 'till' | 'crystal' | 'thing' | 'mini' | 'land' | 'flower'; const FLAT = ['land', 'art', 'pic', 'rug', 'tag', 'globe', 'map', 'page', 'notice', 'face', 'gallery', 'prints', 'study', 'cloth', 'model', 'stove', 'dress', 'desk', 'table', 'shelf', 'till']; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Puts the part a of a sheet on a shape. */
const paint = (g: THREE.BufferGeometry, a: readonly number[]) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, a[0] + (a[1] - a[0]) * uv.getX(i), a[2] + (a[3] - a[2]) * uv.getY(i)); return g; };
/** The shapes that are fetched. shelf: in metres, round the middle of the room (tools/shelf.py). */
interface Stock { tags: Record<string, [number, number, number, number]>; ladies: THREE.BufferGeometry[]; models: Record<Model, THREE.BufferGeometry>; stove: THREE.BufferGeometry; dress: THREE.BufferGeometry; desk: Record<'desk' | 'drawer', THREE.BufferGeometry>; table: THREE.BufferGeometry; shelf: THREE.BufferGeometry; till: THREE.BufferGeometry; studies: Record<Study, THREE.BufferGeometry> }
/** Collects shapes, each with a colour, to be drawn as one mesh for each material. x along the building, z across it, y up. */
class Kit {
  private bag: Partial<Record<Stuff, THREE.BufferGeometry[]>> = {}; private m = new THREE.Matrix4(); private c = new THREE.Color(); private n = 0;
  constructor(readonly sheet: Record<Piece, [number, number, number, number]>, private stock?: Stock) {}
  private get got() { if (!this.stock) throw new Error('not here yet'); return this.stock; }
  get tags() { return this.got.tags; } get ladies() { return this.got.ladies; } get models() { return this.got.models; } get stove() { return this.got.stove; } get dress() { return this.got.dress; } get desk() { return this.got.desk; } get table() { return this.got.table; } get shelf() { return this.got.shelf; } get till() { return this.got.till; } get studies() { return this.got.studies; }
  /** Work in a place of its own: moved, turned and sized. */
  in(x: number, y: number, z: number, turn: number, f: () => void, size = 1, tip = 0, roll = 0) { const was = this.m.clone(); this.m.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, turn, roll, 'YXZ')), V(size, size, size))); f(); this.m.copy(was); return this; }
  put(s: Stuff, g: THREE.BufferGeometry, col = '#ffffff', x = 0, y = 0, z = 0, turn = 0, tip = 0, roll = 0) {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const p = g.attributes.position, k = p.count, N = g.attributes.normal, seed = hash(++this.n) * 40;
    if (s === 'oak') { g.computeBoundingBox(); const b = g.boundingBox!.getSize(V(0, 0, 0)), long = b.x >= b.y && b.x >= b.z ? 0 : b.y >= b.z ? 1 : 2, uv = new Float32Array(k * 2); for (let i = 0; i < k; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)].map(Math.abs), side = [0, 1, 2].filter(a => a !== long).sort((e, f) => n[e] - n[f])[0]; uv[i * 2] = q[long] + seed; uv[i * 2 + 1] = q[side] + seed * 1.7 + (n[side] > 0.5 ? q[3 - long - side] : 0); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); } else if (s === 'thing' || s === 'mini') { /* has its own */ } else if (s === 'velvet') { const uv = g.attributes.uv; if (uv) { g.computeBoundingBox(); const b = g.boundingBox!.getSize(V(0, 0, 0)); for (let i = 0; i < k; i++) uv.setXY(i, uv.getX(i) * Math.max(b.x, b.z), uv.getY(i) * Math.max(b.y, 0.2)); } } else if (!FLAT.includes(s)) g.deleteAttribute('uv');
    this.c.set(col); if (s === 'oak') this.c.multiplyScalar(0.88 + 0.24 * hash(this.n + 0.5)); const C = new Float32Array(k * 3); for (let i = 0; i < k; i++) this.c.toArray(C, i * 3); if (s !== 'glass' && !FLAT.includes(s) && !g.userData.painted) g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, turn, roll, 'YXZ')), V(1, 1, 1)).premultiply(this.m)); (this.bag[s] ??= []).push(g); return this;
  }
  /** A box by its middle and its size, edges taken off. */
  box(s: Stuff, col: string, x: number, y: number, z: number, w: number, h: number, d: number, turn = 0, tip = 0, roll = 0) { const e = Math.min(w, h, d), less = Math.min(0.0003 * (1 + this.n % 6), e * 0.1); w -= less; h -= less; d -= less; // no two pieces quite the same size: faces that share a place flicker
    return this.put(s, LITE || e < 0.02 || s === 'glow' ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(0.012, e * 0.22)), col, x, y, z, turn, tip, roll); }
  /** Turned on a lathe: radius and height by turns. */
  turn(s: Stuff, col: string, x: number, y: number, z: number, prof: number[], n = 20, sx = 1, sz = 1) { const q: THREE.Vector2[] = []; for (let i = 0; i < prof.length; i += 2) q.push(new THREE.Vector2(Math.max(1e-4, prof[i]), prof[i + 1])); const g = new THREE.LatheGeometry(q, LITE ? Math.max(8, n >> 1) : n); g.scale(sx, 1, sz); return this.put(s, g, col, x, y, z); }
  ball(s: Stuff, col: string, x: number, y: number, z: number, r: number, ky = 1, kz = 1) { const g = new THREE.SphereGeometry(r, LITE ? 8 : 14, LITE ? 6 : 10); g.scale(1, ky, kz); return this.put(s, g, col, x, y, z); }
  tube(s: Stuff, col: string, pts: number[][], r: number, n = 16, m = 7) { return this.put(s, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2]))), LITE ? n >> 1 : n, r, LITE ? 5 : m), col); }
  rod(s: Stuff, col: string, a: number[], b: number[], r: number, r1 = r, n = 8) { const p = V(a[0], a[1], a[2]), q = V(b[0], b[1], b[2]), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r1, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return this.put(s, g, col, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); }
  /** A flat shape with some thickness, standing up, its back at z = 0. */
  cut(s: Stuff, col: string, pts: number[][], d: number, x = 0, y = 0, z = 0, turn = 0, tip = 0, roll = 0) { const h = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); return this.put(s, new THREE.ExtrudeGeometry(h, { depth: d, bevelEnabled: false }), col, x, y, z, turn, tip, roll); }
  /** A piece off the painted sheet, upright, facing +z. */
  art(id: Piece | Painting | OldMap | Portrait | Hung, x: number, y: number, z: number, w: number, h: number, turn = 0, tip = 0, bend?: (x: number, y: number) => number) { const g = new THREE.PlaneGeometry(w, h, bend ? 12 : 1, bend ? 10 : 1), hung = HUNG[id as Hung], old = id in MAPS, face = id in PORTRAITS, painted = !old && !face && !hung && isPainting(id as Painting); paint(g, hung ? hung.slice(1) as number[] : old ? MAPS[id as OldMap] : face ? PORTRAITS[id as Portrait] : painted ? paintingAt(id as Painting) : this.sheet[id as Piece]); if (bend) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, bend(p.getX(i) / w + 0.5, p.getY(i) / h + 0.5)); g.computeVertexNormals(); } return this.put(hung ? hung[0] : painted ? /^(rug|runner|tapestry)/.test(id) ? 'rug' : 'pic' : old ? 'map' : face ? 'face' : 'art', g, '#fff', x, y, z, turn, tip); }
  /** The card for a picture. */
  tag(id: string, x: number, y: number, z: number, w = 0.21, turn = 0) { return this.put('tag', paint(new THREE.PlaneGeometry(w, w * 0.565), this.tags[id]), '#fff', x, y, z, turn); }
  /** A thing made from its picture (tools/gallery.py): upright, its back at z = 0, or lying on its back. */
  study(id: Study, x: number, y: number, z: number, turn = 0, tip = 0, roll = 0, size = 1) { return this.put(/^(coat|slip|stone|umb)/.test(id) ? 'cloth' : 'study', this.studies[id].clone().scale(size, size, size), '#fff', x, y, z, turn, tip, roll); }
  /** The same, lying down, its middle at x, z. */
  lay(id: Study, x: number, y: number, z: number, turn = 0, size = 1) { const g = this.studies[id].clone(); g.computeBoundingBox(); const b = g.boundingBox!; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0); g.scale(size, size, size); return this.put('study', g, '#fff', x, y, z, turn, -Math.PI / 2); }
  /** One of the big models. */
  model(id: Model, x: number, y: number, z: number, size: number, turn = 0, tip = 0, roll = 0) { return this.put('model', this.models[id].clone().scale(size, size, size), '#fff', x, y, z, turn, tip, roll); }
  /** Something scanned. size: one number, or how wide, high and deep against the real one. */
  thing(id: Thing, x: number, y: number, z: number, turn = 0, size: number | [number, number, number] = 1, tint = '#ffffff', tip = 0, roll = 0) { const g = thing(id), q = typeof size === 'number' ? [size, size, size] : size; g.scale(q[0], q[1], q[2]); return this.put('thing', g, tint, x, y, z, turn, tip, roll); }
  build(mats: Partial<Record<Stuff, THREE.Material>>, shade: boolean) { const g = new THREE.Group(); for (const [k, l] of Object.entries(this.bag) as [Stuff, THREE.BufferGeometry[]][]) { for (const q of l) for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color', 'high'].includes(n)) q.deleteAttribute(n); const m = new THREE.Mesh(mergeGeometries(l), mats[k]); m.castShadow = shade && k !== 'glass' && k !== 'glow'; m.receiveShadow = true; m.name = k; if (k === 'glass') m.renderOrder = 2; g.add(m); } this.bag = {}; return g; }
}

const OAK = '#8a5a34', DARK = '#4f3120', WALNUT = '#6a4229', BRASS = '#b08a4a', GOLD = '#bd9450', IRON = '#5a5a5c', STEEL = '#c3c8cc', SILVER = '#dfe2e4', WHITE = '#ece7d9', RED = '#7c2627';

// ---------------------------------------------------------------- Pieces
/** One leaf of the entrance, hung at x = 0 and reaching to +x (s = 1) or -x. Outside is -z. */
function leaf(k: Kit, s: number) {
  const w = DOOR.w - HINGE - 0.002, h = DOOR.leaf, // the two meet in the middle and never share a place: that flickers
    b = (c: string, x: number, y: number, z: number, a: number, e: number, d: number) => k.box('oak', c, s * x, y, z, a, e, d), wood = '#94602f', deep = '#7c4d27', pale = '#a66f3a';
  for (let i = 0; i < 6; i++) b(deep, (i + 0.5) * w / 6, h / 2, 0.012, w / 6 - 0.004, h - 0.02, 0.034); b('#4a2d17', w / 2, h / 2, 0.012, w - 0.02, h - 0.03, 0.022); // boards, and no daylight between them
  for (const z of [-0.022, 0.044]) { for (const x of [0.065, w - 0.065]) b(wood, x, h / 2, z, 0.13, h, 0.036); for (const [y, t] of [[0.13, 0.26], [1, 0.17], [h - 0.09, 0.18]]) b(wood, w / 2, y, z, w - 0.26, t, 0.034); }
  const p0 = 0.13, p1 = w - 0.13, mid = w / 2; // panels: a raised diamond below, two tall fields above
  const frame = (a: number, c: number, y0: number, y1: number) => { for (const [x, y, ww, hh] of [[(a + c) / 2, y0 + 0.014, c - a, 0.028], [(a + c) / 2, y1 - 0.014, c - a, 0.028], [a + 0.014, (y0 + y1) / 2, 0.028, y1 - y0], [c - 0.014, (y0 + y1) / 2, 0.028, y1 - y0]]) { b(pale, x, y, -0.03, ww, hh, 0.03); b(pale, x, y, 0.052, ww, hh, 0.03); } };
  frame(p0, p1, 0.26, 0.915); frame(p0, p1, 1.085, h - 0.18); for (const z of [-0.012, 0.036]) { b(wood, mid, 0.59, z, p1 - p0 - 0.13, 0.52, 0.026); b(wood, mid, 1.635, z, p1 - p0 - 0.13, 0.94, 0.026); }
  for (const z of [-1, 1]) { const g = new THREE.CylinderGeometry(0.02, 0.235, 0.035, 4, 1); g.rotateX(Math.PI / 2 * z); g.scale(0.92, 1, 1); k.put('oak', g, pale, s * mid, 0.59, z < 0 ? -0.044 : 0.068); }
  // A carved sun over a sheaf, as on old doors in these parts
  { const cy = 1.42; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12, r = 0.27; k.box('oak', i % 2 ? pale : wood, s * mid + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, -0.032, r * 0.72, 0.03, 0.02, 0, 0, a); } const g = new THREE.SphereGeometry(0.075, 14, 8); g.scale(1, 1, 0.4); k.put('oak', g, pale, s * mid, cy, -0.034); for (let i = 0; i < 5; i++) b(i % 2 ? pale : wood, mid + (i - 2) * 0.095, 1.24, -0.033, 0.055, 0.19, 0.02); for (const [y, r] of [[1.9, 0.07]]) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = new THREE.SphereGeometry(r * 0.55, 8, 6); q.scale(1, 0.45, 0.4); k.put('oak', q, pale, s * mid + Math.cos(a) * r, y + Math.sin(a) * r, -0.032, 0, 0, a); } k.ball('metal', '#8a8178', s * mid, 1.9, -0.036, 0.018); }
  // Iron: straps, studs, a plate against boots, a ring to pull and a lock
  for (const y of [0.42, 2.02]) { k.cut('metal', IRON, [[0, -0.03], [0.44, -0.02], [0.5, -0.045], [0.6, 0], [0.5, 0.045], [0.44, 0.02], [0, 0.03]].map(([a, c]) => [a * s, c]), 0.007, 0, y, -0.051); for (const x of [0.06, 0.2, 0.34, 0.5]) k.ball('metal', '#6d6b6a', s * x, y, -0.053, 0.013, 1, 0.7); k.rod('metal', IRON, [0, y - 0.07, -0.045], [0, y + 0.07, -0.045], 0.016); }
  for (const y of [0.13, 1, h - 0.09]) for (let i = 0; i < 5; i++) k.ball('metal', '#6d6b6a', s * (0.15 + i * (w - 0.3) / 4), y + (y === 0.13 ? 0.085 : 0), -0.041, 0.011, 1, 0.7);
  k.box('metal', '#7a7368', s * mid, 0.085, -0.045, w - 0.05, 0.15, 0.008); const X = w - 0.066; for (const z of [-0.045, 0.067]) { k.box('metal', '#6a665f', s * X, 1.06, z, 0.075, 0.24, 0.006); k.put('metal', new THREE.TorusGeometry(0.05, 0.0085, 8, 22), BRASS, s * X, 1.05, z * 1.32); k.ball('metal', BRASS, s * X, 1.1, z * 1.15, 0.017); k.box('metal', '#1b1a1a', s * X, 0.975, z * 1.08, 0.009, 0.026, 0.004); }
  if (s < 0) for (const z of [-0.047, 0.07]) b(pale, w + 0.005, h / 2, z, 0.05, h - 0.02, 0.022); // the strip that covers the gap
}
/** Everything round the door that does not move. */
function portal(k: Kit) {
  const w = DOOR.w, o = DOOR.out, v = DOOR.v, stone = '#bdb29b', pale = '#cbc1aa', top = DOOR.top + Y;
  for (const s of [-1, 1]) { k.box('plain', stone, s * (w + 0.17), 0.16, o - 0.05, 0.42, 0.36, 0.2).box('plain', pale, s * (w + 0.17), 1.7, o - 0.02, 0.32, 2.76, 0.14).box('plain', stone, s * (w + 0.17), 1.7, o - 0.1, 0.18, 2.4, 0.04).box('plain', stone, s * (w + 0.17), 3.12, o - 0.05, 0.4, 0.12, 0.2); k.box('oak', '#7c4d27', s * (w - 0.004), Y + DOOR.top / 2, v, 0.07, DOOR.top, 0.13); k.box('plain', '#cfc6b0', s * (w - 0.006), Y + DOOR.top / 2, (o + v) / 2 - 0.02, 0.02, DOOR.top, v - o - 0.06); }
  k.box('plain', pale, 0, 3.27, o - 0.04, 2.7, 0.22, 0.18).box('plain', stone, 0, 3.42, o - 0.1, 2.9, 0.08, 0.3).cut('plain', stone, [[-0.13, -0.16], [0.13, -0.16], [0.18, 0.16], [-0.18, 0.16]], 0.08, 0, 3.25, o - 0.2);
  k.box('plain', '#8f8a80', 0, Y - 0.17, o - 0.45, 3.1, 0.32, 0.9).box('plain', '#7e796f', 0, -0.11, o - 1.08, 2.7, 0.26, 0.38).box('plain', '#8a857b', 0, Y + 0.004, (o + v) / 2, w * 2, 0.02, v - o + 0.1).box('plain', '#5b5145', 0, Y + 0.018, o - 0.42, 0.95, 0.02, 0.55); // steps, and a mat of coir
  // The light over the leaves: a fan of glazing bars
  const y0 = Y + DOOR.leaf + 0.05; k.box('oak', '#94602f', 0, y0, v, w * 2, 0.1, 0.12).box('oak', '#94602f', 0, top - 0.03, v, w * 2, 0.07, 0.1); k.put('glass', new THREE.PlaneGeometry(w * 2, top - y0), '#fff', 0, (top + y0) / 2, v); { const hh = top - y0 - 0.08; for (let i = 1; i < 8; i++) { const a = Math.PI * i / 8, r = Math.min(w / Math.max(0.01, Math.abs(Math.cos(a))), hh / Math.sin(a)); k.rod('oak', '#a66f3a', [Math.cos(a) * 0.14, y0 + 0.05 + Math.sin(a) * 0.14, v], [Math.cos(a) * r, y0 + 0.05 + Math.sin(a) * r, v], 0.011); } k.put('oak', new THREE.TorusGeometry(0.15, 0.015, 6, 18, Math.PI), '#a66f3a', 0, y0 + 0.05, v); }
  // A tin canopy on wrought iron, and a lamp under it
  k.cut('metal', '#57605c', [[-1.65, 0], [0, 0.34], [1.65, 0], [1.65, 0.035], [0, 0.375], [-1.65, 0.035]], 0.98, 0, 3.52, o - 1); for (const s of [-1, 1]) { k.rod('metal', IRON, [s * 1.45, 3.54, o], [s * 1.45, 3.54, o - 0.95], 0.016); k.tube('metal', IRON, [[s * 1.45, 2.85, o - 0.01], [s * 1.45, 3.05, o - 0.16], [s * 1.45, 3.3, o - 0.42], [s * 1.45, 3.52, o - 0.85]], 0.014, 14); k.put('metal', new THREE.TorusGeometry(0.11, 0.009, 6, 20), IRON, s * 1.45, 3.33, o - 0.16, Math.PI / 2); k.put('metal', new THREE.TorusGeometry(0.06, 0.008, 6, 16), IRON, s * 1.45, 3.44, o - 0.33, Math.PI / 2); }
  k.rod('metal', IRON, [0, 3.84, o - 0.5], [0, 3.66, o - 0.5], 0.008).turn('metal', '#4c5550', 0, 3.56, o - 0.5, [0.02, 0.12, 0.06, 0.1, 0.16, 0.02, 0.165, 0]).ball('glow', '#ffd9a0', 0, 3.55, o - 0.5, 0.055);
  k.art('enamel', -1.78, 1.85, o - 0.032, 0.72, 0.48, Math.PI).box('metal', '#3c4654', -1.78, 1.85, o - 0.015, 0.74, 0.5, 0.03); k.box('oak', DARK, 1.72, 1.65, o - 0.02, 0.5, 0.68, 0.035);
}
/** A gilt frame round a picture, on a wall behind z = 0. */
function picture(k: Kit, id: Piece | Painting | OldMap | Portrait | Hung, x: number, y: number, z: number, w: number, h: number, turn: number, gilt = true, fat = 0.075, card: [string, number, number] = [id, w / 2 - 0.04, y - h / 2 - 0.24]) {
  k.in(x, y, z, turn, () => { k.art(id, 0, 0, gilt ? 0.012 : 0.02, w + 0.01, h + 0.01); if (gilt) k.put('thing', fat > 0.058 ? framed('frame', w, h, fat / 0.075 * 0.85) : framed('slim', w, h, fat / 0.031 * 1.3), fat > 0.058 ? '#fff4dc' : '#ffffff'); else { for (const s of [-1, 1]) { k.box('oak', DARK, 0, s * (h / 2 + fat / 2 - 0.004), 0.02, w + fat * 2 - 0.008, fat, 0.04).box('oak', DARK, s * (w / 2 + fat / 2 - 0.004), 0, 0.02, fat, h, 0.04).box('metal', GOLD, 0, s * (h / 2 + 0.003), 0.03, w + 0.012, 0.009, 0.024).box('metal', GOLD, s * (w / 2 + 0.003), 0, 0.03, 0.009, h, 0.024); } k.put('glass', new THREE.PlaneGeometry(w, h), '#fff', 0, 0, 0.03); } });
  k.in(x, 0, z, turn, () => k.box('plain', '#d8cdb2', card[1], card[2], -0.003, 0.216, 0.125, 0.008).tag(card[0], card[1], card[2], 0.0035)); // its card
}
/** A card on the wall, for something that hangs there or stands before it. */
const plate1 = (k: Kit, id: string, x: number, y: number, z: number, turn: number) => k.in(x, y, z, turn, () => k.box('plain', '#d8cdb2', 0, 0, 0.004, 0.216, 0.125, 0.008).tag(id, 0, 0, 0.0095));
/** A card folded like a roof, the same on both sides: for cases, lids and plinths. Its foot in the middle at x, y, z. sign: one of the painted ones. */
const wedge = (k: Kit, id: string, x: number, y: number, z: number, w = 0.15, turn = 0, lean = 0.75, sign = 0) => k.in(x, y, z, turn, () => { const H = w * (sign || 0.565) + 0.006, d = H * Math.sin(lean), h = H * Math.cos(lean); k.cut('plain', '#e6dcc4', [[d, 0], [0, h], [-d, 0]], w + 0.006, w / 2 + 0.003, 0, -d / 2, -Math.PI / 2); for (const s of [0, 1]) k.in(0, 0, -d / 2, s * Math.PI, () => k.in(0, h / 2 + 0.0012 * Math.sin(lean), d / 2 + 0.0012 * Math.cos(lean), 0, () => { if (sign) k.art(id as Piece, 0, 0, 0, w, w * sign); else k.tag(id, 0, 0, 0, w); }, 1, -lean)); });
/** The same on a brass stand, for what stands free on the floor. */
const stand = (k: Kit, id: string, x: number, z: number, turn: number) => k.in(x, Y, z, turn, () => { k.turn('metal', BRASS, 0, 0, 0, [0.11, 0, 0.11, 0.008, 0.1, 0.014, 0.02, 0.022, 0.0075, 0.04, 0.0075, 0.86, 0.012, 0.868, 0, 0.872], 24).box('metal', BRASS, 0, 0.872, 0, 0.24, 0.006, 0.14); wedge(k, id, 0, 0.875, 0.005, 0.21, 0, 0.95); });
/** One of the long texts, under glass in a thin frame. */
const panel = (k: Kit, id: string, x: number, y: number, z: number, turn: number, w = 0.66) => k.in(x, y, z, turn, () => { const h = w * 700 / 496; k.put('tag', paint(new THREE.PlaneGeometry(w, h), k.tags[id]), '#fff', 0, 0, 0.012).box('oak', DARK, 0, 0, 0.004, w + 0.03, h + 0.03, 0.008); for (const s of [-1, 1]) k.box('oak', DARK, 0, s * (h / 2 + 0.012), 0.012, w + 0.05, 0.026, 0.024).box('oak', DARK, s * (w / 2 + 0.012), 0, 0.0115, 0.026, h, 0.023); k.put('glass', new THREE.PlaneGeometry(w, h), '#fff', 0, 0, 0.019); });
/** A painted tin sign, screwed on. h: its height against its width. */
const sign = (k: Kit, id: Piece, x: number, y: number, z: number, turn: number, w = 0.4, h = 150 / 264) => k.in(x, y, z, turn, () => { k.box('gloss', '#3a3a38', 0, 0, 0.004, w, w * h, 0.008).art(id, 0, 0, 0.0092, w - 0.004, w * h - 0.004); for (const s of [-1, 1]) k.put('metal', new THREE.CylinderGeometry(0.005, 0.005, 0.003, 12).rotateX(Math.PI / 2), BRASS, s * (w / 2 - 0.016), 0, 0.0105); });
const candle = (k: Kit, x: number, y: number, z: number, s = 1) => { k.turn('plain', '#f1e8d2', x, y, z, [0.011 * s, 0, 0.011 * s, 0.09 * s, 0, 0.092 * s], 8); const g = new THREE.SphereGeometry(0.0165 * s, 8, 8); g.scale(1, 2, 1); k.put('glow', g, '#ffd28a', x, y + 0.115 * s, z); };
/** Brass, candles that are really bulbs, and glass drops. Hangs from the ceiling at y. */
function chandelier(k: Kit, x: number, y: number, z: number, arms = 8, r = 0.46) {
  const S = r / 0.365 * (arms > 6 ? 1.25 : 1.1), T = shapeOf('chandelier'), a = thing('chandelier'), b = a.clone(), P = a.attributes.position, I = a.index!.array, brass: number[] = [], flame: number[] = [];
  for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; (t.every(j => T.bulbs!.some(([q, w, e]) => Math.hypot(P.getX(j) - q[0], P.getZ(j) - e[0]) < 0.022 && P.getY(j) > w[0] + 0.052)) ? flame : brass).push(...t); } // its glass flames are lit
  a.setIndex(brass); b.setIndex(flame); const lit = b.toNonIndexed(); lit.deleteAttribute('high'); for (const g of [a, lit]) g.scale(S, S, S); k.put('thing', a, '#ffffff', x, y, z, 0.3).put('glow', lit, '#ffc479', x, y, z, 0.3);
}
/** Sheet of cloth in folds, hung from y down to y0. */
const drape = (k: Kit, col: string, x: number, y0: number, y1: number, z: number, w: number, gather: number) => { const g = new THREE.PlaneGeometry(w, y1 - y0, LITE ? 14 : 30, LITE ? 5 : 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w + 0.5, t = 0.5 - p.getY(i) / (y1 - y0), tie = Math.exp(-(((t - 0.62) / 0.13) ** 2)); p.setX(i, p.getX(i) * (1 - 0.5 * tie) + gather * w * 0.24 * tie); p.setZ(i, 0.035 * Math.sin(a * 31 + Math.sin(t * 3)) * (0.5 + 0.7 * t) + 0.012 * Math.sin(a * 67 + t * 2)); } g.computeVertexNormals(); const b = g.clone(), ix = b.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } b.computeVertexNormals(); k.put('velvet', g, col, x, (y0 + y1) / 2, z); k.put('velvet', b, col, x, (y0 + y1) / 2, z); k.put('metal', new THREE.TorusGeometry(w * 0.27, 0.009, 6, 18), GOLD, x + gather * w * 0.24, y1 - (y1 - y0) * 0.62, z, 0, Math.PI / 2 - 0.15); };
/** Lining, sill, frame, curtains and a radiator. The wall's face is at z = 0 and the window goes back to z = -deep. */
function windowOf(k: Kit, u: number, side: number, cloth: string | null) {
  const face = side > 0 ? U.v1 : U.v0, deep = Math.abs(outer(u, side) - face) - 0.06, w = 0.6, y0 = 1.1, y1 = 2.9;
  k.in(u, 0, face, side > 0 ? Math.PI : 0, () => {
    for (const s of [-1, 1]) { k.box('plain', WHITE, s * (w - 0.008), 2, -deep / 2, 0.016, 1.8, deep).box('gloss', WHITE, s * (w + 0.055), 2, 0.012, 0.11, 1.98, 0.03).box('gloss', WHITE, s * (w + 0.09), 2, 0.026, 0.03, 1.98, 0.03); } k.box('plain', WHITE, 0, y1 - 0.008, -deep / 2, w * 2, 0.016, deep).box('gloss', WHITE, 0, y0 + 0.012, -deep / 2 + 0.05, w * 2 + (LITE ? 0.12 : 0.26), 0.035, deep + (LITE ? 0.07 : 0.12)).box('gloss', WHITE, 0, y1 + 0.055, 0.016, w * 2 + 0.26, 0.11, 0.036); k.put('glass', new THREE.PlaneGeometry(w * 2, 1.8), '#fff', 0, 2, -deep + 0.04);
    if (cloth) { for (const s of [-1, 1]) drape(k, cloth, s * (w + 0.12), Y + 0.04, 3.2, 0.12, 0.52, s); k.rod('metal', BRASS, [-w - 0.5, 3.23, 0.13], [w + 0.5, 3.23, 0.13], 0.016); for (const s of [-1, 1]) k.ball('metal', GOLD, s * (w + 0.52), 3.23, 0.13, 0.035); const n = 5; for (let i = 0; i < n; i++) { const g = new THREE.SphereGeometry(0.17, 12, 8, 0, TAU, Math.PI / 2, Math.PI / 2); g.scale(0.95, 0.95, 0.24); k.put('velvet', g, cloth, (i - 2) * 0.29, 3.22, 0.16); } }
    if (Math.abs(u) > 3 && !(side < 0 && Math.abs(u + 8.1) < 0.7)) { for (let i = 0; i < 9; i++) k.box('gloss', '#d8d3c4', (i - 4) * 0.085, Y + 0.42, 0.11, 0.06, 0.56, 0.13); k.rod('gloss', '#cfc9b8', [-0.52, Y + 0.18, 0.11], [0.52, Y + 0.18, 0.11], 0.022).rod('gloss', '#cfc9b8', [0.5, Y + 0.18, 0.11], [0.5, Y, 0.06], 0.016); } // central heating
    else if (Math.abs(u) <= 3) k.thing('plant', 0.05, y0 + 0.03, -0.32, u, 0.42); // something green

  });
}
/** The study's two openings, by direction from the middle of the tower; `interiors.ts` cuts them, narrowing outwards. */
const STUDY_WINDOWS = [-1.75, 0.9], openingAt = (r: number) => 1.3 - 0.5 * (r - 2.6) / 6.4;
/** A round-headed window that fills the opening r metres from the middle of the tower. */
function arched(k: Kit, a: number, r: number, handles: boolean) {
  const w = openingAt(r) / 2, h = 1.6, sp = h - w, paint = '#e6e0d0', bow = (o: THREE.Path, e: number, y0: number) => { o.moveTo(-e, y0); o.lineTo(e, y0); o.lineTo(e, sp); o.absarc(0, sp, e, 0, Math.PI, false); o.lineTo(-e, y0); return o; };
  k.in(T.u + Math.cos(a) * r, T.study + 1, T.v + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)), () => {
    const ring = (e: number, i: number, y0: number, y1: number, d: number, z: number) => { const q = bow(new THREE.Shape(), e, y0) as THREE.Shape; q.holes.push(bow(new THREE.Path(), i, y1)); k.put('gloss', new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: false, curveSegments: 14 }), paint, 0, 0, z); };
    ring(w + 0.05, w - 0.05, -0.04, 0.055, 0.09, -0.045); ring(w - 0.045, w - 0.09, 0.05, 0.1, 0.04, -0.012);
    k.put('glass', new THREE.ShapeGeometry(bow(new THREE.Shape(), w - 0.04, 0.05) as THREE.Shape, 14), '#fff', 0, 0, 0.004);
    k.box('gloss', paint, 0, sp, 0, w * 2 - 0.06, 0.07, 0.07).box('gloss', paint, 0, sp / 2 + 0.02, 0, 0.075, sp, 0.062); for (const s of [-1, 1]) for (const y of [0.36, 0.68]) k.box('gloss', paint, s * w / 2, y * sp / 1.03, 0.004, w - 0.1, 0.024, 0.03);
    for (const q of [0.25, 0.5, 0.75]) { const t = q * Math.PI; k.rod('gloss', paint, [Math.cos(t) * 0.02, sp + 0.03, 0.004], [Math.cos(t) * (w - 0.06), sp + Math.sin(t) * (w - 0.06), 0.004], 0.012); }
    if (handles) { k.box('metal', BRASS, 0.012, 0.52, 0.036, 0.026, 0.12, 0.008).rod('metal', BRASS, [0.012, 0.53, 0.04], [0.012, 0.53, 0.07], 0.007).rod('metal', BRASS, [0.012, 0.53, 0.068], [0.012, 0.44, 0.072], 0.008); for (const s of [-1, 1]) for (const y of [0.2, 0.8]) k.rod('metal', BRASS, [s * (w - 0.048), y - 0.04, 0.05], [s * (w - 0.048), y + 0.04, 0.05], 0.008); }
  });
}
/** Panelling along a wall from a to b, facing `in`. */
function dado(k: Kit, a: V2, b: V2, col: string, h = 0.98) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.15) return; const turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  k.in(a[0], Y, a[1], turn, () => { const s: Stuff = 'oak', n = Math.max(1, Math.round(L / 0.62)), w = L / n; k.box(s, col, L / 2, h / 2, 0.012, L, h, 0.024).box(s, col, L / 2, 0.08, 0.026, L, 0.16, 0.03).box(s, col, L / 2, h, 0.03, L, 0.045, 0.06).box(s, col, L / 2, h - 0.045, 0.02, L, 0.04, 0.036); for (let i = 0; i < n; i++) k.box(s, col, (i + 0.5) * w, 0.52, 0.027, w - 0.15, 0.6, 0.016).box(s, col, (i + 0.5) * w, 0.52, 0.036, w - 0.27, 0.48, 0.012); });
}
/** Moulding at the top of a room. */
function cornice(k: Kit, [u0, u1]: readonly [number, number]) { for (const [d, h, o] of [[0.13, 0.07, 0.035], [0.085, 0.06, 0.1], [0.04, 0.07, 0.165]]) { const y = U.top - o; for (const s of [-1, 1]) k.box('plain', WHITE, (u0 + u1) / 2, y, s > 0 ? U.v1 - d / 2 : U.v0 + d / 2, u1 - u0, h, d).box('plain', WHITE, s > 0 ? u1 - d / 2 : u0 + d / 2, y, (U.v0 + U.v1) / 2, d, h, U.v1 - U.v0); } }
/** The surround of a doorway in a wall at u, seen from the side s. */
const casing = (k: Kit, u: number, v: number, s: number, col: string) => { for (const e of [-1, 1]) k.box('oak', col, u + s * 0.02, Y + 1.13, v + e * 0.72, 0.04, 2.26, 0.14).box('oak', col, u + s * 0.035, Y + 1.13, v + e * 0.77, 0.04, 2.26, 0.03); k.box('oak', col, u + s * 0.02, Y + 2.29, v, 0.05, 0.16, 1.62).box('oak', col, u + s * 0.05, Y + 2.39, v, 0.1, 0.045, 1.76); };
/** A glazed case on a carved stand. What it shows is set out by `f`, with 0,0,0 the middle of its velvet. */
/** h: how high the table is. g: how high the glass over it. */
function showcase(k: Kit, [a, b, c, d]: number[], velvet: string, f: (w: number, d: number) => void, wood = WALNUT, h = 0.84, g = 0.37) {
  const w = b - a, e = d - c, H = h / 0.84; k.in((a + b) / 2, Y, (c + d) / 2, 0, () => {
    k.box('oak', wood, 0, h / 2 + 0.05, 0, w - 0.06, h - 0.1, e - 0.06).box('oak', DARK, 0, 0.05, 0, w - 0.02, 0.1, e - 0.02).box('oak', wood, 0, h - 0.02, 0, w, 0.045, e).box('plain', velvet, 0, h + 0.004, 0, w - 0.07, 0.012, e - 0.07);
    const n = Math.round(w / 0.78); for (const s of [-1, 1]) { for (let i = 0; i < n; i++) k.box('oak', DARK, (i + 0.5) * w / n - w / 2, 0.46 * H, s * (e / 2 - 0.026), w / n - 0.14, 0.54 * H, 0.014).box('oak', wood, (i + 0.5) * w / n - w / 2, 0.46 * H, s * (e / 2 - 0.02), w / n - 0.24, 0.43 * H, 0.014); for (let i = 0; i <= n; i++) k.box('oak', wood, i * (w - 0.08) / n - w / 2 + 0.04, 0.46 * H, s * (e / 2 - 0.016), 0.06, 0.72 * H, 0.03); k.box('oak', DARK, s * (w / 2 - 0.026), 0.46 * H, 0, 0.014, 0.54 * H, e - 0.2); }
    for (const s of [-1, 1]) { k.put('glass', new THREE.PlaneGeometry(w - 0.04, g), '#fff', 0, h + g / 2, s * (e / 2 - 0.02), s > 0 ? 0 : Math.PI); k.put('glass', new THREE.PlaneGeometry(e - 0.04, g), '#fff', s * (w / 2 - 0.02), h + g / 2, 0, s * Math.PI / 2); for (const t of [-1, 1]) k.box('metal', BRASS, s * (w / 2 - 0.02), h + g / 2, t * (e / 2 - 0.02), 0.016, g, 0.016); k.box('metal', BRASS, 0, h + g, s * (e / 2 - 0.02), w - 0.03, 0.016, 0.016).box('metal', BRASS, s * (w / 2 - 0.02), h + g, 0, 0.016, 0.016, e - 0.03); } k.put('glass', new THREE.PlaneGeometry(w - 0.04, e - 0.04), '#fff', 0, h + g, 0, 0, -Math.PI / 2);
    k.in(0, h + 0.011, 0, 0, () => f(w, e));
  });
}
const cup = (k: Kit, x: number, y: number, z: number, a: number) => k.thing('saucer', x, y, z, a, 0.95).thing('cup', x, y + 0.008, z, a + 0.7, 0.95);
const plate = (k: Kit, x: number, y: number, z: number, r: number, turn: number) => k.thing('plate', x, y + r * 0.93, z, turn, r / 0.094, '#ffffff', Math.PI / 2 - 0.12);
/** What is pinned to the board: the paper, its middle, its size, how crooked it hangs and the colour of its pin. The shadows in tools/board.py follow these. */
const NOTICES = [['hours', -0.435, 0.172, 0.2, 0.283, 0.01, '#a3201c'], ['rules', -0.212, 0.176, 0.2, 0.283, -0.012, '#d8d3c4'], ['pravila', 0.012, 0.17, 0.2, 0.283, 0.014, '#23508a'], ['tour', 0.31, 0.19, 0.29, 0.205, -0.018, '#a3201c'], ['tower', -0.39, -0.17, 0.29, 0.205, 0.008, '#c79a2a'], ['dig', -0.105, -0.178, 0.2, 0.283, -0.01, '#23508a'], ['bus', 0.128, -0.172, 0.2, 0.283, 0.016, '#2f6b45'], ['note', 0.39, -0.12, 0.185, 0.109, -0.05, '#a3201c']] as const;
/** The notice board: baize in an oak frame, and papers that curl away from their pins. */
const notices = (k: Kit, x: number, y: number, z: number, turn: number) => k.in(x, y, z, turn, () => {
  const W = 1.12, H = 0.72, F = 0.045, back = new THREE.PlaneGeometry(W, H); paint(back, BOARD.baize); k.put('notice', back, '#fff', 0, 0, 0.014); k.box('oak', DARK, 0, 0, 0.006, W + 0.04, H + 0.04, 0.012);
  for (const s of [-1, 1]) k.box('oak', OAK, 0, s * (H + F) / 2, 0.014, W + 2 * F, F, 0.028).box('oak', OAK, s * (W + F) / 2, 0, 0.0135, F, H, 0.027);
  NOTICES.forEach(([id, a, b, w, h, roll, pin], n) => {
    const g = new THREE.PlaneGeometry(w, h, 10, 12), p = g.attributes.position; paint(g, BOARD[id]);
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = 0.5 - p.getY(i) / h, side = u * (n % 2 ? 1 : -1); p.setZ(i, 0.0025 + 0.007 * v * v * v * (1 + 0.8 * side) + 0.004 * u * u * (0.35 + 0.65 * v)); }
    g.computeVertexNormals(); g.rotateZ(roll); k.put('notice', g, '#fff', a, b, 0.0145); const r = h / 2 - 0.0065, q = a - Math.sin(roll) * r, t = b + Math.cos(roll) * r;
    k.rod('metal', SILVER, [q, t, 0.014], [q, t, 0.024], 0.0008).put('gloss', new THREE.CylinderGeometry(0.0052, 0.0062, 0.0035, 16).rotateX(Math.PI / 2), pin, q, t, 0.0205).put('gloss', new THREE.CylinderGeometry(0.0034, 0.0028, 0.006, 14).rotateX(Math.PI / 2), pin, q, t, 0.025).put('gloss', new THREE.CylinderGeometry(0.0052, 0.0048, 0.002, 16).rotateX(Math.PI / 2), pin, q, t, 0.029);
  });
});
/** An open book: boards, two blocks of leaves, and the pages falling away from the fold. */
const book = (k: Kit, x: number, y: number, z: number, turn = 0, pages: Pages = 'print', cover = '#4a2a1c') => k.in(x, y, z, turn, () => {
  const W = 0.31, D = 0.215, lie = (a: number) => { const q = Math.abs(a - 0.5) * 2; return 0.006 + 0.017 * Math.pow(q, 0.45) * (1 - 0.42 * q * q); }, g = new THREE.PlaneGeometry(W, D, 28, 1), p = g.attributes.position; g.rotateX(-Math.PI / 2); paint(g, BOOKS[pages]); for (let i = 0; i < p.count; i++) p.setY(i, 0.004 + lie(p.getX(i) / W + 0.5)); g.computeVertexNormals(); k.put('page', g);
  const n = 14, e: number[][] = []; for (let i = 0; i <= n; i++) e.push([(i / n - 0.5) * W, 0.0035 + lie(i / n)]); k.cut('plain', '#d6c9a6', [[-W / 2, 0.003], [W / 2, 0.003], ...e.reverse()], D - 0.002, 0, 0, -D / 2 + 0.001); k.box('plain', cover, 0, 0.002, 0, W + 0.014, 0.004, D + 0.014); });
/** A push-button ball pen of the time: wine-red barrel, ivory grip, a bright clip. Points along +z. */
const pen = (k: Kit, x: number, y: number, z: number, turn: number) => k.in(x, y + 0.0056, z, turn, () => { k.turn('gloss', '#7a1722', 0, -0.066, 0, [0.0049, 0, 0.0053, 0.012, 0.0053, 0.058, 0.0051, 0.066], 18).turn('gloss', '#e8dfc6', 0, 0.0015, 0, [0.0051, 0, 0.0052, 0.02, 0.0047, 0.04, 0.0036, 0.054], 18).turn('metal', '#dfe3e6', 0, -0.0006, 0, [0.0051, 0, 0.0057, 0.0004, 0.0057, 0.0022, 0.0051, 0.0026], 18).turn('metal', '#dfe3e6', 0, 0.055, 0, [0.0037, 0, 0.0032, 0.004, 0.0012, 0.013, 0.0009, 0.0135, 0.0008, 0.0165, 0.0004, 0.0175], 14).turn('metal', '#dfe3e6', 0, -0.0745, 0, [0.0018, 0, 0.0046, 0.0012, 0.0052, 0.004, 0.0052, 0.0088], 18).turn('metal', '#dfe3e6', 0, -0.0825, 0, [0, 0, 0.0021, 0.0006, 0.0023, 0.002, 0.0022, 0.009], 12); k.box('metal', '#dfe3e6', 0, -0.0685, -0.0062, 0.0036, 0.003, 0.004).box('metal', '#dfe3e6', 0, -0.05, -0.0078, 0.0032, 0.038, 0.0009).ball('metal', '#dfe3e6', 0, -0.0315, -0.0069, 0.0016); }, 1, Math.PI / 2);
const candlestick = (k: Kit, x: number, y: number, z: number, h: number, c = SILVER) => k.thing('candles1', x, y, z, hash(x) * 6, (h + 0.1) / 0.348, c === SILVER ? '#e6ecf6' : '#ffffff');
const sword = (k: Kit, x: number, y: number, z: number, L: number, roll: number) => k.thing('estoc', x, y, z + 0.02, 0, L / 1.29, '#ffffff', 0, roll);
/** A halberd: an ash pole, and a head forged with a blade, a hook and a spike. Its foot at x, y; the blade towards s. */
const halberd = (k: Kit, x: number, y: number, z: number, s: number, L = 1.95) => k.in(x, y, z, 0, () => {
  const POLE = '#6b4a2c', BLACK = '#6f6f70', forged = (pts: number[][], d: number, e: number) => { const h = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0] * s, p[1]))), g = new THREE.ExtrudeGeometry(h, { depth: d, bevelEnabled: true, bevelThickness: e * 0.45, bevelSize: e, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -d / 2); k.put('metal', g, BLACK, 0, L, 0); };
  k.put('oak', new THREE.CylinderGeometry(0.0155, 0.017, L, 8).rotateY(Math.PI / 8), POLE, 0, L / 2, 0); for (const y0 of [0.03, 0.09]) k.turn('metal', BLACK, 0, y0 - 0.03, 0, [0.0185, 0, 0.0185, 0.05], 8);
  const edge = Array.from({ length: 9 }, (_, i) => { const q = i / 8; return [0.165 + 0.035 * Math.sin(q * Math.PI), -0.19 + 0.3 * q]; }); forged([[0.022, -0.075], [0.075, -0.09], [0.12, -0.15], ...edge, [0.11, 0.055], [0.06, 0.035], [0.022, 0.04]], 0.003, 0.0045); // the blade, its edge a curve
  forged([[-0.02, 0.03], [-0.07, 0.022], [-0.125, -0.012], [-0.165, -0.065], [-0.14, -0.06], [-0.09, -0.03], [-0.02, -0.035]], 0.006, 0.004); // the hook behind
  for (const [r0, r1, y0, y1] of [[0.022, 0.0225, -0.22, 0.07], [0.017, 0.011, 0.07, 0.11]]) k.put('metal', new THREE.CylinderGeometry(r1, r0, y1 - y0, 8).rotateY(Math.PI / 8), BLACK, 0, L + (y0 + y1) / 2, 0); const g = new THREE.ConeGeometry(0.0145, 0.34, 4); g.rotateY(Math.PI / 4); k.put('metal', g, BLACK, 0, L + 0.27, 0); // socket and spike
  for (const e of [-1, 1]) { k.box('metal', BLACK, 0, L - 0.36, e * 0.0175, 0.017, 0.34, 0.004); for (let i = 0; i < 4; i++) k.ball('metal', '#8a8a8a', 0, L - 0.5 + i * 0.09, e * 0.02, 0.004); }
});
/** A knight on a stand. */
const knight = (k: Kit, id: Model, x: number, z: number, turn: number) => k.in(x, Y, z, turn, () => { k.box('oak', DARK, 0, 0.05, 0, 0.92, 0.1, 0.72).box('oak', WALNUT, 0, 0.115, 0, 0.86, 0.03, 0.66).model(id, 0, 0.13, 0, 0.93); wedge(k, ({ eldor: 'armour1', warrior: 'armour2', sentinel: 'armour3', crusader: 'armour4' } as Record<string, string>)[id], 0.27, 0.13, 0.255, 0.2, 0, 0.85); });
/** A round carpet, woven round: the border of the square one runs about its middle. */
const roundRug = (k: Kit, x: number, y: number, z: number, R: number) => {
  const [l, r, b, t] = paintingAt('rug2'), E = 0.122, n = 96, at = (p: number, q: number) => [l + (r - l) * p, t + (b - t) * q], inner = R * (1 - 2 * E), ring = new THREE.RingGeometry(inner, R, n, 1), uv = ring.attributes.uv;
  for (let i = 0; i < uv.count; i++) { const w = ((i % (n + 1)) / n * 4) % 2, s = w > 1 ? 2 - w : w; uv.setXY(i, ...at(E + (1 - 2 * E) * s, i > n ? 0.004 : E) as [number, number]); }
  const disc = new THREE.CircleGeometry(inner, n), q = disc.attributes.position; for (let i = 0; i < q.count; i++) disc.attributes.uv.setXY(i, ...at(0.5 + q.getX(i) / R / 2, 0.5 - q.getY(i) / R / 2) as [number, number]);
  k.put('rug', ring, '#fff', x, y, z, 0, -Math.PI / 2).put('rug', disc, '#fff', x, y, z, 0, -Math.PI / 2); const hem = new THREE.TorusGeometry(R, 0.011, 6, n); hem.scale(1, 1, 0.8); k.put('velvet', hem, '#4a1a16', x, y - 0.006, z, 0, Math.PI / 2);
};
/** A cushioned chair in the style of some Louis. */
function chair(k: Kit, x: number, z: number, turn: number, w = 0.98) {
  k.thing('chair', x, Y, z, turn, w);
}
const vase = (k: Kit, x: number, y: number, z: number, s: number, flowers = false) => { k.thing('vase', x, y, z, x, 0.82 * s); if (flowers) k.put('flower', bouquet(x, 0.06, s), '#fff', x, y + 0.358 * s, z); };
/** The count's desk: where, how large against its model, the height of its top, and the hole for the drawer that opens (left, right, bottom, top). */
const DESK = { u: T.u - 1.82, v: T.v - 1.42, size: 0.78, top: 0.807, hole: [-0.272, 0.272, 0.6695, 0.7735] } as const;
/** A bookcase bent to a round wall of radius r, its middle towards a (tools/shelf.py made it for the library's). */
const roundShelf = (k: Kit, y: number, a: number, r = 2.985, mirror = false) => { const g = k.shelf.clone(), s = r / 2.985; g.scale(mirror ? -s : s, 1, s); if (mirror) { const q = g.index!; for (let i = 0; i < q.count; i += 3) { const v = q.getX(i); q.setX(i, q.getX(i + 1)); q.setX(i + 1, v); } } k.put('shelf', g, '#fff', T.u, y, T.v, Math.atan2(-Math.cos(a), -Math.sin(a))); };
/** Towards the middle of the study's bookcase; and where its globe stands. */
const STUDY_SHELF = 2.3, STUDY_GLOBE: V2 = [T.u + 2.62, T.v + 0.22];
/** A globe of 1770 on its stand: map and ring by tools/globe.py. Europe looks the way `turn` does. */
const TILT = 0.576, MAP = 2048 / 2176, globeOn = (k: Kit, x: number, y: number, z: number, r: number, turn: number) => k.in(x, y, z, turn, () => {
  const c = 0.62 + 1.3 * r, n = LITE ? 40 : 72, R = 1.32 * r, legs = c - 0.022, at = (h: number, p: number[]) => p.map((q, i) => i % 2 ? q * h : q);
  const ball = new THREE.SphereGeometry(r, n, n / 2); ball.rotateY(-1.833); k.put('globe', paint(ball, [0, 1, MAP - 0.0005, 0.0005]), '#fff', 0, c, 0, 0, 0, TILT);
  { const s = new THREE.Shape().absarc(0, 0, r * 1.105, 0, TAU), g = (s.holes.push(new THREE.Path().absarc(0, 0, r * 1.03, 0, TAU, true)), new THREE.ExtrudeGeometry(s, { depth: 0.007, bevelEnabled: false, curveSegments: n })); g.translate(0, 0, -0.0035); k.put('metal', g, BRASS, 0, c, 0); } // the meridian
  { const a = [-Math.sin(TILT), Math.cos(TILT)]; for (const s of [-1, 1]) k.rod('metal', GOLD, [a[0] * r * 0.99 * s, c + a[1] * r * 0.99 * s, 0], [a[0] * r * 1.17 * s, c + a[1] * r * 1.17 * s, 0], 0.006); k.put('metal', new THREE.TorusGeometry(r * 0.2, 0.004, 6, 28), GOLD, a[0] * r * 1.115, c + a[1] * r * 1.115, 0, 0, Math.PI / 2, 0); }
  k.turn('oak', WALNUT, 0, c - 0.024, 0, [r * 1.13, 0, r * 1.46, 0, r * 1.5, 0.006, r * 1.5, 0.017, r * 1.47, 0.023, r * 1.13, 0.023, r * 1.13, 0], n);
  { const g = new THREE.RingGeometry(r * 1.14, r * 1.455, n, 1), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (i % (n + 1)) / n, i > n ? 0.998 : MAP + 0.003); g.rotateX(-Math.PI / 2); k.put('globe', g, '#fff', 0, c + 0.0002, 0); } // degrees, signs and months
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; k.turn('oak', WALNUT, Math.cos(a) * R, 0, Math.sin(a) * R, at(legs, [0.012, 0, 0.022, 0.02, 0.024, 0.05, 0.014, 0.08, 0.02, 0.1, 0.02, 0.2, 0.013, 0.22, 0.022, 0.26, 0.026, 0.42, 0.017, 0.62, 0.013, 0.7, 0.021, 0.73, 0.013, 0.76, 0.02, 0.8, 0.02, 1]), 18); }
  for (const a of [Math.PI / 4, -Math.PI / 4]) k.box('oak', WALNUT, 0, legs * 0.15, 0, R * 2, 0.026, 0.034, a);
  k.turn('oak', WALNUT, 0, legs * 0.15, 0, at(c - r * 1.09 - legs * 0.15, [0.05, 0, 0.055, 0.03, 0.05, 0.07, 0.018, 0.12, 0.034, 0.3, 0.03, 0.42, 0.014, 0.6, 0.022, 0.68, 0.014, 0.74, 0.03, 0.92, 0.026, 1.02, 0, 1.02]), 20);
});
/** A brass desk lamp with a green shade, lit; its arm to the right before it is turned. */
const greenLamp = (k: Kit, x: number, y: number, z: number, turn = 0) => k.in(x, y, z, turn, () => { k.model('lamp', 0, 0, 0, 0.22).ball('glow', '#ffe2ae', 0.04, 0.254, 0, 0.023); });

// ---------------------------------------------------------------- The rooms
function hall(k: Kit) {
  dado(k, [-3, U.v0], [-1, U.v0], '#5f4026'); dado(k, [1, U.v0], [3, U.v0], '#5f4026'); for (const s of [-1, 1]) { const u = 3 * s, run = (a: number, b: number) => s < 0 ? dado(k, [u, b], [u, a], '#5f4026') : dado(k, [u, a], [u, b], '#5f4026'); run(U.v0, -5.35); run(-3.85, 3.25); run(4.75, U.v1); for (const v of U.doors) casing(k, u, v, -s, '#5f4026'); } dado(k, [3, U.v1], [-3, U.v1], '#5f4026'); cornice(k, U.hall);
  for (let i = 0; i < 3; i++) k.art('runner', 0, Y + 0.014 + i * 0.0006, -5.55 + i * 5.1 + (i ? 0.45 : 0), 1.35, [4.2, 4.2, 2.2][i], 0, -Math.PI / 2);
  for (const v of [-4, 3.2]) chandelier(k, 0, U.top, v, 6, 0.4);
  // The ticket desk
  k.in(0, Y, 0, 0, () => { for (const s of [-1, 1]) { k.box('oak', WALNUT, s * 0.785, 0.5, 0, 0.77, 0.9, 0.72).box('oak', DARK, s * 0.785, 0.05, 0, 0.81, 0.1, 0.76); for (let i = 0; i < 3; i++) { const y = [0.26, 0.54, 0.78][i], h = [0.28, 0.22, 0.18][i]; k.box('oak', DARK, s * 0.785, y, 0.362, 0.66, h, 0.014).box('oak', OAK, s * 0.785, y, 0.369, 0.62, h - 0.04, 0.014).box('metal', BRASS, s * 0.785, y, 0.378, 0.05, 0.035, 0.004); k.put('metal', new THREE.TorusGeometry(0.02, 0.0035, 6, 14, Math.PI), BRASS, s * 0.785, y - 0.004, 0.384, 0, 0, Math.PI); } } // drawers either side, and room between them for the attendant's knees
    k.box('oak', WALNUT, 0, 0.5, -0.33, 0.81, 0.9, 0.06).box('oak', DARK, 0, 0.05, -0.35, 0.81, 0.1, 0.06).box('oak', WALNUT, 0, 0.865, 0.02, 0.8, 0.11, 0.66).box('oak', OAK, 0, 0.865, 0.354, 0.7, 0.075, 0.014).ball('metal', BRASS, 0, 0.865, 0.37, 0.013).box('oak', OAK, 0, 0.98, 0, 2.5, 0.045, 0.86).box('oak', WALNUT, 0, 0.94, 0, 2.42, 0.04, 0.8);
    for (let i = 0; i < 4; i++) k.box('oak', DARK, (i - 1.5) * 0.57, 0.52, -0.362, 0.46, 0.62, 0.014).box('oak', OAK, (i - 1.5) * 0.57, 0.52, -0.369, 0.35, 0.5, 0.014); for (let i = 0; i < 5; i++) k.box('oak', WALNUT, (i - 2) * 0.57, 0.52, -0.372, 0.06, 0.8, 0.03);
    greenLamp(k, -0.85, 1.003, -0.05, 2.38); book(k, 0.12, 1.003, 0.08, 0.15, 'notes', '#27425e'); pen(k, 0.37, 1.003, 0.1, 0.45); // its arm towards the corner, its light on the notes
    k.put('till', k.till.clone(), '#fff', 0.8, 1.004, -0.1, -0.1); // an A1T-4-400-2 of 1979, its keys to the attendant
    k.in(-0.38, 1.02, 0.1, 0.3, () => { for (const s of [-1, 1]) k.box('oak', OAK, s * 0.12, 0, 0, 0.018, 0.022, 0.32).box('oak', OAK, 0, 0, s * 0.16, 0.25, 0.022, 0.018); for (let r = 0; r < 9; r++) { const z = -0.135 + r * 0.034; k.rod('metal', STEEL, [-0.115, 0.006, z], [0.115, 0.006, z], 0.0018); for (let b = 0; b < 10; b++) k.ball('oak', b > 3 && b < 6 ? '#2a1a12' : '#b07a42', -0.1 + b * 0.0145 + (b >= 3 + Math.floor(5 * hash(r)) ? 0.06 : 0), 0.008, z, 0.0115, 1, 0.6); } }); // an abacus, still in use
    k.turn('metal', BRASS, 0.44, 1.003, -0.24, [0.045, 0, 0.042, 0.02, 0.02, 0.04, 0.006, 0.045, 0.008, 0.055, 0, 0.056]); k.in(-0.2, 1.003, -0.27, Math.PI, () => { k.box('oak', DARK, 0, 0.02, 0, 0.5, 0.04, 0.12); for (let i = 0; i < 5; i++) k.art((['post1', 'post2', 'post3', 'post4', 'post5'] as const)[i], (i - 2) * 0.112, 0.078, 0.02 + i % 2 * 0.022, 0.14, 0.1, 0, -0.25); wedge(k, 'tickets', 0.72, 0, 0.02, 0.27, 0, 0.35, 170 / 264); }); // postcards, and what it costs to come in
  }); chair(k, 0.03, 0.8, Math.PI + 0.12, 0.92);
  k.in(-2.6, Y, 1.7, Math.PI / 2, () => { for (const s of [-1, 1]) { k.box('oak', WALNUT, s * 0.98, 0.22, 0, 0.07, 0.44, 0.42); k.box('oak', WALNUT, s * 0.98, 0.72, -0.22, 0.07, 0.6, 0.05); } for (let i = 0; i < 5; i++) k.box('oak', OAK, 0, 0.45, -0.17 + i * 0.085, 2.1, 0.03, 0.074); for (let i = 0; i < 3; i++) k.box('oak', OAK, 0, 0.62 + i * 0.15, -0.21, 2.05, 0.1, 0.024, 0, -0.08); });
  // Grandfather clock
  k.thing('clock', 0, Y, U.v1 - 0.24, Math.PI);
  // Coats, umbrellas, and the felt slippers everybody has to wear over their shoes
  k.in(2.985, Y, 1.6, -Math.PI / 2, () => {
    k.box('oak', WALNUT, 0, 1.66, 0.008, 2.3, 0.15, 0.03).box('oak', WALNUT, 0, 1.9, 0.13, 2.3, 0.024, 0.27); for (const s of [-1.05, 0, 1.05]) k.cut('oak', WALNUT, [[0, 0], [0, -0.19], [0.03, -0.17], [0.07, -0.07], [0.2, -0.02], [0.24, 0]], 0.024, s + 0.012, 1.888, 0, -Math.PI / 2);
    for (let i = 0; i < 10; i++) { const x = (i - 4.5) * 0.228; k.put('metal', new THREE.CylinderGeometry(0.017, 0.019, 0.005, 16).rotateX(Math.PI / 2), BRASS, x, 1.65, 0.026).tube('metal', BRASS, [[x, 1.665, 0.028], [x, 1.68, 0.075], [x, 1.715, 0.1], [x, 1.735, 0.098]], 0.0052, 14, 8).ball('metal', BRASS, x, 1.737, 0.098, 0.0095).tube('metal', BRASS, [[x, 1.64, 0.028], [x, 1.615, 0.05], [x, 1.622, 0.078], [x, 1.638, 0.084]], 0.0048, 14, 8).ball('metal', BRASS, x, 1.64, 0.084, 0.0085); }
    for (const [id, x, top] of [['coat1', -0.8, 1.7], ['coat2', -0.23, 1.69], ['coat4', 0.34, 1.68], ['coat3', 0.8, 1.7]] as const) { const g = k.studies[id]; g.computeBoundingBox(); k.study(id, x, top - g.boundingBox!.max.y, 0.026); }
    k.thing('hat', 0.52, 1.947, 0.15, 0.5, 0.92, '#c9bfae').thing('hat', -0.5, 1.947, 0.15, 2.2, 0.9, '#6f6a66'); sign(k, 'cloak', 0, 2.12, -0.012, 0, 0.36, 100 / 264);
  });
  k.in(2.72, Y, 3.0, 0, () => { k.turn('metal', '#8d7444', 0, 0, 0, [0, 0.006, 0.1, 0.006, 0.108, 0, 0.114, 0.012, 0.102, 0.03, 0.1, 0.1, 0.108, 0.105, 0.1, 0.112, 0.098, 0.42, 0.11, 0.436, 0.118, 0.45, 0.112, 0.456, 0.1, 0.44, 0.092, 0.42, 0.094, 0.03, 0, 0.02], 36); for (const [id, x, z, a, tip, roll] of [['umbrella1', 0.035, 0.01, 0.4, 0.06, -0.07], ['umbrella2', -0.04, -0.02, 2.2, -0.05, 0.08]] as const) k.study(id, x, 0.03, z, a, tip, roll, id === 'umbrella1' ? 1.3 : 1.42); }); // umbrellas
  k.in(2.4, Y, -6.9, 0, () => { const W = 2.15; k.thing('basket', 0, 0.002, 0, 0, W); const ID = ['slipper1', 'slipper2', 'slipper3'] as const; for (let i = 0; i < 15; i++) { const a = hash(i + 3) * TAU, q = i % 5, x = [-0.22, 0.22, 0, -0.2, 0.2][q] * (0.85 + 0.2 * hash(i)), z = [-0.12, 0.13, 0, 0.13, -0.12][q] * (0.85 + 0.3 * hash(i + 9)); k.study(ID[Math.floor(hash(i + 20) * 3)], x, 0.045 + Math.floor(i / 5) * 0.066, z, Math.abs(Math.cos(a)) > 0.5 && q !== 2 ? 1.57 + 0.4 * Math.sin(a) + (i % 2) * Math.PI : a, (hash(i + 5) - 0.5) * 0.24, (hash(i + 6) - 0.5) * 0.3); } });
  for (const [id, x, z, a] of [['slipper1', 1.72, -6.95, 0.1], ['slipper1', 1.855, -6.94, -0.02], ['slipper3', 2.77, -6.28, 1.72], ['slipper3', 2.76, -6.13, 1.5]] as const) k.study(id, x, Y + 0.001, z, a); sign(k, 'shoes', 2.985, 1.18, -6.95, -Math.PI / 2, 0.36); // two pairs left by somebody tidy
  picture(k, 'plan', -2.97, 1.98, -0.9, 1.35, 0.98, Math.PI / 2, false, 0.06); picture(k, 'hagen', 2.97, 1.98, -0.9, 1.25, 0.982, -Math.PI / 2, false, 0.06); picture(k, 'view1793', -2.97, 1.95, 1.62, 1.5, 0.986, Math.PI / 2, true, 0.062); notices(k, 2.995, 1.8, 5.75, -Math.PI / 2);
  for (const [id, v] of [['poster1', -6.62], ['poster3', 5.55]] as const) k.in(-2.99, 1.88, v, Math.PI / 2, () => { k.art(id, 0, 0, 0.0035, 0.66, 0.94, 0, 0, (a, b) => 0.006 * Math.sin(a * 5 + b * 3) * (b < 0.05 || b > 0.95 ? 1.6 : 0.4) + 0.003); for (const e of [-1, 1]) for (const q of [-1, 1]) k.ball('metal', SILVER, e * 0.315, q * 0.455, 0.009, 0.0055, 1, 0.5); });
  panel(k, 'houseText', 2.985, 2.02, -6.32, -Math.PI / 2, 0.62); sign(k, 'room1', -2.985, 1.95, -5.7, Math.PI / 2, 0.34); sign(k, 'room2', 2.985, 1.95, -5.66, -Math.PI / 2, 0.34); plate1(k, 'clock', 0.52, 1.4, U.v1 - 0.004, Math.PI);
  knight(k, 'eldor', -2.55, -2.95, Math.PI / 2); knight(k, 'warrior', 2.55, -2.95, -Math.PI / 2);
  // The arms and the flag of the town, either side of the door
  k.study('arms', -2.02, 1.72, U.v0 + 0.008, 0, 0, 0, 1.25); plate1(k, 'arms', -2.02, 1.5, U.v0 + 0.003, 0); townFlag(k, 1.24, 2.6, U.v0 + 0.05); plate1(k, 'flag', 2.05, 1.5, U.v0 + 0.003, 0);
  palm(k, -2.45, 6.25, 1); for (const u of U.hallWindows) windowOf(k, u, 1, null); switchBox(k, 1.3, U.v0);
}
/** The flag of the town on a short staff against the wall: the staff at x, the cloth's middle at y, flying to +x and sinking a little. */
function townFlag(k: Kit, x: number, y: number, z: number) {
  const W = 1.62, H = 0.81, g = new THREE.PlaneGeometry(W, H, LITE ? 30 : 70, LITE ? 10 : 24), p = g.attributes.position; paint(g, HUNG.flag.slice(1) as number[]);
  for (let i = 0; i < p.count; i++) { const a = p.getX(i) / W + 0.5, b = 0.5 - p.getY(i) / H, w = Math.sin(a * 17 + b * 2.2) * 0.6 + Math.sin(a * 9.5 - b * 1.4 + 1) * 0.4, far = 1 - Math.exp(-a * 5); p.setXYZ(i, a * W * (0.965 - 0.02 * b), p.getY(i) - 0.075 * a * a - 0.05 * Math.sin(a * Math.PI) * (1 - b * 0.4), 0.05 * w * far * (0.55 + 0.6 * b) + 0.03 * far); }
  g.computeVertexNormals(); k.in(x, y, z, 0, () => { k.put('prints', g, '#fff', 0.012, 0, 0); k.rod('oak', '#5a3a22', [0, -0.82, 0], [0, 0.56, 0], 0.0125, 0.0125, 14); k.turn('metal', GOLD, 0, 0.55, 0, [0.014, 0, 0.02, 0.012, 0.012, 0.024, 0.022, 0.06, 0.012, 0.1, 0, 0.135], 16); for (const q of [-0.7, 0.47]) k.rod('metal', BRASS, [0, q, -0.045], [0, q, 0], 0.007).put('metal', new THREE.TorusGeometry(0.0155, 0.004, 8, 18), BRASS, 0, q, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) k.put('velvet', new THREE.CylinderGeometry(0.0145, 0.0145, 0.022, 12), '#e9e3d2', 0, (i / 4 - 0.5) * (H - 0.06), 0); });
}
const switchBox = (k: Kit, u: number, v: number) => { k.box('gloss', '#2a211c', u, 1.35, v + 0.015, 0.08, 0.08, 0.03).ball('gloss', '#e9e2d0', u, 1.35, v + 0.035, 0.018); };
function palm(k: Kit, u: number, v: number, s: number) { k.thing('plant', u + 0.04 * s, Y, v + 0.08 * s, u * 3, 1.25 * s); }

/** The counts' drawing room. */
/** The glass of the two tall mirrors, as far as the frame leaves it open. */
const MIRRORS = { v: U.v1 - 0.024, us: [-9.4, -6.8], half: 0.279, y: [1.463, 2.45] as [number, number] };
function salon(k: Kit) {
  const [u0, u1] = U.a, wood = '#d9d2bf', mid = (u0 + u1) / 2, col = '#6b4527'; void wood; dado(k, [u0, U.v0], [u1, U.v0], col); dado(k, [u1, U.v0], [u1, -5.35], col); dado(k, [u1, -3.85], [u1, 3.25], col); dado(k, [u1, 4.75], [u1, U.v1], col); dado(k, [u1, U.v1], [u0, U.v1], col); dado(k, [u0, U.v1], [u0, U.v0], col); for (const v of U.doors) casing(k, u1, v, -1, col); cornice(k, U.a);
  for (const v of [-4, 3.2]) { chandelier(k, mid, U.top, v, 8, 0.52); k.turn('plain', WHITE, mid, U.top - 0.03, v, [0, 0.0, 0.2, 0.005, 0.24, 0.02, 0.42, 0.012, 0.46, 0.03, 0.62, 0.02, 0.64, 0.032], 36); } k.art('rug', mid - 0.1, Y + 0.014, 0.05, 2.35, 4, Math.PI / 2, -Math.PI / 2).art('rug2', -4.98, Y + 0.018, -0.2, 2, 2, 0, -Math.PI / 2); for (const [u, s] of WINDOWS) if (u < -3) windowOf(k, u, s, '#6d2630');
  // The count himself: a heavy frame, sconces, and a rope to keep you off
  { const y = 2.3 /* the frame reaches 1.03 below this, and the panelling up to 1.1 */, v = -0.5, w = 1.1, h = 1.6; k.in(u0 + 0.02, y, v, Math.PI / 2, () => { k.art('count', 0, 0, 0.02, w + 0.02, h + 0.02).put('thing', framed('frame', w, h, 1.7), '#fff4dc').box('plain', '#d8cdb2', w / 2 + 0.47, 1.34 - y, -0.013, 0.266, 0.153, 0.008).tag('count', w / 2 + 0.47, 1.34 - y, -0.0065, 0.26);
      for (const s of [-1, 1]) { k.turn('metal', GOLD, s * 1.12, -0.15, 0.02, [0, 0, 0.05, 0.03, 0.03, 0.13, 0.05, 0.2, 0, 0.25], 12); for (const t of [-1, 1]) { k.tube('metal', GOLD, [[s * 1.12, -0.06, 0.05], [s * 1.12 + t * 0.07, -0.12, 0.12], [s * 1.12 + t * 0.12, -0.02, 0.14]], 0.008, 12); k.turn('metal', GOLD, s * 1.12 + t * 0.12, -0.02, 0.14, [0.01, 0, 0.035, 0.012, 0.012, 0.018], 10); candle(k, s * 1.12 + t * 0.12, -0.005, 0.14); } } });
    const post = [-1.4, -0.5, 0.4]; for (const q of post) k.turn('metal', BRASS, -12.12, Y, q, [0.13, 0, 0.13, 0.015, 0.05, 0.035, 0.018, 0.06, 0.018, 0.82, 0.035, 0.84, 0.035, 0.87, 0.02, 0.9, 0, 0.93], 16); for (let i = 0; i < 2; i++) k.tube('velvet', RED, [[-12.12, Y + 0.84, post[i]], [-12.12, Y + 0.63, post[i] + 0.22], [-12.12, Y + 0.56, post[i] + 0.45], [-12.12, Y + 0.63, post[i] + 0.68], [-12.12, Y + 0.84, post[i + 1]]], 0.019, 18); }
  picture(k, 's1', u0 + 0.01, 2.05, -3, 0.56, 0.7, Math.PI / 2); picture(k, 's2', u0 + 0.01, 2.05, 2.2, 0.56, 0.7, Math.PI / 2); picture(k, 'winter', u0 + 0.01, 2.05, 4.1, 0.9, 0.65, Math.PI / 2); picture(k, 'still', u0 + 0.01, 2.2, -5.85, 0.7, 0.6, Math.PI / 2);
  picture(k, 'castle', u1 - 0.01, 2.15, -0.3, 1.5, 1, -Math.PI / 2, true, 0.1); picture(k, 's3', u1 - 0.01, 1.85, -2.2, 0.5, 0.62, -Math.PI / 2, true, 0.075, ['s3', 0.14, 1.3]); picture(k, 'sea', u1 - 0.01, 2.72, -2.2, 0.8, 0.52, -Math.PI / 2, true, 0.055, ['sea', -0.14, 1.3]); picture(k, 's4', u1 - 0.01, 1.85, 1.5, 0.5, 0.62, -Math.PI / 2, true, 0.075, ['s4', 0.14, 1.3]); picture(k, 'mill', u1 - 0.01, 2.72, 1.6, 0.78, 0.55, -Math.PI / 2, true, 0.055, ['mill', -0.24, 1.3]); picture(k, 'wood', u1 - 0.01, 2.1, 2.62, 0.55, 0.72, -Math.PI / 2, true, 0.06);
  picture(k, 'river', -9.415, 2.1, U.v0 + 0.01, 0.5, 0.315, 0, true, 0.036, ['river', 0, 1.77]); picture(k, 'flowers', -6.785, 2.1, U.v0 + 0.01, 0.46, 0.345, 0, true, 0.036, ['flowers', 0, 1.77]);
  picture(k, 'hunt', u1 - 0.01, 2.1, -6.42, 1.25, 0.825, -Math.PI / 2, true, 0.08); picture(k, 'midsummer', u1 - 0.01, 2.1, 5.78, 1.15, 0.81, -Math.PI / 2, true, 0.08); picture(k, 'cat', -12.36, 2.05, U.v0 + 0.01, 0.44, 0.541, 0, true, 0.06, ['cat', 0, 1.52]); picture(k, 'market', -3.88, 2.1, U.v1 - 0.01, 0.62, 0.437, Math.PI, true, 0.058, ['market', 0, 1.6]);
  sign(k, 'touch', u1 - 0.004, 1.5, -3.3, -Math.PI / 2, 0.32); plate1(k, 'stove', u0 + 0.003, 1.5, 5.3, Math.PI / 2);
  // Two consoles with tall mirrors between the windows
  for (const u of MIRRORS.us) { k.thing('console', u, Y, 6.58, Math.PI, [0.62, 0.93, 0.7]).thing('mirror', u, 2.2, U.v1 - 0.012, Math.PI, [1.32, 1.95, 1.6]); vase(k, u, Y + 0.885, 6.58, 0.95, true); candlestick(k, u - 0.3, Y + 0.885, 6.6, 0.26, GOLD); candlestick(k, u + 0.3, Y + 0.885, 6.6, 0.26, GOLD); }
  // A stove of glazed tiles, right in the corner
  k.put('stove', k.stove, '#fff', u0, Y, U.v1, Math.PI * 0.75);
  // An upright piano, its lid open
  k.in(-12.43, Y, -5.85, Math.PI / 2, () => { const P = '#1a1310'; k.box('gloss', P, 0, 0.62, -0.16, 1.44, 1.2, 0.3).box('gloss', P, 0, 1.24, -0.14, 1.5, 0.035, 0.38).box('gloss', P, 0, 0.62, 0.15, 1.44, 0.1, 0.36).box('gloss', P, 0, 0.84, 0.0, 1.38, 0.2, 0.025, 0, -0.25); for (const s of [-1, 1]) k.box('gloss', P, s * 0.71, 0.68, 0.16, 0.06, 0.14, 0.36).turn('gloss', P, s * 0.66, 0.02, 0.27, [0.035, 0, 0.022, 0.06, 0.045, 0.25, 0.028, 0.4, 0.05, 0.55], 12); k.box('gloss', P, 0, 0.05, 0, 1.44, 0.1, 0.6); for (let i = 0; i < 49; i++) { k.box('gloss', '#efe9d8', (i - 24) * 0.0275, 0.688, 0.22, 0.0262, 0.022, 0.17); if ([0, 1, 3, 4, 5].includes(i % 7)) k.box('gloss', '#0f0d0d', (i - 23.5) * 0.0275, 0.705, 0.185, 0.014, 0.022, 0.1); } k.box('gloss', P, 0, 0.947, 0.035, 0.5, 0.012, 0.1).box('gloss', P, 0, 0.957, 0.08, 0.5, 0.016, 0.008).in(0, 1.07, 0.036, 0, () => { book(k, 0, 0, 0, 0, 'score'); }, 1, 1.3); candlestick(k, -0.55, 1.257, -0.1, 0.22, BRASS); candlestick(k, 0.55, 1.257, -0.1, 0.22, BRASS); for (const s of [-1, 1]) k.rod('metal', BRASS, [s * 0.06, 0.1, 0.3], [s * 0.06, 0.09, 0.4], 0.014); wedge(k, 'piano', 0.3, 1.258, -0.1, 0.19); }); k.turn('oak', DARK, -11.55, Y, -5.85, [0.2, 0, 0.2, 0.02, 0.05, 0.06, 0.035, 0.3, 0.06, 0.42], 16).turn('velvet', RED, -11.55, Y + 0.42, -5.85, [0.19, 0, 0.2, 0.03, 0.19, 0.075, 0, 0.095], 22);
  // Sofa and chairs round a tea table
  k.in(-8.1, Y, -7.09, 0, () => { k.thing('sofa', 0, 0, 0, 0, 1.12, '#b9c4a0'); k.put('velvet', new RoundedBoxGeometry(0.36, 0.36, 0.13, 4, 0.06), '#6e2a26', 0.6, 0.68, -0.08, 0.2, -0.35, 0.3); });
  k.thing('table', -8.1, Y, -6.2, 0.4, [0.62, 0.74, 0.62]); k.model('samovar', -8.1, Y + 0.742, -6.2, 0.24, 0.15); wedge(k, 'samovar', -7.98, Y + 0.742, -5.99, 0.13, 0.2); k.thing('teapot', -7.89, Y + 0.742, -6.41, 2.4, 0.95).thing('sugar', -8.31, Y + 0.742, -6.4, 1, 0.95); [[0.3, 0.05], [-0.3, 0.05], [0, -0.32], [-0.12, 0.31]].forEach(([a, b], i) => cup(k, -8.1 + a, Y + 0.742, -6.2 + b, i * 1.7)); chair(k, -9.12, -6.05, 1.5); chair(k, -7.08, -6.0, -1.6);
  globeOn(k, -3.78, Y, 0, 0.22, -Math.PI / 2); stand(k, 'globe', -3.72, 0.62, -Math.PI / 2); bust(k, -12.5, 3.1); palm(k, -4, -7.1, 1.15); palm(k, -3.95, 6.25, 1.05); switchBox(k, -4.6, U.v0);
  // Case one: porcelain. Case two: silver, papers and small vanities
  showcase(k, [-10.4, -7.2, -2.2, -1.3], '#23344c', () => { for (let i = 0; i < 6; i++) plate(k, (i - 2.5) * 0.5, 0, -0.29, 0.12, 0); [-1.1, -0.62, -0.4, 0.18, 0.58, 1.06].forEach((x, i) => cup(k, x, 0, 0.03, i)); k.thing('teapot', -0.1, 0, 0.03, 1.2, 1.05).thing('sugar', 0.38, 0, 0.05, 0.3).thing('jug', -1.36, 0, 0.02, 0.5, 0.75).thing('vase', 1.36, 0, 0.02, 0, 0.62); [-0.86, 0.82].forEach((x, i) => k.put('gloss', k.ladies[i * 2], '#fff', x, 0, 0.05).put('metal', k.ladies[i * 2 + 1], '#d9a94a', x, 0, 0.05)); ([['jug', -1.36], ['ladies', -0.86], ['cups', -0.5], ['teapot', 0], ['plates', 0.42], ['vase', 1.36]] as const).forEach(([id, x]) => wedge(k, id, x, 0, 0.31, 0.17)); });
  showcase(k, [-10.4, -7.2, 1.4, 2.3], '#5a1f24', () => { for (const x of [-1.46, 1.46]) candlestick(k, x, 0, -0.28, 0.2); k.thing('goblet1', -1.32, 0, -0.04, 0, 0.72, '#e6ecf6').thing('goblet1', -1.1, 0, -0.12, 1, 0.62); k.lay('spoons', -0.76, 0.001, -0.08); book(k, -0.3, 0.002, -0.1, 0.05); book(k, 0.1, 0.002, -0.07, -0.12, 'manual'); k.thing('dagger', 0.36, 0.0125, 0.08, 0, 0.95, '#ffffff', -Math.PI / 2, 0.15).lay('fan', 0.7, 0.001, -0.1, 0.06, 0.95).lay('medals', 1.17, 0.001, -0.14, -0.05, 0.85).thing('watch', 1.4, 0.0065, 0.06, 0.3, 1, '#ffffff', -Math.PI / 2).thing('glasses', 1.12, 0.024, 0.2, 0.25, 0.9); ([['goblets', -1.2], ['spoons', -0.76], ['ledger', -0.12], ['dagger', 0.3], ['fan', 0.68], ['trinkets', 0.93], ['watch', 1.34]] as const).forEach(([id, x]) => wedge(k, id, x, 0, 0.32, 0.17)); });
}
function bust(k: Kit, u: number, v: number) { k.turn('gloss', '#6d7168', u, Y, v, [0.2, 0, 0.2, 0.06, 0.15, 0.1, 0.13, 0.14, 0.13, 0.9, 0.16, 0.95, 0.19, 0.97, 0.19, 1.02, 0, 1.02], 20); k.thing('bust', u, Y + 1.02, v, Math.PI / 2, 1.2); wedge(k, 'bust', u + 0.115, Y + 1.02, v + 0.0, 0.12, Math.PI / 2, 0.5); }

/** The castle room: the Order's iron, what the diggers found, and the whole place in small. */
function castleRoom(k: Kit, small: Relief) {
  const [u0, u1] = U.b, mid = (u0 + u1) / 2, col = '#4a3524'; dado(k, [u0, U.v0], [u1, U.v0], col); dado(k, [u1, U.v0], [u1, -4.85], col); dado(k, [u1, -3.2], [u1, U.v1], col); dado(k, [u1, U.v1], [u0, U.v1], col); dado(k, [u0, U.v1], [u0, 4.75], col); dado(k, [u0, 3.25], [u0, -3.85], col); dado(k, [u0, -5.35], [u0, U.v0], col); for (const v of U.doors) casing(k, u0, v, 1, col); for (const [u, s] of WINDOWS) if (u > 3) windowOf(k, u, s, '#40505a');
  for (let i = 0; i < 8; i++) k.box('oak', '#5a4330', mid, U.top - 0.1, U.v0 + 0.8 + i * 1.84, u1 - u0, 0.2, 0.2); k.box('oak', '#4c3826', mid, U.top - 0.27, (U.v0 + U.v1) / 2, 0.24, 0.16, U.v1 - U.v0);
  for (const v of [-4, 3.2]) { const y = 2.72; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; k.rod('metal', IRON, [mid + Math.cos(a) * 0.5, y, v + Math.sin(a) * 0.5], [mid, U.top - 0.36, v], 0.006); } k.put('metal', new THREE.TorusGeometry(0.52, 0.02, 6, 32), IRON, mid, y, v, 0, Math.PI / 2).rod('metal', IRON, [mid - 0.52, y, v], [mid + 0.52, y, v], 0.014).rod('metal', IRON, [mid, y, v - 0.52], [mid, y, v + 0.52], 0.014); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.turn('metal', IRON, mid + Math.cos(a) * 0.52, y, v + Math.sin(a) * 0.52, [0.045, 0.02, 0.05, 0.03, 0.014, 0.034], 10); candle(k, mid + Math.cos(a) * 0.52, y + 0.03, v + Math.sin(a) * 0.52, 1.2); } }
  k.art('rug2', 5.2, Y + 0.014, 0.1, 1.7, 2.5, 0, -Math.PI / 2);
  // Between the doors: the siege, as large as the wall allows, what happened, and the Order's things
  picture(k, 'siege', u0 + 0.01, 2.3, -0.3, 2.9, 1.75, Math.PI / 2, true, 0.12, ['siege', 1.79, 1.38]);
  k.in(u0 + 0.01, 0, -0.3, Math.PI / 2, () => { panel(k, 'siegeText', -2.1, 2.05, 0, 0); k.study('order', 2.12, 1.95, 0.01).study('sword', -2.93, 1.95, 0.01); plate1(k, 'order', 2.12, 1.6, 0, 0); plate1(k, 'sword', -2.93, 1.6, 0, 0); for (const s of [-1, 1]) halberd(k, 2.86 + s * 0.13, 1.02, 0.045, s, 1.85); k.box('oak', DARK, 2.86, 1.35, 0.012, 0.42, 0.05, 0.024).box('oak', DARK, 2.86, 2.3, 0.012, 0.42, 0.05, 0.024); plate1(k, 'halberd', 2.86, 1.55, 0.062, 0); k.thing('shield', -6.05, 2.2, 0.04, 0, 0.62); plate1(k, 'kite', -6.05, 1.5, 0, 0); });
  panel(k, 'orderText', u0 + 0.01, 2.05, -5.95, Math.PI / 2); // by the way in
  k.in(u1 - 0.02, 0, -6.3, -Math.PI / 2, () => { k.in(0, 2.25, 0, 0, () => { sword(k, -0.62, -0.62, 0.0, 1.5, -0.8); sword(k, 0.62, -0.62, 0.008, 1.5, 0.8); }); k.thing('hammer', -0.86, 1.72, 0.05, 0, 1.15).thing('mace', 0.86, 1.72, 0.06, 0, 1.15); plate1(k, 'blades', 0, 1.5, 0, 0); });
  k.thing('chest', 10.65, Y + 0.002, -6.25, -Math.PI / 2, 0.95); wedge(k, 'chest', 10.44, Y + 0.538, -6.0, 0.17, -Math.PI / 2, 1.1);
  // A small field gun, its shot and its rammer
  k.thing('cannon', 3.98, Y, -0.55, 0, 0.86); stand(k, 'cannon', 4.62, 1.15, 1.2);
  knight(k, 'sentinel', 3.9, -7.2, 0.7); knight(k, 'crusader', 10.55, 0.05, -Math.PI / 2);
  sign(k, 'room3', u1 - 0.004, 1.95, -2.84, -Math.PI / 2, 0.34); sign(k, 'touch', u1 - 0.004, 1.5, -2.84, -Math.PI / 2, 0.32); plate1(k, 'elk', u1 - 0.003, 2.5, -4.95, -Math.PI / 2); plate1(k, 'tapestry', u1 - 0.003, 1.5, 3.62, -Math.PI / 2); picture(k, 'master', u1 - 0.01, 2.2, 4.72, 0.8, 1.137, -Math.PI / 2, true, 0.09); k.thing('wheel', 10.52, Y, 5.02, 0.22, 1); stand(k, 'wheel', 10.3, 4.22, -Math.PI / 2 - 0.2);
  // Above the way into the tower: an elk. On the wall beside it: the tapestry, which hangs out over the rail of the panelling (6 cm deep), with its fringe along the folds
  k.model('elk', u1 - 0.005, 2.92, -4.07, 0.6, -Math.PI / 2);
  const fold = (a: number, b: number) => 0.022 * Math.sin(a * 19) * (1.1 - b) + 0.01 + 0.045 * (1 - b), hem = (a: number) => { const i = Math.floor(a * 12), t = a * 12 - i; return fold(i / 12, 0) * (1 - t) + fold((i + 1) / 12, 0) * t; }; // the cloth is 12 flat strips wide
  k.in(u1 - 0.03, 2.05, 2.6, -Math.PI / 2, () => { k.art('tapestry', 0, 0, 0.03, 1.7, 2.35, 0, 0, fold); k.rod('oak', DARK, [-0.95, 1.19, 0.04], [0.95, 1.19, 0.04], 0.022); for (const s of [-1, 1]) k.ball('oak', DARK, s * 0.97, 1.19, 0.04, 0.04); for (let i = 0; i < 24; i++) { const x = (i - 11.5) * 0.07, z = 0.03 + hem(x / 1.7 + 0.5); k.rod('plain', '#c9a45a', [x, -1.172, z], [x, -1.25, z], 0.007); } });
  // Cupboards of pots out of the trench
  for (const [c, u] of [6.15, 8.25].entries()) k.in(u, Y, 6.41, Math.PI, () => {
    const w = 0.66, h = 1.95; for (const s of [-1, 1]) k.box('oak', WALNUT, s * (w / 2 - 0.018), h / 2, 0, 0.036, h, 0.38); k.box('plain', '#cfc6ae', 0, h / 2 + 0.2, -0.17, w, h - 0.4, 0.02).box('oak', WALNUT, 0, h, 0.01, w + 0.08, 0.07, 0.44).box('oak', WALNUT, 0, 0.22, 0, w, 0.44, 0.38).box('oak', DARK, 0, 0.23, 0.188, w - 0.12, 0.3, 0.016); for (let j = 0; j < 4; j++) k.box('oak', WALNUT, 0, 0.44 + j * 0.37, 0, w - 0.05, 0.02, 0.35);
    // What stands where: shelf, thing, x, z, size, colour of the clay
    const A = '#a5623f', B = '#6e4f3b', C = '#8d8478', D = '#57504a', E = '#b98d5e', rows: [number, Thing, number, number, number | [number, number, number], string][] = c ? [[0, 'stewpot', -0.13, -0.02, 0.5, '#9c7a58'], [0, 'crock', 0.18, 0, [0.8, 0.72, 0.8], D], [1, 'bowl', -0.13, -0.01, 0.92, '#a98a6a'], [1, 'flask', 0.18, -0.03, [0.9, 0.86, 0.9], B], [2, 'crock', -0.18, 0, [0.95, 0.6, 0.95], A], [2, 'stewpot', 0.12, 0, 0.42, '#7d6a5c'], [3, 'bowl', 0.12, 0, 0.8, '#7a5c40'], [3, 'flask', -0.17, -0.02, [0.8, 0.78, 0.8], C]]
      : [[0, 'crock', -0.17, 0, 0.95, A], [0, 'crock', 0.13, 0.01, [1.1, 0.75, 1.1], C], [1, 'flask', -0.19, -0.02, 0.92, B], [1, 'crock', 0.02, 0.02, [0.72, 0.6, 0.72], E], [1, 'flask', 0.2, 0, [0.95, 0.7, 0.95], A], [2, 'crock', -0.12, 0, [1.2, 0.92, 1.2], D], [2, 'flask', 0.17, 0, [0.85, 0.94, 0.85], E], [3, 'flask', -0.18, 0, [0.9, 0.7, 0.9], C], [3, 'crock', 0.03, 0.02, [0.7, 0.72, 0.7], B], [3, 'crock', 0.21, -0.02, [0.78, 0.9, 0.78], A]];
    for (const [j, id, x, z, s, col] of rows) k.thing(id, x, 0.451 + j * 0.37, z, x * 37 + j, s, col); wedge(k, c ? 'kitchen' : 'pots', 0, 1.192, 0.145, 0.15, 0, 0.5);
    k.put('glass', new THREE.PlaneGeometry(w - 0.07, h - 0.5), '#fff', 0, h / 2 + 0.2, 0.185); k.box('oak', WALNUT, 0, h - 0.045, 0.186, w - 0.03, 0.05, 0.02).box('oak', WALNUT, 0, 0.455, 0.186, w - 0.03, 0.04, 0.02); for (const s of [-1, 1]) k.box('oak', WALNUT, s * (w / 2 - 0.036), h / 2 + 0.2, 0.1865, 0.04, h - 0.5, 0.02); k.ball('metal', BRASS, w / 2 - 0.036, 1.2, 0.202, 0.011);
  });
  // Folk dress on a stand
  k.in(10.54, Y, 6.32, -2.4, () => { k.turn('oak', DARK, 0, 0, 0, [0.4, 0, 0.4, 0.05, 0.385, 0.062, 0.375, 0.1, 0.36, 0.112, 0, 0.114], 40).put('dress', k.dress.clone().scale(0.93, 0.93, 0.93), '#fff', 0, 0.113, 0); }); stand(k, 'dress', 9.86, 6.05, -2.4);
  // Case one, with the spoon and whatever lay near it
  showcase(k, [6.6, 9.4, 0.6, 1.4], '#2f4d3e', () => { const X = -0.81; k.box('plain', '#3f6b52', X, 0.006, -0.02, 0.27, 0.012, 0.2).lay('goodspoon', X, 0.0125, -0.02, 0.06); k.lay('finds3', -1.18, 0.001, -0.14, 0.1, 1.25).lay('seal', -1.17, 0.001, 0.05, 0.2).lay('finds1', -0.42, 0.001, -0.06, 0.03, 0.95).lay('finds2', 0.06, 0.001, -0.06, -0.04, 0.95).lay('finds4', 0.49, 0.001, -0.06, 0.05, 0.92).lay('finds5', 0.84, 0.001, -0.07, 0.1, 0.95).lay('tile', 1.17, 0.001, -0.06, -0.06); ([['finds3', -1.29], ['seal', -1.08], ['spoon', X], ['finds1', -0.42], ['finds2', 0.06], ['finds4', 0.49], ['finds5', 0.84], ['tile', 1.17]] as const).forEach(([id, x]) => wedge(k, id, x, 0, 0.27, 0.18)); });
  // The castle, one to sixty, under glass: a relief of the real ground, on a board with a ledge in front for the card
  showcase(k, MODEL, '#3f2a1c', (_w, d) => {
    const z = SIZE.d / 2 - d / 2 + 0.05, at = (g: THREE.BufferGeometry, s: Stuff, col = '#fff') => k.put(s, g, col, 0, 0.004, z); at(small.walls, 'mini'); at(small.land, 'land'); at(small.edge, 'plain', '#5d4630'); for (const g of small.trees) at(g, 'plain');
    wedge(k, 'model', 0, 0.002, d / 2 - 0.085, 0.24); }, WALNUT, 0.5, SIZE.up + 29 * SCALE + 0.06);
  picture(k, 'portant', u1 - 0.02, 2.05, -1.72, 0.82, 0.735, -Math.PI / 2, false, 0.05); picture(k, 'builders', 8.92, 2.12, U.v0 + 0.01, 0.86, 0.606, 0, true, 0.062); picture(k, 'banner', 10.13, 2.12, U.v0 + 0.01, 0.95, 0.669, 0, true, 0.062); switchBox(k, 3.62, U.v0);
  // A stone from over a gate, standing on two beams
  k.in(9.9, Y, -7.36, 0, () => { k.box('oak', DARK, -0.3, 0.05, 0, 0.1, 0.1, 0.5).box('oak', DARK, 0.3, 0.05, 0, 0.1, 0.1, 0.5).study('stone', 0, 0.1, -0.03, 0, -0.1).box('plain', '#8d8371', 0, 0.56, -0.13, 0.84, 0.88, 0.17, 0, -0.1); wedge(k, 'stone', 0, 0.1, 0.235, 0.17, 0, 0.8); });
}
/** The round room under the study: the counts' library. */
function library(k: Kit) {
  SHELVES.forEach((a, i) => roundShelf(k, Y, a, undefined, i > 0)); // the second is the first in a mirror
  roundRug(k, T.u, Y + 0.014, T.v, 1.5);
  k.put('table', k.table.clone().scale(0.4606, 0.4606, 0.4606), '#fff', TABLE[0], Y, TABLE[1], 0.3); greenLamp(k, TABLE[0] + 0.12, Y + 0.76, TABLE[1] + 0.15); book(k, TABLE[0] - 0.14, Y + 0.76, TABLE[1] - 0.1, 0.4, 'manual'); chair(k, TABLE[0] - 0.8, TABLE[1] + 0.1, 1.4); globeOn(k, T.u + 0.9, Y, T.v + 1.85, 0.2, Math.atan2(-0.9, -1.85));
  chandelier(k, T.u, U.top, T.v, 6, 0.36);
  for (const [id, a, w, h, fat] of [['owl', 2.2, 0.46, 0.575, 0.06], ['scribe', 3.05, 0.46, 0.602, 0.06], ['manor', -0.89, 0.62, 0.437, 0.058], ['chess', -0.15, 0.6, 0.458, 0.058]] as const) picture(k, id, T.u + Math.cos(a) * 2.95, Y + 1.95, T.v + Math.sin(a) * 2.95, w, h, Math.atan2(-Math.cos(a), -Math.sin(a)), true, fat, [id, 0, Y + 1.95 - h / 2 - 0.19]);
}
/** The middle drawer of the count's desk, as it is when shut: bills, seeds, a letter about a cow. */
function drawer(k: Kit) {
  const N = DESK.size, [x0, x1, y0, y1] = DESK.hole, w = x1 - x0 - 0.012, x = (x0 + x1) / 2, h = y1 - y0 - 0.034, b = y0 + 0.006, d = 0.33, z = 0.228 - d / 2, OLD = '#a5764a';
  k.put('desk', k.desk.drawer.clone().scale(N, N, N), '#fff', 0, y0 - 0.0008, 0); k.box('oak', OLD, x, b, z, w, 0.008, d).box('oak', OLD, x, b + h / 2, z - d / 2, w, h, 0.01).box('oak', OLD, x, b + h / 2, z + d / 2 - 0.004, w, h, 0.012); for (const s of [-1, 1]) k.box('oak', OLD, x + s * (w / 2 - 0.005), b + h / 2, z, 0.01, h, d);
  k.box('metal', GOLD, 0, 0.738, 0.262, 0.094, 0.03, 0.008); for (let i = 0; i < 4; i++) k.put('metal', new THREE.CylinderGeometry(0.0105, 0.0105, 0.012, 22).rotateZ(Math.PI / 2), BRASS, (i - 1.5) * 0.019, 0.738, 0.2635); // the lock: four wheels, one year
  for (let i = 0; i < 7; i++) k.box('plain', ['#e6d8b4', '#d9c79c', '#efe5c8'][i % 3], -0.165 + 0.008 * Math.sin(i * 2.3), b + 0.0055 + i * 0.0016, 0.13 + 0.006 * Math.cos(i * 3.1), 0.12, 0.0012, 0.165, 0.09 * Math.sin(i * 1.9)); // bills
  for (let i = 0; i < 3; i++) k.box('plain', ['#c9b182', '#b99f74', '#d3bf94'][i], 0.12 + i * 0.05, b + 0.009 + 0.002 * i, 0.17 - 0.012 * i, 0.045, 0.008, 0.062, 0.3 - 0.25 * i); for (let i = 0; i < 16; i++) k.ball('gloss', i % 3 ? '#4a3524' : '#8a6a3c', 0.13 + 0.07 * hash(i), b + 0.0055, 0.075 + 0.05 * hash(i + 31), 0.0019, 0.7); // seeds
}
/** The plan, folded in eight, at the bottom of it all. */
const folded = (k: Kit) => { const b = DESK.hole[2] + 0.006; for (let i = 0; i < 4; i++) k.box('plain', i % 2 ? '#d8c79f' : '#e4d6b2', 0.0, b + 0.007 + i * 0.0026, 0.125, 0.135 - 0.002 * i, 0.0016, 0.18 - 0.002 * i, -0.12 + 0.012 * i); k.ball('gloss', '#8a1c1c', 0.0, b + 0.0175, 0.125, 0.011, 0.25); };
/** The count's study. The desk is the one that opens. */
function study(k: Kit) {
  const S = T.study, N = DESK.size, [x0, x1, y0, y1] = DESK.hole;
  k.in(DESK.u, S, DESK.v, 0, () => {
    k.put('desk', k.desk.desk.clone().scale(N, N, N)); const w = x1 - x0, h = y1 - y0, x = (x0 + x1) / 2, y = (y0 + y1) / 2, d = 0.4, z = 0.236 - d / 2; // what the drawer slides in
    for (const s of [-1, 1]) k.box('oak', DARK, x + s * (w / 2 + 0.004), y, z, 0.008, h + 0.016, d).box('oak', DARK, x, y + s * (h / 2 + 0.004), z, w, 0.008, d); k.box('oak', DARK, x, y, z - d / 2, w, h, 0.008);
    greenLamp(k, 0.5, DESK.top, -0.06); book(k, -0.04, DESK.top, 0.07, 0.08, 'journal'); k.in(-0.45, DESK.top, 0.0, 0.25, () => { k.model('penholder', 0, 0, 0, 0.09).model('quill', -0.0143, 0.1297, 0.004, 0.1, 0, 0, 0.5); });
  });
  k.in(0, S - Y, 0, 0, () => chair(k, DESK.u + 0.04, DESK.v + 0.86, Math.PI)); roundShelf(k, S, STUDY_SHELF, 3.385); globeOn(k, STUDY_GLOBE[0], S, STUDY_GLOBE[1], 0.18, Math.atan2(-2.62, -0.22));
  for (const [id, a, y, w, h] of [['young', 3.73, 2.02, 0.68, 0.945], ['hound', -1.03, 1.85, 0.62, 0.775]] as const) picture(k, id, T.u + Math.cos(a) * 3.35, S + y, T.v + Math.sin(a) * 3.35, w, h, Math.atan2(-Math.cos(a), -Math.sin(a)), true, 0.075, [id, 0, S + y - h / 2 - 0.2]); // he hangs over his own desk
  { const a = 0.09; picture(k, 'moon', T.u + Math.cos(a) * 3.36, S + 2.0, T.v + Math.sin(a) * 3.36, 0.7, 0.535, Math.atan2(-Math.cos(a), -Math.sin(a)), true, 0.07, ['moon', 0, S + 1.52]); }
  roundRug(k, T.u, S + 0.014, T.v, 1.55); chandelier(k, T.u, T.studyTop, T.v, 6, 0.36);
  for (const a of STUDY_WINDOWS) { arched(k, a, 3.95, true); k.in(T.u + Math.cos(a) * 3.1, S, T.v + Math.sin(a) * 3.1, Math.atan2(-Math.cos(a), -Math.sin(a)), () => { k.box('gloss', '#e6e0d0', 0, 1.012, -0.43, 1.24, 0.03, 0.8); for (const s of [-1, 1]) { drape(k, '#8a6a35', s * 0.84, 0.05, 2.86, 0, 0.5, s); k.ball('metal', GOLD, s * 1.17, 2.88, 0, 0.035); } k.rod('metal', BRASS, [-1.15, 2.88, 0], [1.15, 2.88, 0], 0.016); for (const s of [-1, 1]) k.rod('metal', BRASS, [s * 0.98, 2.88, 0], [s * 0.98, 2.88, -0.2], 0.011); }); }
  { const a = STUDY_WINDOWS[1], q = (d: number) => [T.u + Math.cos(a) * d, T.v + Math.sin(a) * d], v = q(3.5); vase(k, v[0], S + 1.027, v[1], 0.62, true); }
}

export interface Museum { group: THREE.Group; /** Whether the rooms are ready to walk into. Set by whoever had them filled. */ ready: boolean; /** Fills the rooms, a piece at a time: `rest` lets a frame go by. Gives back what is new, still hidden. */ furnish(own: Indoors, rest: () => Promise<unknown>): Promise<THREE.Object3D[]>; /** Writes the cards again, in the language of the moment. */ relabel(): void; /** Swings the entrance: shut for good, or ajar and opening for whoever is `near` metres off. Says when it starts to open. */ door(dt: number, shut: boolean, near: number): boolean; /** Slides the count's drawer out or in, with the plan in it or not. */ desk(dt: number, open: boolean, plan: boolean): void; /** Hides what is too far off to be seen. */ tick(at: THREE.Vector3): void }
/** real: the castle's own shapes, for the model of it. */
export function museum(real: Real): Museum {
  const sheet = museumSheet(), vertex = true, mats: Partial<Record<Stuff, THREE.Material>> = { oak: paper({ vertex, kind: 'oak' }), plain: paper({ vertex, rough: 0.85 }), flower: paper({ vertex, rough: 0.8, double: true }), gloss: paper({ vertex, kind: 'gloss' }), metal: paper({ vertex, kind: 'metal' }), glow: paper({ vertex, glow: 2.6 }), art: paper({ map: sheet.map, rough: 0.75 }),
    glass: Object.assign(paper({ color: '#e4f0ee', rough: 0.06 }), { transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }) };
  const group = new THREE.Group(), o = F.world(0, 0); group.position.set(o[0], 0, o[1]); group.rotation.y = -F.turn;
  const put = (k: Kit, shade = false, to = group) => { const g = k.build(mats, shade); to.add(g); return g; };
  // What you see from the yard is there from the start
  { const k = new Kit(sheet.at); portal(k); put(k, true); } { const k = new Kit(sheet.at); for (const a of STUDY_WINDOWS) arched(k, a, 6.05, false); put(k); }
  const leaves = [1, -1].map(s => { const k = new Kit(sheet.at); leaf(k, s); const g = put(k, true); g.position.set(-s * (DOOR.w - HINGE), Y + 0.004, DOOR.v); return g; });
  const rooms: THREE.Group[] = []; let till: THREE.Group | null = null, secret: THREE.Group | null = null, cards = () => {}, out = 0, left = 0, right = 0, wide = false; const middle = F.world(0, 0);
  const self: Museum = { group, ready: false, relabel: () => cards(), async furnish(own, rest) {
    const tags = labelSheet(); cards = tags.draw; await rest(); useThings(own.shapes); const ladies = figurines(own.ladies); for (const g of ladies.filter((_, i) => i % 2 === 0)) g.userData.painted = true;
  Object.assign(mats, { thing: paper({ vertex, kind: 'thing', bump: 1 }), velvet: paper({ vertex, kind: 'velvet' }), pic: paper({ map: own.pictures, rough: 0.4 }), rug: paper({ map: own.pictures, rough: 1 }), tag: paper({ map: tags.map, rough: 0.8 }), globe: paper({ map: own.globe, rough: 0.32 }), page: paper({ map: own.books, rough: 0.85 }), notice: paper({ map: own.board, rough: 0.9 }), face: paper({ map: own.portraits, rough: 0.7 }), gallery: paper({ map: own.gallery, rough: 0.5 }), prints: paper({ map: own.prints, rough: 0.85 }), study: paper({ map: own.studies.map, rough: 0.6 }), cloth: paper({ map: own.studies.map, rough: 1 }), map: paper({ map: own.maps, rough: 0.85 }), dress: paper({ map: own.dress.colour, normal: own.dress.relief, metal: own.dress.metal }), shelf: paper({ map: own.shelf.colour, normal: own.shelf.relief, metal: own.shelf.metal }), table: paper({ map: own.table.colour, normal: own.table.relief, metal: own.table.metal }), till: paper({ map: own.till.colour, normal: own.till.relief, metal: own.till.metal }), desk: paper({ map: own.desk.colour, normal: own.desk.relief, metal: own.desk.metal }), stove: paper({ vertex, map: own.stove.colour, normal: own.stove.relief, metal: own.stove.metal }), model: paper({ map: own.models.colour, normal: own.models.relief, metal: own.models.metal }), crystal: paper({ vertex, rough: 0.05, glow: 0.25 }) } satisfies Partial<Record<Stuff, THREE.Material>>); await rest();
    const stock: Stock = { tags: tags.at, ladies, models: modelsFrom(own.models.shapes), stove: stoveFrom(own.stove.shapes), dress: modelsFrom(own.dress.shapes, ['dress']).dress, desk: modelsFrom(own.desk.shapes, ['desk', 'drawer']), table: modelsFrom(own.table.shapes, ['table']).table, shelf: modelsFrom(own.shelf.shapes, ['shelf']).shelf, till: modelsFrom(own.till.shapes, ['till']).till, studies: modelsFrom(own.studies.shapes, STUDIES) }, kit = () => new Kit(sheet.at, stock); await rest();
    const small = await relief(real, rest); mats.mini = paper({ vertex, kind: 'mini', double: true }); mats.land = paper({ map: small.map, rough: 1 });
    for (const f of [hall, salon, (k: Kit) => castleRoom(k, small), library, study]) { const k = kit(); f(k); const g = put(k); g.visible = false; rooms.push(g); await rest(); }
    { const real = rooms[1].children.find(o => o.name === 'flower') as THREE.Mesh, g = real.geometry.clone(), i = g.index!; for (let j = 0; j < i.count; j += 3) { const a = i.getX(j); i.setX(j, i.getX(j + 1)); i.setX(j + 1, a); } /* a mirror turns them inside out */ const m = new THREE.Mesh(g, paper({ vertex, rough: 0.8, double: true, twin: MIRRORS })); m.receiveShadow = true; m.frustumCulled = false; m.name = 'twin'; rooms[1].add(m); } // the flowers in the mirrors
    const poster = kit(); poster.art('poster2', 1.72, 1.65, DOOR.out - 0.042, 0.42, 0.6, Math.PI); const outside = put(poster);
    const box = kit(); drawer(box); till = put(box); const plan = kit(); folded(plan); secret = put(plan, false, till); till.position.set(DESK.u, T.study, DESK.v); useThings(null); const all = [...rooms, till, outside]; for (const g of all) g.visible = false; return all;
  }, door(dt, shut, near) {
    const was = wide; wide = !shut && near < (wide ? 3.4 : 2.7); const a = Math.min(1, dt * 2.6), to = (now: number, want: number) => now + (want - now) * a; left = to(left, wide ? 1.62 : 0); right = to(right, wide ? 1.68 : shut ? 0 : 0.5); leaves[0].rotation.y = -left; leaves[1].rotation.y = right; return wide && !was;
  }, desk(dt, open, there) { if (!till || !secret) return; out += ((open ? 0.215 : 0) - out) * Math.min(1, dt * 3.2); till.position.z = DESK.v + out; secret.visible = there; }, tick(at) { if (!self.ready) return; const d = Math.hypot(at.x - middle[0], at.z - middle[1]), on = d < (LITE ? 34 : 55) && at.y > -6; for (const r of till ? [...rooms, till] : rooms) r.visible = on; } };
  return self;
}
