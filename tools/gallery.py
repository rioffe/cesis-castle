"""The museum's second set of pictures, and its things made from pictures.
   python3 tools/gallery.py <folder>     writes gallery, prints and studies (.webp) and studies.bin in public/art/museum, and src/gallery.json
The folder holds the pictures made from tools/paintings.json (FLUX 3 Image Klein, run at home), and from Wikimedia Commons, all in the public domain:
   view1793.jpg (View of Cēsis in 1793, J. C. Brotze), hagen.jpg (Atlas Van der Hagen, Livonia vulgo Lyefland), portant.jpg (Livoniae nova descriptio, J. Portantius),
   post1.png to post5.png (views taken in the game itself, for the postcards),
   and coa.png, flag.png, seal.png: the arms and the flag of Cēsis and the seal of the Livonian Order, drawn large with a clear ground.
A study is a thing seen against white. It gets the thickness it ought to have, and its folds and dents from its own light and shade."""
import json, os, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); out = f'{root}/public/art/museum'; at = {}
rng = np.random.default_rng(1577)
def load(n, mode='RGB'): return Image.open(next(f for e in ('png', 'jpg') if os.path.exists(f := f'{src}/{n}.{e}'))).convert(mode)
def blur(a, r):
    """Three running means, one after another: as good as a bell curve of width r."""
    n = max(1, round(np.sqrt(4 * r * r + 1) / 2)); a = a.astype(np.float64)
    for axis in (0, 1):
        for _ in range(3): c = np.cumsum(np.pad(a, [(n + 1, n) if i == axis else (0, 0) for i in (0, 1)], mode='edge'), axis); k = c.shape[axis]; a = (np.take(c, range(2 * n + 1, k), axis) - np.take(c, range(0, k - 2 * n - 1), axis)) / (2 * n + 1)
    return a.astype(np.float32)
def noise(h, w, cell): q = rng.random((h // cell + 3, w // cell + 3)).astype(np.float32); return np.asarray(Image.fromarray(q, 'F').resize((w, h), Image.BICUBIC, box=(1, 1, 1 + w / cell, 1 + h / cell)))
def pack(name, W, H, pics, q=86, ground='#3a3027'):
    """Lays pictures on a sheet, the tallest first, each with a rim of its own edge."""
    sheet = Image.new('RGB', (W, H), ground); y0 = 0; shelves = []; spots = {}
    for n, im in sorted(pics.items(), key=lambda t: -t[1].height):
        w, h = im.size
        for s in shelves:
            spot = next((g for g in s if g[2] >= w + 8 and g[3] >= h + 8), None)
            if spot: s.remove(spot); x, y, a, b = spot; s += [(x + w + 8, y, a - w - 8, b), (x, y + h + 8, w + 8, b - h - 8)]; break
        else: x, y = 0, y0; y0 += h + 8; shelves.append([(w + 8, y, W - w - 8, h + 8)])
        if y + h + 8 > H or x + w + 8 > W: raise SystemExit(f'{name}: no room for {n}')
        sheet.paste(im.resize((w + 8, h + 8)), (x, y)); sheet.paste(im, (x + 4, y + 4)); spots[n] = (x + 4, y + 4, w, h)
    sheet.save(f'{out}/{name}.webp', quality=q, method=6); print(name, y0, 'of', H, 'rows used', os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB'); return spots
def hang(name, W, H, pics, **k):
    for n, (x, y, w, h) in pack(name, W, H, pics, **k).items(): at[n] = [name, *(round(v, 5) for v in ((x + 1) / W, (x + w - 1) / W, (y + h - 1) / H, (y + 1) / H))]
def cut(n, w, h, m=.035, gamma=1):
    im = load(n); a, b = im.width * (1 - 2 * m), im.height * (1 - 2 * m)
    if a / b > w / h: a = b * w / h
    else: b = a * h / w
    x, y = (im.width - a) / 2, (im.height - b) / 2; im = im.resize((w, h), Image.LANCZOS, box=(x, y, x + a, y + b)); return im if gamma == 1 else im.point([round(255 * (i / 255) ** gamma) for i in range(256)] * 3)

# ---- Paintings
OILS = dict(siege=(1840, 1110), master=(600, 853), banner=(900, 634), builders=(900, 634), midsummer=(900, 634), market=(900, 634), manor=(900, 634), hunt=(900, 594), cat=(500, 615), flowers=(600, 450), scribe=(500, 654), moon=(720, 550), owl=(500, 625), chess=(720, 550))
hang('gallery', 4096, 2560, {n: cut(n, *s, gamma=.86) for n, s in OILS.items()})

# ---- Prints and posters
def font(px, bold=False, face='Georgia'): return ImageFont.truetype(f'/System/Library/Fonts/Supplemental/{face}{" Bold" if bold else ""}.ttf', px)
def poster(n, band, ink, big, lines, foot):
    W, H = 1200, 1708; im = Image.new('RGB', (W, H), band); im.paste(cut(n, 1080, 1130, .02), (60, 60)); d = ImageDraw.Draw(im)
    def put(s, y, px, bold=False):
        while d.textlength(s, font=font(px, bold)) > W - 130: px -= 2
        d.text((W / 2, y), s, font=font(px, bold), fill=ink, anchor='mt'); return y + px * 1.26
    y = 1222
    for s in big: y = put(s, y, 104, True)
    for s in lines: y = put(s, y + 4, 50)
    d.line((90, 1622, W - 90, 1622), fill=ink, width=3); put(foot, 1640, 36); a = np.asarray(im).astype(np.float32) * (.965 + .07 * noise(H, W, 3)[..., None]) * (.97 + .05 * noise(H, W, 160)[..., None]); return Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((600, 854), Image.LANCZOS)
def sheet(n, w, h, box): im = load(n); return im.resize((w, h), Image.LANCZOS, box=tuple(b * (im.width, im.height)[i % 2] for i, b in enumerate(box)))
def card(n):
    "A postcard of 1984: the colours a little off, and a white edge." 
    a = np.asarray(cut(n, 276, 194, .0)).astype(np.float32); g = a.mean(2, keepdims=True); a = (g + (a - g) * 1.25) * np.array([1.06, 1., .9]) + np.array([10, 6, 14]); im = Image.new('RGB', (300, 214), '#f1ead9'); im.paste(Image.fromarray(a.clip(0, 255).astype(np.uint8)), (12, 10)); return im
FOOT = 'Cēsu vēstures un mākslas muzejs   ·   Цесисский музей истории и искусства'
hang('prints', 3072, 2560, dict(view1793=sheet('view1793', 1560, 1025, (0, 0, 1, 1)), hagen=sheet('hagen', 1400, 1099, (0, 0, 1, 1)), portant=sheet('portant', 1040, 932, (0, 0, 1, 1)),
    flag=sheet('flag', 900, 450, (0, 0, 1, 1)), turf=cut('turfmodel', 1040, 300), **{f'post{i}': card(f'post{i}') for i in range(1, 6)},
    poster1=poster('poster1', '#7d2a20', '#f3e6c8', ['CĒSU PILS'], ['Ordeņa mestru mītne', 'Цесисский замок', '1206 – 1984'], FOOT), poster2=poster('poster2', '#29443a', '#f0e2bd', ['KAS ZEM ZEMES'], ['Desmit gadi izrakumu Cēsu pilī', 'Десять лет раскопок в замке', '1974 – 1984'], FOOT), poster3=poster('poster3', '#24405f', '#f4ecd8', ['TAUTAS TĒRPS'], ['Vidzemes saktas, villaines, vainagi', 'Народный костюм Видземе', '1984. gada 1. jūnijs – 30. septembris'], FOOT)), q=88)

# ---- Things
bits = []; pics = {}; shapes = {}; order = []
def away(mask):
    """How far each point inside is from the edge, in points."""
    p = np.pad(mask, 1); inside = np.argwhere(p); rim = np.argwhere(~p & (np.roll(p, 1, 0) | np.roll(p, -1, 0) | np.roll(p, 1, 1) | np.roll(p, -1, 1))); d = np.zeros(p.shape, np.float32); near = np.zeros(p.shape + (2,), np.float32)
    for i in range(0, len(inside), 4000): q = inside[i:i + 4000]; e = ((q[:, None, :] - rim[None]) ** 2).sum(-1); d[q[:, 0], q[:, 1]] = np.sqrt(e.min(1))
    return d[1:-1, 1:-1]
def mesh(n, P, T, I, both=False):
    """P: points in metres; T: where on its picture, 0 to 1; I: triangles."""
    N = np.zeros_like(P); f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); [np.add.at(N, I[:, k], f) for k in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    shapes[n] = [P, N, T, I]; order.append(n)
SHADE = dict(coat1=165, coat2=150, coat3=165, coat4=200, umbrella1=165, umbrella2=150, finds1=165, finds2=165, finds3=192, finds4=190, finds5=150, tile=195, fan=228, spoons=206, goodspoon=206, medals=196, stone=205)
def matte(n, im):
    """What is not ground: from every spot of pure white the ground runs on through its soft shadows, down to SHADE, but not into colour."""
    a = np.asarray(im.convert('RGB')).astype(np.int32); lo, hue = a.min(2), a.max(2) - a.min(2); pale = (lo > SHADE[n]) & (hue < (40 if n == 'coat2' else 24 if n in ('finds1', 'finds2', 'finds5', 'umbrella2') else 13)); pure = lo > (225 if n in ('finds1', 'finds2') else 247)
    g = np.pad(np.where(pale, 255, 0).astype(np.uint8), 1, constant_values=255); q = Image.fromarray(g).copy(); ImageDraw.floodfill(q, (0, 0), 128)
    for y, x in np.argwhere(pure[4::8, 4::8]) * 8 + 5:
        if q.getpixel((int(x), int(y))) == 255 and pure[max(0, y - 7):y + 5, max(0, x - 7):x + 5].mean() > .8: ImageDraw.floodfill(q, (int(x), int(y)), 128)
    m = np.asarray(q)[1:-1, 1:-1] != 128; m = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MinFilter(5)); return np.asarray(m) > 127
def whole(m):
    """Only the largest piece: what hangs loose above a coat is the photographer's hook."""
    q = Image.fromarray((m * 255).astype(np.uint8)).copy(); best = None
    for y, x in np.argwhere(m[::40, ::40]) * 40:
        if q.getpixel((int(x), int(y))) != 255: continue
        ImageDraw.floodfill(q, (int(x), int(y)), 90); a = np.asarray(q); one = a == 90; best = one if best is None or one.sum() > best.sum() else best; q = Image.fromarray(np.where(one, 60, a).astype(np.uint8)).copy()
    return best
def study(n, wide, deep, soft, px, detail=.0, n_wide=70, im=None, mask=None, height=None, back=None, curve=0, fold=(.01, .06)):
    """wide: metres across; deep: how thick; soft: how far from the edge it reaches that; detail: how deep its shading goes; back: 'round' for a thing seen from all sides."""
    im = (im or load(n)).convert('RGB'); mask = matte(n, im) if mask is None else mask; ys, xs = np.where(mask); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; im = im.crop((x0, y0, x1, y1)); mask = mask[y0:y1, x0:x1]; W, H = im.size
    s = wide / W; gx, gy = n_wide, max(4, round(n_wide * H / W)); small = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).resize((gx + 1, gy + 1), Image.BOX)) > 110; big = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).resize((gx * 4 + 1, gy * 4 + 1), Image.BOX)) > 127
    d = away(big) * wide / (gx * 4); h = deep * np.sqrt(np.clip(1 - (1 - np.minimum(d / soft, 1)) ** 2, 0, 1)); L = np.asarray(im.convert('L')).astype(np.float32); avg = L[mask].mean(); L = np.where(mask, L, avg)
    if detail: e = blur(L, fold[0] / s) - blur(L, fold[1] / s); e = np.clip(e / (np.abs(e[mask]).std() * 2.2 + 1e-6), -1, 1) * detail; h = h + np.asarray(Image.fromarray(e.astype(np.float32), 'F').resize((gx * 4 + 1, gy * 4 + 1), Image.BILINEAR)) * np.minimum(d / soft, 1)
    if height is not None: h = h + np.asarray(Image.fromarray(height[y0:y1, x0:x1].astype(np.float32), 'F').resize((gx * 4 + 1, gy * 4 + 1), Image.BILINEAR)) * np.minimum(d / soft, 1)
    # cells that are in it, and the points outside drawn in to its edge
    inn = big[::4, ::4]; cell = inn[:-1, :-1] | inn[1:, :-1] | inn[:-1, 1:] | inn[1:, 1:]; use = np.zeros_like(inn); use[:-1, :-1] |= cell; use[1:, :-1] |= cell; use[:-1, 1:] |= cell; use[1:, 1:] |= cell; idx = -np.ones(inn.shape, int); J = np.argwhere(use); idx[use] = np.arange(len(J)); q = J.astype(np.float32); bigin = np.argwhere(big & (d > wide / gx / 4 * .9)) / 4
    for k in np.where(~inn[J[:, 0], J[:, 1]])[0]: q[k] = bigin[((bigin - J[k]) ** 2).sum(1).argmin()]
    z = h[np.round(q[:, 0] * 4).astype(int), np.round(q[:, 1] * 4).astype(int)]; edge = np.zeros(len(J), bool); full = np.pad(cell, 1); edge[:] = [not full[a:a + 2, b:b + 2].all() for a, b in J]; z = np.where(edge, 0, np.maximum(z, 0.0004)); u, v = q[:, 1] / gx, q[:, 0] / gy; X = (u - .5) * wide; P = np.stack([X, (1 - v) * H * s, z - curve * X * X / (wide / 2) ** 2], 1); T = np.stack([u, v], 1)
    a, b = np.where(cell); A, B, C, D = idx[a, b], idx[a + 1, b], idx[a + 1, b + 1], idx[a, b + 1]; I = np.concatenate([np.stack([A, B, C], 1), np.stack([A, C, D], 1)])
    if back: Q = P.copy(); Q[:, 2] *= -1; m = len(P); P, T, I = np.concatenate([P, Q]), np.concatenate([T, T]), np.concatenate([I, I[:, ::-1] + m])
    # the ground must not shine through at the edge: spread the thing's own colours outwards
    c = np.asarray(im).astype(np.float32); w = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))).astype(np.float32) / 255; r = max(6, W / 60); own = c[w > .5].mean(0); near = (np.stack([blur(c[..., k] * w, r) for k in range(3)], -1) + own * 1e-3) / (blur(w, r)[..., None] + 1e-3); pics[n] = Image.fromarray((np.where(w[..., None] > .5, c, near) * (1.4 if n in ('coat1', 'coat2', 'coat3') else 1.15 if n in ('coat4', 'umbrella1', 'umbrella2') else 1)).clip(0, 255).astype(np.uint8)).resize((px, round(px * H / W)), Image.LANCZOS)
    mesh(n, P.astype(np.float32), T.astype(np.float32), I)
for n, w in (('coat1', .56), ('coat2', .52), ('coat3', .55), ('coat4', .42)): im = load(n); study(n, w, .115, .13, 520, .012, 64, im=im, mask=whole(matte(n, im)), fold=(.008, .05))
for n in ('umbrella1', 'umbrella2'): study(n, .11, .036, .034, 150, .003, 22, back='round', fold=(.004, .02))
study('finds1', .46, .006, .005, 760, .0016, 104, fold=(.0012, .008)); study('finds2', .46, .006, .005, 760, .0014, 104, fold=(.0012, .008)); study('finds3', .16, .0016, .0012, 560, .0005, 100, fold=(.0006, .004)); study('finds4', .4, .008, .004, 660, .001, 84, fold=(.002, .01)); study('finds5', .24, .010, .006, 520, .001, 100, fold=(.001, .006))
study('fan', .44, .004, .004, 760, .002, 110, fold=(.0015, .012)); study('spoons', .2, .006, .006, 520, .0015, 110, fold=(.001, .01)); study('goodspoon', .15, .006, .006, 620, .0022, 110, fold=(.0015, .012)); study('medals', .4, .010, .005, 700, .0015, 120, fold=(.001, .008))
study('tile', .19, .018, .006, 460, .006, 80, fold=(.002, .02)); study('stone', .92, .16, .02, 640, .016, 80, fold=(.012, .06))
# The arms of the town, carved: the wall stands out from the ground, the man from the wall, and a cut runs round everything
def aged(im, chip=.0): a = np.asarray(im).astype(np.float32); H, W = a.shape[:2]; g = noise(H, W, 5) * .5 + np.asarray(Image.fromarray(noise(H, max(8, W // 14), 3), 'F').resize((W, H), Image.BICUBIC)) * .5; a = a * (.86 + .2 * g[..., None]) * (.9 + .16 * noise(H, W, 130)[..., None]); worn = (noise(H, W, 9) * .6 + noise(H, W, 34) * .4 > 1 - chip)[..., None]; return np.where(worn, np.array([128., 96, 62]) * (.7 + .5 * g[..., None]), a).clip(0, 255)
def carved():
    im = load('coa', 'RGBA'); a = np.asarray(im).astype(np.float32); m = a[..., 3] > 127; r, g, b = a[..., 0], a[..., 1], a[..., 2]; dark = (r + g + b < 150); blue = (b > r + 40) & ~dark; red = (r > g + 90) & (b < 120) & ~dark; other = ~dark & ~blue & ~red
    h = np.where(other, .021, np.where(red, .011, 0.)); h = np.where(dark, np.nan, h); f = np.where(np.isnan(h), 0, h); w = (~np.isnan(h)).astype(np.float32); f = blur(f, 5) / (blur(w, 5) + 1e-3); h = np.where(dark, f - .005, np.nan_to_num(h)); h = blur(h, 2.2)
    paint = np.stack([np.where(blue, 30, np.where(red, 158, np.where(dark, 40, r * .93))), np.where(blue, 66, np.where(red, 40, np.where(dark, 30, g * .9))), np.where(blue, 122, np.where(red, 38, np.where(dark, 24, b * .8)))], -1); return Image.fromarray(aged(paint.clip(0, 255), .13).astype(np.uint8)), m, h
im, m, h = carved(); study('arms', .62, .034, .02, 760, 0, 100, im=im, mask=m, height=h)
def heater(draw):
    W, H = 900, 1080; m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m); t = np.linspace(0, 1, 60); right = [(W - 8 - (W / 2 - 8) * (1 - np.cos(np.pi / 2 * x)) ** 1.05, 330 + 740 * np.sin(np.pi / 2 * x)) for x in t]; d.polygon([(8, 8), (W - 8, 8)] + right + [(W - x, y) for x, y in right[::-1]], fill=255)
    im = Image.new('RGB', (W, H), '#ddd2b8'); draw(ImageDraw.Draw(im), W, H); a = aged(im, .16); e = np.asarray(m.filter(ImageFilter.GaussianBlur(16))).astype(np.float32) / 255; a = np.where((e < .93)[..., None], np.array([74., 48, 30]) * (.8 + .4 * noise(H, W, 6)[..., None]), a); return Image.fromarray(a.clip(0, 255).astype(np.uint8)), np.asarray(m) > 127
def black(d, W, H): d.rectangle((W / 2 - 88, 0, W / 2 + 88, H), fill='#1c1a19'); d.rectangle((0, 330, W, 506), fill='#1c1a19')
def brothers(d, W, H):
    c, x, y, r = '#8e2320', W / 2, 270, 170
    for i in range(4): k = [(-34, -26), (34, -26), (78, -r), (-78, -r)]; ca, sa = [(1, 0), (0, 1), (-1, 0), (0, -1)][i]; d.polygon([(x + p * ca - q * sa, y + p * sa + q * ca) for p, q in k], fill=c)
    d.rectangle((x - 34, y - 28, x + 34, y + 28), fill=c); d.polygon([(x - 34, 640), (x + 34, 640), (x + 26, 930), (x, 1000), (x - 26, 930)], fill=c); d.rounded_rectangle((x - 130, 604, x + 130, 642), 16, fill=c); d.rectangle((x - 17, 510, x + 17, 606), fill=c); d.ellipse((x - 34, 466, x + 34, 526), fill=c)
for n, f in (('order', black), ('sword', brothers)): im, m = heater(f); study(n, .58, .03, .012, 460, 0, 60, im=im, mask=m, curve=.07)
# The seal, cast in wax
def wax():
    a = np.asarray(load('seal', 'RGBA').resize((820, 801), Image.LANCZOS))[..., 3].astype(np.float32) / 255; a = np.pad(a, 60); H, W = a.shape; m = blur(a, 22) > .035; g = Image.fromarray((~m * 255).astype(np.uint8)); b = Image.new('L', (W + 2, H + 2), 255); b.paste(g, (1, 1)); ImageDraw.floodfill(b, (0, 0), 128); m = np.asarray(b)[1:-1, 1:-1] != 128
    h = (blur(a, 2.2) * .5 + blur(a, 7) * .7) * .0045; gy, gx = np.gradient(h * 1000); s = np.clip(.86 - gx * .5 - gy * .7, .45, 1.5)[..., None] * (.92 + .14 * noise(H, W, 40)[..., None]); return Image.fromarray((np.array([122., 36, 26]) * s).clip(0, 255).astype(np.uint8)), m, h
im, m, h = wax(); study('seal', .13, .010, .006, 420, 0, 80, im=im, mask=m, height=h)
# Felt overshoes: a sole, and a cap over the toes. Everybody slides about in them
FELT = load('felt').resize((512, 512), Image.LANCZOS)
for n, col, seed in (('slipper1', (1.0, .97, .93), 1), ('slipper2', (.62, .6, .62), 2), ('slipper3', (.86, .68, .5), 3)):
    a = np.asarray(FELT).astype(np.float32) * np.array(col) * 1.3; pics[n] = Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((300, 300), Image.LANCZOS); r = np.random.default_rng(seed); S, K, L = 22, 16, .3; ph = r.random(4) * 6
    half = lambda s: .056 * np.power(np.clip(1 - np.abs(2 * s - 1) ** 3.2, 0, 1), .5) * (1 - .17 * np.exp(-((s - .62) / .16) ** 2) + .05 * np.exp(-((s - .25) / .15) ** 2)); lean = lambda s: .007 * np.sin(s * 2.6 + .3); P, T, I = [], [], []
    def surface(f, na, nb, flip=False):
        o = len(P); [(P.append(f(i / na, j / nb)), T.append((.03 + .94 * ((P[-1][0] + .07) / .14), .03 + .94 * (P[-1][2] / L + .5)))) for i in range(na + 1) for j in range(nb + 1)]
        for i in range(na):
            for j in range(nb): a, b = o + i * (nb + 1) + j, o + (i + 1) * (nb + 1) + j; q = [(a, b, b + 1), (a, b + 1, a + 1)]; I.extend([t[::-1] for t in q] if flip else q)
    e = lambda s: .004 + .992 * s; edge = lambda s, k, y: ((k * 2 - 1) * half(e(s)) + lean(s), y, (e(s) - .5) * L); sag = lambda s: .003 * np.sin(s * 7 + ph[0])
    surface(lambda s, k: edge(s, k, .012 + sag(s) - .003 * (1 - (2 * k - 1) ** 2)), S, 8, True); surface(lambda s, k: edge(s, k, 0), S, 8)
    for side in (0, 1): surface(lambda s, k: (edge(s, side, 0)[0] + (side * 2 - 1) * .002 * np.sin(np.pi * k), (.012 + sag(s)) * k, edge(s, side, 0)[2]), S, 4, side == 1)
    def cap(s, k, inn=0.): th = np.pi * k; top = .54 - .1 * np.sin(th) ** 2 + .01 * np.sin(5 * th + ph[1]); q = .004 + s * top; hh = (.018 + .046 * np.sin(np.pi / 2 * min(1, q / .5)) ** .8) * (1 + .07 * np.sin(q * 26 + ph[2]) * np.sin(th * 2 + ph[3])) - inn; w = half(q) * 1.03 - inn * .8; return (-np.cos(th) * w + lean(q), .010 + hh * np.sin(th) ** .75, (q - .5) * L)
    surface(cap, 13, K, True); surface(lambda s, k: cap(s, k, .005), 8, K); surface(lambda s, k: tuple(np.array(cap(1, k)) * (1 - s) + np.array(cap(1, k, .005)) * s + np.array((0, 0, .002 * np.sin(np.pi * s)))), 3, K, True)
    mesh(n, np.array(P, np.float32), np.array(T, np.float32), np.array(I))
W, H = 3072, 3072; spots = pack('studies', W, H, pics, 86); total = 0; pad = lambda b: b + b'\0' * (-len(b) % 4)
for n in order: # as modelsFrom in src/things.ts reads them
    P, N, T, I = shapes[n]; x, y, w, h = spots[n]; lo, size = P.min(0), np.ptp(P, axis=0) + 1e-9; uv = np.stack([(x + 1 + T[:, 0] * (w - 2)) / W, (y + 1 + T[:, 1] * (h - 2)) / H], 1); total += len(I); assert len(P) < 65536 and lo[1] > -1e-6, n
    bits.append(struct.pack('<II', len(P), I.size) + np.concatenate([lo, size]).astype('<f4').tobytes() + pad(np.round((P - lo) / size * 65535).astype('<u2').tobytes()) + np.round(uv.clip(0, 1) * 65535).astype('<u2').tobytes() + np.round(np.pad(N, ((0, 0), (0, 1))) * 127).astype(np.int8).tobytes() + pad(I.astype('<u2').tobytes())); print(f'{n:10}', len(I), 'triangles', size.round(3))
open(f'{out}/studies.bin', 'wb').write(b''.join(bits)); json.dump(dict(at=at, studies=order), open(f'{root}/src/gallery.json', 'w')); print(total, 'triangles', sum(map(len, bits)) // 1024, 'KB')
