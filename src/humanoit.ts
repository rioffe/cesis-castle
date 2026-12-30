// People made in Humanoit, from Riga Downhill (go_kart): the same models, faces and poses, dressed and aged here for this story.
// Those models share one body and one head, so everybody gets a face, a height and a build of their own as they are loaded. Vera, Ilze, Andris and the museum's attendant were made for this story (tools/humanoit.mjs), with their own faces, movements and clothes. See public/art/people/LICENSE.txt.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { paper } from './look';
import { Body, Skirt, type Frames } from './cloth';
import { LITE } from './device';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4();
/** A face: soft pushes on the skin, 0 being the model's own. nose: broader, tip up, tip out, bridge out. eyes: size, apart, slant. brows: up, outer ends up. mouth: wider, fuller. */
export interface Face { wide?: number; cheeks?: number; jaw?: number; long?: number; chin?: number; nose?: number[]; eyes?: number[]; brows?: number[]; mouth?: number[] }
export interface Look {
  who: string; h: number; /** a slighter build */ slight?: boolean; head?: number; torso?: number; limbs?: number; shoulders?: number; hips?: number; face: Face;
  tone?: string; freckles?: number; blush?: number; age?: number; stubble?: number; hair?: string; /** How much of the hair's own colour the dye covers. */ dye?: number;
  top: string; alt?: string; pattern?: number; legs: string; denim?: boolean; shoes?: string; skirt?: string; /** Hair above this is under the hat: height over the head's joint, and how that rises to the front. */ hat?: [number, number];
}
type Bone = THREE.Object3D;
const sources = new Map<string, THREE.Object3D>(); let faces: Faces | null = null; const cloths: Record<string, THREE.Texture> = {};
export const hasPerson = (who: string) => sources.has(who);

export async function loadPeople(ids: string[], done: () => void = () => {}) {
  const at = (f: string) => `${import.meta.env.BASE_URL}art/people/${f}`, loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), tex = new THREE.TextureLoader();
  /** On phones, pictures half as wide and high: a quarter of the memory. */
  const smaller = async (root: THREE.Object3D) => { const seen = new Set<THREE.Texture["source"]>(); root.traverse(o => { if (o instanceof THREE.Mesh) for (const m of [o.material].flat()) for (const t of Object.values(m)) if (t instanceof THREE.Texture) seen.add(t.source); });
    for (const s of seen) { const b = s.data as ImageBitmap | HTMLImageElement; if (Math.max(b.width, b.height) <= 512) continue; s.data = await createImageBitmap(b, { resizeWidth: b.width >> 1, resizeHeight: b.height >> 1, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if ('close' in b) b.close(); } };
  const cloth = async (id: string, n: number, srgb = false) => { const t = await tex.loadAsync(at(id + '.jpg')); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(n); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; cloths[id] = t; };
  let line: Promise<unknown> = Promise.resolve(); const after = <T>(job: () => Promise<T>) => LITE ? (line = line.then(job)) : job(); // on phones one at a time
  await Promise.all([...ids.map(id => after(() => loader.loadAsync(at(id + '.glb')).then(async g => { if (LITE) await smaller(g.scene); g.scene.traverse(o => { if (o instanceof THREE.SkinnedMesh && o.name === 'jeans') unwrap(o.geometry); }); sources.set(id, g.scene); done(); }))), fetch(at('faces.bin')).then(r => r.arrayBuffer()).then(b => { faces = unpack(b); done(); }), cloth('denim_fabric_diff', 3, true), cloth('denim_fabric_nor', 3), cloth('hessian_230_nor', 5)]);
}

/** The cloth goes round the leg, from -0.5 to 0.5. A triangle over the join would have all of it squeezed in: give it corners of its own that carry on past 0.5. */
function unwrap(g: THREE.BufferGeometry) {
  const uv = g.attributes.uv, I = g.index; if (!I) return; const idx = Array.from({ length: I.count }, (_, i) => I.getX(i)), twin = new Map<number, number>(), from: number[] = [], n = uv.count;
  for (let t = 0; t < idx.length; t += 3) { const u = [0, 1, 2].map(k => uv.getX(idx[t + k])); if (Math.max(...u) - Math.min(...u) < 0.5) continue; u.forEach((x, k) => { if (x >= 0) return; const i = idx[t + k]; let j = twin.get(i); if (j === undefined) { twin.set(i, j = n + from.length); from.push(i); } idx[t + k] = j; }); }
  if (!from.length) return;
  for (const [name, a] of Object.entries(g.attributes)) { const z = a.itemSize, d = name === 'skinIndex' ? new Uint16Array((n + from.length) * z) : new Float32Array((n + from.length) * z); for (let i = 0; i < n + from.length; i++) for (let c = 0; c < z; c++) d[i * z + c] = a.getComponent(i < n ? i : from[i - n], c) + (name === 'uv' && c === 0 && i >= n ? 1 : 0); g.setAttribute(name, new THREE.BufferAttribute(d, z)); }
  g.setIndex(idx);
}

// ---- Faces
const G = (x: number) => Math.exp(-x * x), up = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const near = (p: THREE.Vector3, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) => G(Math.hypot((p.x - x) / rx, (p.y - y) / ry, (p.z - z) / rz));
const EYE = [0.0322, 0.0622, 0.088];
/** Moves a point of the head, in metres from the head's joint for a head of size 1. The skull stays as it is: hats and hair sit on it. */
function warp(p: THREE.Vector3, f: Face) {
  const { wide = 0, cheeks = 0, jaw = 0, long = 0, chin = 0, nose = [0, 0, 0, 0], eyes = [1, 0, 0], brows = [0, 0], mouth = [0, 0] } = f, front = (1 - up(0.085, 0.135, p.y)) * up(-0.115, -0.05, p.y) * up(-0.02, 0.05, p.z), side = Math.sign(p.x), low = 0.062 - p.y; let k: number;
  { const ex = EYE[0] * side, d = Math.hypot(p.x - ex, p.y - EYE[1], (p.z - EYE[2]) * 0.8); k = 1 - up(0.0165, 0.036, d); if (k > 0) { const a = eyes[2] * k * side, s = 1 + (eyes[0] - 1) * k, x = (p.x - ex) * s, y = (p.y - EYE[1]) * s, c = Math.cos(a), n = Math.sin(a); p.x = ex + x * c - y * n + eyes[1] * side * k; p.y = EYE[1] + x * n + y * c; } }
  k = near(p, side * 0.032, 0.088, 0.1, 0.024, 0.011, 0.04); p.y += k * (brows[0] + brows[1] * (Math.abs(p.x) - 0.032) / 0.016);
  k = near(p, 0, 0.02, 0.122, 0.016, 0.014, 0.022); p.x *= 1 + nose[0] * k; k = near(p, 0, 0.026, 0.132, 0.0125, 0.0125, 0.02); p.y += nose[1] * k; p.z += nose[2] * k; k = near(p, 0, 0.049, 0.117, 0.0085, 0.016, 0.02); p.z += nose[3] * k;
  k = near(p, 0, -0.012, 0.115, 0.034, 0.015, 0.03); p.x *= 1 + mouth[0] * k; { const q = near(p, 0, -0.012, 0.117, 0.024, 0.0105, 0.02), y = p.y + 0.012; p.y += y * mouth[1] * q; p.z += 0.006 * mouth[1] * q; }
  p.x *= 1 + front * (wide * G((p.y - 0.03) / 0.07) + cheeks * G((p.y - 0.012) / 0.03) + jaw * G((p.y + 0.034) / 0.03)); p.z += cheeks * 0.03 * near(p, side * 0.042, 0.012, 0.09, 0.024);
  if (low > 0) p.y -= low * long * up(-0.03, 0.04, p.z) * up(-0.125, -0.055, p.y); k = near(p, 0, -0.045, 0.1, 0.03, 0.024, 0.035); p.y -= chin * k; p.z += chin * 0.55 * k;
}

/** Facial movements, all cut from one export, as everybody has the same head under their own face. */
interface Part { pos: Float32Array; uv: Float32Array; moves: Record<string, Float32Array>; turns: Record<string, Float32Array>; idx?: Uint16Array; nor?: Int8Array; col?: Uint8Array }
type Faces = { shapes: string[]; parts: Record<string, Part> }; type Ref = [number, number];
function unpack(b: ArrayBuffer): Faces {
  const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { shapes: string[]; parts: Record<string, { pos: Ref; uv: Ref; moves: Record<string, Ref[]>; idx?: Ref; nor?: Ref; col?: Ref }> }, o = 4 + n, f32 = (r: Ref) => new Float32Array(b, o + r[0], r[1]), parts: Record<string, Part> = {};
  for (const [k, p] of Object.entries(H.parts)) {
    const pos = f32(p.pos), moves: Part['moves'] = {}, turns: Part['turns'] = {};
    for (const [s, [i, d, t]] of Object.entries(p.moves)) { const I = new Uint16Array(b, o + i[0], i[1]), all = (v: Int16Array | Int8Array, m: number) => { const r = new Float32Array(pos.length); I.forEach((q, e) => { for (let c = 0; c < 3; c++) r[q * 3 + c] = v[e * 3 + c] * m; }); return r; }; moves[s] = all(new Int16Array(b, o + d[0], d[1]), 1e-5); if (t) turns[s] = all(new Int8Array(b, o + t[0], t[1]), 1 / 60); }
    parts[k] = { pos, uv: f32(p.uv), moves, turns, ...(p.idx && { idx: new Uint16Array(b, o + p.idx[0], p.idx[1]), nor: new Int8Array(b, o + p.nor![0], p.nor![1]), col: new Uint8Array(b, o + p.col![0], p.col![1]) }) };
  }
  return { shapes: H.shapes, parts };
}
/** For every point of a mesh, the points of the export it goes with. Skin and eyes are found by their place in the picture, hairs by the nearest. */
function match(P: Part, h: Float32Array, uv: THREE.BufferAttribute, hairs: boolean) {
  const n = h.length / 3, C = 0.002, cells = new Map<number, number[]>(), uvs = new Map<number, number[]>(), key = (a: number, b: number, c: number) => (a + 512) * 1048576 + (b + 512) * 1024 + c + 512, uk = (u: number, v: number) => Math.round(u * 8192) * 65536 + Math.round(v * 8192), put = (m: Map<number, number[]>, k: number, i: number) => { const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); };
  for (let i = 0; i < P.pos.length / 3; i++) if (hairs) put(cells, key(Math.floor(P.pos[i * 3] / C), Math.floor(P.pos[i * 3 + 1] / C), Math.floor(P.pos[i * 3 + 2] / C)), i); else put(uvs, uk(P.uv[i * 2], P.uv[i * 2 + 1]), i);
  const far = (i: number, j: number) => Math.hypot(h[i * 3] - P.pos[j * 3], h[i * 3 + 1] - P.pos[j * 3 + 1], h[i * 3 + 2] - P.pos[j * 3 + 2]), out: [number, number][][] = [];
  for (let i = 0; i < n; i++) {
    const best: [number, number][] = []; out.push(best); if (Number.isNaN(h[i * 3])) continue;
    if (!hairs) { const u = uv.getX(i), v = uv.getY(i); let e0 = 1e9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const j of uvs.get(uk(u + a / 8192, v + b / 8192)) ?? []) { const d = far(i, j), e = Math.hypot(P.uv[j * 2] - u, P.uv[j * 2 + 1] - v) * 100 + d; if (d < 0.02 && e < e0) { e0 = e; best[0] = [j, 1]; } } continue; }
    const at = [0, 1, 2].map(c => Math.floor(h[i * 3 + c] / C)), some: [number, number][] = [];
    for (let r = 1; r < 4 && some.length < 4; r++) { some.length = 0; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) for (const j of cells.get(key(at[0] + a, at[1] + b, at[2] + c)) ?? []) some.push([j, far(i, j)]); }
    some.sort((a, b) => a[1] - b[1]); some.length = Math.min(4, some.length); let t = 0; for (const s of some) t += s[1] = 1 / (s[1] + 3e-4); for (const s of some) best.push([s[0], s[1] / t]);
  }
  return out;
}

// ---- Builds
interface How { x?: number; z?: number; thick?: number; all?: number }
const SLIGHT: [RegExp, How][] = [[/^Hips$/, { x: 0.86, z: 0.86 }], [/^Spine$/, { x: 0.8, z: 0.82 }], [/^Spine1$/, { x: 0.77, z: 0.82 }], [/^Spine2$/, { x: 0.76, z: 0.84 }], [/^Neck$/, { x: 0.86, z: 0.9 }], [/Shoulder$/, { thick: 0.8 }], [/ForeArm$/, { thick: 0.8 }], [/Arm$/, { thick: 0.73 }], [/Hand/, { all: 0.9 }], [/UpLeg$/, { thick: 0.83 }], [/Leg$/, { thick: 0.83 }], [/Foot|Toe/, { x: 0.92, z: 0.97 }]];
const PLAIN: [RegExp, How][] = SLIGHT.map(([r, h]) => [r, h.thick ? { thick: 1 } : h.all ? { all: 1 } : { x: 1, z: 1 }]);
/** From the points as stored to metres in the rest pose. */
const metres = (m: THREE.SkinnedMesh) => M4().multiplyMatrices(m.skeleton.bones[0].matrixWorld, m.skeleton.boneInverses[0]);
/** Gives the body another build, bone by bone: thicker or thinner, shoulders and hips further in or out, another size of head. */
function rebuild(scene: THREE.Object3D, l: Look, girth: number) {
  const { torso = 1, limbs = 1, head = 1 } = l, table = l.slight ? SLIGHT : PLAIN, out: Record<string, number> = { Arm: (l.slight ? 0.75 : 1) * (l.shoulders ?? 1), UpLeg: (l.slight ? 0.9 : 1) * (l.hips ?? 1) }, soft = (k: number) => k === 1 ? 1 : Math.min(1, k / girth);
  const bones = new Set<Bone>(), meshes: THREE.SkinnedMesh[] = [], one = V(1, 1, 1); scene.traverse(o => { if (o instanceof THREE.SkinnedMesh) { meshes.push(o); for (const b of o.skeleton.bones) bones.add(b); } });
  interface J { was: THREE.Vector3; to: THREE.Vector3; q: THREE.Quaternion; how?: How; axis?: THREE.Vector3; len: number; turn: THREE.Quaternion } const all = new Map<Bone, J>();
  const visit = (o: Bone, over: J | null) => { let j = over; if (bones.has(o)) { const was = o.getWorldPosition(V()), to = was.clone(), q = o.getWorldQuaternion(Q()); if (over) { to.sub(over.was); const n = /^(Left|Right)(Arm|UpLeg)$/.exec(o.name); if (n) to.x *= out[n[2]]; else if (l.slight && /Hand./.test(o.name)) to.multiplyScalar(0.9); to.add(over.to); } j = { was, to, q, len: 1, turn: Q(), how: o.name === 'Head' ? { all: head } : table.find(([r]) => r.test(o.name))?.[1] }; all.set(o, j); } for (const c of o.children) visit(c, j); };
  visit(scene, null);
  for (const [b, j] of all) { const c = b.children.find(q => all.has(q) && /ForeArm$|Hand$|Arm$|Leg$|Foot$/.test(q.name)), e = c && all.get(c); if (j.how?.thick && e) { j.axis = e.was.clone().sub(j.was); j.len = e.to.clone().sub(j.to).length() / j.axis.length(); j.axis.normalize(); j.turn.setFromUnitVectors(j.axis, e.to.clone().sub(j.to).normalize()); } }
  const v = V(), d = V(), a = V(), sum = V(), stored = new Map(meshes.map(m => [m.skeleton, metres(m)]));
  for (const m of meshes) {
    const js = m.skeleton.bones.map(b => all.get(b)!), g = m.geometry.attributes, p = g.position as THREE.BufferAttribute, I = g.skinIndex as THREE.BufferAttribute, W = g.skinWeight as THREE.BufferAttribute, S = stored.get(m.skeleton)!, back = S.clone().invert();
    for (let i = 0; i < p.count; i++) {
      let w = 0; for (let c = 0; c < 4; c++) w += W.getComponent(i, c); v.fromBufferAttribute(p, i).applyMatrix4(S); sum.set(0, 0, 0);
      for (let c = 0; c < 4; c++) { const k = W.getComponent(i, c) / w; if (!k) continue; const j = js[I.getComponent(i, c)], h = j.how; d.subVectors(v, j.was); if (h?.all) d.multiplyScalar(h.all); else if (h?.x) { d.x *= soft(h.x) * torso; d.z *= soft(h.z!) * torso; } else if (j.axis) { const t = d.dot(j.axis); a.copy(j.axis).multiplyScalar(t); d.sub(a).multiplyScalar(soft(h!.thick!) * limbs).addScaledVector(j.axis, t * j.len).applyQuaternion(j.turn); } sum.addScaledVector(d.add(j.to), k); }
      sum.applyMatrix4(back); p.setXYZ(i, sum.x, sum.y, sum.z);
    }
  }
  for (const [k, S] of stored) k.boneInverses = k.bones.map(b => M4().compose(all.get(b)!.to, all.get(b)!.q, one).invert().multiply(S));
  for (const [b, j] of all) { const o = b.parent && all.get(b.parent); if (o) b.position.copy(j.to).sub(o.to).applyQuaternion(o.q.clone().invert()); else b.position.copy(b.parent!.worldToLocal(j.to.clone())); } scene.updateMatrixWorld(true);
}

/** Rotation that takes y to a direction and z towards a pole. */
const bx = V(), by = V(), bz = V(), bm = M4();
const basis = (dir: THREE.Vector3, pole: THREE.Vector3, q: THREE.Quaternion) => { by.copy(dir).normalize(); bz.copy(pole).addScaledVector(by, -pole.dot(by)).normalize(); bx.crossVectors(by, bz); return q.setFromRotationMatrix(bm.makeBasis(bx, by, bz)); };

/** Where everything is, in the person's own space: feet are the ankles, hands the grips. */
export interface Pose { drop: number; sway: number; pitch: number; twist: number; lean: number; look: number; nod: number; tilt: number; hands: [THREE.Vector3, THREE.Vector3]; elbow: [THREE.Vector3, THREE.Vector3]; feet: [THREE.Vector3, THREE.Vector3]; /** Which way each sole tips: heel up is positive. */ tip: [number, number]; /** Which way each foot points. */ toe: [number, number]; grip: number; /** How far the hips themselves tip forward. */ fold: number; /** The hips turned about the upright, and tilted sideways. */ hipTurn: number; hipRoll: number }
export class Figure {
  readonly group = new THREE.Group(); readonly head = new THREE.Group(); private B: Record<string, Bone> = {}; private rest: Record<string, THREE.Quaternion> = {}; private now: Record<string, THREE.Quaternion> = {}; at: Record<string, THREE.Vector3> = {};
  private limb: { arm: string[]; leg: string[]; shoulder: string; a1: number; a2: number; l1: number; l2: number; A1: THREE.Quaternion; A2: THREE.Quaternion; L1: THREE.Quaternion; L2: THREE.Quaternion; F: THREE.Quaternion; armOff: THREE.Vector3; shOff: THREE.Vector3; hip: THREE.Vector3 }[] = [];
  private moving: THREE.Mesh[] = []; private teeth: THREE.Mesh | null = null; private fingers: [Bone, THREE.Quaternion, number][] = []; private grip = -1; readonly scale: number; /** In model units: height of the ankle, hip and shoulder, and the reach of an arm. */ ankle: number; hips: number; shoulder: V3; reach: number; /** Upper and lower arm. */ arm: [number, number]; /** Hip joint to ankle, how far out and how far below the hips' own joint it sits. */ leg: number; hipWide: number; hipDrop: number;
  constructor(l: Look) {
    const model = sources.get(l.who)!; sources.delete(l.who); this.group.add(model); model.updateMatrixWorld(true); let hs = 1, girth = 1; model.traverse(o => { if (o.userData.size) { hs = o.userData.size * o.userData.head; girth = o.userData.girth; } });
    rebuild(model, l, girth); hs *= l.head ?? 1; const B = this.B, at = this.at, rest = this.rest;
    model.traverse(o => { if (o instanceof THREE.Bone || /^(Hips|Spine|Head|Neck)/.test(o.name)) { B[o.name] = o; rest[o.name] = o.getWorldQuaternion(Q()); at[o.name] = o.getWorldPosition(V()); } });
    const joint = at.Head, toHead = M4().makeScale(1 / hs, 1 / hs, 1 / hs).multiply(M4().makeTranslation(-joint.x, -joint.y, -joint.z)); let top = 0, low = 9; const meshes: THREE.SkinnedMesh[] = []; model.traverse(o => { if (o instanceof THREE.SkinnedMesh) meshes.push(o); });
    const tee = meshes.some(m => m.name === 'tee'), hide = tee ? ['knit', 'knitSleeves', 'collar'] : ['tee', 'arms'], v = V();
    for (const m of meshes) {
      if (hide.includes(m.name)) { m.visible = false; continue; } const S = metres(m), H = toHead.clone().multiply(S), P = m.geometry.attributes.position as THREE.BufferAttribute, old = m.material as THREE.MeshStandardMaterial, vertex = !!m.geometry.attributes.color;
      if (/^(skin|eyes|lashes)$/.test(m.name)) this.refaceAndMove(m, H, l.face); if (m.name === 'teeth') { this.teeth = m; this.moving.push(m); m.visible = false; } if (/^(skin|shoes)$/.test(m.name)) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(S); top = Math.max(top, v.y); low = Math.min(low, v.y); }
      const face = new THREE.Vector4(l.freckles ?? 0, l.blush ?? 0.3, l.age ?? 0, l.stubble ?? 0), hat = l.hat && new THREE.Vector2(...l.hat), fabric = { kind: 'cloth' as const, rest: S, double: true, rough: 0.95, vertex: false, alt: l.alt, normal: cloths.hessian_230_nor };
      const pat = m.name === 'collar' && l.pattern! > 1.5 ? 0 : l.pattern;
      m.material = m.name === 'skin' ? paper({ kind: 'skin', color: l.tone ?? '#ffffff', map: old.map!, normal: old.normalMap ?? undefined, rough: 0.6, rest: H, face, vertex, tint: l.hair ? new THREE.Vector4(...new THREE.Color(l.hair).toArray(), l.dye ?? 1) : undefined }) : m.name === 'eyes' ? paper({ map: old.map!, rough: 0.12 }) : m.name === 'lashes' ? paper({ rough: 0.8, double: true, vertex }) : m.name === 'teeth' ? paper({ rough: 0.9, double: true, vertex, color: '#b9ada6' }) : m.name === 'strip' ? paper({ ...fabric, map: old.map! }) : m.name === 'shirt' ? paper({ ...fabric, vertex, color: l.top })
        : m.name === 'hair' ? paper({ kind: 'hair', map: old.map!, cut: old.alphaTest || 0.24, rough: 0.62, double: true, vertex, rest: H, hat, tint: l.hair ? new THREE.Vector4(...new THREE.Color(l.hair).toArray(), l.dye ?? 1) : undefined })
        : m.name === 'jeans' ? paper(l.denim ? { map: cloths.denim_fabric_diff, normal: cloths.denim_fabric_nor, color: l.legs, double: true, rough: 0.95 } : { ...fabric, color: l.legs }) : m.name === 'shoes' ? paper({ color: l.shoes ?? '#ffffff', rough: 0.7, double: true, vertex }) : paper({ ...fabric, color: l.top, pattern: pat });
      if (/^(tee|knit|shirt|strip)$/.test(m.name)) (m.material as THREE.MeshStandardMaterial).normalScale.setScalar(0.35);
      m.castShadow = !/^(eyes|lashes|hair|teeth)$/.test(m.name); m.receiveShadow = true;
    }
    this.scale = l.h / (top - low); this.group.scale.setScalar(this.scale); model.position.x -= at.Hips.x; model.position.z -= at.Hips.z; model.position.y -= low; for (const k in at) { at[k].x -= 0; at[k].y -= low; }
    const home = at.Hips.clone(); for (const k in at) at[k].sub(V(home.x, 0, home.z)); this.base = model.position.clone(); this.model = model; model.updateMatrixWorld(true);
    // One sphere round the whole person for the camera to test, whatever the pose.
    for (const m of meshes) { const inv = m.matrixWorld.clone().invert(), s = new THREE.Sphere(V(0, 0.85, 0), 1.25).applyMatrix4(this.group.matrixWorld); m.boundingSphere = s.applyMatrix4(inv); m.boundingBox = new THREE.Box3().makeEmpty(); }
    this.head.quaternion.copy(rest.Head).invert(); this.head.position.copy(V(0, 0.056, 0.014).multiplyScalar(hs)).applyQuaternion(this.head.quaternion); this.head.scale.setScalar(hs); B.Head.add(this.head);
    if (faces && !this.teeth) { const t = this.teeth = new THREE.Mesh(this.dentures(l.face), paper({ vertex: true, rough: 0.9, double: true, color: '#b9ada6' })); t.matrixAutoUpdate = false; t.matrix.copy(B.Head.matrixWorld.clone().invert()).multiply(M4().multiplyMatrices(this.group.matrixWorld, M4().makeTranslation(at.Head.x, at.Head.y, at.Head.z).multiply(M4().makeScale(hs, hs, hs)))); t.visible = false; B.Head.add(t); this.moving.push(t); }
    const len = (a: string, b: string) => at[a].distanceTo(at[b]), dir = (a: string, b: string) => at[b].clone().sub(at[a]).normalize(), inv = (d: THREE.Vector3, p: THREE.Vector3) => basis(d, p, Q()).invert(), back = V(0, 0, -1), fwd = V(0, 0, 1);
    for (const S of ['Left', 'Right']) {
      this.limb.push({ arm: [S + 'Arm', S + 'ForeArm', S + 'Hand'], leg: [S + 'UpLeg', S + 'Leg', S + 'Foot'], shoulder: S + 'Shoulder', a1: len(S + 'Arm', S + 'ForeArm'), a2: len(S + 'ForeArm', S + 'Hand'), l1: len(S + 'UpLeg', S + 'Leg'), l2: len(S + 'Leg', S + 'Foot'),
        A1: inv(dir(S + 'Arm', S + 'ForeArm'), back), A2: inv(dir(S + 'ForeArm', S + 'Hand'), back), L1: inv(dir(S + 'UpLeg', S + 'Leg'), fwd), L2: inv(dir(S + 'Leg', S + 'Foot'), fwd), F: inv(V(0, -1, 0), fwd), armOff: at[S + 'Arm'].clone().sub(at[S + 'Shoulder']), shOff: at[S + 'Shoulder'].clone().sub(at.Spine2), hip: at[S + 'UpLeg'].clone().sub(at.Hips) });
      for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (const i of [1, 2, 3]) { const b = B[`${S}Hand${f}${i}`]; if (b) this.fingers.push([b, b.quaternion.clone(), i === 1 ? 1 : 1.15]); } const t = B[`${S}HandThumb2`]; if (t) this.fingers.push([t, t.quaternion.clone(), 0.5]);
    }
    this.ankle = at.LeftFoot.y; this.hips = at.Hips.y; this.shoulder = [Math.abs(at.LeftArm.x), at.LeftArm.y, at.LeftArm.z]; this.reach = this.limb[0].a1 + this.limb[0].a2; this.arm = [this.limb[0].a1, this.limb[0].a2]; this.leg = this.limb[0].l1 + this.limb[0].l2; this.hipWide = Math.abs(this.limb[0].hip.x); this.hipDrop = -this.limb[0].hip.y;
    if (l.skirt || !(l as { alive?: boolean }).alive) this.dress(meshes, l.skirt);
  }
  private base: THREE.Vector3; private model: THREE.Object3D;
  /** The face, and the points it moves by. H: from the stored points to the head as in `warp`. */
  private refaceAndMove(m: THREE.SkinnedMesh, H: THREE.Matrix4, f: Face) {
    if (m.geometry.morphAttributes.position) { this.moving.push(m); return; } // a face of their own, with its own movements
    const g = m.geometry, P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, back = H.clone().invert(), R = new THREE.Matrix3().getNormalMatrix(H), Ri = new THREE.Matrix3().getNormalMatrix(back), e = 4e-4, n = P.count, plain = new Float32Array(n * 3).fill(NaN), p = V(), q = V(), a = V(), b = V(), w = V(), h = V();
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(H); if (p.y < -0.125 || p.y > 0.15) continue; h.copy(p).toArray(plain, i * 3); w.fromBufferAttribute(N, i).applyMatrix3(R).normalize(); a.set(w.y, w.z, w.x).cross(w).normalize(); b.crossVectors(w, a);
      q.copy(h).addScaledVector(b, e); warp(q, f); b.copy(q); q.copy(h).addScaledVector(a, e); warp(q, f); a.copy(q); warp(p, f); w.copy(a.sub(p).cross(b.sub(p))).normalize().applyMatrix3(Ri).normalize(); N.setXYZ(i, w.x, w.y, w.z); p.applyMatrix4(back); P.setXYZ(i, p.x, p.y, p.z);
    }
    const D = faces?.parts[m.name]; if (!D) return; const names = faces!.shapes.filter(s => D.moves[s]), pairs = match(D, plain, g.attributes.uv as THREE.BufferAttribute, m.name === 'lashes'), lin = new THREE.Matrix3().setFromMatrix4(back);
    g.morphAttributes.position = names.map(s => { const M = D.moves[s], r = new Float32Array(n * 3); for (let i = 0; i < n; i++) { if (!pairs[i].length) continue; p.set(0, 0, 0); for (const [j, k] of pairs[i]) { p.x += M[j * 3] * k; p.y += M[j * 3 + 1] * k; p.z += M[j * 3 + 2] * k; } if (p.lengthSq() < 1e-10) continue; q.fromArray(plain, i * 3); p.add(q); warp(p, f); warp(q, f); p.sub(q).applyMatrix3(lin).toArray(r, i * 3); } const o = new THREE.BufferAttribute(r, 3); o.name = s; return o; });
    if (m.name === 'skin') g.morphAttributes.normal = names.map(s => { const M = D.turns[s], r = new Float32Array(n * 3); if (M) for (let i = 0; i < n; i++) if (pairs[i].length) { const j = pairs[i][0][0] * 3; p.set(M[j], M[j + 1], M[j + 2]); const l = p.length(); if (l > 0.02) p.applyMatrix3(Ri).normalize().multiplyScalar(l).toArray(r, i * 3); } return new THREE.BufferAttribute(r, 3); });
    g.morphTargetsRelative = true; m.updateMorphTargets(); this.moving.push(m);
  }
  private dentures(f: Face) {
    const T = faces!.parts.teeth, n = T.pos.length / 3, g = new THREE.BufferGeometry(), p = V(), q = V(), pos = T.pos.slice(); for (let i = 0; i < n; i++) { p.fromArray(pos, i * 3); warp(p, f); p.toArray(pos, i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(T.nor!, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(T.col!, 3, true)); g.setIndex(new THREE.BufferAttribute(T.idx!, 1)); g.morphTargetsRelative = true;
    g.morphAttributes.position = Object.keys(T.moves).map(s => { const r = new Float32Array(n * 3); for (let i = 0; i < n; i++) { q.fromArray(T.pos, i * 3); p.fromArray(T.moves[s], i * 3).add(q); warp(p, f); warp(q, f); p.sub(q).toArray(r, i * 3); } const b = new THREE.BufferAttribute(r, 3); b.name = s; return b; }); return g;
  }
  private body: Body | null = null; private cloth: Skirt | null = null; private frames: Frames = {}; private aside = [0, 0];
  /** Learns the size of the clothes, for the hands to go round, and hangs a skirt over the legs if there is one. */
  private dress(meshes: THREE.SkinnedMesh[], skirt?: string) {
    const { at } = this, points: { bone: string; p: THREE.Vector3 }[] = [], jeans = meshes.find(m => m.name === 'jeans')!, home = this.model.position;
    if (skirt) { // under a skirt, stockings: the trousers drawn in round the legs
      const S = metres(jeans), back = S.clone().invert(), P = jeans.geometry.attributes.position as THREE.BufferAttribute, I = jeans.geometry.attributes.skinIndex, W = jeans.geometry.attributes.skinWeight, v = V(), a = V(), b = V();
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(S).add(home); let w = 0, side = 'Left'; for (let c = 0; c < 4; c++) { const n = jeans.skeleton.bones[I.getComponent(i, c)].name; if (/(Leg|Foot)$/.test(n)) { w += W.getComponent(i, c); side = n.startsWith('Left') ? 'Left' : 'Right'; } }
        const up1 = v.y > at[side + 'Leg'].y, h = at[side + 'UpLeg'], k = at[side + 'Leg'], f = at[side + 'Foot']; a.copy(up1 ? h : k); b.copy(up1 ? k : f); const t = (v.y - a.y) / (b.y - a.y); a.lerp(b, t); const r = Math.hypot(v.x - a.x, v.z - a.z) || 1, leg = up1 ? 0.078 - 0.026 * t : 0.052 + 0.007 * Math.sin(Math.min(1, t * 1.6) * Math.PI) - 0.017 * Math.min(1.1, t), on = w * (up1 ? up(0.12, 0.45, t) : 1), thin = 1 + (Math.min(r, leg + (r - leg) * 0.12) / r - 1) * on; v.x = a.x + (v.x - a.x) * thin; v.z = a.z + (v.z - a.z) * thin; v.sub(home).applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); }
    }
    for (const m of meshes) { if (!m.visible || (skirt ? m !== jeans : !/^(jeans|knit|tee|shirt)$/.test(m.name))) continue; const S = metres(m), P = m.geometry.attributes.position, I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight; for (let i = 0; i < P.count; i++) { let k = 0; for (let c = 1; c < 4; c++) if (W.getComponent(i, c) > W.getComponent(i, k)) k = c; points.push({ bone: m.skeleton.bones[I.getComponent(i, k)].name, p: V().fromBufferAttribute(P, i).applyMatrix4(S).add(home) }); } }
    this.body = new Body(points, at); for (const { bone } of this.body.balls) this.frames[bone] ??= { at: at[bone].clone(), turn: Q() };
    if (!skirt) return; const c = this.cloth = new Skirt(at.Hips, points.reduce((y, q) => Math.max(y, q.p.y), 0) + 0.02, at.LeftLeg.y - 0.13, this.body, points.map(q => q.p)), mat = paper({ kind: 'cloth', rest: M4(), color: skirt, double: true, rough: 0.95, normal: cloths.hessian_230_nor }), was = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind(mat);
    mat.onBeforeCompile = (sh, r) => { was.call(mat, sh, r); sh.vertexShader = 'attribute vec3 home;\n' + sh.vertexShader.replace('uAt * vec4(position', 'uAt * vec4(home'); }; mat.customProgramCacheKey = () => key() + 'skirt'; // the weave stays where it is in the cloth
    const o = new THREE.Mesh(c.geometry, mat); o.name = 'skirt'; o.castShadow = o.receiveShadow = true; this.group.add(o);
  }
  /** Puts a mood on the face: how closed the eyes are, a smile, an open mouth. */
  mood(w: Record<string, number>) { for (const o of this.moving) { const d = o.morphTargetDictionary, i = o.morphTargetInfluences; if (d && i) for (const k in d) i[d[k]] = w[k] ?? 0; } if (this.teeth) this.teeth.visible = (w.jaw ?? 0) + (w.smileL ?? 0) + (w.scared ?? 0) > 0.04; }
  private q = Q(); private tq = Q();
  private place(name: string, over: string, world: THREE.Quaternion) { (this.now[name] ??= Q()).copy(world); this.B[name].quaternion.copy(this.q.copy(this.now[over] ?? Q()).invert()).multiply(world); }
  private turn(name: string, over: string, by: THREE.Quaternion) { this.place(name, over, this.tq.copy(by).multiply(this.rest[name])); }
  private e = new THREE.Euler(); private full = Q(); private bend = Q(); private none = Q(); private hipQ = Q(); private r1 = Q(); private r2 = Q(); private r3 = Q(); private chest = V(); private sh = V(); private t = V(); private d = V(); private pv = V(); private j = V(); private hi = V(); private lo = V(); private pole = V(); private sole = V(); private hc = V();
  private solve(a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) { const { d, pv, j } = this; d.subVectors(b, a); const n = Math.min(l1 + l2 - 0.002, Math.max(0.05, d.length())); d.normalize(); const u = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)); pv.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); j.copy(a).addScaledVector(d, u).addScaledVector(pv, h); this.hi.subVectors(j, a); this.lo.copy(a).addScaledVector(d, n).sub(j); }
  /** Notes where a bone is, for the clothes. */
  private mark(name: string, a: THREE.Vector3) { const f = this.frames[name]; if (f) { f.at.copy(a); f.turn.copy(this.now[name]).multiply(this.q.copy(this.rest[name]).invert()); } }
  /** Holds a hand far enough out from the side to miss the clothes; it goes out at once and comes back gently. */
  private keepClear(k: number, s: number, from: THREE.Vector3, hand: THREE.Vector3, dt: number) {
    const { t, d } = this, l = this.limb[k], x0 = hand.x; let need = 0; for (let n = 0; n < 4; n++) {
      hand.x = x0 + s * need; this.solve(from, hand, l.a1, l.a2, this.pole.set(s * 0.3, 0, -1)); let more = 0; d.copy(this.lo).normalize(); t.copy(from).add(this.hi);
      for (const [e, r] of [[0.55, 0.045], [0.8, 0.047], [1, 0.047], [1.18, 0.056], [1.36, 0.052], [1.5, 0.042]]) { const z = l.a2 * e, x = t.x + d.x * z, y = t.y + d.y * z, c = (this.cloth ?? this.body!).clear(s, y, t.z + d.z * z, r); if (c > x * s) more = Math.max(more, (c - x * s) / Math.min(1, 0.35 + 0.65 * e)); } if (more < 5e-4) break; need += more;
    }
    need = Math.min(0.26, need); this.aside[k] = Math.max(need, this.aside[k] + (need - this.aside[k]) * (1 - Math.exp(-dt * 5))); hand.x = x0 + s * this.aside[k];
  }
  pose(p: Pose, dt = 0) {
    const { at, full, bend, r1, r2, r3, sh, t, chest, none, hc } = this; if (p.grip !== this.grip) { this.grip = p.grip; for (const [b, q, a] of this.fingers) b.quaternion.copy(q).multiply(this.q.setFromAxisAngle(bz.set(0, 0, 1), a * p.grip)); }
    this.model.position.set(this.base.x + p.sway, this.base.y - p.drop, this.base.z); hc.set(p.sway, at.Hips.y - p.drop, 0); full.setFromEuler(this.e.set(p.pitch, p.twist, p.lean, 'XYZ')); this.now.root = none.identity(); const { hipQ } = this; hipQ.setFromEuler(this.e.set(p.fold, p.hipTurn, p.hipRoll, 'YXZ')); this.turn('Hips', 'root', hipQ);
    sh.copy(hc); let last = 'Hips'; ['Spine', 'Spine1', 'Spine2'].forEach((n, i) => { t.copy(at[n]).sub(at[last]).applyQuaternion(i ? bend : hipQ); sh.add(t); bend.copy(hipQ).slerp(full, (i + 1) / 3); this.turn(n, last, bend); last = n; }); chest.copy(sh);
    r1.setFromEuler(this.e.set(p.nod - p.pitch * 0.8, p.look, p.tilt - p.lean * 0.8, 'YXZ')).premultiply(full); r2.copy(full).slerp(r1, 0.4); this.turn('Neck', 'Spine2', r2); this.turn('Head', 'Neck', r1);
    this.mark('Hips', hc); if (this.body) { t.copy(hc); let under = 'Hips'; for (const n of ['Spine', 'Spine1']) { this.d.copy(at[n]).sub(at[under]).applyQuaternion(under === 'Hips' ? hipQ : r1.copy(hipQ).slerp(full, 1 / 3)); t.add(this.d); this.mark(n, t); under = n; } }
    // Legs first: the clothes hang on them, and the hands go round the clothes.
    this.limb.forEach((l, k) => {
      const s = k ? -1 : 1; sh.copy(l.hip).applyQuaternion(hipQ).add(hc); this.solve(sh, p.feet[k], l.l1, l.l2, this.pole.set(s * 0.06 + 0.7 * Math.sin(p.toe[k]), 0.2, 1)); this.turnTo(l.leg[0], 'Hips', basis(this.hi, this.pv, r1).multiply(l.L1)); this.turnTo(l.leg[1], l.leg[0], basis(this.lo, this.pv, r2).multiply(l.L2)); this.mark(l.leg[0], sh); this.mark(l.leg[1], sh.add(this.hi));
      const a = p.tip[k], c = Math.cos(a), n = Math.sin(a), y = p.toe[k], sx = Math.sin(y), cx = Math.cos(y); this.turnTo(l.leg[2], l.leg[1], basis(this.sole.set(-n * sx, -c, -n * cx), t.set(c * sx, -n, c * cx), r3).multiply(l.F));
    });
    this.body?.move(this.frames); this.cloth?.move(hc, hipQ);
    this.limb.forEach((l, k) => {
      const s = k ? -1 : 1; r3.setFromAxisAngle(bz.set(0, 0, 1), -s * 0.2).premultiply(full); this.turn(l.shoulder, 'Spine2', r3); sh.copy(l.armOff).applyQuaternion(r3).add(t.copy(l.shOff).applyQuaternion(full)).add(chest); if (this.body) this.keepClear(k, s, sh, p.hands[k], dt); this.solve(sh, p.hands[k], l.a1, l.a2, p.elbow[k]);
      this.turnTo(l.arm[0], l.shoulder, basis(this.hi, this.pv, r1).multiply(l.A1)); this.turnTo(l.arm[1], l.arm[0], basis(this.lo, this.pv, r2).multiply(l.A2)); this.turnTo(l.arm[2], l.arm[1], r2);
    });
  }
  private turnTo(name: string, over: string, by: THREE.Quaternion) { this.turn(name, over, by); }
}
type V3 = [number, number, number];
