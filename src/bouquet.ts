// Cut flowers for a vase, as an autumn garden has them: dahlias, asters, daisies, buds and leaves. Every petal is a small bent sheet with its own colours.
import * as THREE from 'three';
import { LITE } from './device';

/** One kind of flower. rings: from the outside in, [how many petals, how long, how far they stand up (radians)]. */
interface Bloom { rings: [number, number, number][]; wide: number; /** How far a petal folds along its middle. */ fold: number; /** How much its tip bends back down. */ droop: number; root: string; tip: string; eye: number; eyeCol: string }
const RINGS: Bloom['rings'] = [[13, 1, 0.02], [13, 0.95, 0.24], [12, 0.85, 0.48], [11, 0.7, 0.74], [9, 0.54, 1], [7, 0.38, 1.25], [5, 0.25, 1.42]];
const dahlia = (root: string, tip: string): Bloom => ({ rings: LITE ? RINGS.filter((_, i) => i % 2 === 0) : RINGS, wide: 0.5, fold: 0.3, droop: 0.22, root, tip, eye: 0, eyeCol: root });
const KINDS = {
  red: dahlia('#3c1016', '#863640'), apricot: dahlia('#8f5030', '#d3a67c'), cream: dahlia('#b39a5e', '#efe4c8'),
  aster: { rings: [[26, 1, 0.08], [22, 0.86, 0.3]], wide: 0.15, fold: 0.2, droop: 0.12, root: '#54406f', tip: '#8d78b4', eye: 0.27, eyeCol: '#c8962e' },
  daisy: { rings: [[19, 1, 0.06], [13, 0.93, 0.18]], wide: 0.24, fold: 0.18, droop: 0.16, root: '#c9c5a4', tip: '#f2efe4', eye: 0.3, eyeCol: '#cf9a26' },
} satisfies Record<string, Bloom>;
type Kind = keyof typeof KINDS;
/** What stands in the vase, from the middle outwards, and how wide each is (half, in metres). */
const SET: [Kind, number][] = [['cream', 0.046], ['red', 0.044], ['aster', 0.029], ['apricot', 0.046], ['daisy', 0.031], ['aster', 0.031], ['red', 0.05], ['daisy', 0.033], ['cream', 0.045], ['aster', 0.031], ['apricot', 0.043], ['daisy', 0.03], ['aster', 0.028], ['red', 0.042], ['daisy', 0.032], ['cream', 0.04], ['aster', 0.031], ['apricot', 0.038]];

/** A bunch of flowers. y = 0 is the mouth of the vase, `mouth` its inner radius. No two seeds give the same one. */
export function bouquet(seed: number, mouth: number, size = 1): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), d = new THREE.Color(), up = new THREE.Vector3(0, 1, 0); let s = Math.floor(Math.abs(seed) * 1000) + 7;
  const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }, vary = (a: number) => 1 + (rnd() - 0.5) * 2 * a, v = new THREE.Vector3(), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  /** A petal or a leaf: starts at the frame's middle, `from` out, and runs along its x; y is up. shape: half its width, along its length. */
  const sheet = (at: THREE.Matrix4, L: number, w: number, lift: number, bend: number, fold: number, rows: number, shape: (t: number) => number, root: THREE.Color, tip: THREE.Color, from = 0) => {
    const n = pos.length / 3; let x = from, y = 0, a = lift;
    for (let i = 0; i <= rows; i++) { const t = i / rows, h = shape(t) * w; for (const e of [-1, 0, 1]) { const rise = e ? fold * h : 0; v.set(x - Math.sin(a) * rise - (e && i === rows ? h * 0.7 : 0) /* a rounded end */, y + Math.cos(a) * rise, e * h).applyMatrix4(at); pos.push(v.x, v.y, v.z); d.copy(root).lerp(tip, Math.min(1, t * 1.25)); if (!e) d.multiplyScalar(0.86); col.push(d.r, d.g, d.b); } x += Math.cos(a) * L / rows; y += Math.sin(a) * L / rows; a -= bend * 2 * (i + 1) / rows; }
    for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) { const q = n + i * 3 + j; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
  };
  const tube = (curve: THREE.Curve<THREE.Vector3>, r: number, r1: number, n: number, colour: string) => { const m = LITE ? 3 : 5, f = curve.computeFrenetFrames(n), b = pos.length / 3; c.set(colour).multiplyScalar(vary(0.12)); for (let i = 0; i <= n; i++) { const p = curve.getPointAt(i / n), q = r + (r1 - r) * i / n; for (let j = 0; j < m; j++) { const a = j / m * Math.PI * 2; v.copy(p).addScaledVector(f.normals[i], Math.cos(a) * q).addScaledVector(f.binormals[i], Math.sin(a) * q); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); if (i < n) { const e = b + i * m + j, g = b + i * m + (j + 1) % m; idx.push(e, e + m, g, g, e + m, g + m); } } } };
  const dome = (at: THREE.Matrix4, r: number, h: number, colour: string, rough: number) => { const A = LITE ? 7 : 11, B = 4, b = pos.length / 3; c.set(colour); for (let i = 0; i <= B; i++) for (let j = 0; j < A; j++) { const t = i / B * Math.PI / 2, a = (j + i * 0.5) / A * Math.PI * 2, k = 1 + (rnd() - 0.5) * rough; v.set(Math.cos(a) * Math.cos(t) * r * k, Math.sin(t) * h * k, Math.sin(a) * Math.cos(t) * r * k).applyMatrix4(at); pos.push(v.x, v.y, v.z); const g = (0.62 + 0.4 * i / B) * vary(rough); col.push(c.r * g, c.g * g, c.b * g); if (i < B) { const e = b + i * A + j, f = b + i * A + (j + 1) % A; idx.push(e, e + A, f, f, e + A, f + A); } } };
  const petal = (t: number) => t > 0.99 ? 0.42 : 0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, 0.02 + t * 0.78)) ** 0.8, blade = (t: number) => Math.sin(Math.PI * Math.min(0.995, t ** 0.8)) + 0.03;
  const facing = (p: THREE.Vector3, n: THREE.Vector3, turn: number) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(up, n).multiply(new THREE.Quaternion().setFromAxisAngle(up, turn)), V(1, 1, 1)), spin = new THREE.Matrix4();
  const green = new THREE.Color(), pale = new THREE.Color(), root = new THREE.Color(), tip = new THREE.Color();
  const leaf = (at: THREE.Matrix4, L: number, lift: number, bend: number) => { const g = vary(0.2); green.set('#2f4022').multiplyScalar(g); pale.set('#5f7340').multiplyScalar(g); sheet(at, L, L * 0.2, lift, bend, 0.35, LITE ? 4 : 7, blade, green, pale); };
  const flower = (p: THREE.Vector3, n: THREE.Vector3, kind: Kind, R: number) => {
    const k: Bloom = KINDS[kind], at = facing(p, n, rnd() * 6), deep = k.rings.length > 2, age = vary(0.1);
    k.rings.forEach(([count, long, lift], i) => { const inner = i / k.rings.length; for (let j = 0; j < count; j++) { const g = age * vary(0.09); root.set(k.root).multiplyScalar(g * (1 - 0.25 * inner)); tip.set(k.tip).multiplyScalar(g * (deep ? 1 - 0.3 * inner : 1)); spin.makeRotationY((j + i * 0.5 + (rnd() - 0.5) * 0.3) / count * Math.PI * 2).premultiply(at).multiply(new THREE.Matrix4().makeTranslation(0, deep ? R * 0.05 * i : R * 0.02 * i, 0)); sheet(spin, R * long * vary(0.06), R * k.wide / 2 * (deep ? 0.65 + 0.35 * long : 1), lift + (rnd() - 0.5) * 0.14, k.droop * vary(0.4), k.fold, LITE ? 3 : 5, petal, root, tip, R * k.eye * 0.5); } });
    if (k.eye) dome(at, R * k.eye, R * k.eye * 0.55, k.eyeCol, 0.3); // the disc in the middle
    spin.copy(at).multiply(new THREE.Matrix4().makeRotationX(Math.PI)); dome(spin, R * 0.24, R * 0.3, '#4f6134', 0.1); // the green cup it sits in
  };
  const stem = (a: number, head: THREE.Vector3, n: THREE.Vector3, r: number, colour = '#52653a') => { const out = mouth * (0.35 + 0.6 * rnd()), curve = new THREE.CatmullRomCurve3([V(-Math.cos(a) * out * 0.5, -0.1, -Math.sin(a) * out * 0.5), V(Math.cos(a) * out, 0.004, Math.sin(a) * out), head.clone().addScaledVector(n, -0.07).lerp(V(Math.cos(a) * out, 0.06, Math.sin(a) * out), 0.25), head]); tube(curve, r, r * 0.75, LITE ? 6 : 12, colour); return curve; };
  const place = (i: number, of: number, wide: number, tall: number) => { const q = (i + 0.35) / of, r = Math.sqrt(q) * wide, a = i * 2.39996 + seed + (rnd() - 0.5) * 0.3, h = tall * (1 - 0.68 * q) * vary(0.09); return { a, head: V(Math.cos(a) * r, h, Math.sin(a) * r), n: V(Math.cos(a) * r * 6.5, 0.75, Math.sin(a) * r * 6.5).normalize() }; };
  SET.forEach(([kind, R], i) => {
    const { a, head, n } = place(i, SET.length, 0.15, 0.265), curve = stem(a, head, n, KINDS[kind].rings.length > 2 ? 0.0026 : 0.0018); flower(head, n, kind, R * vary(0.08));
    for (const t of LITE ? [0.72] : [0.58, 0.72, 0.84]) { const p = curve.getPointAt(t); spin.makeRotationY(rnd() * 6.28).setPosition(p); leaf(spin, 0.05 * vary(0.25), 0.5 + 0.4 * rnd(), 0.18); }
  });
  for (let i = 0; i < 7; i++) { // sprigs of buds that stand out between them
    const { a, head, n } = place(i * 2.3 + 2, 18, 0.165, 0.33), curve = stem(a + 0.4, head, n, 0.0013); for (let j = 0; j < 7; j++) { const t = 1 - j * 0.035, p = curve.getPointAt(t), b = j * 2.4, q = j ? p.clone().add(V(Math.cos(b) * 0.014, 0.012, Math.sin(b) * 0.014)) : p; if (j) tube(new THREE.LineCurve3(p, q), 0.0007, 0.0006, 1, '#6b7a48'); const r = 0.0036 * vary(0.3); dome(facing(q, n, 0), r, r * 1.9, i % 2 ? '#d9cfae' : '#7c6a9c', 0.12); }
  }
  for (let i = 0; i < 20; i++) { const a = i * 2.39996 + seed * 2; spin.makeRotationY(-a).setPosition(Math.cos(a) * mouth * 0.7, 0.002, Math.sin(a) * mouth * 0.7); leaf(spin, 0.095 * vary(0.2), 0.95 - 0.35 * rnd(), 0.24 * vary(0.3)); } // leaves round the mouth of the vase
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.scale(size, size, size); g.userData.painted = true; return g;
}
