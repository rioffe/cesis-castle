"""Paints nothing itself: takes the pictures made from tools/paintings.json (FLUX 3 Image Klein, run at home) and lays them on one sheet.
   python3 tools/pictures.py <folder with the pictures>     writes public/art/museum/pictures.webp, src/pictures.json, public/art/17*.webp and 20*.webp"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W, H = 4096, 2560
SIZE = dict(count=(736, 1070), s1=(448, 560), s2=(448, 560), s3=(448, 560), s4=(448, 560), castle=(1056, 704), winter=(704, 508), sea=(736, 480), wood=(448, 586), mill=(704, 499), river=(704, 440), still=(608, 518), rug=(832, 1190), rug2=(768, 768), runner=(400, 1250), tapestry=(784, 1090), paper=(512, 512))
CUT = dict(rug=.014, rug2=.01, runner=.006, tapestry=.018, paper=.08)
def pic(n): return Image.open(f'{src}/{n}.png').convert('RGB')
def cut(n, w, h):
    im = pic(n); m = CUT.get(n, .04); a, b = im.width * (1 - 2 * m), im.height * (1 - 2 * m)
    if a / b > w / h: a = b * w / h
    else: b = a * h / w
    x, y = (im.width - a) / 2, (im.height - b) / 2; return im.resize((w, h), Image.LANCZOS, box=(x, y, x + a, y + b))
def material(n, name, soft, bump, mirror):
    im = pic(name).resize((1024, 1024), Image.LANCZOS, box=(30, 30, 994, 994)); a = np.asarray(im).astype(np.float32)
    if mirror: a = (a + a[:, ::-1]) / 2; low = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(120))).astype(np.float32); a = a / low * low.mean((0, 1)); t = np.clip(np.minimum(np.arange(1024), 1023 - np.arange(1024)) / 60, 0, 1)[:, None, None]; a = a * (.5 + .5 * t) + a[::-1] * (.5 - .5 * t)
    a = a.clip(0, 255); l = np.asarray(Image.fromarray(a.mean(2).astype(np.uint8)).filter(ImageFilter.GaussianBlur(soft))).astype(np.float32) / 255; gx = (np.roll(l, -1, 1) - np.roll(l, 1, 1)) * bump; gy = (np.roll(l, -1, 0) - np.roll(l, 1, 0)) * bump
    Image.fromarray(a.astype(np.uint8)).save(f'{root}/public/art/{n}c.webp', quality=84, method=6); Image.fromarray(np.dstack([(127.5 - 127.5 * gx).clip(0, 255), (127.5 + 127.5 * gy).clip(0, 255), (l * 255)]).astype(np.uint8)).save(f'{root}/public/art/{n}n.webp', quality=86, method=6)
    print(name, 'mean', [round(float(x), 3) for x in ((a / 255) ** 2.2).reshape(-1, 3).mean(0)])
sheet = Image.new('RGB', (W, H), '#4a3a2a'); at = {}; shelves = []; y0 = 0
for n, (w, h) in sorted(SIZE.items(), key=lambda t: -t[1][1]):
    for s in shelves: # first shelf with room, on it or stacked in what is left under a shorter neighbour
        spot = next((q for q in s['gaps'] if q[2] >= w + 8 and q[3] >= h + 8), None)
        if spot: s['gaps'].remove(spot); x, y, a, b = spot; s['gaps'] += [(x + w + 8, y, a - w - 8, b), (x, y + h + 8, w + 8, b - h - 8)]; break
    else:
        x, y = 0, y0; y0 += h + 8; shelves.append(dict(gaps=[(w + 8, y, W - w - 8, h + 8)]))
    if y + h + 8 > H or x + w + 8 > W: raise SystemExit(f'no room for {n}: {x},{y}')
    im = cut(n, w, h); sheet.paste(im.resize((w + 8, h + 8)), (x, y)); sheet.paste(im, (x + 4, y + 4)); at[n] = [round((x + 5) / W, 5), round((x + w + 3) / W, 5), round((y + h + 3) / H, 5), round((y + 5) / H, 5)]
sheet.save(f'{root}/public/art/museum/pictures.webp', quality=86, method=6); json.dump(at, open(f'{root}/src/pictures.json', 'w')); print(len(at), 'pictures', os.path.getsize(f'{root}/public/art/museum/pictures.webp') // 1024, 'KB')
material('17', 'marble', 2, 2, False); material('20', 'damask', 1.2, 5, True)
