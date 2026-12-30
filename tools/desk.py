"""Mends the count's desk, whose back came out as a second front: cuts it out, handles and all, and fits a plain panel along the desk's own curve, veneered like the sides, cuts the middle drawer free so that it can slide, and warms the walnut.
   python3 tools/desk.py <raw desk .glb> <folder>     writes desk.glb and drawer.glb there; then: node tools/models.mjs <folder> desk"""
import io, json, struct, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; N = 2560; TOP = .76; rng = np.random.default_rng(1770)
b = open(sys.argv[1], 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + l]); B = b[28 + l:]; p = J['meshes'][0]['primitives'][0]; view = lambda i: (lambda v: B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])(J['bufferViews'][i])
def read(i): a = J['accessors'][i]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(view(a['bufferView']), {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']], a['count'] * k, a.get('byteOffset', 0)).reshape(-1, k)
P, V, T, I = read(p['attributes']['POSITION']).copy(), read(p['attributes']['NORMAL']).copy(), read(p['attributes']['TEXCOORD_0']), read(p['indices']).reshape(-1, 3).astype(np.uint32); mat = J['materials'][0]; which = lambda t: J['textures'][t['index']]['source']; ids = dict(c=which(mat['pbrMetallicRoughness']['baseColorTexture']), n=which(mat['normalTexture']), m=which(mat['pbrMetallicRoughness']['metallicRoughnessTexture']))
img = lambda k: np.asarray(Image.open(io.BytesIO(view(J['images'][ids[k]]['bufferView']))).convert('RGB').resize((N, N), Image.LANCZOS)).astype(np.float32) / 255
c, n, m = img('c'), img('n'), img('m'); where = np.full((N, N, 3), np.nan, np.float32) # where on the desk each point of the picture lies
for w in ((1 / 3, 1 / 3, 1 / 3), (.6, .2, .2), (.2, .6, .2), (.2, .2, .6), (.05, .05, .9), (.9, .05, .05)): t = sum(k * T[I[:, i]] for i, k in enumerate(w)); q = sum(k * P[I[:, i]] for i, k in enumerate(w)); where[(t[:, 1] % 1 * N).astype(int).clip(0, N - 1), (t[:, 0] % 1 * N).astype(int).clip(0, N - 1)] = q
for _ in range(8):
    g = np.isnan(where[..., 0])
    if not g.any(): break
    s = np.stack([np.roll(where, d, a) for d, a in ((1, 0), (-1, 0), (1, 1), (-1, 1))]); k = (~np.isnan(s[..., :1])).sum(0); where = np.where(g[..., None] & (k > 0), np.nansum(s, 0) / np.maximum(k, 1), where)
# The back: two pedestals and the rail between them. How deep it lies at each x is the middle depth there, over all heights, along a smooth curve
LO, MID, HI, OUT, IN = -.010, .304, .474, .840, .366; region = lambda x, y: (y < HI) & (((np.abs(x) < OUT) & (np.abs(x) >= IN) & (y > LO)) | ((np.abs(x) < IN) & (y > MID)))
q = P[region(P[:, 0], P[:, 1]) & (P[:, 2] < -.28)]; X = np.linspace(0, OUT, 169); D = np.array([np.percentile(-q[np.abs(np.abs(q[:, 0]) - a) < .006, 2], 35) for a in X]) # the handles stand out, so a little under the middle
for a in (X < IN, X >= IN): D[a] = np.polyval(np.polyfit(X[a], D[a], 5 if X[a][0] else 2), X[a])
depth = lambda x: np.interp(np.abs(x), X, D); slope = lambda x: (depth(x + .004) - depth(x - .004)) / .008
flat = region(P[:, 0], P[:, 1]) & (P[:, 2] < -(depth(P[:, 0]) - .03)); P[flat, 2] = -depth(P[flat, 0]); u = np.stack([-slope(P[flat, 0]), np.zeros(flat.sum()), -np.ones(flat.sum())], 1); V[flat] = u / np.linalg.norm(u, axis=1, keepdims=True)
f = flat[I].all(1); e = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); I = I[~f]; print('cut out', int(f.sum()), 'triangles')
# Veneer, in the colours of the desk's own sides
x, y, z = np.nan_to_num(where, nan=9).transpose(2, 0, 1); side = (np.abs(x) > .86) & (np.abs(x) < 1) & (y > .02) & (y < .44) & (np.abs(z) < .3); tone = c[side]; tone = tone[np.argsort(tone.sum(1))]; ramp = np.stack([tone[int(len(tone) * a):int(len(tone) * a) + len(tone) // 50].mean(0) for a in np.linspace(.12, .95, 32)])
R = rng.random((256, 256)).astype(np.float32)
def smooth(a, b): i, j = np.floor(a).astype(int), np.floor(b).astype(int); s, t = a - i, b - j; s, t = s * s * (3 - 2 * s), t * t * (3 - 2 * t); g = lambda q, r: R[(i + q) % 256, (j + r) % 256]; return (g(0, 0) * (1 - s) + g(1, 0) * s) * (1 - t) + (g(0, 1) * (1 - s) + g(1, 1) * s) * t
def grain(a, b, k): b = b + .012 * smooth(a * 5 + k, b * 9); return .5 * smooth(a * 3 + k, b * 42 + k) + .3 * smooth(a * 9 + k, b * 150) + .2 * smooth(a * 40, b * 420 + k)
def veneer(X1, Y1):
    mid = np.abs(X1) < IN; cx = np.where(mid, 0, np.sign(X1) * (IN + OUT) / 2); cy = np.where(mid, (MID + HI) / 2, (LO + HI) / 2); hw = np.where(mid, IN, (OUT - IN) / 2); hh = np.where(mid, (HI - MID) / 2, (HI - LO) / 2); dx, dy = X1 - cx, Y1 - cy
    ex, ey = hw - np.abs(dx), hh - np.abs(dy); edge = np.minimum(ex, ey); w = np.where(mid, .6, 1.0); r2 = .7071
    across = np.where(ex < ey, grain(dx, dy, 3), grain(dy, dx, 7)); along = np.where(ex < ey, grain(dy, dx, 11), grain(dx, dy, 13)); sg = np.sign(dx) * np.sign(dy); quarter = np.where(mid, grain(np.abs(dx), dy, 17), grain((np.abs(dx) + np.abs(dy)) * r2, (np.abs(dx) - np.abs(dy)) * r2, 19)); gem = np.where(mid, 9, np.abs(dx) / .078 + np.abs(dy) / .1); inner = grain(dy, dx, 23)
    g = np.select([edge < .030 * w, edge < .062 * w, gem < .5, gem < .92], [across * .8 + .12, along * .55, inner * .9 + .22, inner * .45], quarter * .85 + .16); dark = np.select([np.abs(edge - .030 * w) < .0022, np.abs(edge - .062 * w) < .0022, np.abs(gem - .92) < .028, np.abs(gem - .5) < .026], [1, 1, 1, 1], 0) * .78
    wood = np.stack([np.interp(g.clip(0, 1) * 31, np.arange(32), ramp[:, i]) for i in range(3)], 1); seam = 1 - .22 * np.exp(-(np.minimum(np.where(mid, 9, np.abs(dy)), np.abs(dx)) / .0011) ** 2) * (edge > .062 * w) * (gem > .92); shade = 1 - .35 * np.exp(-(HI - Y1) / .012) - .2 * np.exp(-edge / .004); return wood * (1 - dark)[:, None] * (seam * shade)[:, None], np.stack([np.ones(len(g)), .40 + .12 * g, np.zeros(len(g))], 1)
back = region(x, y) & (z < -(depth(x) - .03)); c[back], m[back] = veneer(x[back], y[back]); n[back] = [.5, .5, 1]
lum = c @ np.array([.3, .59, .11], np.float32); leather = (y > .50) & (np.abs(x) < .83) & (np.abs(z) < .30) & (m[..., 2] < .3); warm = np.where(leather[..., None], c ** .92, np.clip(c, 0, 1) ** .76 * np.array([.98, .97, .82])); grey = warm @ np.array([.3, .59, .11]); warm += (grey[..., None] - warm) * np.where(leather, .38, .20)[..., None]; c = warm * np.where(leather, .9, 1)[..., None]; print('median wood', (np.median(c[side], 0) * 255).round(), 'leather', (np.median(c[leather], 0) * 255).round())
# The new back has the foot of the picture to itself; the rest moves up a little
row = int(N * TOP); fit = lambda a: np.asarray(Image.fromarray((a.clip(0, 1) * 255).round().astype('uint8')).resize((N, row), Image.LANCZOS)).astype(np.float32) / 255; c, n, m = fit(c), fit(n), fit(m); T = T.copy(); T[:, 1] = T[:, 1] % 1 * TOP * .9995; rows = N - row; GAP = 8
yy, xx = np.mgrid[0:rows, 0:N]; px = (xx + .5) / N * 2 * (OUT + .012) - (OUT + .012); py = HI + .006 - (yy - GAP + .5) / (rows - 2 * GAP) * (HI - LO + .012); hold = np.where((np.abs(px) < IN) & (py < MID), IN + .001, np.abs(px)) * np.where(px < 0, -1, 1); a, r = veneer(hold.ravel(), py.ravel()); a = a.reshape(rows, N, 3).clip(0, 1); grey = (a ** .76) * np.array([.98, .97, .82]); g = grey @ np.array([.3, .59, .11]); a = grey + (g[..., None] - grey) * .20
c = np.vstack([c, a]); m = np.vstack([m, r.reshape(rows, N, 3)]); n = np.vstack([n, np.broadcast_to(np.array([.5, .5, 1], np.float32), (rows, N, 3))]); pos, nor, tex, tri = [], [], [], []; base = len(P)
def patch(x0, x1, y0, y1, nx, ny):
    k = len(pos)
    for j in range(ny + 1):
        for i in range(nx + 1): X_, Y_ = x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny; s = float(slope(np.array([np.clip(abs(X_), x_lo + .005, x_hi - .005) * np.sign(X_ or 1)]))[0]); d = float(depth(np.clip(abs(X_), x_lo + .001, x_hi - .001))); v = np.array([-s, 0, -1]); pos.append((X_, Y_, -d - .0016)); nor.append(v / np.linalg.norm(v)); tex.append(((X_ + OUT + .012) / 2 / (OUT + .012), (row + GAP + (HI + .006 - Y_) / (HI - LO + .012) * (rows - 2 * GAP)) / N))
    for j in range(ny):
        for i in range(nx): q = k + j * (nx + 1) + i; tri.extend([(q, q + nx + 1, q + 1), (q + 1, q + nx + 1, q + nx + 2)])
x_lo, x_hi = IN, OUT; patch(-OUT - .003, -IN, LO - .003, HI + .003, 56, 6); patch(IN, OUT + .003, LO - .003, HI + .003, 56, 6); x_lo, x_hi = 0, IN; patch(-IN, IN, MID - .002, HI + .003, 56, 3)
for s in (-1, 1): # where the pedestals step forward from the rail
    k = len(pos); d = float(depth(IN + .001)) + .0016
    for Y_ in (LO - .003, HI + .003):
        for Z in (-d, -d + .05): pos.append((s * IN, Y_, Z)); nor.append((-s, 0, 0)); tex.append(((s * (IN + .004) + OUT + .012) / 2 / (OUT + .012), (row + GAP + (HI + .006 - Y_) / (HI - LO + .012) * (rows - 2 * GAP)) / N))
    tri.extend([(k, k + 1, k + 2), (k + 1, k + 3, k + 2)] if s < 0 else [(k, k + 2, k + 1), (k + 1, k + 2, k + 3)])
P, V, T = np.vstack([P, pos]).astype(np.float32), np.vstack([V, nor]).astype(np.float32), np.vstack([T, tex]).astype(np.float32); I = np.vstack([I, np.array(tri, np.uint32) + base])
# The middle drawer's front
mean = P[I].mean(1); cut = (np.abs(mean[:, 0]) < .3495) & (mean[:, 1] > .337) & (mean[:, 1] < .4715) & (mean[:, 2] > .27); print('drawer', cut.sum(), 'triangles')
def png(a): f = io.BytesIO(); Image.fromarray((a.clip(0, 1) * 255).round().astype('uint8')).save(f, 'PNG', compress_level=1); return f.getvalue()
def save(path, tri):
    used, idx = np.unique(tri, return_inverse=True); parts = [P[used].astype('<f4'), V[used].astype('<f4'), T[used].astype('<f4'), idx.astype('<u4').reshape(-1)]; blobs = [a.tobytes() for a in parts] + [png(c), png(n), png(m)]; data = bytearray(); views = []
    for q in blobs: data += b'\0' * (-len(data) % 4); views.append(dict(buffer=0, byteOffset=len(data), byteLength=len(q))); data += q
    data += b'\0' * (-len(data) % 4); acc = [dict(bufferView=i, componentType=5125 if i == 3 else 5126, count=len(a), type=['VEC3', 'VEC3', 'VEC2', 'SCALAR'][i]) for i, a in enumerate(parts)]; acc[0].update(min=parts[0].min(0).tolist(), max=parts[0].max(0).tolist())
    j = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)], meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2), indices=3, material=0)])], materials=[dict(doubleSided=True, normalTexture=dict(index=1), pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=2)))], textures=[dict(source=i) for i in range(3)], images=[dict(bufferView=4 + i, mimeType='image/png') for i in range(3)], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(data))])
    j = json.dumps(j).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(data)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(data), b'BIN\0') + bytes(data))
save(sys.argv[2] + '/desk.glb', I[~cut]); save(sys.argv[2] + '/drawer.glb', I[cut])
