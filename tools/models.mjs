// Packs the museum's big models (elk, samovar, knights, green lamp, pen holder, quill): each has a million triangles or more, and becomes one the game can carry. Their pictures go side by side on three sheets.
//   blender --background --disable-autoexec elk.blend --python-expr "import bpy; bpy.ops.export_scene.gltf(filepath='elk.glb')"     and so on for each name below
//   python3 tools/quill.py quill-bare.glb quill.glb     (the quill came without colours)
//   node tools/models.mjs <folder with the .glb files>     writes public/art/museum/models.bin and models-c, -n and -m.webp
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { MeshoptSimplifier as S } from 'meshoptimizer'; await S.ready;
// The folk dress, all pattern, has three sheets to itself, and so has the count's desk with its loose drawer: node tools/models.mjs <folder> dress   (or desk, after tools/desk.py, or table, the carved one in the library, after tools/table.py, or shelf, its bookcase, after tools/shelf.py)
const SET = process.argv[3] ?? 'models', ALONE = SET !== 'models', NAMES = SET === 'dress' ? { dress: 46000 } : SET === 'shelf' ? { shelf: 80000 } : SET === 'table' ? { table: 46000 } : SET === 'desk' ? { desk: 46000, drawer: 6000 } : { elk: 28000, samovar: 18000, crusader: 26000, sentinel: 22000, eldor: 26000, warrior: 26000, lamp: 15000, penholder: 14000, quill: 9000 }, LOOSE = ['sentinel', 'lamp', 'quill', 'desk', 'drawer', 'table', 'shelf'], COLS = ALONE ? 1 : 3, ROWS = ALONE ? 1 : 3, PX = SET === 'shelf' ? 3072 : SET === 'desk' || SET === 'table' ? 2560 : ALONE ? 2048 : 1024, out = [], tmp = mkdtempSync(join(tmpdir(), 'models-')); let cell = 0, total = 0;
try {
  for (const [name, tris] of Object.entries(NAMES)) {
    const b = readFileSync(join(process.argv[2], name + '.glb')), l = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + l)), bin = b.subarray(28 + l), p = J.meshes[0].primitives[0], view = i => { const v = J.bufferViews[i]; return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength); };
    const read = i => { const a = J.accessors[i], n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], K = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType], v = J.bufferViews[a.bufferView]; if (v.byteStride && v.byteStride !== n * K.BYTES_PER_ELEMENT) throw Error('interleaved'); return new K(Uint8Array.prototype.slice.call(view(a.bufferView), a.byteOffset ?? 0, (a.byteOffset ?? 0) + a.count * n * K.BYTES_PER_ELEMENT).buffer); };
    const P = read(p.attributes.POSITION), N = read(p.attributes.NORMAL), T = read(p.attributes.TEXCOORD_0), I = Uint32Array.from(read(p.indices)), n = P.length / 3, A = new Float32Array(n * 5); for (let i = 0; i < n; i++) A.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], T[i * 2], T[i * 2 + 1]], i * 5);
    // One made of loose flakes, each with its own scrap of the picture, cannot be thinned out without letting the edges of the flakes move too
    const [t, err] = S.simplifyWithAttributes(I, P, 3, A, 5, SET === 'desk' || SET === 'table' || SET === 'shelf' ? [0.6, 0.6, 0.6, 3, 3] : [0.1, 0.1, 0.1, 0.5, 0.5], null, tris * 3, 1, LOOSE.includes(name) ? ['Permissive'] : []), to = new Map(), pos = [], nor = [], uv = [], idx = [], cx = cell % COLS, cy = Math.floor(cell / COLS) % ROWS, at = x => Math.min(0.999, Math.max(0.001, x)); cell++;
    for (const a of t) { if (!to.has(a)) { to.set(a, pos.length / 3); pos.push(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]); nor.push(N[a * 3], N[a * 3 + 1], N[a * 3 + 2], 0); uv.push((cx + at(T[a * 2])) / COLS, (cy + at(T[a * 2 + 1])) / ROWS); } idx.push(to.get(a)); }
    const lo = [9, 9, 9], hi = [-9, -9, -9]; pos.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); }); const size = hi.map((x, i) => x - lo[i]), m = pos.length / 3; if (!m || idx.length > tris * 4.5 || m > 65535) throw Error(name + ' does not come out right: ' + idx.length / 3); total += idx.length / 3;
    for (const a of [new Uint32Array([m, idx.length]), new Float32Array([...lo, ...size]), Uint16Array.from(pos, (x, i) => Math.round((x - lo[i % 3]) / size[i % 3] * 65535)), Uint16Array.from(uv, x => Math.round(x * 65535)), Int8Array.from(nor, x => Math.round(x * 127)), Uint16Array.from(idx)]) { const q = Buffer.from(a.buffer); out.push(q); if (q.length % 4) out.push(Buffer.alloc(4 - q.length % 4)); }
    const M = J.materials[p.material], R = M.pbrMetallicRoughness; for (const [k, x] of [['c', R.baseColorTexture], ['n', M.normalTexture], ['m', R.metallicRoughnessTexture]]) writeFileSync(join(tmp, `${name}-${k}`), view(J.images[J.textures[x.index].source].bufferView));
    console.log(name.padEnd(9), I.length / 3, '->', idx.length / 3, 'triangles,', m, 'points, off by', err.toFixed(4), 'size', size.map(x => x.toFixed(2)).join(' '));
  }
  execFileSync('python3', ['-I', '-c', `import sys,os
from PIL import Image
d,*names=sys.argv[1:]
for k,q in (('c',84),('n',86),('m',78)):
    s=Image.new('RGB',(${COLS * PX},${ROWS * PX}))
    for i,n in enumerate(names): s.paste(Image.open(f'{d}/{n}-{k}').convert('RGB').resize((${PX},${PX}),Image.LANCZOS),(i%${COLS}*${PX},i//${COLS}*${PX}))
    f=f'public/art/museum/${SET}-{k}.webp'; s.save(f,quality=q,method=6); print(f,os.path.getsize(f)//1024,'KB')`, tmp, ...Object.keys(NAMES).slice(0, ALONE ? 1 : 99)], { stdio: 'inherit' });
} finally { rmSync(tmp, { recursive: true }); }
const all = Buffer.concat(out); writeFileSync(`public/art/museum/${SET}.bin`, all); console.log(total, 'triangles', (all.length / 1024) | 0, 'KB');
