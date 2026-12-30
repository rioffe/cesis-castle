// The oak door in the west cellar: seven old boards on forged hinges, shut behind the fallen stones until these are cleared. tools/door.py paints it.
import * as THREE from 'three';
import { CASTLE_TURN, CELLARS } from './layout';
import { DOORWAY } from './props';
import { SPOT } from './story/quest';
import { Frame } from './solid';
import { hash } from './build';
import { paper } from './look';
import { image, turn } from './files';

/** Where one board ends and the next begins, from the hinges on; tools/door.py has the same. */
const BOARDS = [0, 0.152, 0.318, 0.455, 0.622, 0.768, 0.93, 1.07], WIDE = 1.07, THICK = 0.05, TOP = DOORWAY.spring + DOORWAY.rise, K = 550 / 1024, IRON = 640 / 1024;
const HINGES = [1.24, 0.4];
/** How far it stands open once the stones are gone: room for a twelve-year-old. */
export const AJAR = 0.44;
type P3 = [number, number, number]; type P2 = [number, number];

/** x along the door from its hinges, y up from the sill, z out into the cellar. */
export function leaf(): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], wood = (p: P3): P2 => [(p[0] + 0.3 * Math.min(0, p[2])) * K + 0.001, (TOP - p[1]) * K], iron = (p: P3): P2 => [IRON + 0.012 + ((p[0] * 0.31 + p[2]) % 0.33 + 0.33) % 0.33 * K, 0.02 + ((p[1] * 0.55 + p[2] * 0.7) % 0.8 + 0.8) % 0.8 * K];
  const tri = (a: P3, b: P3, c: P3, to: (p: P3) => P2) => { for (const p of [a, b, c]) { pos.push(...p); uv.push(...to(p)); } }, quad = (a: P3, b: P3, c: P3, d: P3, to: (p: P3) => P2) => { tri(a, b, c, to); tri(a, c, d, to); };
  /** A flat piece with the outline q, counter-clockwise as you look at it. */
  const plate = (q: P2[], z0: number, z1: number, to: (p: P3) => P2, face = to) => { for (const t of THREE.ShapeUtils.triangulateShape(q.map(p => new THREE.Vector2(...p)), [])) { const [a, b, c] = t.map(i => q[i]); tri([...a, z1], [...b, z1], [...c, z1], face); tri([...c, z0], [...b, z0], [...a, z0], to); } q.forEach((a, i) => { const b = q[(i + 1) % q.length]; quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], to); }); };
  const top = (x: number) => { const v = (x - WIDE / 2) / (WIDE / 2 + 0.004); return DOORWAY.spring + (DOORWAY.rise - 0.022) * Math.sqrt(Math.max(0, 1 - v * v)); };
  for (let i = 0; i < 7; i++) { // a finger's nail of dark between the boards, the feet of them worn, one split away
    const a = BOARDS[i] + 0.002, b = BOARDS[i + 1] - 0.002, z = 0.005 * (hash(i + 3) - 0.5), foot: P2[] = Array.from({ length: 6 }, (_, k) => [a + (b - a) * k / 5, 0.012 + 0.016 * hash(i * 9 + k) + (i === 4 && k > 2 ? 0.05 * (k - 2) / 3 : 0)]), head: P2[] = Array.from({ length: 6 }, (_, k) => { const x = b + (a - b) * k / 5; return [x, top(x)]; }); plate([...foot, ...head], z - THICK, z, wood); }
  for (const y of [0.42, 1.2]) plate([[0.03, y - 0.07], [WIDE - 0.03, y - 0.07], [WIDE - 0.03, y + 0.07], [0.03, y + 0.07]], -THICK - 0.035, -THICK + 0.004, wood); // the battens behind
  const nail = (x: number, y: number, r: number, z = 0.002) => { const n = 9, at = (k: number, q: number): P3 => [x + Math.cos(k / n * 6.2832) * r * q, y + Math.sin(k / n * 6.2832) * r * q, z + r * 0.62 * (1 - q * q)]; for (let k = 0; k < n; k++) { tri(at(k, 0), at(k, 0.6), at(k + 1, 0.6), iron); quad(at(k, 0.6), at(k, 1), at(k + 1, 1), at(k + 1, 0.6), iron); } };
  const ring = (at: (t: number) => P3, n: number, side: (t: number) => P3, r: number) => { const p = (i: number, k: number): P3 => { const c = at(i / n), s = side(i / n), a = k / 6 * 6.2832; return [c[0] + s[0] * Math.cos(a) * r, c[1] + s[1] * Math.cos(a) * r, c[2] + s[2] * Math.cos(a) * r + Math.sin(a) * r]; }; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), iron); };
  for (const y of HINGES) { // long straps, drawn out thin and split into three at the end
    const w = (x: number) => 0.031 - 0.013 * x / 0.8, n = 12, low: P2[] = [], up: P2[] = []; for (let i = 0; i <= n; i++) { const x = -0.012 + 0.79 * i / n, d = 0.0022 * (hash(i + y * 50) - 0.5); low.push([x, y - w(x) + d]); up.unshift([x, y + w(x) + d]); } plate([...low, [0.8, y - 0.03], [0.84, y - 0.036], [0.875, y - 0.02], [0.915, y], [0.875, y + 0.02], [0.84, y + 0.036], [0.8, y + 0.03], ...up], 0.002, 0.0095, iron);
    for (const s of [-1, 1]) ring(t => { const a = t * 3.9, r = 0.036 * (1 - 0.45 * t); return [0.775 + Math.sin(a) * r * 1.1, y + s * (0.016 + 0.036 - Math.cos(a) * r), 0.007]; }, 14, t => { const a = t * 3.9; return [Math.sin(a), -s * Math.cos(a), 0]; }, 0.0052);
    for (const x of [0.06, 0.2, 0.37, 0.54, 0.7, 0.85]) nail(x, y + 0.004 * (hash(x * 90) - 0.5), 0.0105, 0.0095);
    ring(t => [-0.012, y - 0.06 + 0.12 * t, 0.006], 1, () => [1, 0, 0], 0.013); }
  for (const y of [0.16, 0.8]) for (let i = 0; i < 7; i++) for (const e of [0.28, 0.72]) nail(BOARDS[i] + (BOARDS[i + 1] - BOARDS[i]) * e, y + 0.02 * (hash(i * 5 + e * 9 + y * 40) - 0.5), 0.0085, 0.001);
  { // a ring to pull it by, and the lock under it
    const x = 0.955, y = 0.98, disc = Array.from({ length: 16 }, (_, k): P2 => { const a = k / 16 * 6.2832, r = k % 2 ? 0.043 : 0.052; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }); plate(disc, 0.001, 0.007, iron); nail(x, y, 0.017, 0.007); ring(t => { const a = t * 6.2832; return [x + Math.sin(a) * 0.05, y - 0.047 + Math.cos(a) * 0.05, 0.02 - 0.004 * Math.cos(a)]; }, 28, t => [Math.sin(t * 6.2832), Math.cos(t * 6.2832), 0], 0.0062); ring(t => [x, y + 0.008 - 0.02 * t, 0.012 + 0.018 * Math.sin(t * 3.1416)], 6, () => [1, 0, 0], 0.005);
    const ky = 0.775, hole = (p: P3): P2 => [IRON + (60 / 1024) + (p[0] - x) * K, 950 / 1024 - (p[1] - ky) * K]; plate([[x - 0.034, ky - 0.05], [x, ky - 0.068], [x + 0.034, ky - 0.05], [x + 0.04, ky + 0.045], [x, ky + 0.06], [x - 0.04, ky + 0.045]], 0.001, 0.0065, iron, hole); for (const s of [-1, 1]) { nail(x + s * 0.026, ky + 0.036, 0.0055, 0.0065); nail(x + s * 0.021, ky - 0.044, 0.0055, 0.0065); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const at = new Frame([SPOT.arch[0], SPOT.arch[2]], CASTLE_TURN), sill = CELLARS[0].y, away = (a: number[], b: number[]) => new THREE.Vector3(a[0] - b[0], 0, a[1] - b[1]);
/** Out of the wall, and along it from the hinges to the lock. */
const out = away(at.world(1, 0), at.world(0, 0)), along = new THREE.Vector3(0, 1, 0).cross(out), side = Math.sign(along.dot(away(at.world(0, 1), at.world(0, 0)))), pin = at.world(0.165, -side * WIDE / 2);
/** Where a point of the door is when it stands open by `turned`: how far from the hinges. */
export const reach = (far: number, turned: number): [number, number, number] => [pin[0] + far * (along.x * Math.cos(turned) + out.x * Math.sin(turned)), sill, pin[1] + far * (along.z * Math.cos(turned) + out.z * Math.sin(turned))];

export function oakDoor(): THREE.Mesh {
  const sheet = (f: string, srgb: boolean) => { const t = new THREE.Texture(); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; void turn(async () => { t.image = await image(f); t.needsUpdate = true; }); return t; };
  const m = new THREE.Mesh(leaf(), paper({ map: sheet('door-c.webp', true), normal: sheet('door-n.webp', false), rough: 0.78, flat: '#7d5836' })); m.castShadow = m.receiveShadow = true;
  m.position.set(pin[0], sill, pin[1]); m.rotation.y = Math.atan2(out.x, out.z); m.userData.shut = m.rotation.y; return m;
}
