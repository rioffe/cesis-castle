"""Fetches the scanned materials and skies (Poly Haven, CC0) and packs them small for the game.
   python3 tools/art.py <download folder>     writes public/art/
Each material becomes two images: colour with some occlusion baked in, and normal x, normal y, height."""
import json, sys, os, subprocess, concurrent.futures as cf
import numpy as np
from PIL import Image
raw = sys.argv[1]; os.makedirs(raw, exist_ok=True); out = os.path.join(os.path.dirname(__file__), '../public/art')
LAYERS = ['castle_wall_varriation', 'old_stone_wall', 'byzantine_stone_wall', 'medieval_red_brick', 'white_plaster_rough_01', 'grey_roof_01', 'roof_09', 'weathered_brown_planks',
          'rock_wall_02', 'leafy_grass', 'grass_path_3', 'forest_leaves_03', 'brown_mud_dry', 'yellow_plaster', 'castle_wall_slates', 'bark_brown_02', 'herringbone_parquet', None, 'dark_wood', 'velour_velvet', None]  # None: tools/pictures.py makes these
SKIES = dict(afternoon='kloofendal_48d_partly_cloudy_puresky', evening='drackenstein_quarry_puresky', dusk='belfast_sunset_puresky', night='kloppenheim_02_puresky', overcast='kloofendal_overcast_puresky',
             rain='overcast_soil_puresky', dawn='qwantani_dusk_2_puresky', sunrise='kloppenheim_06_puresky', autumn='rustig_koppie_puresky')
def get(url, to):
    if not os.path.exists(to): subprocess.run(['curl', '-sf', '--retry', '2', '-o', to, url], check=True)
    return to
def files(i): return json.load(open(get(f'https://api.polyhaven.com/files/{i}', f'{raw}/{i}.json')))
def gray(p): a = np.asarray(Image.open(p)).astype(np.float32); a = a[..., 0] if a.ndim == 3 else a; return a / (65535 if a.max() > 255 else 255)
def layer(n, i):
    f = files(i); u = lambda k: f[k]['1k']['jpg']['url']; key = lambda *ks: next((k for k in ks if k in f), None)
    d = np.asarray(Image.open(get(u(key('Diffuse', 'diffuse', 'Color')), f'{raw}/{i}_d.jpg')).convert('RGB')).astype(np.float32) / 255
    nor = np.asarray(Image.open(get(u('nor_gl'), f'{raw}/{i}_n.jpg')).convert('RGB')); ao, h = key('AO', 'ao'), key('Displacement', 'displacement')
    if ao: d *= (0.45 + 0.55 * gray(get(u(ao), f'{raw}/{i}_a.jpg')))[..., None]
    hh = gray(get(u(h), f'{raw}/{i}_h.jpg')) if h else np.full(d.shape[:2], .5); lo, hi = np.percentile(hh, [1, 99]); hh = np.clip((hh - lo) / max(hi - lo, 1e-3), 0, 1)
    Image.fromarray((d * 255).astype(np.uint8)).save(f'{out}/{n:02d}c.webp', quality=82, method=6)
    Image.fromarray(np.dstack([nor[..., 0], nor[..., 1], (hh * 255).astype(np.uint8)])).save(f'{out}/{n:02d}n.webp', quality=88, method=6)
    lin = d ** 2.2; return i, [round(float(x), 3) for x in lin.reshape(-1, 3).mean(0)]
def rgbe(p):
    b = open(p, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); _, h, _, w = b[i:j].split(); h, w = int(h), int(w); a = np.zeros((h, 4, w), np.uint8); k = j + 1
    for y in range(h):
        k += 4
        for c in range(4):
            x = 0; row = a[y, c]
            while x < w:
                n = b[k]
                if n > 128: row[x:x + n - 128] = b[k + 1]; x += n - 128; k += 2
                else: row[x:x + n] = np.frombuffer(b, np.uint8, n, k + 1); x += n; k += n + 1
    a = a.transpose(0, 2, 1); return a[..., :3].astype(np.float32) * np.exp2(a[..., 3:].astype(np.float32) - 136)
def sky(name, i):
    a = rgbe(get(files(i)['hdri']['4k']['hdr']['url'], f'{raw}/{i}.hdr')); h, w, _ = a.shape; a = a[:h // 2 + 8]; lum = a.mean(2)
    small = lum[:h // 2 // 8 * 8].reshape(h // 16, 8, w // 8, 8).mean((1, 3)); y, x = np.unravel_index(small.argmax(), small.shape); up = np.sin((np.arange(a.shape[0]) + .5) / h * np.pi)[:, None, None]
    mean = (a.clip(0, 8) * up).sum((0, 1)) / (up.sum() * w); k = 0.5 / mean.mean(); a = a * k; hor = a[h // 2 - 50:h // 2 - 8].clip(0, 2).mean((0, 1)); mean = mean * k  # same brightness for every sky; the game sets the exposure
    v = np.sqrt((a / 4).clip(0, 1)); Image.fromarray((v * 255 + .5).astype(np.uint8)).resize((4096, 1024), Image.LANCZOS, box=(0, 0, w, h // 2)).save(f'{out}/sky-{name}.webp', quality=88, method=6)
    r = lambda q: [round(float(t), 3) for t in q]; return name, dict(sunU=round((x + .5) * 8 / w, 4), sunEl=round(90 - (y + .5) * 8 / h * 180, 1), mean=r(mean), horizon=r(hor))
def leaves(src):
    """Leaf pictures from ez-tree (MIT). Colour is spread under the transparent parts so far-off leaves get no dark rims."""
    for n in ['ash', 'aspen', 'oak', 'pine']:
        a = np.asarray(Image.open(f'{src}/{n}_color.png').convert('RGBA')).astype(np.float32) / 255; al = a[..., 3:]; lev = [(a[..., :3] * al, al)]
        half = lambda x: x.reshape(x.shape[0] // 2, 2, x.shape[1] // 2, 2, -1).mean((1, 3))
        while lev[-1][0].shape[0] > 1: lev.append(tuple(half(x) for x in lev[-1]))
        c = lev[-1][0] / np.maximum(lev[-1][1], 1e-6)
        for rgb, w in reversed(lev[:-1]): up = c.repeat(2, 0).repeat(2, 1); k = np.clip(w * 4, 0, 1); c = up * (1 - k) + rgb / np.maximum(w, 1e-6) * k
        if n == 'aspen': c = c.mean(2, keepdims=True) * np.array([.62, .86, .32]) * 1.05  # yellow leaves turned to summer green
        Image.fromarray((np.dstack([c.clip(0, 1), al]) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{out}/leaf-{n}.webp', quality=88, exact=True, method=6)

if __name__ == '__main__':
    with cf.ThreadPoolExecutor(8) as ex:
        for r in ex.map(lambda t: layer(*t), [(n, i) for n, i in enumerate(LAYERS) if i]): print(*r)
    with cf.ThreadPoolExecutor(3) as ex: s = dict(ex.map(lambda t: sky(*t), SKIES.items()))
    json.dump(s, open(os.path.join(os.path.dirname(__file__), '../src/skies.json'), 'w'), indent=1); print(json.dumps(s))
    leaves(os.path.join(os.path.dirname(__file__), '../node_modules/@dgreenheck/ez-tree/src/lib/assets/leaves'))
