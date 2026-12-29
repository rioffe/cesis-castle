import * as THREE from 'three';
import type { Light } from './story/quest';
import TREES from './trees.json';
import { LITE } from './device';

/** The scanned materials, in the order tools/art.py packs them. size: metres one picture covers. gain: brightness. rough: how matt. */
export const LAYERS = [
  { id: 'rubble', size: 2.7, gain: 1.95, rough: 0.92 }, { id: 'worn', size: 2.6, gain: 1.35, rough: 0.94 }, { id: 'boulders', size: 2.3, gain: 1.75, rough: 0.85 }, { id: 'brick', size: 1.5, gain: 1.35, rough: 0.9 },
  { id: 'plaster', size: 3, gain: 1.7, rough: 0.95 }, { id: 'shingle', size: 2.6, gain: 1.15, rough: 0.8 }, { id: 'tile', size: 2.4, gain: 1.7, rough: 0.8 }, { id: 'planks', size: 1.9, gain: 1.7, rough: 0.85 },
  { id: 'rock', size: 3.2, gain: 2.1, rough: 0.9 }, { id: 'turf', size: 2.2, gain: 0.8, rough: 1 }, { id: 'path', size: 2.2, gain: 1.45, rough: 1 }, { id: 'litter', size: 1.8, gain: 1.9, rough: 1 },
  { id: 'soil', size: 1.9, gain: 1.35, rough: 1 }, { id: 'render', size: 3.4, gain: 1.6, rough: 0.95 }, { id: 'slabs', size: 2.5, gain: 2, rough: 0.9 }, { id: 'bark', size: 1.4, gain: 1.7, rough: 0.95 },
] as const;
export type LayerId = typeof LAYERS[number]['id'];
export const layer = (id: LayerId) => LAYERS.findIndex(l => l.id === id);

const N = LITE ? 512 : 1024, at = (f: string) => `${import.meta.env.BASE_URL}art/${f}`;
/** Phones close a page that takes too much memory, so they unpack only a few pictures at a time. */
let open = 0; const queue: (() => void)[] = [], turn = async <T>(job: () => Promise<T>): Promise<T> => { if (LITE && open >= 3) await new Promise<void>(r => queue.push(r)); else open++; try { return await job(); } finally { const next = queue.shift(); if (next) next(); else open--; } };
const image = async (f: string) => { const r = await fetch(at(f)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
/** Once the graphics chip has its copy, ours can go. */
const letGo = (t: THREE.Texture) => { t.onUpdate = () => { (t.image as ImageBitmap).close(); t.onUpdate = null; }; return t; };
export type Leaf = 'ash' | 'aspen' | 'oak' | 'pine';
interface Part { n: number; pos: number; nor: number; uv: number; idx: number; tris: number }
export interface TreeKind { leaf: Leaf; height: number; small: boolean; lods: { wood: Part; leaves: { n: number; pos: number } }[] }
export const treeKinds = TREES.kinds as unknown as Record<string, TreeKind>;
export interface Art { colour: THREE.DataArrayTexture; relief: THREE.DataArrayTexture; leaves: Record<Leaf, THREE.Texture>; trees: ArrayBuffer }

/** Fetches every material before the first frame. done: 0 to 1. */
export async function loadArt(done: (k: number) => void = () => {}): Promise<Art> {
  const colour = new Uint8Array(N * N * 4 * LAYERS.length), relief = new Uint8Array(N * N * 4 * LAYERS.length), cv = new OffscreenCanvas(N, N), cx = cv.getContext('2d', { willReadFrequently: true })!;
  let n = 0; const all = LAYERS.length * 2 + 5, tick = <T>(v: T) => { done(++n / all); return v; };
  const fill = (f: string, to: Uint8Array, i: number) => turn(async () => { const b = await image(f); cx.drawImage(b, 0, 0, N, N); b.close(); to.set(cx.getImageData(0, 0, N, N).data, i * N * N * 4); tick(0); });
  const id = (i: number) => String(i).padStart(2, '0'), leaves = {} as Art['leaves'];
  const [trees] = await Promise.all([
    fetch(at('trees.bin')).then(r => r.arrayBuffer()).then(tick),
    ...LAYERS.flatMap((_, i) => [fill(`${id(i)}c.webp`, colour, i), fill(`${id(i)}n.webp`, relief, i)]),
    ...(['ash', 'aspen', 'oak', 'pine'] as const).map(async l => { const t = new THREE.Texture(await image(`leaf-${l}.webp`)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; leaves[l] = tick(letGo(t)); }),
  ]);
  const stack = (d: Uint8Array, srgb: boolean) => { const t = new THREE.DataArrayTexture(d as Uint8Array<ArrayBuffer>, N, N, LAYERS.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; if (LITE) t.onUpdate = () => { t.image.data = null as never; t.onUpdate = null; }; return t; };
  return { colour: stack(colour, true), relief: stack(relief, false), leaves, trees };
}
const skies = new Map<Light, Promise<THREE.Texture>>();
/** A photographed sky, fetched the first time it is needed. Stored as the square root of brightness / 4. */
export const loadSky = (l: Light) => { let s = skies.get(l); if (!s) skies.set(l, s = image(`sky-${l}.webp`).then(b => { const t = new THREE.Texture(b); t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return letGo(t); })); return s; };
