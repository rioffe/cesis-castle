"""Mends the colours of the folk dress: the skirt came out a flat pure red and the linen stark white, so the wool is dyed madder and given its streaky weave, the linen is warmed, and the brooch and the beads get back a little metal.
   python3 tools/dress.py <raw dress .glb> <dress.glb>     then: node tools/models.mjs <folder> dress"""
import io, json, struct, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; N = 2048
b = open(sys.argv[1], 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + l]); B = b[28 + l:]; p = J['meshes'][0]['primitives'][0]; view = lambda i: (lambda v: B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])(J['bufferViews'][i])
def read(i): a = J['accessors'][i]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(view(a['bufferView']), {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']], a['count'] * k, a.get('byteOffset', 0)).reshape(-1, k)
P, T, I = read(p['attributes']['POSITION']), read(p['attributes']['TEXCOORD_0']), read(p['indices']).reshape(-1, 3); mat = J['materials'][0]; which = lambda t: J['textures'][t['index']]['source']; ids = dict(c=which(mat['pbrMetallicRoughness']['baseColorTexture']), n=which(mat['normalTexture']), m=which(mat['pbrMetallicRoughness']['metallicRoughnessTexture']))
img = lambda k: np.asarray(Image.open(io.BytesIO(view(J['images'][ids[k]]['bufferView']))).convert('RGB').resize((N, N), Image.LANCZOS)).astype(np.float32) / 255
c, n, m = img('c'), img('n'), img('m'); where = np.full((N, N, 3), np.nan, np.float32) # where on the figure each point of the picture lies
for w in ((1 / 3, 1 / 3, 1 / 3), (.6, .2, .2), (.2, .6, .2), (.2, .2, .6), (.05, .05, .9), (.9, .05, .05)): t = sum(k * T[I[:, i]] for i, k in enumerate(w)); q = sum(k * P[I[:, i]] for i, k in enumerate(w)); where[(t[:, 1] % 1 * N).astype(int).clip(0, N - 1), (t[:, 0] % 1 * N).astype(int).clip(0, N - 1)] = q
for _ in range(12):
    g = np.isnan(where[..., 0])
    if not g.any(): break
    s = np.stack([np.roll(where, d, a) for d, a in ((1, 0), (-1, 0), (1, 1), (-1, 1))]); k = (~np.isnan(s[..., :1])).sum(0); where = np.where(g[..., None] & (k > 0), np.nansum(s, 0) / np.maximum(k, 1), where)
x, y, z = np.nan_to_num(where).transpose(2, 0, 1); y = y - np.nanmin(where[..., 1]); lum = c @ np.array([.3, .59, .11], np.float32); ease = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
red = ease(.25, .5, c[..., 0] - np.maximum(c[..., 1], c[..., 2])) * (y < 1.1); white = ease(.62, .8, c.min(2)) * (1 - ease(.06, .16, c.max(2) - c.min(2))); body = (y > 1.555) | (y < .14); linen = white * ~body
r = np.random.default_rng(5); streak = r.random(4096); fine = r.random((512, 512)); a = np.arctan2(x, z); i = ((a / (2 * np.pi) + .5) * 1400).astype(int); weave = .55 * streak[i % 4096] + .25 * streak[(i // 4 + 1700) % 4096] + .2 * fine[(y * 620).astype(int) % 512, i % 512] # yarn by yarn round the skirt
wool = np.array([.585, .165, .112]) * (lum / np.median(lum[red > .9]))[..., None] ** .8 * (.74 + .46 * weave)[..., None]; c = c * (1 - red[..., None]) + wool * red[..., None]
cloth = fine[(y * 560).astype(int) % 512, ((x + z) * 560).astype(int) % 512]; c = c * (1 - linen[..., None]) + linen[..., None] * c * np.array([.965, .93, .86]) * (.95 + .07 * cloth)[..., None]; skin = white * body; c = c * (1 - skin[..., None]) + skin[..., None] * c * np.array([.93, .925, .91])
beige = ease(.05, .12, c[..., 0] - c[..., 2]) * (1 - red) * (1 - white) * (lum > .4); c *= (1 - beige * .14 * cloth)[..., None]
rough = np.where(skin > .5, .42, np.clip(.86 + .1 * m[..., 1] - .06 * weave, 0, 1)); centre = (np.hypot(x + .02, y - 1.213) < .072) & (z > .05) & (c.max(2) - c.min(2) < .14) & (lum < .75); beads = (y > 1.66) & (lum > .42) & (c.max(2) - c.min(2) < .25) & (skin < .2)
metal = np.where(centre, .85, np.where((y > 1.66) & (skin < .2), np.where(y > 1.72, .35, .1), 0)); rough = np.where(centre, .36, np.where(beads, .3, rough)); c = np.where(centre[..., None], c * 1.35 + .10, c); m = np.dstack([np.ones_like(rough), rough, metal])
def png(a): f = io.BytesIO(); Image.fromarray((a.clip(0, 1) * 255).round().astype('uint8')).save(f, 'PNG', compress_level=1); return f.getvalue()
new = {ids['c']: png(c), ids['n']: png(n), ids['m']: png(m)}; blobs = [new[next(k for k, q in enumerate(J['images']) if q['bufferView'] == i)] if any(q['bufferView'] == i for q in J['images']) else view(i) for i in range(len(J['bufferViews']))]; data = bytearray()
for v, q in zip(J['bufferViews'], blobs): data += b'\0' * (-len(data) % 4); v['byteOffset'], v['byteLength'] = len(data), len(q); data += q
data += b'\0' * (-len(data) % 4)
for q in J['images']: q['mimeType'] = 'image/png'
J['buffers'] = [dict(byteLength=len(data))]; j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4); open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(data)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(data), b'BIN\0') + bytes(data)); print('red', red.mean().round(2), 'linen', linen.mean().round(2), 'brooch', centre.mean().round(4), 'beads', beads.mean().round(4))
