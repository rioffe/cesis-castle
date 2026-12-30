import * as THREE from 'three';
import type { Light } from './story/quest';
import THINGS from './things.json';
import TREES from './trees.json';
import { LITE } from './device';
import { bytes, image, turn } from './files';

/** The scanned materials, in the order tools/art.py packs them. size: metres one picture covers. gain: brightness. rough: how matt. */
export const LAYERS = [
  { id: 'rubble', size: 2.7, gain: 1.95, rough: 0.92 }, { id: 'worn', size: 2.6, gain: 1.35, rough: 0.94 }, { id: 'boulders', size: 2.3, gain: 1.75, rough: 0.85 }, { id: 'brick', size: 1.5, gain: 1.35, rough: 0.9 },
  { id: 'plaster', size: 3, gain: 1.7, rough: 0.95 }, { id: 'shingle', size: 2.6, gain: 1.15, rough: 0.8 }, { id: 'tile', size: 2.4, gain: 1.7, rough: 0.8 }, { id: 'planks', size: 1.9, gain: 1.7, rough: 0.85 },
  { id: 'rock', size: 3.2, gain: 2.1, rough: 0.9 }, { id: 'turf', size: 2.2, gain: 0.8, rough: 1 }, { id: 'path', size: 2.2, gain: 1.45, rough: 1 }, { id: 'litter', size: 1.8, gain: 1.9, rough: 1 },
  { id: 'soil', size: 1.9, gain: 1.35, rough: 1 }, { id: 'render', size: 3.4, gain: 1.6, rough: 0.95 }, { id: 'slabs', size: 2.5, gain: 2, rough: 0.9 }, { id: 'bark', size: 1.4, gain: 1.7, rough: 0.95 },
  { id: 'parquet', size: 2.6, gain: 1, rough: 0.34 }, { id: 'marble', size: 1.7, gain: 1, rough: 0.2 }, { id: 'timber', size: 1.6, gain: 1, rough: 0.36 }, { id: 'velvet', size: 0.6, gain: 1, rough: 0.9 }, { id: 'damask', size: 0.9, gain: 1, rough: 0.6 },
] as const;
export type LayerId = typeof LAYERS[number]['id'];
export const layer = (id: LayerId) => LAYERS.findIndex(l => l.id === id);

const N = LITE ? 512 : 1024;
/** Once the graphics chip has its copy, ours can go. */
const letGo = (t: THREE.Texture) => { t.onUpdate = () => { (t.image as ImageBitmap).close(); t.onUpdate = null; }; return t; };
export type Leaf = 'ash' | 'aspen' | 'oak' | 'pine';
interface Part { n: number; pos: number; nor: number; uv: number; idx: number; tris: number }
export interface TreeKind { leaf: Leaf; height: number; small: boolean; lods: { wood: Part; leaves: { n: number; pos: number } }[] }
export const treeKinds = TREES.kinds as unknown as Record<string, TreeKind>;
export interface Art { colour: THREE.DataArrayTexture; relief: THREE.DataArrayTexture; leaves: Record<Leaf, THREE.Texture>; trees: ArrayBuffer }
/** The museum's own: its furniture, its paintings, and the light in its rooms (tools/light.mjs). */
export interface Modelled { shapes: ArrayBuffer; colour: THREE.Texture; relief: THREE.Texture; metal: THREE.Texture }
export interface Indoors { colour: THREE.DataArrayTexture; relief: THREE.DataArrayTexture; shapes: ArrayBuffer; ladies: ArrayBuffer; pictures: THREE.Texture; globe: THREE.Texture; maps: THREE.Texture; books: THREE.Texture; board: THREE.Texture; portraits: THREE.Texture; gallery: THREE.Texture; prints: THREE.Texture; studies: { shapes: ArrayBuffer; map: THREE.Texture }; stove: Modelled; dress: Modelled; desk: Modelled; table: Modelled; shelf: Modelled; till: Modelled; models: Modelled; lit: THREE.Data3DTexture; floor: THREE.Texture; seen: THREE.DataArrayTexture }

/** Starts fetching what the first view needs. wood: the trees, which come first, so that the world can be built while the walls' materials are still on their way. done: 0 to 1. */
export function loadArt(done: (k: number) => void = () => {}): { wood: Promise<Pick<Art, 'trees' | 'leaves'>>; walls: Promise<Pick<Art, 'colour' | 'relief'>> } {
  const colour = new Uint8Array(N * N * 4 * LAYERS.length), relief = new Uint8Array(N * N * 4 * LAYERS.length), cv = new OffscreenCanvas(N, N), cx = cv.getContext('2d', { willReadFrequently: true })!;
  let n = 0; const all = LAYERS.length * 2 + 5, tick = <T>(v: T) => { done(++n / all); return v; };
  const fill = (f: string, to: Uint8Array, i: number) => turn(async () => { const b = await image(f); cx.drawImage(b, 0, 0, N, N); b.close(); to.set(cx.getImageData(0, 0, N, N).data, i * N * N * 4); tick(0); });
  const id = (i: number) => String(i).padStart(2, '0'), leaves = {} as Art['leaves'];
  const wood = Promise.all([bytes('trees.bin').then(tick), ...(['ash', 'aspen', 'oak', 'pine'] as const).map(l => turn(async () => { const t = new THREE.Texture(await image(`leaf-${l}.webp`)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; leaves[l] = tick(letGo(t)); }))]).then(([trees]) => ({ trees, leaves }));
  const walls = Promise.all(LAYERS.flatMap((_, i) => [fill(`${id(i)}c.webp`, colour, i), fill(`${id(i)}n.webp`, relief, i)])).then(() => ({ colour: stack(colour, N, LAYERS.length, true), relief: stack(relief, N, LAYERS.length, false) }));
  return { wood, walls };
}
const stack = (d: Uint8Array, w: number, n: number, srgb: boolean, h = w) => { const t = new THREE.DataArrayTexture(d as Uint8Array<ArrayBuffer>, w, h, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; if (LITE) t.onUpdate = () => { t.image.data = null as never; t.onUpdate = null; }; return t; };
/** How the light map is laid out: tools/light.mjs writes it so. */
export const LIT = { w: 316, h: 148, d: 36, across: 3 }, SEEN = { w: 1024, h: 512, n: 5 }, FLOOR = { w: 968, h: 592 };
/** Everything inside the museum. Fetched once the game can be started, as it is as much as all the rest together. */
export async function loadIndoors(): Promise<Indoors> {
  const S = LITE ? 256 : 512, C = 6, /* phones fetch a smaller sheet */ n = THINGS.skins, colour = new Uint8Array(S * S * 4 * n), relief = new Uint8Array(S * S * 4 * n), f = (s: string) => `museum/${s}.webp`;
  /** The pixels of a picture made of w x h pieces, c in a row, k(i, pixel) for each. */
  const pieces = (file: string, w: number, h: number, c: number, count: number, put: (d: Uint8ClampedArray, i: number) => void, sw = w, sh = h) => turn(async () => { const b = await image(f(file)), cv = new OffscreenCanvas(w, h), x = cv.getContext('2d', { willReadFrequently: true })!; for (let i = 0; i < count; i++) { x.drawImage(b, (i % c) * sw, Math.floor(i / c) * sh, sw, sh, 0, 0, w, h); put(x.getImageData(0, 0, w, h).data, i); } b.close(); });
  const { w, h, d, across } = LIT, lit = new Uint8Array(w * h * d * 4), ground = new Uint8Array(FLOOR.w * FLOOR.h * 4), E = SEEN, seen = new Uint8Array(E.w * E.h * 4 * E.n), whole = (s: string, srgb = true) => turn(async () => { const t = new THREE.Texture(await image(f(s))); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return letGo(t); });
  const modelled = (s: string): Promise<Modelled> => Promise.all([bytes(`museum/${s}.bin`), whole(`${s}-c`), whole(`${s}-n`, false), whole(`${s}-m`, false)]).then(([shapes, colour, relief, metal]) => ({ shapes, colour, relief, metal }));
  const over = (to: Uint8Array, size: number, from: number, at: number) => (p: Uint8ClampedArray, i: number) => { const o = i * size * 4; for (let j = 0; j < p.length; j += 4) if (from < 0) { to[o + j] = p[j]; to[o + j + 1] = p[j + 1]; to[o + j + 2] = p[j + 2]; } else to[o + j + at] = p[j + from]; };
  const [shapes, ladies, pictures, globe, maps, books, board, portraits, gallery, prints, studies, stove, dress, desk, table, shelf, till, models, floor] = await Promise.all([bytes('museum/things.bin'), bytes('people/porcelain.bin'), whole('pictures'), whole('globe'), whole('maps'), whole('books'), whole('board'), whole('portraits'), whole('gallery'), whole('prints'), Promise.all([bytes('museum/studies.bin'), whole('studies')]).then(([shapes, map]) => ({ shapes, map })), modelled('stove'), modelled('dress'), modelled('desk'), modelled('table'), modelled('shelf'), modelled('till'), modelled('models'), pieces('floor', FLOOR.w, FLOOR.h, 1, 2, (p, i) => over(ground, 0, i ? 0 : -1, 3)(p, 0)).then(() => { const t = new THREE.DataTexture(ground, FLOOR.w, FLOOR.h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }),
    pieces('things-c', S, S, C, n, over(colour, S * S, -1, 0), S, S), pieces('things-m', S, S, C, n, over(colour, S * S, 0, 3), S, S), pieces('things-n', S, S, C, n, over(relief, S * S, -1, 0), S, S),
    pieces('light', w, h, across, d, over(lit, w * h, -1, 0)), pieces('light2', w, h, across, d, over(lit, w * h, 0, 3)), pieces('seen', E.w, E.h, 1, E.n, over(seen, E.w * E.h, -1, 0))]);
  const l3 = new THREE.Data3DTexture(lit, w, h, d); l3.format = THREE.RGBAFormat; l3.minFilter = l3.magFilter = THREE.LinearFilter; l3.needsUpdate = true;
  return { colour: stack(colour, S, n, true), relief: stack(relief, S, n, false), shapes, ladies, pictures, globe, maps, books, board, portraits, gallery, prints, studies, stove, dress, desk, table, shelf, till, models, floor, lit: l3, seen: stack(seen, E.w, E.n, false, E.h) };
}
const skies = new Map<Light, Promise<THREE.Texture>>();
/** A photographed sky, fetched the first time it is needed. Stored as the square root of brightness / 4. */
export const loadSky = (l: Light) => { let s = skies.get(l); if (!s) skies.set(l, s = image(`sky-${l}.webp`).then(b => { const t = new THREE.Texture(b); t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return letGo(t); })); return s; };
