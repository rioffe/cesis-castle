"""Gives the library's carved table a clean top: thinned out, the flat marquetry broke into shards, so it is copied off the full model, seen from above, onto a disc with a piece of the picture to itself.
   python3 tools/table.py <raw table .glb> <table.glb>     then: node tools/models.mjs <folder> table"""
import io, json, struct, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; N = 2560; TOP = .6; Q = N - int(N * TOP); rng = np.random.default_rng(3)
b = open(sys.argv[1], 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + l]); B = b[28 + l:]; p = J['meshes'][0]['primitives'][0]; view = lambda i: (lambda v: B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])(J['bufferViews'][i])
def read(i): a = J['accessors'][i]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(view(a['bufferView']), {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']], a['count'] * k, a.get('byteOffset', 0)).reshape(-1, k)
P, V, T, I = read(p['attributes']['POSITION']), read(p['attributes']['NORMAL']), read(p['attributes']['TEXCOORD_0']), read(p['indices']).reshape(-1, 3).astype(np.uint32); mat = J['materials'][0]; which = lambda t: J['textures'][t['index']]['source']; R = mat['pbrMetallicRoughness']; ids = dict(c=which(R['baseColorTexture']), n=which(mat['normalTexture']), m=which(R['metallicRoughnessTexture']))
full = {k: Image.open(io.BytesIO(view(J['images'][i]['bufferView']))).convert('RGB') for k, i in ids.items()}
# The top: all that lies flat, inside the carved rim
r = np.hypot(P[:, 0], P[:, 2]); flat = (V[:, 1] > .8) & (P[:, 1] > P[:, 1].max() - .03); s = np.arange(0, .95, .01); high = np.array([np.median(P[flat & (np.abs(r - a) < .012), 1]) for a in s]); level = high[20]; EDGE = s[np.abs(high - level) < .004].max() - .01; up = (P[:, 1] > level - .006) & (r < EDGE); f = up[I].all(1); step = s[(high > level + .001) & (s < EDGE)]; step = step.min() if len(step) else EDGE; print('top out to', EDGE.round(3), 'step at', step.round(3), 'cut out', int(f.sum()), 'triangles')
F = I[f & (V[I][:, :, 1].mean(1) > .5)]; half = EDGE + .01
def above(im):
    """What the picture shows there, seen from straight above."""
    a = np.asarray(im).astype(np.float32) / 255; h, w = a.shape[:2]; total, count = np.zeros((Q * Q, 3)), np.zeros(Q * Q)
    for _ in range(14):
        q = rng.random((len(F), 2)); q = np.where(q.sum(1, keepdims=True) > 1, 1 - q, q); w3 = np.column_stack([1 - q.sum(1), q]); xyz = (P[F] * w3[..., None]).sum(1); uv = (T[F] * w3[..., None]).sum(1); col = a[(uv[:, 1] % 1 * h).astype(int).clip(0, h - 1), (uv[:, 0] % 1 * w).astype(int).clip(0, w - 1)]; at = ((xyz[:, 2] + half) / 2 / half * Q).astype(int).clip(0, Q - 1) * Q + ((xyz[:, 0] + half) / 2 / half * Q).astype(int).clip(0, Q - 1); count += np.bincount(at, minlength=Q * Q)
        for i in range(3): total[:, i] += np.bincount(at, col[:, i], Q * Q)
    o = np.where(count[:, None] > 0, total / np.maximum(count, 1)[:, None], np.nan).reshape(Q, Q, 3); print('seen', (count > 0).mean().round(3))
    for _ in range(40):
        g = np.isnan(o[..., 0])
        if not g.any(): break
        z = np.stack([np.roll(o, d, x) for d, x in ((1, 0), (-1, 0), (1, 1), (-1, 1))]); k = (~np.isnan(z[..., :1])).sum(0); o = np.where(g[..., None] & (k > 0), np.nansum(z, 0) / np.maximum(k, 1), o)
    return np.nan_to_num(o, nan=.2)
c, m = above(full['c']), above(full['m']); walnut = lambda c: (c + ((c @ np.array([.3, .59, .11]))[..., None] - c) * .22) * .74 * np.array([1.0, .97, .92]); c = walnut(c); m[..., 1] = np.clip(m[..., 1], .34, .6); m[..., 2] = 0; row = N - Q; sheets = {}
for k, foot in (('c', c), ('m', m), ('n', np.full((Q, Q, 3), (.5, .5, 1.)))): a = np.empty((N, N, 3), np.float32); a[:row] = np.asarray(full[k].resize((N, row), Image.LANCZOS)).astype(np.float32) / 255; pale = np.clip((a[:row].mean(2) - .24) / .10, 0, 1)[..., None] if k == 'c' else 0; a[:row] += (walnut(a[:row]) - a[:row]) * pale; a[row:] = a[:Q]; a[row:, :Q] = foot; sheets[k] = a
RINGS = np.unique(np.concatenate([[.12, .3, .5, .66], [step - .004, step + .004, EDGE + .003]]).clip(0, EDGE + .003)); SEG = 96; pos, nor, tex, tri = [], [], [], []
def point(a, t): x, z = a * np.sin(t), a * np.cos(t); pos.append((x, np.interp(a, s, high) + .0006, z)); nor.append((0, 1, 0)); tex.append(((x + half) / 2 / half * Q / N, (row + (z + half) / 2 / half * Q) / N))
point(0, 0)
for a in RINGS:
    for i in range(SEG): point(a, i / SEG * 2 * np.pi)
for i in range(SEG): tri.append((0, 1 + i, 1 + (i + 1) % SEG))
for j in range(len(RINGS) - 1):
    for i in range(SEG): q, w, e, d = (1 + j * SEG + i, 1 + j * SEG + (i + 1) % SEG, 1 + (j + 1) * SEG + i, 1 + (j + 1) * SEG + (i + 1) % SEG); tri += [(q, e, w), (w, e, d)]
T = T.copy(); T[:, 1] = T[:, 1] % 1 * TOP * .9995; I = np.vstack([I[~f], np.array(tri, np.uint32) + len(P)]); P, V, T = (np.vstack([a, d]).astype(np.float32) for a, d in ((P, pos), (V, nor), (T, tex))); used, idx = np.unique(I, return_inverse=True)
def png(a): o = io.BytesIO(); Image.fromarray((a.clip(0, 1) * 255).round().astype('uint8')).save(o, 'PNG', compress_level=1); return o.getvalue()
parts = [P[used], V[used], T[used], idx.astype('<u4').reshape(-1)]; data = bytearray(); views = []
for q in [a.tobytes() for a in parts] + [png(sheets[k]) for k in 'cnm']: data += b'\0' * (-len(data) % 4); views.append(dict(buffer=0, byteOffset=len(data), byteLength=len(q))); data += q
data += b'\0' * (-len(data) % 4); acc = [dict(bufferView=i, componentType=5125 if i == 3 else 5126, count=len(a), type=['VEC3', 'VEC3', 'VEC2', 'SCALAR'][i]) for i, a in enumerate(parts)]; acc[0].update(min=parts[0].min(0).tolist(), max=parts[0].max(0).tolist())
j = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)], meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2), indices=3, material=0)])], materials=[dict(normalTexture=dict(index=1), pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=2)))], textures=[dict(source=i) for i in range(3)], images=[dict(bufferView=4 + i, mimeType='image/png') for i in range(3)], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(data))])
j = json.dumps(j).encode(); j += b' ' * (-len(j) % 4); open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(data)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(data), b'BIN\0') + bytes(data))
