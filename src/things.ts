// The museum's scanned furniture (Poly Haven, CC0), packed by tools/furniture.mjs. Each comes standing on the floor or hanging on a wall behind z = 0, its front to +z.
import * as THREE from 'three';
import DATA from './things.json';
import PICTURES from './pictures.json';

interface Shape { n: number; tris: number; lo: number[]; hi: number[]; uv: number; pos: number; nor: number; uvs: number; skin: number; idx: number; opening?: number[][]; bulbs?: number[][][] }
export type Thing = keyof typeof DATA.things; export type Painting = keyof typeof PICTURES;
export const shapeOf = (id: Thing) => (DATA.things as unknown as Record<string, Shape>)[id];
export const isPainting = (id: string): id is Painting => id in PICTURES, paintingAt = (id: Painting) => PICTURES[id] as [number, number, number, number];
let bin: ArrayBuffer | null = null; export const useThings = (b: ArrayBuffer | null) => { bin = b; };
/** bend: moves its points about before it is placed. */
export function thing(id: Thing, bend?: (x: number, y: number, z: number) => [number, number, number]) {
  const s = shapeOf(id), P = new Uint16Array(bin!, s.pos, s.n * 3), N = new Int8Array(bin!, s.nor, s.n * 3), W = new Int16Array(bin!, s.uvs, s.n * 2), K = new Uint8Array(bin!, s.skin, s.n), pos = new Float32Array(s.n * 3), nor = new Float32Array(s.n * 3), uv = new Float32Array(s.n * 2), high = new Float32Array(K);
  for (let i = 0; i < s.n * 3; i++) { const k = i % 3; pos[i] = s.lo[k] + P[i] / 65535 * (s.hi[k] - s.lo[k]); nor[i] = N[i] / 127; } for (let i = 0; i < s.n * 2; i++) uv[i] = W[i] / 32767 * s.uv;
  if (bend) for (let i = 0; i < s.n * 3; i += 3) pos.set(bend(pos[i], pos[i + 1], pos[i + 2]), i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('high', new THREE.BufferAttribute(high, 1)); g.setIndex([...new Uint16Array(bin!, s.idx, s.tris * 3)]); return g;
}
/** A carved frame stretched round a picture w by h: its corners keep their shape. k: how heavy, against the frame as it was scanned. */
export const framed = (id: 'frame' | 'slim', w: number, h: number, k: number) => { const o = shapeOf(id).opening!, f = (x: number, [a, b]: number[], s: number) => x < a ? -s / 2 + (x - a) * k : x > b ? s / 2 + (x - b) * k : ((x - a) / (b - a) - 0.5) * s; return thing(id, (x, y, z) => [f(x, o[0], w), f(y, o[1], h), z * k]); };
/** The two porcelain ladies, made by tools/porcelain.mjs: for each, what is glazed and what is gilt. */
export function figurines(b: ArrayBuffer) {
  let o = 0; return Array.from({ length: 4 }, () => { const [n, k] = new Uint32Array(b, o, 2), P = new Float32Array(b, o + 8, n * 3), N = new Int8Array(b, o + 8 + n * 12, n * 4), C = new Uint8Array(b, o + 8 + n * 16, n * 4), I = new Uint32Array(b, o + 8 + n * 20, k), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); o += 8 + n * 20 + k * 4;
    for (let i = 0; i < n * 3; i++) { const q = Math.floor(i / 3) * 4 + i % 3; nor[i] = N[q] / 127; col[i] = (C[q] / 255) ** 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex([...I]); return g; });
}
export const MODELS = ['elk', 'samovar', 'crusader', 'sentinel', 'eldor', 'warrior', 'lamp', 'penholder', 'quill'] as const; export type Model = typeof MODELS[number];
/** The big models, from tools/models.mjs: the elk's shield flat against z = 0, the others standing on y = 0. All look towards +z. */
export function modelsFrom<T extends string = Model>(b: ArrayBuffer, ids: readonly T[] = MODELS as readonly string[] as readonly T[]) {
  let o = 0; const pad = (n: number) => n + (4 - n % 4) % 4; return Object.fromEntries(ids.map(id => {
    const [n, k] = new Uint32Array(b, o, 2), box = new Float32Array(b, o + 8, 6); o += 32; const P = new Uint16Array(b, o, n * 3); o += pad(n * 6); const T = new Uint16Array(b, o, n * 2); o += n * 4; const N = new Int8Array(b, o, n * 4); o += n * 4; const I = new Uint16Array(b, o, k); o += pad(k * 2);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), from = [box[0], id === 'elk' || id === 'shelf' ? box[1] : 0, id === 'elk' ? 0 : box[2]]; for (let i = 0; i < n * 3; i++) { pos[i] = from[i % 3] + P[i] / 65535 * box[3 + i % 3]; nor[i] = N[Math.floor(i / 3) * 4 + i % 3] / 127; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(T, x => x / 65535), 2)); g.setIndex([...I]); return [id, g]; })) as Record<T, THREE.BufferGeometry>;
}
/** The corner stove, from tools/stove.py: the corner at x = z = 0, its front towards +z. */
export function stoveFrom(b: ArrayBuffer) {
  const [n, k] = new Uint32Array(b, 0, 2), box = new Float32Array(b, 8, 6), pad = (q: number) => q + (4 - q % 4) % 4; let o = 32; const P = new Uint16Array(b, o, n * 3); o += pad(n * 6); const T = new Uint16Array(b, o, n * 2); o += n * 4; const N = new Int8Array(b, o, n * 4); o += n * 4; const C = new Uint8Array(b, o, n * 4); o += n * 4; const I = new Uint32Array(b, o, k);
  const three = (f: (i: number, a: number) => number) => { const q = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) q[i * 3 + a] = f(i, a); return new THREE.BufferAttribute(q, 3); }, g = new THREE.BufferGeometry();
  g.setAttribute('position', three((i, a) => box[a] + P[i * 3 + a] / 65535 * box[3 + a])); g.setAttribute('normal', three((i, a) => N[i * 4 + a] / 127)); g.setAttribute('color', three((i, a) => C[i * 4 + a] / 255)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(T, x => x / 65535), 2)); g.setIndex(new THREE.BufferAttribute(I.slice(), 1)); return g;
}
