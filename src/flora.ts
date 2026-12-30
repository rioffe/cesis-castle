import { LITE } from './device';
import * as THREE from 'three';
import { paper, TURN, U } from './look';
import { treeKinds, type Art, type Leaf } from './art';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Stone } from './props';
import { hash, type Tree } from './build';
import { ground, POND } from './terrain';
import { inside, segDist, type V2 } from './layout';
import TREES from './trees.json';
import town from './town.json';

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), S = new THREE.Vector3(), T = new THREE.Vector3();
interface Spot { x: number; y: number; z: number; k: number; turn: number; far: boolean; tint: THREE.Color }
/** Trees and bushes. Near ones have every twig, far ones only a hint; who is who is sorted out again as you walk. */
export class Wood {
  private sets: { kind: string; spots: Spot[]; lods: { wood: THREE.InstancedMesh; leaves: THREE.InstancedMesh }[] }[] = []; private last = new THREE.Vector3(1e9, 0, 0);
  constructor(scene: THREE.Scene, art: Pick<Art, 'trees' | 'leaves'>, trees: Tree[], bushes: V2[]) {
    const kinds = Object.keys(treeKinds), tall = kinds.filter(k => !treeKinds[k].small), low = kinds.filter(k => treeKinds[k].small), bark = paper({ kind: 'bark', flat: '#8a5f3a', sway: 0.0012 }), leaf = {} as Record<Leaf, THREE.Material>;
    for (const l of ['ash', 'aspen', 'oak', 'pine'] as const) leaf[l] = paper({ kind: 'leaf', map: art.leaves[l], sway: 0.006, color: { ash: '#e6e0b4', aspen: '#ddddb0', oak: '#e6dca6', pine: '#a9b8a0' }[l] });
    // Shadows of leaves follow them from the full tree to the simple one.
    const shade = Object.fromEntries(Object.entries(leaf).map(([l, m]) => { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: art.leaves[l as Leaf], alphaTest: m.alphaTest, side: THREE.DoubleSide }); d.onBeforeCompile = sh => { sh.uniforms.uTrees = U.uTrees; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${TURN}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        transformed = turned(transformed, (modelMatrix * instanceMatrix)[3].xyz);
      #endif`); }; return [l, d]; })) as Record<Leaf, THREE.MeshDepthMaterial>;
    const spots: Record<string, Spot[]> = Object.fromEntries(kinds.map(k => [k, []])), tone = (i: number) => new THREE.Color().setHSL(0.21 + 0.04 * (hash(i + 0.3) - 0.5), 0.12, 0.78 + 0.2 * (hash(i + 5) - 0.5));
    const plant = (kind: string, x: number, y: number, z: number, h: number, i: number, far = false) => spots[kind].push({ x, y: y - 0.12, z, k: h / treeKinds[kind].height, turn: hash(i + 0.7) * 6.28, far, tint: tone(i) });
    trees.forEach((t, i) => { const r = hash(i * 1.7 + 0.2), kind = r < 0.09 ? 'spruce' : tall[Math.floor((r - 0.09) / 0.91 * 4.999)]; plant(kind === 'spruce' && t.y > -3 ? 'ash' : kind, t.x, t.y, t.z, t.h * 1.32, i); });
    bushes.forEach((b, i) => plant(low[i % low.length], b[0], ground(...b), b[1], 1.1 + 1.7 * hash(i + 0.9), i + 900));
    // The valley's forest, closing the view beyond the park
    const houses = [...town.buildings.map(b => b.p as V2[]), town.church as V2[]];
    for (let i = 0; i < 2600; i++) { const a = hash(i + 0.11) * Math.PI * 2, r = 205 + 175 * hash(i + 0.57) ** 0.8, x = Math.cos(a) * r - 20, z = Math.sin(a) * r + 20, y = ground(x, z); if (Math.abs(x) > 410 || Math.abs(z) > 410 || (y > -3 && hash(i + 0.9) > 0.16) || hash(i + 0.33) > 0.42 || inside(x, z, POND) || houses.some(p => Math.hypot(p[0][0] - x, p[0][1] - z) < 16)) continue; const rr = hash(i + 0.21); plant(rr < 0.3 ? 'spruce' : tall[Math.floor((rr - 0.3) / 0.7 * 4.999)], x, y, z, 17 + 10 * hash(i + 0.77), i + 3000, true); }
    for (const kind of kinds) {
      const K = treeKinds[kind], n = spots[kind].length, close = spots[kind].filter(s => !s.far).length; if (!n) continue;
      const lods = K.lods.map((l, i) => {
        const make = (g: THREE.BufferGeometry, m: THREE.Material, size: number) => { const o = new THREE.InstancedMesh(g, m, Math.max(1, size)); o.castShadow = o.receiveShadow = i < 2; o.frustumCulled = false; o.count = 0; scene.add(o); return o; }, size = i === 2 ? n : close;
        const wood = woodMesh(art.trees, l.wood), thin = (j: number) => LITE && j ? 3 : 1, green = leafMesh(art.trees, l.leaves, K, thin(i)), next = K.lods[i + 1];
        if (next) turning(wood, green, next.wood.n, Math.floor(next.leaves.n / thin(i + 1)), thin(i + 1) / thin(i), GROW[i] * (thin(i + 1) > thin(i) ? 1.6 : 1), 10 + 1000 * i + (K.small ? 2000 : 0)); const leaves = make(green, leaf[K.leaf], size); leaves.customDepthMaterial = shade[K.leaf];
        return { wood: make(wood, bark, size), leaves };
      });
      this.sets.push({ kind, spots: spots[kind], lods });
    }
  }
  /** Deal the trees out again between near, middle and far. */
  update(at: THREE.Vector3, force = false, near = 30, mid = 85) {
    U.uTrees.value.set(at.x, at.z, near, mid); if (!force && this.last.distanceToSquared(at) < (near / 12) ** 2) return; this.last.copy(at); // soon enough that a tree has finished changing before it is swapped
    for (const s of this.sets) {
      const n = [0, 0, 0], small = treeKinds[s.kind].small ? 0.6 : 1;
      for (const p of s.spots) { const d = Math.hypot(p.x - at.x, p.z - at.z), i = p.far ? 2 : d < near * small ? 0 : d < mid * small ? 1 : 2, l = s.lods[i]; m4.compose(T.set(p.x, p.y, p.z), q.setFromAxisAngle(Y, p.turn), S.setScalar(p.k)); l.wood.setMatrixAt(n[i], m4); l.leaves.setMatrixAt(n[i], m4); l.leaves.setColorAt(n[i]++, p.tint); }
      s.lods.forEach((l, i) => { l.wood.count = l.leaves.count = n[i]; l.wood.visible = l.leaves.visible = n[i] > 0; l.wood.instanceMatrix.needsUpdate = l.leaves.instanceMatrix.needsUpdate = true; if (l.leaves.instanceColor) l.leaves.instanceColor.needsUpdate = true; });
    }
  }
  season(autumn: boolean) {
    U.uFall.value = autumn ? 1 : 0; let i = 0;
    for (const s of this.sets) for (const p of s.spots) { i++; if (!autumn) p.tint.setHSL(0.21 + 0.04 * (hash(i + 0.3) - 0.5), 0.12, 0.78 + 0.2 * (hash(i + 5) - 0.5)); else if (s.kind === 'spruce') p.tint.set('#3f5233'); else p.tint.set(['#f0b544', '#e58c3c', '#c9c158', '#f7d05a', '#e0a040'][i % 5]).offsetHSL(0, 0, 0.07 * (hash(i) - 0.5)); }
    this.update(this.last.clone().addScalar(0.01), true);
  }
}
/** How much larger the leaves of each simpler tree are than those of the one before: see `levels` in tools/trees.mjs. */
const GROW = [1.55, 3 / 1.55];
/** Notes on every point of a tree what becomes of it in the next simpler one, whose twigs and leaves are the first ones of this: thinner boughs go, the leaves that stay grow. */
function turning(wood: THREE.BufferGeometry, leaves: THREE.BufferGeometry, boughs: number, cards: number, every: number, grow: number, code: number) {
  const about = (g: THREE.BufferGeometry, size: (first: number) => number, end: (i: number) => number, count: (first: number, end: number) => number) => { const p = g.attributes.position, o = new Float32Array(p.count * 4); for (let i = 0; i < p.count;) { const e = end(i), n = count(i, e), c = [0, 0, 0]; for (let j = i; j < i + n; j++) { c[0] += p.getX(j) / n; c[1] += p.getY(j) / n; c[2] += p.getZ(j) / n; } const w = code + Math.round(size(i) * 100); for (; i < e; i++) o.set([...c, w], i * 4); } g.setAttribute('turn', new THREE.BufferAttribute(o, 4)); }, uv = wood.attributes.uv, N = uv.count;
  about(leaves, i => (i / 4) % every === 0 && i / 4 / every < cards ? grow : 0, i => i + 4, () => 4);
  about(wood, i => i < boughs ? 1 : 0, i => { let e = i + 1; while (e < N && uv.getX(e) > 1e-4) e++; return e; }, (i, e) => Math.max(1, e - i - 1)); // a bough is made of rings, whose last point is the first again
}
function woodMesh(b: ArrayBuffer, p: { n: number; pos: number; nor: number; uv: number; idx: number; tris: number }) {
  const g = new THREE.BufferGeometry(), a = new Int16Array(b, p.pos, p.n * 3), v = new Float32Array(p.n * 3), t = new Int16Array(b, p.uv, p.n * 2), w = new Float32Array(p.n * 2); for (let i = 0; i < v.length; i++) v[i] = a[i] * TREES.unit; for (let i = 0; i < p.n; i++) { w[i * 2] = t[i * 2] / 1000 * 1.4; w[i * 2 + 1] = t[i * 2 + 1] / 100; }
  g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, p.nor, p.n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(w, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, p.idx, p.tris * 3), 1)); return g;
}
function leafMesh(b: ArrayBuffer, l: { n: number; pos: number }, K: { height: number }, thin = 1) {
  const g = new THREE.BufferGeometry(), all = new Int16Array(b, l.pos, l.n * 12), cards = Math.floor(l.n / thin), n = cards * 4, a = thin > 1 ? new Float32Array(n * 3) : all;
  // Phones: every third spray of leaves, each larger
  if (thin > 1) for (let i = 0; i < cards; i++) for (let k = 0; k < 3; k++) { const s = i * thin * 12 + k, mid = (all[s] + all[s + 3] + all[s + 6] + all[s + 9]) / 4; for (let j = 0; j < 4; j++) a[i * 12 + j * 3 + k] = mid + (all[s + j * 3] - mid) * 1.6; }
  const v = new Float32Array(n * 3), w = new Float32Array(n * 2), nor = new Float32Array(n * 3), idx: number[] = [], c = [0, 0, 0]; for (let i = 0; i < v.length; i++) c[i % 3] += (v[i] = a[i] * TREES.unit) / n; c[1] -= K.height * 0.12;
  for (let i = 0; i < n; i++) { w.set([[0, 0], [0, 1], [1, 1], [1, 0]][i % 4], i * 2); // whole crown shaded as one round mass, not as thousands of cards
    const s = Math.floor(i / 4) * 12, card = new THREE.Vector3(v[s] - v[s + 3], v[s + 1] - v[s + 4], v[s + 2] - v[s + 5]).cross(T.set(v[s + 6] - v[s + 3], v[s + 7] - v[s + 4], v[s + 8] - v[s + 5])).normalize(), o = S.set(v[i * 3] - c[0], (v[i * 3 + 1] - c[1]) * 0.9, v[i * 3 + 2] - c[2]).normalize(); if (card.dot(o) < 0) card.negate(); o.addScaledVector(card, 0.45).normalize().toArray(nor, i * 3); }
  for (let i = 0; i < cards; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(w, 2)); g.setIndex(idx); return g;
}

/** What grows on each square metre: how thick, how tall, how dry, and whether it is inside the castle. */
export interface Meadow { x0: number; z0: number; nx: number; nz: number; high: Float32Array; grow: Uint8Array<ArrayBuffer> }
/** Grass that exists only around you: the same few thousand tufts, always dealt out again in front of your feet. */
export class Grass {
  readonly mesh: THREE.InstancedMesh[] = []; private rings: { m: THREE.InstancedMesh; u: { uCell: { value: THREE.Vector4 } } }[] = [];
  constructor(scene: THREE.Scene, land: Meadow) {
    const half = new Uint16Array(land.high.length); land.high.forEach((v, i) => { half[i] = THREE.DataUtils.toHalfFloat(v); });
    const tex = (t: THREE.DataTexture) => { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, H = tex(new THREE.DataTexture(half, land.nx, land.nz, THREE.RedFormat, THREE.HalfFloatType)), G = tex(new THREE.DataTexture(land.grow, land.nx, land.nz)), box = new THREE.Vector4(land.x0, land.z0, land.nx, land.nz);
    const ring = (n: number, cell: number, from: number, blades: number, bend: number, wide: number, spread: number, flower = 0) => {
      const g = tuft(blades, bend, wide, spread, flower), mat = paper({ kind: 'blade', flat: '#86a94e', head: HEAD, place: PLACE }), u = { uHigh: { value: H }, uGrow: { value: G }, uBox: { value: box }, uCell: { value: new THREE.Vector4(cell, n, from, flower) } }, was = mat.onBeforeCompile;
      mat.onBeforeCompile = (sh, r) => { Object.assign(sh.uniforms, u); was.call(mat, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTone;').replace('vec3 c = diffuseColor.rgb;', 'vec3 c = vTone;'); };
      const m = new THREE.InstancedMesh(g, mat, n * n); m.frustumCulled = false; m.receiveShadow = true; const id = new THREE.Matrix4(); for (let i = 0; i < n * n; i++) m.setMatrixAt(i, id); scene.add(m); this.mesh.push(m); this.rings.push({ m, u });
    };
    ring(LITE ? 104 : 196, LITE ? 0.19 : 0.145, 0, 6, LITE ? 2 : 3, LITE ? 0.011 : 0.0085, LITE ? 0.17 : 0.13); ring(LITE ? 112 : 200, LITE ? 0.62 : 0.52, LITE ? 8.5 : 12.5, LITE ? 6 : 7, 2, LITE ? 0.042 : 0.032, 0.42); ring(LITE ? 60 : 120, 0.62, 0, 1, 1, 0.02, 0.05, 1);
  }
}
/** A handful of blades: x sideways, y along the blade, plus which blade it is. */
function tuft(blades: number, bend: number, wide: number, spread: number, flower: number) {
  const p: number[] = [], info: number[] = [], idx: number[] = [];
  for (let b = 0; b < blades; b++) {
    const o = p.length / 3, a = b * 2.4 + 0.6, r = spread * Math.sqrt((b + 0.3) / blades), h = 0.65 + 0.5 * hash(b + 0.4); const put = (s: number, t: number) => { p.push(s * wide * (1 - t * t * 0.85), t, 0); info.push(Math.cos(a) * r, Math.sin(a) * r, a * 3.1, h); };
    if (flower) { put(-0.3, 0); put(0.3, 0); put(0, 1); idx.push(o, o + 1, o + 2); for (let i = 0; i < 6; i++) { const q0 = i / 6 * Math.PI * 2, c = p.length / 3; for (const [d, k] of [[0, 0], [-0.4, 1], [0.4, 1]]) { p.push(Math.cos(q0 + d) * 0.024 * k, 1, Math.sin(q0 + d) * 0.024 * k); info.push(0, 0, 7, 2 + k); } idx.push(c, c + 1, c + 2); } continue; }
    for (let i = 0; i < bend; i++) { put(-1, i / bend); put(1, i / bend); if (i) idx.push(o + i * 2 - 2, o + i * 2 - 1, o + i * 2, o + i * 2 - 1, o + i * 2 + 1, o + i * 2); } put(0, 1); const e = o + bend * 2; idx.push(e - 2, e - 1, e);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length), 3)); g.setIndex(idx); return g;
}
const HEAD = /* glsl */`
attribute vec4 info; uniform sampler2D uHigh, uGrow; uniform vec4 uBox, uCell; uniform float uFall; varying vec3 vLean, vTone;
float gh(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gn(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3.0 - 2.0 * k); return mix(mix(gh(i), gh(i + vec2(1, 0)), k.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), k.x), k.y); }`;
const PLACE = /* glsl */`
{ int N = int(uCell.y); vec2 base = floor(cameraPosition.xz / uCell.x), c = base + vec2(gl_InstanceID % N, gl_InstanceID / N) - float(N / 2); float a = gh(c + 0.5), b = gh(c.yx + 17.3), e = gh(c * 1.7 + 5.1);
  vec2 p = (c + vec2(a, b)) * uCell.x, t = (p - uBox.xy + 0.5) / uBox.zw; vec4 g = texture2D(uGrow, t); float d = distance(p, cameraPosition.xz), R = uCell.x * uCell.y * 0.5;
  float big = gn(p * 0.09), mid = gn(p * 0.45), thick = g.r * (0.75 + 0.6 * mid), fade = 1.0 - smoothstep(R * 0.72, R * 0.98, d); vLean = vec3(0.0, 1.0, 0.0); vTone = vec3(0.0);
  bool gone = a * 0.999 > thick || e > fade || d < uCell.z * (0.75 + 0.25 * b) || t.x < 0.0 || t.y < 0.0 || t.x > 1.0 || t.y > 1.0 || (g.a > 0.5 && uEyes > 0.25);
  if (uCell.w > 0.5) gone = gone || e > 0.045 + 0.2 * smoothstep(0.55, 0.75, gn(p * 0.12 + 40.0)) || g.g > 0.5 || uFall > 0.5;
  if (gone) { transformed = vec3(0.0, -500.0, 0.0); } else {
    float q = info.z + a * 6.28, tall = (0.095 + 0.1 * mid + 0.42 * g.g * (0.6 + 0.6 * b)) * info.w, y = position.y; vec2 dir = vec2(cos(q), sin(q)), side = vec2(-dir.y, dir.x); vec3 w = vec3(p.x + info.x, 0.0, p.y + info.y);
    w.y = texture2D(uHigh, (w.xz - uBox.xy + 0.5) / uBox.zw).r - 0.02; float gust = gn(p * 0.12 - vec2(uTime * 0.55, uTime * 0.3)), sway = (0.12 + 0.85 * gust) * (sin(uTime * 2.1 + p.x * 1.3 + p.y + q) * 0.35 + 0.6), lean = 0.3 + 0.5 * e;
    if (uCell.w > 0.5) { float h = 0.12 + 0.1 * b; bool head = info.w > 1.5; w.y += y * h; w.xz += vec2(0.7, 0.5) * sway * 0.05 * y; if (head) w.xz += position.xz * (0.7 + 0.5 * e); else w.x += position.x * 0.5; vec3 petal = e < 0.05 + 0.1 * a ? vec3(0.85, 0.62, 0.04) : vec3(0.82, 0.82, 0.76); vTone = head ? (info.w < 2.5 ? vec3(0.8, 0.5, 0.03) : petal) : vec3(0.12, 0.2, 0.05); }
    else { vec2 off = dir * lean * y * y * tall + vec2(0.8, 0.55) * sway * y * y * tall * 0.55; float wide = 1.0 + 0.9 * g.g + smoothstep(6.0, 40.0, d) * 0.9; w.xz += side * position.x * wide + off; w.y += y * tall * (1.0 - 0.18 * dot(off, off) / (tall * tall + 0.001));
      vLean = normalize(vec3(dir.x * -0.35 * y + side.x * position.x * 9.0, 1.0, dir.y * -0.35 * y + side.y * position.x * 9.0));
      vec3 lush = mix(vec3(0.085, 0.155, 0.028), vec3(0.15, 0.215, 0.05), mid), dry = vec3(0.34, 0.29, 0.13); float k = clamp(g.b * 1.1 + 0.5 * (big - 0.5) + 0.35 * (b - 0.5) + 0.1 * uFall, 0.0, 1.0); k = e > 0.93 ? 1.0 : k * 0.75; vTone = mix(lush, dry, k) * (0.6 + 0.75 * y) * (0.85 + 0.3 * a); }
    transformed = w; } }`;

/** Weeds that have found a hold on the wall tops, and stones that have come down. */
export function litter(scene: THREE.Scene, walls: THREE.BufferGeometry, keep: (x: number, z: number, y: number) => boolean, foot: { x: number; z: number; s: number }[]) {
  const P = walls.getAttribute('position'), N = walls.getAttribute('normal'), H = walls.getAttribute('high'), at: number[][] = []; let j = 0;
  for (let i = 0; i < P.count; i += 3) { if (N.getY(i) < 0.72 || H.getX(i) < 0.5) continue; const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3; if (!keep(x, z, y)) continue; const thick = 0.5 + 0.5 * Math.sin(x * 0.7) * Math.cos(z * 0.6 + 1); for (let k = 0; k < 3; k++) { j++; if (hash(j + 0.31) < 0.25 + 0.7 * thick) { const a = hash(j), b = hash(j + 0.5) * (1 - a), A = i + 0, w = [1 - a - b, a, b]; at.push([[0, 1, 2].reduce((s, q) => s + P.getX(A + q) * w[q], 0), [0, 1, 2].reduce((s, q) => s + P.getY(A + q) * w[q], 0), [0, 1, 2].reduce((s, q) => s + P.getZ(A + q) * w[q], 0)]); } } }
  const g = new THREE.BufferGeometry(), v: number[] = [], c: number[] = [], up: number[] = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.13 * Math.sqrt(hash(i + 0.4)), h = 0.13 + 0.2 * hash(i + 7), x = Math.cos(a) * r, z = Math.sin(a) * r, sx = -Math.sin(a) * 0.011, sz = Math.cos(a) * 0.011, lx = Math.cos(a) * h * 0.45, lz = Math.sin(a) * h * 0.45; v.push(x - sx, 0, z - sz, x + sx, 0, z + sz, x + lx, h, z + lz); const k = hash(i + 2); for (const q of [0.35, 0.35, 1.3]) c.push((0.13 + 0.12 * k) * q, (0.17 + 0.07 * k) * q, 0.045 * q); for (let q = 0; q < 3; q++) up.push(0, 1, 0); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const weeds = new THREE.InstancedMesh(g, paper({ kind: 'leaf', vertex: true, sway: 0.12, flat: '#7f9d48' }), at.length); at.forEach((p, i) => weeds.setMatrixAt(i, m4.compose(T.set(p[0], p[1] - 0.02, p[2]), q.setFromAxisAngle(Y, i), S.setScalar(0.7 + 0.8 * hash(i + 0.2))))); weeds.receiveShadow = true; scene.add(weeds);
  const rock = new THREE.IcosahedronGeometry(1, LITE ? 1 : 2), rp = rock.getAttribute('position'), uv = new Float32Array(rp.count * 2); for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = 0.72 + 0.16 * Math.sin(x * 3.1 + 1) * Math.cos(z * 2.7) + 0.14 * Math.sin(y * 4.3 + x * 2) + 0.1 * Math.round(Math.sin(z * 2 + y) * 2) / 2; rp.setXYZ(i, x * k, y * k * 0.62, z * k * 0.85); uv[i * 2] = (x + z * 0.4) * 0.35; uv[i * 2 + 1] = (y + z * 0.6) * 0.35; }
  rock.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); rock.setAttribute('high', new THREE.BufferAttribute(new Float32Array(rp.count).fill(0.5), 1)); rock.computeVertexNormals();
  const stones = new THREE.InstancedMesh(rock, paper({ kind: 'rock', flat: '#cdbb97', color: '#d6d3cc' }), foot.length); foot.forEach((p, i) => { stones.setMatrixAt(i, m4.compose(T.set(p.x, ground(p.x, p.z) + p.s * 0.12, p.z), q.setFromEuler(new THREE.Euler(hash(i) - 0.5, i, hash(i + 3) - 0.5)), S.setScalar(p.s))); stones.setColorAt(i, col.setHSL(0.1, 0.12 * hash(i + 4), 0.45 + 0.35 * hash(i + 6))); }); stones.castShadow = stones.receiveShadow = true; scene.add(stones);
  return [weeds, stones];
}
/** Broken stones: a ball cut by a few flat faces, worn round at the edges. */
export function boulders(all: Stone[]) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], p = new THREE.Vector3(), n = new THREE.Vector3();
  const ball = (d: number) => { const g = new THREE.IcosahedronGeometry(1, d); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return mergeVertices(g, 1e-4); }, fine = ball(9), rough = ball(4);
  for (const s of all) {
    const g = s.r > 0.33 ? fine : rough, P = g.getAttribute('position'), at = pos.length / 3, cuts = Array.from({ length: 9 }, (_, i) => { const a = hash(s.seed * 3.7 + i) * 6.283, y = hash(s.seed + i * 5.3) * 2 - 1, h = Math.sqrt(1 - y * y); return [Math.cos(a) * h, y, Math.sin(a) * h, 0.66 + 0.24 * hash(s.seed * 1.9 + i * 2.1)]; });
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); n.copy(p); for (const [a, b, c, d] of cuts) { const over = p.x * a + p.y * b + p.z * c - d; if (over > 0) { const k = over * 0.9; p.x -= a * k; p.y -= b * k; p.z -= c * k; } }
      const w = Math.sin(n.x * 5 + s.seed) * Math.sin(n.y * 6 + s.seed * 2) * Math.sin(n.z * 5.5), k = s.r * 1.12 * (1 + 0.035 * w + 0.018 * Math.sin(n.x * 17 + n.y * 13) * Math.sin(n.z * 19 + s.seed)); pos.push(s.x + p.x * k, s.y + p.y * k * s.flat, s.z + p.z * k); const m = 0.88 + 0.24 * hash(s.seed + 0.77); col.push(s.c.r * m, s.c.g * m, s.c.b * m);
    }
    const I = g.index!; for (let i = 0; i < I.count; i++) idx.push(at + I.getX(i));
  }
  const g = new THREE.BufferGeometry(), N = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(N * 2), 2)); g.setAttribute('high', new THREE.Float32BufferAttribute(new Float32Array(N).fill(0.5), 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Places for bushes: the moat, the slopes and the feet of outer walls. */
export function plantBushes(okay: (x: number, z: number) => boolean, paths: [V2, V2][], quiet: readonly (readonly number[])[]): V2[] {
  const out: V2[] = []; for (let i = 0; i < 1500 && out.length < 190; i++) { const x = -120 + 230 * hash(i * 2 + 0.13), z = -100 + 230 * hash(i * 2 + 0.71), y = ground(x, z), slope = Math.hypot(ground(x + 1, z) - y, ground(x, z + 1) - y); if (hash(i + 0.4) > (slope > 0.22 ? 0.75 : 0.05) || !okay(x, z) || paths.some(([a, b]) => segDist(x, z, a, b) < 3.5) || quiet.some(p => Math.hypot(p[0] - x, p[2] - z) < 6) || out.some(b => Math.hypot(b[0] - x, b[1] - z) < 2.2)) continue; out.push([x, z]); }
  return out;
}
