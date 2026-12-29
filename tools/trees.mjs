// Grows the trees once with ez-tree (MIT) and saves small meshes at three levels of detail.
//   node tools/trees.mjs     writes public/art/trees.bin and src/trees.json
import { writeFileSync } from 'node:fs';
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(_) {} }) };
const { Tree } = await import('@dgreenheck/ez-tree');
const KINDS = [ // name, preset, seed, height in metres, leaf picture, changes
  ['oakA', 'Oak Large', 23399, 21, 'oak', { count: 24, size: 5.6 }], ['oakB', 'Oak Large', 4711, 19, 'oak', { count: 24, size: 5.8 }],
  ['limeA', 'Ash Large', 1201, 24, 'aspen', { count: 24, size: 5.4 }], ['limeB', 'Ash Large', 29919, 22, 'aspen', { count: 24, size: 5.4 }],
  ['ash', 'Ash Medium', 36330, 17, 'ash', { count: 26 }], ['spruce', 'Pine Large', 9001, 22, 'pine', {}],
  ['bushA', 'Bush 1', 17, 2.3, 'ash', {}], ['bushB', 'Bush 2', 5, 1.8, 'aspen', {}],
];
const chunks = [], kinds = {}; let at = 0;
const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = at; chunks.push(b); at += b.length; if (at % 4) { const p = 4 - at % 4; chunks.push(Buffer.alloc(p)); at += p; } return o; };
for (const [name, preset, seed, height, leaf, more] of KINDS) {
  const t = new Tree(); t.loadPreset(preset); t.options.seed = seed; Object.assign(t.options.leaves, more); if (!name.startsWith('bush')) { t.options.branch.radius[0] *= leaf === 'pine' ? 0.8 : 0.55; if (leaf !== 'pine') { t.options.branch.radius[1] *= 1.3; t.options.branch.segments[0] = 10; } }
  const parts = []; const orig = t.generateBranch.bind(t); t.generateBranch = b => { const v0 = t.branches.verts.length / 3, i0 = t.branches.indices.length; orig(b); parts.push({ level: b.level, v0, v1: t.branches.verts.length / 3, i0, i1: t.branches.indices.length }); };
  t.generate(); const B = t.branches, L = t.leaves; let top = 0; for (let i = 1; i < L.verts.length; i += 3) top = Math.max(top, L.verts[i]); const k = height / top, Q = 32000 / 40; // metres -> int16
  const lods = [], quads = L.verts.length / 12, order = Array.from({ length: quads }, (_, i) => i).sort((a, b) => ((a * 7919) % 104729) - ((b * 7919) % 104729));
  const small = name.startsWith('bush'), levels = [[9, 1, 1], [leaf === 'pine' ? 0 : 1, 0.36, 1.55], [0, 0.085, 3.0]];
  for (const [deep, keep, grow] of levels) {
    const pos = [], nor = [], uv = [], idx = [];
    for (const p of parts) { if (p.level > deep) continue; const o = pos.length / 3 - p.v0; for (let v = p.v0; v < p.v1; v++) { for (let c = 0; c < 3; c++) { pos.push(Math.round(B.verts[v * 3 + c] * k * Q)); nor.push(Math.round(B.normals[v * 3 + c] * 127)); } nor.push(0); uv.push(Math.round((B.uvs[v * 2]) * 1000), Math.round(B.verts[v * 3 + 1] * k * 100)); } for (let i = p.i0; i < p.i1; i++) idx.push(B.indices[i] + o); }
    const lv = [], n = Math.ceil(quads * keep); for (let q = 0; q < n; q++) { const s = order[q] * 12, c = [0, 1, 2].map(a => (L.verts[s + a] + L.verts[s + 3 + a] + L.verts[s + 6 + a] + L.verts[s + 9 + a]) / 4); for (let v = 0; v < 4; v++) for (let a = 0; a < 3; a++) lv.push(Math.round((c[a] + (L.verts[s + v * 3 + a] - c[a]) * grow) * k * Q)); }
    if (pos.length / 3 > 65535) throw new Error('too big'); lods.push({ wood: { n: pos.length / 3, pos: put(new Int16Array(pos)), nor: put(new Int8Array(nor)), uv: put(new Int16Array(uv)), idx: put(new Uint16Array(idx)), tris: idx.length / 3 }, leaves: { n, pos: put(new Int16Array(lv)) } });
  }
  kinds[name] = { leaf, height, small, lods }; console.log(name, lods.map(l => `${l.wood.tris}+${l.leaves.n * 2}`).join('  '));
}
writeFileSync('public/art/trees.bin', Buffer.concat(chunks)); writeFileSync('src/trees.json', JSON.stringify({ unit: 40 / 32000, kinds })); console.log((at / 1e6).toFixed(2), 'MB');
