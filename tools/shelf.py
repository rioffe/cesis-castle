"""Bends the library's bookcase, three straight bays set at a gentle angle, to the round wall of the tower.
   python3 tools/shelf.py <raw bookcase .glb> <folder>     writes shelf.glb there; then: node tools/models.mjs <folder> shelf
It comes out in metres: the middle of the room at the origin, the floor at y = 0, the back of the middle bay towards -z."""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageEnhance
Image.MAX_IMAGE_PIXELS = None; N = 3072
R, HIGH, WIDE, DEEP = 2.985, 2.5, 1.95, .47 # the wall, how high, how far round (radians), how deep
b = open(sys.argv[1], 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + l]); B = b[28 + l:]; p = J['meshes'][0]['primitives'][0]; view = lambda i: (lambda v: B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])(J['bufferViews'][i])
def read(i): a = J['accessors'][i]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(view(a['bufferView']), {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']], a['count'] * k, a.get('byteOffset', 0)).reshape(-1, k)
P, V, T, I = read(p['attributes']['POSITION']).astype(np.float64), read(p['attributes']['NORMAL']).astype(np.float64), read(p['attributes']['TEXCOORD_0']), read(p['indices']).reshape(-1, 3)
# Straighten it out: how far along the back (s), and how far in front of it (d). The bays meet at x = C
C, BACK, A = .363, -.2565, np.arctan(.522); side = np.sign(P[:, 0]); x, z = np.abs(P[:, 0]) - C, P[:, 2] - BACK; wing = x * np.cos(A / 2) + z * np.sin(A / 2) > 0; t = np.tan(A / 2)
d = np.where(wing, -x * np.sin(A) + z * np.cos(A), z); s = np.where(wing, x * np.cos(A) + z * np.sin(A), x + C); L = np.percentile(s[wing], 99.9); s = np.where(wing, C + (s - d * t) / (L - d * t) * L, s / (C - d * t) * C); END = C + L; nx, nz = V[:, 0] * side, V[:, 2]; ns, nd = np.where(wing, nx * np.cos(A) + nz * np.sin(A), nx), np.where(wing, -nx * np.sin(A) + nz * np.cos(A), nz)
# and bend it to the wall
D = np.percentile(d, 99.8); low = P[:, 1].min(); ky, kd, turn = HIGH / (P[:, 1].max() - low), DEEP / D, WIDE / 2 / END; r = R - np.maximum(d, 0) * kd; f = side * s * turn; Q = np.stack([r * np.sin(f), (P[:, 1] - low) * ky, -r * np.cos(f)], 1); ns, ny, nd = ns * side / (turn * (R - DEEP / 2)), V[:, 1] / ky, nd / kd; n = np.stack([ns * np.cos(f) - nd * np.sin(f), ny, ns * np.sin(f) + nd * np.cos(f)], 1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
print('bays meet at', C, 'end', END.round(3), 'deep', D.round(3), 'scale: along', (turn * R).round(2), 'up', ky.round(2), 'in', kd.round(2))
hidden = ((d < .03)[I].all(1) & (nd[I].mean(1) < -.1)) | ((P[:, 1] < low + .004)[I].all(1)); print('against the wall or the floor', int(hidden.sum()), 'triangles'); I = I[~hidden]
mat = J['materials'][0]; which = lambda t: J['textures'][t['index']]['source']; M = mat['pbrMetallicRoughness']; pics = []
for k, i in enumerate((which(M['baseColorTexture']), which(mat['normalTexture']), which(M['metallicRoughnessTexture']))):
    o = io.BytesIO(); a = Image.open(io.BytesIO(view(J['images'][i]['bufferView']))).convert('RGB').resize((N, N), Image.LANCZOS)
    if k == 0: a = ImageEnhance.Color(a).enhance(.74) # less red
    a.save(o, 'PNG', compress_level=1); pics.append(o.getvalue())
for name, tri in (('shelf', I),):
    used, idx = np.unique(tri, return_inverse=True); parts = [Q[used].astype('<f4'), n[used].astype('<f4'), T[used].astype('<f4'), idx.astype('<u4').reshape(-1)]; data = bytearray(); views = []
    for q in [a.tobytes() for a in parts] + pics: data += b'\0' * (-len(data) % 4); views.append(dict(buffer=0, byteOffset=len(data), byteLength=len(q))); data += q
    data += b'\0' * (-len(data) % 4); acc = [dict(bufferView=i, componentType=5125 if i == 3 else 5126, count=len(a), type=['VEC3', 'VEC3', 'VEC2', 'SCALAR'][i]) for i, a in enumerate(parts)]; acc[0].update(min=parts[0].min(0).tolist(), max=parts[0].max(0).tolist())
    j = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)], meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2), indices=3, material=0)])], materials=[dict(normalTexture=dict(index=1), pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=2)))], textures=[dict(source=i) for i in range(3)], images=[dict(bufferView=4 + i, mimeType='image/png') for i in range(3)], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(data))])
    j = json.dumps(j).encode(); j += b' ' * (-len(j) % 4); open(f'{sys.argv[2]}/{name}.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(data)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(data), b'BIN\0') + bytes(data)); print(name, len(tri), 'triangles')
