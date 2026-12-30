"""The quill came as a bare shape. This stands it on its nib and gives it a skin: goose white, horn at the shaft, ink on the nib, and the fine barbs as relief.
   python3 tools/quill.py <bare quill .glb> <quill.glb>     then tools/models.mjs packs it with the others"""
import io, json, struct, sys
import numpy as np
from PIL import Image
b = open(sys.argv[1], 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + l]); B = b[28 + l:]; prim = J['meshes'][0]['primitives'][0]
def read(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC3': 3}[a['type']]; return np.frombuffer(B, {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']], a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
P, N, I = read(prim['attributes']['POSITION']), read(prim['attributes']['NORMAL']), read(prim['indices']).ravel()
up = np.array([-.798, .6027, 0]); up /= np.linalg.norm(up); side = np.array([up[1], -up[0], 0]); R = np.stack([side, up, [0, 0, 1]]) # nib down, still facing +z
P, N = P @ R.T, N @ R.T; low = P[:, 1] < P[:, 1].min() + .04; P = P - [P[low, 0].mean(), P[:, 1].min(), P[low, 2].mean()]; P, N = P.astype('<f4'), N.astype('<f4')
S = 1024; lo, hi = P.min(0), P.max(0); u, v = (P[:, 0] - lo[0]) / (hi[0] - lo[0]) * .98 + .01, .99 - P[:, 1] / hi[1] * .98; T = np.stack([u, v], 1).astype('<f4')
t = I.reshape(-1, 3); z = np.full((S, S), np.nan); q = [(u, v, P[:, 2])] + [tuple((w[0] * a[t[:, 0]] + w[1] * a[t[:, 1]] + w[2] * a[t[:, 2]]) for a in (u, v, P[:, 2])) for w in ((.34, .33, .33), (.5, .5, 0), (0, .5, .5), (.5, 0, .5))]
x, y, h = [np.concatenate(c) for c in zip(*q)]; o = np.argsort(h); z[(y[o] * S).astype(int).clip(0, S - 1), (x[o] * S).astype(int).clip(0, S - 1)] = h[o]
for _ in range(24): # spread into the gaps
    g = np.isnan(z)
    if not g.any(): break
    s = np.stack([np.roll(z, d, a) for d, a in ((1, 0), (-1, 0), (1, 1), (-1, 1))]); n = (~np.isnan(s)).sum(0); f = np.nansum(s, 0) / np.maximum(n, 1); z = np.where(g & (n > 0), f, z)
z = np.nan_to_num(z, nan=float(np.nanmean(z))); soft = lambda a, r: sum(np.roll(a, d, 0) for d in range(-r, r + 1)) / (2 * r + 1); soft2 = lambda a, r: soft(soft(a, r).T, r).T; fine = np.clip(z - soft2(soft2(z, 7), 7), -.03, .03)
px, py = (hi[0] - lo[0]) / S, hi[1] / S; gx, gy = (np.roll(fine, -1, 1) - np.roll(fine, 1, 1)) / (2 * px) * .8, (np.roll(fine, -1, 0) - np.roll(fine, 1, 0)) / (2 * py) * .8; k = np.sqrt(1 + gx ** 2 + gy ** 2); normal = np.dstack([-gx / k, gy / k, 1 / k]) * .5 + .5
yy = 1 - np.mgrid[0:S, 0:S][0] / S; xx = np.abs(np.mgrid[0:S, 0:S][1] / S * (hi[0] - lo[0]) + lo[0]); mix = lambda a, c, m: a * (1 - m[..., None]) + np.array(c) * m[..., None]; ease = lambda a, c, w: (lambda s: s * s * (3 - 2 * s))(np.clip((w - a) / (c - a), 0, 1))
col = np.ones((S, S, 3)) * [.92, .89, .82]; col = mix(col, [.55, .47, .38], ease(.72, 1.0, yy) * .75); col = mix(col, [.80, .68, .46], 1 - ease(.08, .17, yy)); col = mix(col, [.07, .06, .08], 1 - ease(.012, .035, yy)); col = col * (1 + np.clip(fine / .03, -1, .35) * .38)[..., None]
def png(a): f = io.BytesIO(); Image.fromarray((a.clip(0, 1) * 255).astype('uint8')).save(f, 'PNG'); return f.getvalue()
blobs = [P.tobytes(), N.tobytes(), T.tobytes(), I.astype('<u4').tobytes(), png(normal), png(col), png(np.ones((S, S, 3)) * [1, .62, 0])]; views, data = [], b''
for c in blobs: data += b'\0' * (-len(data) % 4); views.append(dict(buffer=0, byteOffset=len(data), byteLength=len(c))); data += c
data += b'\0' * (-len(data) % 4); n = len(P); G = dict(asset=dict(version='2.0'), buffers=[dict(byteLength=len(data))], bufferViews=views, accessors=[dict(bufferView=0, componentType=5126, count=n, type='VEC3', min=P.min(0).tolist(), max=P.max(0).tolist()), dict(bufferView=1, componentType=5126, count=n, type='VEC3'), dict(bufferView=2, componentType=5126, count=n, type='VEC2'), dict(bufferView=3, componentType=5125, count=len(I), type='SCALAR')], images=[dict(bufferView=i, mimeType='image/png') for i in (4, 5, 6)], textures=[dict(source=i) for i in range(3)], materials=[dict(doubleSided=True, normalTexture=dict(index=0), pbrMetallicRoughness=dict(baseColorTexture=dict(index=1), metallicRoughnessTexture=dict(index=2)))], meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2), indices=3, material=0)])], nodes=[dict(mesh=0)], scenes=[dict(nodes=[0])], scene=0)
j = json.dumps(G).encode(); j += b' ' * (-len(j) % 4); open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(data)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(data), b'BIN\0') + data); print('quill', n, 'points,', (hi - lo).round(2))
