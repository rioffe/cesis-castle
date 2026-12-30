// Packs somebody dressed in Humanoit for the game: a "Game-ready GLB" of some 90 MB becomes 2 or 3 MB. The name of the new file says who it is.
//   node tools/humanoit.mjs <export.glb> public/art/people/vera.glb
//   node ../go_kart/tools/pack-character.mjs "$PWD" public/art/people/vera.glb
// Unlike the characters from Riga Downhill they come with clothes, a face and facial movements of their own. Needs ffmpeg.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import * as THREE from 'three';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready;
const [src, out] = process.argv.slice(2), buf = readFileSync(src), jl = buf.readUInt32LE(12), J = JSON.parse(buf.subarray(20, 20 + jl)), bin = buf.subarray(28 + jl);
const FACE = { blinkL: ['eyeBlinkLeft'], blinkR: ['eyeBlinkRight'], jaw: ['jawOpen'], smileL: ['mouthSmileLeft'], smileR: ['mouthSmileRight'], browIn: ['browInnerUp'], sad: ['mouthFrownLeft', 'mouthFrownRight'] };
const GAZE = { lookL: ['eyeLookOutLeft', 'eyeLookInRight'], lookR: ['eyeLookInLeft', 'eyeLookOutRight'], lookU: ['eyeLookUpLeft', 'eyeLookUpRight'], lookD: ['eyeLookDownLeft', 'eyeLookDownRight'] };
/** Fear, muscle by muscle: brows up and drawn together, eyes wide, lips pulled back and a little apart. Humanoit's own "Concern" and "Surprise" are near, but neither is it. */
const both = (n, k) => [[n + 'Left', k], [n + 'Right', k]], SCARED = [['browInnerUp', 1], ...both('browOuterUp', 0.3), ...both('browDown', 0.3), ...both('eyeWide', 0.95), ...both('mouthStretch', 0.6), ...both('mouthFrown', 0.3), ...both('mouthLowerDown', 0.3), ['jawOpen', 0.14]];
/** head: the size of the head next to the one hats are made for; found from the eyes. open: how far below the neck and to the side the skin shows, and from where on the forearm. seam: the side seams, looked for below this height. */
/** Children in a long-sleeved top worn outside the jeans; stripes: two colours, and how wide a pair of them is. */
const KID = { head: 1, face: { ...FACE, ...GAZE, squint: ['cheekSquintLeft', 'cheekSquintRight', 'eyeSquintLeft', 'eyeSquintRight'], round: ['mouthFunnel'], wide: ['mouthStretchLeft', 'mouthStretchRight'], browUp: ['browOuterUpLeft', 'browOuterUpRight'], scared: SCARED }, gaze: { ...GAZE, scared: SCARED }, shoes: 'Canvas high-tops', open: [0.1, 0.12, 0.7], fronts: ['front', 'front'], seam: 1.16, corner: (a, X, Y) => { let n = 0; a.forEach((i, q) => { if (X(i) - Y(i) > X(a[n]) - Y(a[n])) n = q; }); return n; } };
const WHO = {
  vera: { name: 'Vera', head: 0.94, face: FACE, gaze: {}, top: 'Work shirt', shoes: 'Lace-up boots', open: [0.19, 0.15, 0.2], fronts: ['frontL', 'frontR'], seam: 1.225, corner: (a, X, Y) => { let n = 0; a.forEach((i, q) => { if (X(i) > X(a[n]) || Y(i) > 1.05) n = q; }); return n; } },
  attendant: { name: 'Attendant', head: 0.94, face: { ...FACE, ...GAZE, squint: KID.face.squint, round: KID.face.round, wide: KID.face.wide, browUp: KID.face.browUp }, gaze: GAZE, top: 'Work shirt', shoes: 'Lace-up boots', open: [0.19, 0.15, 0.2], fronts: ['frontL', 'frontR'], seam: 1.225, corner: (a, X, Y) => { let n = 0; a.forEach((i, q) => { if (X(i) > X(a[n]) || Y(i) > 1.05) n = q; }); return n; } },
  ilze: { name: 'Ilze', top: 'Striped top', stripes: ['d8b45a', '8c3a2c', 0.046], ...KID },
  andris: { name: 'Andris', top: 'Red top', stripes: ['a8483a', 'a8483a', 0.046], ...KID },
}[basename(out, '.glb')]; if (!WHO) throw Error('Who is this?'); const MOVES = WHO.face;

// ---- Read
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, KIND = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] }, dv = new DataView(bin.buffer, bin.byteOffset, bin.length);
function read(i) {
  const a = J.accessors[i], n = SIZE[a.type], [get, w, top] = KIND[a.componentType], r = new Float32Array(a.count * n), k = a.normalized ? top : 1;
  const fill = (view, off, count, size, how, put) => { const v = J.bufferViews[view], o = (v.byteOffset || 0) + (off || 0), step = v.byteStride || size * how[1]; for (let e = 0; e < count; e++) for (let c = 0; c < size; c++) put(e, c, dv[how[0]](o + e * step + c * how[1], true)); };
  if (a.bufferView != null) fill(a.bufferView, a.byteOffset, a.count, n, [get, w], (e, c, x) => { r[e * n + c] = x / k; });
  if (a.sparse) { const at = []; fill(a.sparse.indices.bufferView, a.sparse.indices.byteOffset, a.sparse.count, 1, KIND[a.sparse.indices.componentType], (e, c, x) => { at[e] = x; }); fill(a.sparse.values.bufferView, a.sparse.values.byteOffset, a.sparse.count, n, [get, w], (e, c, x) => { r[at[e] * n + c] = x / k; }); }
  return r;
}
const world = [], M4 = () => new THREE.Matrix4(), local = n => n.matrix ? M4().fromArray(n.matrix) : M4().compose(new THREE.Vector3(...n.translation || [0, 0, 0]), new THREE.Quaternion(...n.rotation || [0, 0, 0, 1]), new THREE.Vector3(...n.scale || [1, 1, 1]));
const walk = (i, p) => { world[i] = p.clone().multiply(local(J.nodes[i])); for (const c of J.nodes[i].children || []) walk(c, world[i]); }; for (const r of J.scenes[0].nodes) walk(r, M4());
const joints = J.skins[0].joints, bone = joints.map(i => J.nodes[i].name.replace(/^mixamorig:?/, '')), at = Object.fromEntries(bone.map((b, i) => [b, new THREE.Vector3().setFromMatrixPosition(world[joints[i]])]));
for (const s of J.skins) { if (s.joints.join() !== joints.join()) throw Error('skins differ'); const ib = read(s.inverseBindMatrices); s.joints.forEach((q, i) => world[q].clone().multiply(M4().fromArray(ib, i * 16)).elements.forEach((x, k) => { if (Math.abs(x - (k % 5 ? 0 : 1)) > 0.01) throw Error('The export is posed; expected a neutral pose.'); })); }
/** The parts of a mesh, everything held by the one skeleton. */
function part(name, moves = {}) {
  const ni = J.nodes.findIndex(n => n.name === name && n.mesh != null); if (ni < 0) throw Error('no ' + name); const mesh = J.meshes[J.nodes[ni].mesh], names = mesh.extras?.targetNames ?? [];
  return mesh.primitives.flatMap(p => {
    const mat = J.materials[p.material], A = p.attributes; if ((mat.pbrMetallicRoughness.baseColorFactor?.[3] ?? 1) === 0) return []; // hidden in the editor
    const g = { mat, pos: read(A.POSITION), nor: read(A.NORMAL), uv: read(A.TEXCOORD_0), idx: Uint32Array.from(read(p.indices)), move: {}, turn: {} }, n = g.pos.length / 3, f = mat.pbrMetallicRoughness.baseColorFactor ?? [1, 1, 1, 1];
    g.col = new Float32Array(n * 3); const c = A.COLOR_0 != null && read(A.COLOR_0), cn = c ? c.length / n : 0; for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) g.col[i * 3 + q] = f[q] * (c ? c[i * cn + q] : 1);
    for (const [m, from] of Object.entries(moves)) { const add = key => { const r = new Float32Array(n * 3); for (const f of from) { const [s, k] = [f, 1].flat(), t = p.targets[names.indexOf(s)]; if (t?.[key] != null) read(t[key]).forEach((x, i) => { r[i] += x * k; }); } return r; }; g.move[m] = add('POSITION'); g.turn[m] = add('NORMAL'); }
    if (A.JOINTS_0 != null) { g.ji = read(A.JOINTS_0); g.jw = read(A.WEIGHTS_0); }
    else { const h = bone.indexOf('Head'), m = world[ni], nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(); g.ji = new Float32Array(n * 4); g.jw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { v.fromArray(g.pos, i * 3).applyMatrix4(m).toArray(g.pos, i * 3); v.fromArray(g.nor, i * 3).applyMatrix3(nm).normalize().toArray(g.nor, i * 3); g.ji[i * 4] = h; g.jw[i * 4] = 1; } }
    return [g];
  });
}
const WIDTH = { pos: 3, nor: 3, uv: 2, col: 3, ji: 4, jw: 4 };
const keepTris = (g, f) => { const o = []; for (let i = 0; i < g.idx.length; i += 3) { const t = g.idx.subarray(i, i + 3); if (f(...t)) o.push(...t); } g.idx = Uint32Array.from(o); return g; };
/** Drops what is not used and joins points that are the same. */
function compact(g, smooth = false) {
  const map = new Map(), to = new Int32Array(g.pos.length / 3).fill(-1), from = [], q = (a, s, i, k) => { let r = ''; for (let c = 0; c < s; c++) r += Math.round(a[i * s + c] * k) + ','; return r; };
  g.idx = g.idx.map(i => { if (to[i] < 0) { const key = q(g.pos, 3, i, 1e5) + (smooth ? '' : q(g.nor, 3, i, 60)) + q(g.uv, 2, i, 2048) + q(g.col, 3, i, 200); let t = map.get(key); if (t == null) { map.set(key, t = from.length); from.push(i); } to[i] = t; } return to[i]; });
  const pick = (a, s) => { const r = new Float32Array(from.length * s); from.forEach((f, i) => { for (let c = 0; c < s; c++) r[i * s + c] = a[f * s + c]; }); return r; };
  for (const k in WIDTH) g[k] = pick(g[k], WIDTH[k]); for (const k in g.move) { g.move[k] = pick(g.move[k], 3); g.turn[k] = pick(g.turn[k], 3); } return g;
}
function join_(list) {
  const cat = f => { const l = list.map(f), r = new Float32Array(l.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of l) { r.set(a, o); o += a.length; } return r; }, r = { idx: [], move: {}, turn: {} }; let base = 0;
  for (const k in WIDTH) r[k] = cat(g => g[k]); for (const k in list[0].move) { r.move[k] = cat(g => g.move[k]); r.turn[k] = cat(g => g.turn[k]); } for (const g of list) { for (const i of g.idx) r.idx.push(i + base); base += g.pos.length / 3; } r.idx = Uint32Array.from(r.idx); return r;
}
function simplify(g, tris, weight = 0.5, smooth = false) {
  compact(g, smooth); if (g.idx.length / 3 <= tris) return g; const n = g.pos.length / 3, w = 8, a = new Float32Array(n * w); for (let i = 0; i < n; i++) { a.set(g.nor.subarray(i * 3, i * 3 + 3), i * w); a.set(g.uv.subarray(i * 2, i * 2 + 2), i * w + 3); a.set(g.col.subarray(i * 3, i * 3 + 3), i * w + 5); }
  const [idx, err] = S.simplifyWithAttributes(g.idx, g.pos, 3, a, w, Array(w).fill(weight), null, tris * 3, 0.02, []); console.log('  ', g.idx.length / 3, '->', idx.length / 3, 'triangles, error', err.toFixed(4)); g.idx = idx; return compact(g, smooth);
}
/** Every so many of the separate hairs. */
const some = (g, every) => { compact(g); const p = Array.from({ length: g.pos.length / 3 }, (_, i) => i), f = i => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; }; for (let i = 0; i < g.idx.length; i += 3) { p[f(g.idx[i])] = f(g.idx[i + 1]); p[f(g.idx[i + 1])] = f(g.idx[i + 2]); } const id = new Map(); return compact(keepTris(g, a => { const r = f(a); if (!id.has(r)) id.set(r, id.size); return id.get(r) % every === 0; })); };

/** Leaves out loose bits, such as belt loops too thin to see. */
const whole = g => { compact(g); const p = Array.from({ length: g.pos.length / 3 }, (_, i) => i), f = i => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; }, at_ = new Map(); for (let i = 0; i < p.length; i++) { const k = [0, 1, 2].map(c => Math.round(g.pos[i * 3 + c] * 1e4)).join(); if (at_.has(k)) p[f(i)] = f(at_.get(k)); else at_.set(k, i); } for (let i = 0; i < g.idx.length; i += 3) { p[f(g.idx[i])] = f(g.idx[i + 1]); p[f(g.idx[i + 1])] = f(g.idx[i + 2]); } const n = new Map(); for (const i of g.idx) n.set(f(i), (n.get(f(i)) || 0) + 1); console.log('   waistband pieces', [...n.values()].map(x => x / 3).join(' ')); const top = Math.max(...n.values()); return keepTris(g, a => n.get(f(a)) > top * 0.5); };

// ---- Skin: only what the clothes leave open, and a little beyond their edges, drawn in to stay under them
const strongest = (g, i) => { let b = 0; for (let c = 1; c < 4; c++) if (g.jw[i * 4 + c] > g.jw[i * 4 + b]) b = c; return bone[g.ji[i * 4 + b]]; }, v = new THREE.Vector3(), d = new THREE.Vector3();
const along = (g, i, a, b) => { d.subVectors(at[b], at[a]); return v.fromArray(g.pos, i * 3).sub(at[a]).dot(d) / d.lengthSq(); };
const [body] = part('Fitted body', MOVES), kept = Uint8Array.from({ length: body.pos.length / 3 }, (_, i) => {
  const b = strongest(body, i), s = /^(Left|Right)ForeArm$/.exec(b); if (s) return along(body, i, b, s[1] + 'Hand') > WHO.open[2]; if (/^(Head|Neck)$/.test(b) || /Hand/.test(b)) return 1; return /Spine|Shoulder/.test(b) && body.pos[i * 3 + 1] > at.Neck.y - WHO.open[0] && Math.abs(body.pos[i * 3]) < WHO.open[1];
});
keepTris(body, (a, b, c) => kept[a] && kept[b] && kept[c]);
for (let i = 0; i < kept.length; i++) if (kept[i] && /Spine|Shoulder/.test(strongest(body, i))) { const k = Math.max(THREE.MathUtils.smoothstep(at.Neck.y - 0.05 - body.pos[i * 3 + 1], 0, 0.06), THREE.MathUtils.smoothstep(Math.abs(body.pos[i * 3]), 0.085, 0.125)) * 0.012; for (let c = 0; c < 3; c++) body.pos[i * 3 + c] -= body.nor[i * 3 + c] * k; }
const shirt = part(WHO.top), strip = shirt.filter(g => g.mat.name === 'placket'), lids = { blinkL: MOVES.blinkL, blinkR: MOVES.blinkR, ...WHO.gaze }, plain = g => { g.col.fill(1); return g; };
for (const g of shirt) if (/^cuff/.test(g.mat.name)) { const on = new Set(g.idx); for (const i of on) for (let c = 0; c < 3; c++) g.pos[i * 3 + c] += g.nor[i * 3 + c] * 0.0025; } // clear of the sleeves when an elbow bends
const jeans = part('Cargo jeans').filter(g => !/^(hardware|straps|stitches)$/.test(g.mat.name)); if (jeans.length > 4) throw Error('more to the jeans than expected');
/** A top worn outside the jeans was draped over the body alone: settles it outside them, and has it move with them. */
if (WHO.stripes) {
  { // hangs it straight from the chest to the hips: the drape alone leaves lumps at the sides and follows the stomach
    const N = 48, top = at.LeftArm.y - 0.03, low = at.Hips.y - 0.12, M = 40, dy = (top - low) / (M - 1), mid = at.Hips.z, out = new Float32Array(N * M), turn = (x, z) => ((Math.atan2(x, z - mid) / Math.PI / 2 + 1) % 1) * N;
    const mark = (g, i) => { const [x, y, z] = g.pos.subarray(i * 3, i * 3 + 3), h = Math.round((y - low) / dy); if (h < 0 || h >= M) return; const k = h * N + (turn(x, z) | 0); out[k] = Math.max(out[k], Math.hypot(x, z - mid)); };
    for (let i = 0; i < body.pos.length / 3; i++) if (/Spine|Hips|UpLeg/.test(strongest(body, i)) && Math.abs(body.pos[i * 3]) < Math.abs(at.LeftArm.x) + 0.02) mark(body, i); for (const g of jeans) for (const i of new Set(g.idx)) mark(g, i);
    const T = new Float32Array(N * M); for (let k = 0; k < N; k++) { const pts = []; for (let h = 0; h < M; h++) { const r = Math.max(out[h * N + k], out[h * N + (k + 1) % N] * 0.985, out[h * N + (k + N - 1) % N] * 0.985); if (!r) continue; while (pts.length > 1) { const [h1, r1] = pts[pts.length - 2], [h2, r2] = pts[pts.length - 1]; if ((r2 - r1) * (h - h1) <= (r - r1) * (h2 - h1)) pts.pop(); else break; } pts.push([h, r]); }
      for (let q = 0, h = 0; h < M; h++) { while (q < pts.length - 2 && pts[q + 1][0] < h) q++; const [h1, r1] = pts[q], [h2, r2] = pts[q + 1]; T[h * N + k] = r1 + (r2 - r1) * Math.min(1, Math.max(0, (h - h1) / (h2 - h1))); } }
    for (let t = 0; t < 2; t++) { const S = T.slice(); for (let h = 0; h < M; h++) for (let k = 0; k < N; k++) T[h * N + k] = (S[h * N + (k + N - 1) % N] + S[h * N + (k + 1) % N] + 2 * S[h * N + k]) / 4; }
    let most = 0; for (const g of shirt) if (!/^sleeve/.test(g.mat.name)) for (let i = 0; i < g.pos.length / 3; i++) {
      const p = g.pos.subarray(i * 3, i * 3 + 3), w = 1 - THREE.MathUtils.smoothstep(p[1], top - 0.13, top - 0.02); if (!w) continue; const u = turn(p[0], p[2]) - 0.5, e = u - Math.floor(u), k = (Math.floor(u) + N) % N, h = Math.min(M - 1.001, Math.max(0, (p[1] - low) / dy)), v0 = h | 0, f = h - v0, get = q => T[q * N + k] * (1 - e) + T[q * N + (k + 1) % N] * e;
      const r = Math.hypot(p[0], p[2] - mid), want = get(v0) * (1 - f) + get(v0 + 1) * f + 0.007, to = want + Math.max(-0.003, Math.min(0.003, (r - want) * 0.15)), s = 1 + (to / r - 1) * w; most = Math.max(most, Math.abs(r - r * s)); p[0] *= s; p[2] = mid + (p[2] - mid) * s;
    } console.log('   hangs straight: moved up to', Math.round(most * 1000), 'mm');
    const sum = new Map(), at_ = (g, i) => [0, 1, 2].map(c => Math.round(g.pos[i * 3 + c] * 5000)).join(), P = [0, 1, 2].map(() => new THREE.Vector3()); // and lights it by its new shape
    for (const g of shirt) for (let t = 0; t < g.idx.length; t += 3) { const q = [0, 1, 2].map(c => g.idx[t + c]); q.forEach((i, c) => P[c].fromArray(g.pos, i * 3)); const f = P[1].clone().sub(P[0]).cross(P[2].sub(P[0])); for (const i of q) { const k = at_(g, i); (sum.get(k) ?? sum.set(k, new THREE.Vector3()).get(k)).add(f); } }
    for (const g of shirt) if (!/^sleeve/.test(g.mat.name)) for (let i = 0; i < g.pos.length / 3; i++) { const w = 1 - THREE.MathUtils.smoothstep(g.pos[i * 3 + 1], top - 0.13, top - 0.02), f = sum.get(at_(g, i)); if (!w || !f?.lengthSq()) continue; const o = P[0].fromArray(g.nor, i * 3), q = f.clone().normalize(); if (q.x * g.pos[i * 3] + q.z * (g.pos[i * 3 + 2] - mid) < 0) q.negate(); o.lerp(q, w); if (o.lengthSq() > 0.01) o.normalize().toArray(g.nor, i * 3); }
  }
  const A = 72, H = 0.01, y0 = at.Hips.y - 0.2, rows = 40, far = new Float32Array(A * rows), mid = at.Hips.z, cell = (x, y, z) => [((Math.atan2(x, z - mid) / Math.PI / 2 + 1) % 1) * A, (y - y0) / H], near = new Map(), kn = (x, y, z) => [x, y, z].map(q => Math.round(q / 0.02)).join();
  for (const g of jeans) for (const i of new Set(g.idx)) { const [x, y, z] = g.pos.subarray(i * 3, i * 3 + 3), [a, h] = cell(x, y, z); if (h < 0 || h >= rows) continue; const k = (h | 0) * A + (a | 0); far[k] = Math.max(far[k], Math.hypot(x, z - mid)); const q = kn(x, y, z); if (!near.has(q)) near.set(q, []); near.get(q).push([g, i]); }
  let R_ = far; for (let t = 0; t < 2; t++) R_ = R_.map((_, k) => { let m = 0; for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) { const h = (k / A | 0) + b; if (h >= 0 && h < rows) m = Math.max(m, R_[h * A + (k % A + c + A) % A]); } return t ? m : m; }); // the furthest out thereabouts
  for (let t = 0; t < 3; t++) R_ = R_.map((r, k) => { let m = 0, n = 0; for (const c of [-1, 0, 1]) { const q = R_[(k / A | 0) * A + (k % A + c + A) % A]; if (q) { m += q; n++; } } return n ? Math.max(r * 0.985, m / n) : 0; });
  let moved = 0, most = 0; for (const g of shirt) if (!/^sleeve/.test(g.mat.name)) for (let i = 0; i < g.pos.length / 3; i++) {
    const p = g.pos.subarray(i * 3, i * 3 + 3), [a, h] = cell(...p); if (h < 0 || h >= rows - 1) continue; const get = (u, v_) => R_[Math.min(rows - 1, v_) * A + (u + A) % A], u = Math.floor(a - 0.5), e = a - 0.5 - u, v_ = Math.max(0, Math.floor(h - 0.5)), f = Math.max(0, h - 0.5 - v_), jr = (get(u, v_) * (1 - e) + get(u + 1, v_) * e) * (1 - f) + (get(u, v_ + 1) * (1 - e) + get(u + 1, v_ + 1) * e) * f;
    const r = Math.hypot(p[0], p[2] - mid), want = jr + 0.004; if (jr > 0.03 && r < want) { p[0] *= want / r; p[2] = mid + (p[2] - mid) * want / r; moved++; most = Math.max(most, want - r); }
    let best = null, bd = 1; for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) for (const d_ of [-1, 0, 1]) for (const [q, j] of near.get(kn(p[0] + b * 0.02, p[1] + c * 0.02, p[2] + d_ * 0.02)) ?? []) { const l = Math.hypot(q.pos[j * 3] - p[0], q.pos[j * 3 + 1] - p[1], q.pos[j * 3 + 2] - p[2]); if (l < bd) { bd = l; best = [q, j]; } }
    if (best) { const k = THREE.MathUtils.smoothstep(at.Hips.y + 0.1 - p[1], 0, 0.1), sum = new Map(); for (const [q, j, m] of [[g, i, 1 - k], [...best, k]]) for (let c = 0; c < 4; c++) sum.set(q.ji[j * 4 + c], (sum.get(q.ji[j * 4 + c]) || 0) + q.jw[j * 4 + c] * m); g.ji.fill(0, i * 4, i * 4 + 4); g.jw.fill(0, i * 4, i * 4 + 4); [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4).forEach(([j, m], c) => { g.ji[i * 4 + c] = j; g.jw[i * 4 + c] = m; }); }
  } console.log('   hem outside the jeans:', moved, 'points moved, up to', Math.round(most * 1000), 'mm');
}
/** The side seams come apart towards the hem when the cloth is baked: sews a strip into each gap, point by point down from the armpit. */
for (const side of [1, -1]) {
  const F = shirt.find(g => g.mat.name === WHO.fronts[side > 0 ? 0 : 1]), B = shirt.find(g => g.mat.name === 'back'), key = (g, i) => [0, 1, 2].map(c => Math.round(g.pos[i * 3 + c] * 5000)).join();
  const border = g => { const n = new Map(), id = new Map(), next = new Map(); for (let t = 0; t < g.idx.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = g.idx[t + a], q = g.idx[t + b], k = [key(g, p), key(g, q)]; id.set(k[0], p); id.set(k[1], q); const e = k.slice().sort().join('|'); n.set(e, (n.get(e) || 0) + 1); } for (const [e, c] of n) if (c === 1) { const [a, b] = e.split('|'); for (const [x, y] of [[a, b], [b, a]]) (next.get(x) ?? next.set(x, []).get(x)).push(y); } return { id, next }; };
  const f = border(F), b = border(B), Y = (g, i) => g.pos[i * 3 + 1], X = (g, i) => g.pos[i * 3] * side, start = [...f.next.keys()].filter(k => b.next.has(k) && X(F, f.id.get(k)) > 0.1 && Y(F, f.id.get(k)) < WHO.seam).sort((p, q) => Y(F, f.id.get(q)) - Y(F, f.id.get(p)))[0];
  const down = (g, m) => { const l = [start]; for (;;) { const at_ = l[l.length - 1], to = m.next.get(at_).filter(k => !l.includes(k)).sort((p, q) => Y(g, m.id.get(p)) - Y(g, m.id.get(q)))[0]; if (!to || l.length > 60) return l.map(k => m.id.get(k)); l.push(to); } };
  const a = down(F, f), c = down(B, b); const n = Math.min(c.length - 1, WHO.corner(a, i => X(F, i), i => Y(F, i))); // where the hem turns the corner
  const g = { mat: F.mat, move: {}, turn: {}, idx: [] }, rows = []; for (let q = 0; q <= n; q++) for (const w of [0, 0.25, 0.5, 0.75, 1]) rows.push([a[q], c[q], w]); let wide = 0;
  for (const k in WIDTH) g[k] = new Float32Array(rows.length * WIDTH[k]);
  rows.forEach(([i, k, w], o) => {
    for (const q of ['pos', 'nor', 'col', 'uv']) for (let e = 0; e < WIDTH[q]; e++) g[q][o * WIDTH[q] + e] = q === 'uv' ? F.uv[i * 2 + e] + (e ? 0 : w * 0.05) : F[q][i * WIDTH[q] + e] * (1 - w) + B[q][k * WIDTH[q] + e] * w;
    const gap = Math.hypot(...[0, 1, 2].map(e => F.pos[i * 3 + e] - B.pos[k * 3 + e])), flat = Math.hypot(...g.nor.subarray(o * 3, o * 3 + 3)) < 0.05; if (flat) for (let e = 0; e < 3; e++) g.nor[o * 3 + e] = e ? 0 : side; const l = Math.hypot(...g.nor.subarray(o * 3, o * 3 + 3)); wide = Math.max(wide, gap); for (let e = 0; e < 3; e++) { g.nor[o * 3 + e] /= l; g.pos[o * 3 + e] += g.nor[o * 3 + e] * gap * 0.4 * w * (1 - w); }
    const sum = new Map(); for (const [G_, v_, m] of [[F, i, 1 - w], [B, k, w]]) for (let e = 0; e < 4; e++) sum.set(G_.ji[v_ * 4 + e], (sum.get(G_.ji[v_ * 4 + e]) || 0) + G_.jw[v_ * 4 + e] * m); [...sum].sort((p, q) => q[1] - p[1]).slice(0, 4).forEach(([j, m], e) => { g.ji[o * 4 + e] = j; g.jw[o * 4 + e] = m; });
  });
  for (let q = 0; q < n; q++) for (let w = 0; w < 4; w++) { const o = q * 5 + w; for (const t of [[o, o + 5, o + 6], [o, o + 6, o + 1]]) { const [p, u, v_] = t.map(i => new THREE.Vector3().fromArray(g.pos, i * 3)), N = u.sub(p).cross(v_.sub(p)); g.idx.push(...(N.dot(new THREE.Vector3().fromArray(g.nor, t[0] * 3)) < 0 ? [t[0], t[2], t[1]] : t)); } } g.idx = Uint32Array.from(g.idx); shirt.push(g); console.log('   side seam', n, 'points, up to', Math.round(wide * 1000), 'mm');
}
const teeth = join_(part('Teeth', { jaw: MOVES.jaw, ...(MOVES.scared && { scared: MOVES.scared }) })); teeth.uv.fill(0);
const parts = {
  skin: simplify(plain(body), 15000, 0.35, true), eyes: simplify(join_([...part('Right eye', lids), ...part('Left eye', lids)].map(plain)), 1500), hair: compact(part('Baked hair cards')[0]),
  lashes: join_([some(part('Individual brow hairs', { ...lids, browIn: MOVES.browIn })[0], 2), some(part('Articulated lashes', { ...lids, browIn: MOVES.browIn })[0], 2)]), teeth: simplify(teeth, 2500, 0.2, true),
  jeans: simplify(join_(jeans.map(g => g.mat.name === 'waistband' ? whole(g) : g)), 8000, 0.1), shoes: simplify(join_(part(WHO.shoes).map(g => { g.uv.fill(0); return g; })), 8000, 0.1),
  ...(WHO.stripes ? { strip: simplify(join_(shirt), 12000, 0.15) } : { shirt: simplify(join_(shirt.filter(g => !strip.includes(g))), 10000, 0.15), strip: compact(strip[0]) }),
};
for (let i = 0, g = parts.jeans; i < g.uv.length; i += 2) { const k = i / 2 * 3; g.uv[i] = Math.atan2(g.pos[k] - Math.sign(g.pos[k]) * 0.09, g.pos[k + 2]) / Math.PI * 0.5; g.uv[i + 1] = g.pos[k + 1]; }
if (WHO.stripes) { const u = parts.strip.uv; for (let i = 0; i < u.length; i += 2) { u[i] = 0.5; u[i + 1] /= WHO.stripes[2]; } } // as they were printed on the cloth
else { const t = strip[0].mat.pbrMetallicRoughness.baseColorTexture.extensions.KHR_texture_transform, [a, b] = t.scale, [x, y] = t.offset ?? [0, 0], u = parts.strip.uv; for (let i = 0; i < u.length; i += 2) { u[i] = u[i] * a + x; u[i + 1] = u[i + 1] * b + y; } }

// The skin under the hair is tinted, so that nothing between the strands looks bald. The game turns the tint into the colour of the hair.
{ const g = parts.skin, C = 0.009, cell = new Map(), key = (x, y, z) => [x, y, z].map(q => Math.floor(q / C)).join(), h = parts.hair.pos; for (let i = 0; i < h.length; i += 3) { const k = key(h[i], h[i + 1], h[i + 2]); cell.set(k, (cell.get(k) || 0) + 1); }
  for (let i = 0; i < g.pos.length; i += 3) { const [x, y, z] = g.pos.subarray(i, i + 3); if (y < at.Head.y + (z > at.Head.z + 0.05 ? 0.085 : 0.02)) continue; let n = 0; const hairs = up => { let n = 0; for (const a of [-C, 0, C]) for (const b of [-C, 0, C]) for (const c of [-C, 0, C]) n += cell.get(key(x + a, y + b + up, z + c)) || 0; return n; }; n = hairs(0); if (WHO.stripes) n = Math.min(n, hairs(-0.016)); /* not below the ends of a fringe */ const k = THREE.MathUtils.smoothstep(n, 2, 14) * 0.85; [0.75, 0.6, 0.45].forEach((q, c) => { g.col[i + c] = 1 + (q - 1) * k; }); } }

// ---- Write, in small numbers
const G = { asset: { version: '2.0', generator: 'cesis-castle tools/humanoit.mjs', copyright: J.asset.copyright }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: WHO.name, children: [], extras: { size: 1, girth: 1, head: WHO.head } }], meshes: [], skins: [], accessors: [], bufferViews: [], materials: [], textures: [], images: [], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }] };
let size = 0; const chunks = [], view = (data, extra = {}) => { const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = -b.length & 3; G.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...extra }); chunks.push(b, Buffer.alloc(pad)); size += b.length + pad; return G.bufferViews.length - 1; };
const acc = (data, type, componentType, count, extra = {}, vx) => { G.accessors.push({ bufferView: view(data, vx), componentType, count, type, ...extra }); return G.accessors.length - 1; }, tmp = mkdtempSync(join(tmpdir(), 'person-'));
const image = (tex, scale, ext) => { const im = J.images[J.textures[tex.index].source], w = J.bufferViews[im.bufferView], a = join(tmp, 'in.png'), o = join(tmp, 'out.' + ext), png = bin.subarray(w.byteOffset || 0, (w.byteOffset || 0) + w.byteLength); writeFileSync(a, png.subarray(0, png.lastIndexOf('IEND') + 8)); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', a, '-frames:v', '1', '-vf', `scale=${scale}:-1:flags=area`, ...(ext === 'jpg' ? ['-q:v', '3', '-pix_fmt', 'yuvj444p'] : []), o]); const b = readFileSync(o); G.images.push({ mimeType: ext === 'jpg' ? 'image/jpeg' : 'image/png', bufferView: view(new Uint8Array(b)) }); G.textures.push({ source: G.images.length - 1, sampler: 0 }); console.log('  picture', png.readUInt32BE(16), 'x', png.readUInt32BE(20), '->', scale, (b.length >> 10) + ' KB'); return { index: G.textures.length - 1 }; };
const striped = () => { const o = join(tmp, 'stripes.png'); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=0x${WHO.stripes[0]}:s=8x64`, '-frames:v', '1', '-vf', `format=rgb24,drawbox=0:32:8:32:0x${WHO.stripes[1]}:fill`, o]); G.images.push({ mimeType: 'image/png', bufferView: view(new Uint8Array(readFileSync(o))) }); G.textures.push({ source: G.images.length - 1, sampler: 0 }); return { index: G.textures.length - 1 }; };
const find = n => J.materials.find(m => m.name === n), base = m => m.pbrMetallicRoughness.baseColorTexture, look = (o = {}, more = {}) => ({ pbrMetallicRoughness: { metallicFactor: 0, ...o }, ...more }), mats = {
  skin: look({ baseColorTexture: image(base(find('Character surface')), 2048, 'jpg') }, { normalTexture: image(find('Character surface').normalTexture, 1024, 'jpg') }), eyes: look({ baseColorTexture: image(base(find('Cornea and iris')), 256, 'jpg') }),
  hair: look({ baseColorTexture: image(base(find('Fitted cards')), 512, 'png') }, { alphaMode: 'MASK', alphaCutoff: 0.24, doubleSided: true }), strip: look({ baseColorTexture: WHO.stripes ? striped() : image(base(strip[0].mat), 164, 'png') }, { doubleSided: true }),
}; rmSync(tmp, { recursive: true });
const idOf = new Map(), addBone = (i, top) => { const n = J.nodes[i], k = G.nodes.length, o = { name: n.name.replace(/^mixamorig:?/, '') }, p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); (top ? world[i] : local(n)).decompose(p, q, s); if (Math.abs(s.x - 1) + Math.abs(s.y - 1) + Math.abs(s.z - 1) > 1e-3) throw Error('a scaled bone: ' + o.name); o.translation = p.toArray(); o.rotation = q.toArray(); G.nodes.push(o); idOf.set(i, k); const c = (n.children || []).filter(x => joints.includes(x)).map(x => addBone(x)); if (c.length) o.children = c; return k; };
G.nodes[0].children.push(addBone(joints[0], true)); const R = 2, scale = M4().makeScale(R, R, R), ib = new Float32Array(joints.length * 16); joints.forEach((q, i) => world[q].clone().invert().multiply(scale).toArray(ib, i * 16)); G.skins.push({ joints: joints.map(i => idOf.get(i)), inverseBindMatrices: acc(ib, 'MAT4', 5126, joints.length) });
const v4 = { byteStride: 4 }, small = (a, n, k) => { const r = new Int16Array(n * 4), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const q = r[i * 4 + c] = Math.round(a[i * 3 + c] * k); lo[c] = Math.min(lo[c], q); hi[c] = Math.max(hi[c], q); } return acc(r, 'VEC3', 5122, n, { normalized: true, min: lo, max: hi }, { byteStride: 8 }); }, dirs = (a, n) => { const r = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) r[i * 4 + c] = Math.round(Math.max(-1, Math.min(1, a[i * 3 + c])) * 127); return acc(r, 'VEC3', 5120, n, { normalized: true }, v4); };
for (const [name, g] of Object.entries(parts)) {
  const n = g.pos.length / 3, ji = new Uint8Array(n * 4), jw = new Uint8Array(n * 4), col = new Uint8Array(n * 4).fill(255);
  for (let i = 0; i < n; i++) { let s = 0, top = 0; const w = [0, 1, 2, 3].map(c => g.jw[i * 4 + c]), t = w.reduce((a, b) => a + b) || 1; w.forEach((x, c) => { s += jw[i * 4 + c] = Math.round(x / t * 255); if (w[c] > w[top]) top = c; ji[i * 4 + c] = jw[i * 4 + c] ? g.ji[i * 4 + c] : 0; }); jw[i * 4 + top] += 255 - s; for (let c = 0; c < 3; c++) col[i * 4 + c] = Math.round(Math.max(0, Math.min(1, g.col[i * 3 + c])) * 255); }
  const A = { POSITION: small(g.pos, n, 32767 / R), NORMAL: dirs(g.nor, n), TEXCOORD_0: acc(g.uv, 'VEC2', 5126, n), JOINTS_0: acc(ji, 'VEC4', 5121, n), WEIGHTS_0: acc(jw, 'VEC4', 5121, n, { normalized: true }) }; if (/^(skin|hair|lashes|teeth|shoes|shirt)$/.test(name)) A.COLOR_0 = acc(col, 'VEC4', 5121, n, { normalized: true });
  const names = Object.keys(g.move), targets = names.map(m => ({ POSITION: small(g.move[m], n, 32767 / R), ...(name === 'skin' && { NORMAL: dirs(g.turn[m], n) }) })), I = Uint16Array.from(g.idx); if (n > 65535) throw Error('too many points in ' + name); if (g.pos.some(q => !Number.isFinite(q))) throw Error('a point is nowhere in ' + name);
  G.materials.push({ name, ...(mats[name] ?? look({}, { doubleSided: true })) }); G.meshes.push({ name, primitives: [{ attributes: A, indices: acc(I, 'SCALAR', 5123, I.length), material: G.materials.length - 1, ...(names.length && { targets }) }], ...(names.length && { extras: { targetNames: names }, weights: names.map(() => 0) }) }); G.nodes[0].children.push(G.nodes.length); G.nodes.push({ name, mesh: G.meshes.length - 1, skin: 0 }); console.log(name.padEnd(7), I.length / 3, 'triangles', n, 'points', names.join(' '));
}
G.buffers = [{ byteLength: size }]; let js = Buffer.from(JSON.stringify(G)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]); const head = Buffer.alloc(20), bh = Buffer.alloc(8); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + size, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); bh.writeUInt32LE(size, 0); bh.write('BIN\0', 4);
writeFileSync(out, Buffer.concat([head, js, bh, ...chunks])); console.log(((28 + js.length + size) / 1e6).toFixed(2), 'MB');
