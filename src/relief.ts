// The castle in small, for the case in the museum: the very ground, walls, roofs, bridge and trees you walk among, at one to sixty.
import * as THREE from 'three';
import { LITE } from './device';
import { hash, type Parts, type Tree } from './build';
import { dress } from './dress';
import { ground } from './terrain';
import { buildTown, models, paving, type Stuff, type Thing } from './town';
import { solidProps, digProps } from './props';
import { PATHS, TOWERS, TRENCH, CASTLE_FLOOR, inside, segDist } from './layout';

export interface Real { parts: Parts; tower: { stone: THREE.BufferGeometry }; /** The South Tower, which is carved together with its rooms. */ south: THREE.BufferGeometry; plaster: THREE.BufferGeometry; trees: Tree[] }
export const SCALE = 1 / 60;
/** What the model shows, in metres of the real place: from the ruined west tower to the Lademacher Tower, and from the North Tower to the far end of the bridge. */
const X0 = -80, X1 = 100, Z0 = -54, Z1 = 68, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2, NX = X1 - X0, NZ = Z1 - Z0, LOW = -9.6;
export const SIZE = { w: NX * SCALE, d: NZ * SCALE, /** From the baseboard to the level of the courtyard. */ up: -LOW * SCALE };
/** Two houses that would be cut in half by the edge are left out, as the model maker would. */
const CUT = [[72, -90, 101, -41], [90, 40, 145, 73]];
/** What a surface is made of, for the `mini` kind in look.ts. */
const MADE = { stone: 0, shingle: 1, tile: 2, plaster: 3, brick: 4, wood: 5, plain: 6 }, TOWN: Record<Stuff, number> = { house: 3, board: 5, brick: 4, wood: 5, stone: 3, tile: 2, sheet: 6, paint: 6, ashlar: 3, upright: 5, gloss: 6 };
const clamp = (v: number) => Math.max(0, Math.min(1, v)), W = TOWERS.west, S = TOWERS.south;
/** The ground as you see it: the towers bring floors of their own, and the ground is hollow under them. */
const turf = (x: number, z: number) => inside(x, z, W.base) || Math.hypot(x - W.c[0], z - W.c[1]) < W.r + 0.4 || Math.hypot(x - S.c[0], z - S.c[1]) < 5.8 ? 0 : ground(x, z);

/** Triangles cut off clean at the edge of the board. Each corner: place 3, normal 3, picture 2, colour 3. */
function trim(g: THREE.BufferGeometry, made: number, tint: string | null, out: { v: number[]; high: number[] }) {
  const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal, T = q.attributes.uv, C = tint === null ? q.attributes.color : undefined, c = new THREE.Color(tint ?? '#ffffff'), e = 0.35, sides: [number, number, number][] = [[0, 1, X0 + e], [0, -1, -(X1 - e)], [2, 1, Z0 + e], [2, -1, -(Z1 - e)]];
  for (let t = 0; t < P.count; t += 3) {
    let f: number[][] = [0, 1, 2].map(k => { const i = t + k; return [P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), T.getX(i), T.getY(i), C ? C.getX(i) : c.r, C ? C.getY(i) : c.g, C ? C.getZ(i) : c.b]; });
    const mx = (f[0][0] + f[1][0] + f[2][0]) / 3, mz = (f[0][2] + f[1][2] + f[2][2]) / 3; if (Math.max(f[0][1], f[1][1], f[2][1]) < LOW || CUT.some(b => mx > b[0] && mx < b[2] && mz > b[1] && mz < b[3])) continue;
    for (const [a, s, d] of sides) { if (f.every(p => p[a] * s >= d)) continue; const n: number[][] = []; f.forEach((p, i) => { const r = f[(i + 1) % f.length], u = p[a] * s - d, w = r[a] * s - d; if (u >= 0) n.push(p); if (u * w < 0) n.push(p.map((x, j) => x + (r[j] - x) * u / (u - w))); }); f = n; if (f.length < 3) break; }
    for (let i = 2; i < f.length; i++) { out.v.push(...f[0], ...f[i - 1], ...f[i]); out.high.push(made, made, made); }
  }
}

export interface Relief { walls: THREE.BufferGeometry; land: THREE.BufferGeometry; edge: THREE.BufferGeometry; trees: THREE.BufferGeometry[]; map: THREE.Texture }
/** Everything in metres of the case: x to the east, z to the south, y = 0 at the baseboard. */
export async function relief({ parts, tower, south, plaster, trees }: Real, rest: () => Promise<unknown>): Promise<Relief> {
  const out = { v: [] as number[], high: [] as number[] }, edge = LITE ? 4 : 2, near = (g: THREE.BufferGeometry) => { // nothing beyond the board is worth dressing
    const p = (g.index ? g.toNonIndexed() : g).attributes, k: number[] = [], c: number[] = []; for (let i = 0; i < p.position.count; i += 3) { const x = [0, 1, 2].map(j => p.position.getX(i + j)), z = [0, 1, 2].map(j => p.position.getZ(i + j)); if (Math.max(...x) < X0 || Math.min(...x) > X1 || Math.max(...z) < Z0 || Math.min(...z) > Z1) continue; for (let j = i; j < i + 3; j++) { k.push(p.position.getX(j), p.position.getY(j), p.position.getZ(j)); if (p.color) c.push(p.color.getX(j), p.color.getY(j), p.color.getZ(j)); } }
    const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(k, 3)); if (c.length) n.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return n; };
  trim(dress(near(parts.stone), { edge, rough: 0.12, buried: true, crumble: 0.15 }), MADE.stone, '#ffffff', out); await rest(); for (const g of [tower.stone, south]) { trim(dress(near(g), { edge: 3, buried: true }), MADE.stone, '#ffffff', out); await rest(); }
  trim(dress(near(parts.roof), { edge: 3 }), MADE.shingle, '#ffffff', out); trim(dress(near(parts.plaster)), MADE.plaster, '#d9c79c', out); trim(dress(near(plaster), { edge: 3 }), MADE.plaster, '#dccb9f', out); trim(dress(near(parts.wood)), MADE.wood, '#a08a68', out); await rest();
  { const T = buildTown(); for (const [k, p] of Object.entries(T.skin) as [Stuff, (typeof T.skin)[Stuff]][]) if (p.pos.length) trim(dress(near(p.painted())), TOWN[k], null, out);
    const M = models(), shown: Partial<Record<Thing, string | null>> = { window: null, casing: null, shutter: null, door: null, glass: '#26323a' }; for (const [k, tint] of Object.entries(shown) as [Thing, string | null][]) for (const m of T.things[k].at) { const x = m.elements[12], z = m.elements[14]; if (x < X0 || x > X1 || z < Z0 || z > Z1 || (LITE && k !== 'glass' && k !== 'window')) continue; const g = M[k].clone().applyMatrix4(m); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (tint === null && !g.attributes.color) trim(g, MADE.plain, '#e6e0d0', out); else trim(g, MADE.plain, tint, out); } }
  for (const p of [solidProps(false), digProps()]) trim(dress(near(p.painted())), MADE.plain, null, out); await rest();

  // How high things stand, square metre by square metre, and how much of the sky each place sees between them: that is what makes small things look solid
  const V = out.v, n = V.length / 11, tops = new Float32Array((NX + 1) * (NZ + 1)); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) tops[j * (NX + 1) + i] = turf(X0 + i, Z0 + j);
  const land = tops.slice(), raise = (x: number, y: number, z: number) => { const i = Math.round(x - X0), j = Math.round(z - Z0); if (i >= 0 && j >= 0 && i <= NX && j <= NZ) { const k = j * (NX + 1) + i; if (y > tops[k]) tops[k] = y; } };
  for (let i = 0; i < n; i += 3) { const a = i * 11, b = a + 11, c = a + 22, L = Math.max(Math.hypot(V[a] - V[b], V[a + 2] - V[b + 2]), Math.hypot(V[b] - V[c], V[b + 2] - V[c + 2]), Math.hypot(V[c] - V[a], V[c + 2] - V[a + 2])), m = Math.min(24, Math.max(1, Math.ceil(L))); for (let p = 0; p <= m; p++) for (let q = 0; q <= m - p; q++) { const u = p / m, w = q / m, r = 1 - u - w; raise(V[a] * r + V[b] * u + V[c] * w, V[a + 1] * r + V[b + 1] * u + V[c + 1] * w, V[a + 2] * r + V[b + 2] * u + V[c + 2] * w); } }
  const RAYS = Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.6283), Math.sin(i * 0.6283)]), FAR = [1.3, 2.6, 4.6, 8, 13], open = (x: number, y: number, z: number) => { let s = 0; for (const [a, b] of RAYS) { let m = 0; for (const d of FAR) { const i = Math.round(x + a * d - X0), j = Math.round(z + b * d - Z0); if (i < 0 || j < 0 || i > NX || j > NZ) break; const h = tops[j * (NX + 1) + i] - y; if (h > 0) m = Math.max(m, h / Math.hypot(h, d)); } s += 1 - m; } return s / RAYS.length; };
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const o = i * 11, x = V[o], y = V[o + 1], z = V[o + 2], k = 0.34 + 0.86 * open(x + V[o + 3] * 0.8, y + Math.max(0, V[o + 4]) * 0.3 + 0.15, z + V[o + 5] * 0.8); pos.set([(x - CX) * SCALE, (y - LOW) * SCALE, (z - CZ) * SCALE], i * 3); nor.set([V[o + 3], V[o + 4], V[o + 5]], i * 3); uv.set([V[o + 6], V[o + 7]], i * 2); col.set([V[o + 8] * k, V[o + 9] * k, V[o + 10] * k], i * 3); }
  const walls = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['high', new Float32Array(out.high), 1]] as const) walls.setAttribute(k, new THREE.BufferAttribute(a, z)); walls.userData.painted = true; await rest();

  // The ground: a grid that follows the real one, painted grass, trodden paths, cobbles and dug earth, with flock strewn over it
  const step = LITE ? 2 : 1, g = new THREE.PlaneGeometry(SIZE.w, SIZE.d, NX / step, NZ / step); g.rotateX(-Math.PI / 2); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (turf(p.getX(i) / SCALE + CX, p.getZ(i) / SCALE + CZ) - LOW) * SCALE); g.computeVertexNormals(); }
  const small = new ImageData(NX + 1, NZ + 1), hard = new Float32Array((NX + 1) * (NZ + 1)), c = new THREE.Color(), d = new THREE.Color(); paving(X0, Z0, X1, Z1, (x, z, k) => { const i = Math.round(z - Z0) * (NX + 1) + Math.round(x - X0); if (hard[i] < k) hard[i] = k; }, 1);
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = X0 + i, z = Z0 + j, k = j * (NX + 1) + i, y = land[k], slope = Math.hypot(land[k] - (land[k + 1] ?? y), land[k] - (land[k + NX + 1] ?? y)), court = inside(x, z, CASTLE_FLOOR), way = Math.min(...PATHS.map(([a, b]) => segDist(x, z, a, b))), pit = Math.max(Math.abs(x - TRENCH.c[0]) - TRENCH.a, Math.abs(z - TRENCH.c[1]) - TRENCH.b);
    c.set('#8f9450').lerp(d.set('#68763a'), clamp(0.5 * hash(Math.floor(x / 7) + Math.floor(z / 7) * 31) + 0.9 * slope + (y < -2 ? 0.25 : 0))).lerp(d.set('#a3935f'), court ? 0.6 : 0).lerp(d.set('#b7a176'), clamp(1.5 - way * 0.6)).lerp(d.set('#a39d90'), hard[k] > 1.5 ? 0.9 : hard[k] * 0.6).lerp(d.set('#6d5238'), pit < 1 ? 1 : court && y < -0.4 ? 0.8 : 0); const s = 0.36 + 0.86 * open(x, y + 0.1, z);
    small.data.set([255 * (c.r * s) ** (1 / 2.2), 255 * (c.g * s) ** (1 / 2.2), 255 * (c.b * s) ** (1 / 2.2), 255], k * 4);
  }
  const from = new OffscreenCanvas(NX + 1, NZ + 1); from.getContext('2d')!.putImageData(small, 0, 0); const K = document.createElement('canvas'); K.width = LITE ? 1024 : 2048; K.height = Math.round(K.width * NZ / NX); const x = K.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(from, 0.5, 0.5, NX, NZ, 0, 0, K.width, K.height); await rest();
  { const I = x.getImageData(0, 0, K.width, K.height), D = I.data; let r = 7; for (let i = 0; i < D.length; i += 4) { r = Math.imul(r ^ (r >>> 15), 2246822519) + 40503 | 0; const q = ((r >>> 8) & 255) / 255, k = 0.8 + 0.36 * q + (q > 0.93 ? 0.16 : 0); D[i] *= k; D[i + 1] *= k; D[i + 2] *= k * 0.97; } x.putImageData(I, 0, 0); }
  const map = new THREE.CanvasTexture(K); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  // Where the ground is cut off, down to the board
  const rim: number[] = [], line = (a: number, b: number, e: number, f: number) => { const m = Math.max(Math.abs(e - a), Math.abs(f - b)) / step; for (let i = 0; i < m; i++) { const p = [a + (e - a) * i / m, b + (f - b) * i / m], q = [a + (e - a) * (i + 1) / m, b + (f - b) * (i + 1) / m], [P, Q] = [p, q].map(([u, w]) => [(u - CX) * SCALE, (turf(u, w) - LOW) * SCALE, (w - CZ) * SCALE]); rim.push(...P, P[0], 0, P[2], ...Q, ...Q, P[0], 0, P[2], Q[0], 0, Q[2]); } };
  line(X0, Z1, X1, Z1); line(X1, Z1, X1, Z0); line(X1, Z0, X0, Z0); line(X0, Z0, X0, Z1); const skirt = new THREE.BufferGeometry(); skirt.setAttribute('position', new THREE.Float32BufferAttribute(rim, 3)); skirt.computeVertexNormals(); skirt.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(rim.length / 3 * 2), 2));
  return { walls, land: g, edge: skirt, trees: trees.filter(t => t.x > X0 + 5 && t.x < X1 - 5 && t.z > Z0 + 5 && t.z < Z1 - 5).map(sponge), map };
}
/** A tree of dyed sponge on a twist of wire, as tall as the real one. */
function sponge(t: Tree, id: number): THREE.BufferGeometry {
  const tall = t.h * 1.32 * SCALE, P: number[] = [], N: number[] = [], C: number[] = [], c = new THREE.Color(['#4d5d2c', '#5f6b33', '#6d7440', '#3f5230'][id % 4]), bark = new THREE.Color('#4a3a28'), ox = (t.x - CX) * SCALE, oz = (t.z - CZ) * SCALE, oy = (t.y - LOW) * SCALE;
  const add = (g: THREE.BufferGeometry, paint: (i: number) => [THREE.Color, number]) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); const p = q.attributes.position, m = q.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + ox, p.getY(i) + oy, p.getZ(i) + oz); N.push(m.getX(i), m.getY(i), m.getZ(i)); const [k, l] = paint(i); C.push(k.r * l, k.g * l, k.b * l); } };
  const stem = new THREE.CylinderGeometry(tall * 0.012, tall * 0.026, tall * 0.62, 6); stem.translate(0, tall * 0.3, 0); add(stem, () => [bark, 1]);
  for (let b = 0; b < 7; b++) { // lumps of sponge, the largest in the middle
    const a = b * 2.4 + id, far = b ? tall * 0.16 : 0, r = tall * (b ? 0.15 + 0.05 * hash(id + b) : 0.24), cx = Math.cos(a) * far, cz = Math.sin(a) * far, cy = tall * (b ? 0.45 + 0.4 * hash(id * 3 + b) : 0.62), g = new THREE.IcosahedronGeometry(r, LITE ? 2 : 4), p = g.attributes.position, L = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, key = Math.round(x * 60) * 7.1 + Math.round(y * 60) * 3.7 + Math.round(z * 60) * 1.3 + id + b, q = 0.84 + 0.12 * Math.sin(x * 6 + b) * Math.sin(y * 7 + id) + 0.2 * hash(key); p.setXYZ(i, cx + x * r * q, cy + y * r * q, cz + z * r * q); L[i] = (0.55 + 0.7 * hash(key + 3)) * (0.78 + 0.28 * y); }
    add(g, i => [c, L[i]]);
  }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.userData.painted = true; return g;
}
