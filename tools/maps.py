"""Engraves the museum's two old maps the way it was done about 1575, and colours them by hand: Livonia (its coast from Natural Earth, public domain) and the castle and town of Wenden seen from the air (the castle from src/layout.ts, the town made up).
   node -e "import('./src/layout.ts').then(L => require('fs').writeFileSync('<folder>/layout.json', JSON.stringify(L)))"
   python3 tools/maps.py <folder with layout.json and land.json>     (land.json: ne_50m_land as GeoJSON)     writes public/art/museum/maps.webp"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); INK = (52, 34, 20); rng = np.random.default_rng(1575); tau = math.tau
F = '/System/Library/Fonts/Supplemental/'; FONT = dict(caps=('Hoefler Text.ttc', 0), it=('Hoefler Text.ttc', 2), chan=('Apple Chancery.ttf', 0), zap=('Zapfino.ttf', 0)); font = lambda k, px: ImageFont.truetype(F + FONT[k][0], px, index=FONT[k][1])
blur = lambda im, r: im.filter(ImageFilter.GaussianBlur(r)); arr = lambda im: np.asarray(im).astype(np.float32) / 255
def field(w, h, n, seed): r = np.random.default_rng(seed); return np.asarray(Image.fromarray((r.random((max(2, h // n + 2), max(2, w // n + 2))) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255

def soft(q, n=3):
    """Rounds the corners of a closed outline."""
    for _ in range(n): q = [z for a, b in zip(q, q[1:] + q[:1]) for z in ((a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75))]
    return q

class Plate:
    """A copper plate and the washes that go on it. Everything is drawn at twice the size."""
    def __init__(s, w, h): s.w, s.h = w, h; s.wash = Image.new('RGB', (w, h), (255, 255, 255)); s.ink = Image.new('L', (w, h)); s.d = ImageDraw.Draw(s.ink); s.c = ImageDraw.Draw(s.wash)
    def line(s, p, w=3, f=255, shake=.7):
        """A burin line: it swells and never runs quite straight."""
        p = [tuple(q) for q in p]
        for a, b in zip(p, p[1:]):
            n = max(1, int(math.dist(a, b) / 26)); last = a
            for i in range(1, n + 1): t = i / n; j = shake if i < n else shake * .4; q = (a[0] + (b[0] - a[0]) * t + rng.normal() * j, a[1] + (b[1] - a[1]) * t + rng.normal() * j); s.d.line([last, q], fill=f, width=max(1, round(w + rng.normal() * .5))); last = q
    def poly(s, p, col=None, w=3, f=255):
        """Hides what is behind it, takes a wash, and gets an outline."""
        p = [tuple(q) for q in p]; s.d.polygon(p, fill=0)
        if col: s.c.polygon(p, fill=col)
        if w: s.line(p + [p[0]], w, f)
    def hatch(s, p, gap=9, ang=0, w=2, f=190, part=1.0):
        """Shading: lines across a shape, some stopping short."""
        xs, ys = [q[0] for q in p], [q[1] for q in p]; x0, y0, x1, y1 = int(min(xs)) - 2, int(min(ys)) - 2, int(max(xs)) + 3, int(max(ys)) + 3
        if x1 - x0 < 3 or y1 - y0 < 3: return
        m = Image.new('L', (x1 - x0, y1 - y0)); ImageDraw.Draw(m).polygon([(a - x0, b - y0) for a, b in p], fill=255); l = Image.new('L', m.size); e = ImageDraw.Draw(l); R = math.hypot(*m.size); c, k = math.cos(ang), math.sin(ang); cx, cy = m.size[0] / 2, m.size[1] / 2
        for t in np.arange(-R / 2, R / 2, gap): t += rng.normal() * gap * .12; a = -R / 2 + R * (1 - part) * rng.random(); b = R / 2; e.line([(cx + c * a - k * t, cy + k * a + c * t), (cx + c * b - k * t, cy + k * b + c * t)], fill=f, width=w)
        s.ink.paste(ImageChops.lighter(s.ink.crop((x0, y0, x1, y1)), ImageChops.multiply(l, m)), (x0, y0)); s.d = ImageDraw.Draw(s.ink)
    def text(s, t, x, y, px, kind='caps', gap=0, turn=0, col=255, clear=7, anchor='m'):
        f = font(kind, px); W = sum(f.getlength(c) + gap for c in t) - gap if gap else f.getlength(t); im = Image.new('L', (int(W + px * 1.6), int(px * (4 if kind == 'zap' else 2.2)))); e = ImageDraw.Draw(im); q = px * .8; base = im.height * .62
        if gap:
            for c in t: e.text((q, base), c, font=f, fill=col, anchor='ls'); q += f.getlength(c) + gap
        else: e.text((q, base), t, font=f, fill=col, anchor='ls')
        off = 0 if anchor == 'm' else W / 2; im = im.rotate(turn, expand=True, resample=Image.BICUBIC); at = (int(x + off - im.width / 2), int(y - im.height / 2 - px * .08)); box = (*at, at[0] + im.width, at[1] + im.height)
        if clear: halo = blur(im.filter(ImageFilter.MaxFilter(2 * (clear // 2) + 1)), 3).point(lambda v: min(255, v * 2)); s.ink.paste(ImageChops.multiply(s.ink.crop(box), ImageChops.invert(halo)), at)
        s.ink.paste(ImageChops.lighter(s.ink.crop(box), im), at); s.d = ImageDraw.Draw(s.ink); return W
    def border(s, m, n, tick=True):
        w, h = s.w, s.h; s.d.rectangle([0, 0, w, m], fill=0); s.d.rectangle([0, h - m, w, h], fill=0); s.d.rectangle([0, 0, m, h], fill=0); s.d.rectangle([w - m, 0, w, h], fill=0)
        for q in ((0, 0, w, m), (0, h - m, w, h), (0, 0, m, h), (w - m, 0, w, h)): s.c.rectangle(q, fill=(255, 255, 255))
        for k, t in ((m, 4), (m - 34, 3), (m - 44, 9)): s.d.rectangle([k, k, w - k, h - k], outline=255, width=t)
        if tick:
            for ax, L in ((0, w - 2 * m), (1, h - 2 * m)):
                c = round(n * L / (w - 2 * m))
                for i in range(c):
                    a, b = m + L * i / c, m + L * (i + 1) / c
                    for lo, hi in ((m - 32, m - 2), (s.h - m + 2, s.h - m + 32) if ax == 0 else (s.w - m + 2, s.w - m + 32)):
                        q = [a, lo + 14, b, hi] if ax == 0 else [lo + 14, a, hi, b]; i % 2 and s.d.rectangle(q, fill=235)
    def finish(s, seed, w, h, folds, paper, strength=1.0):
        W, H = s.w, s.h; ink = s.ink; wash = blur(s.wash, 5); a = arr(paper.resize((W, H), Image.BICUBIC)); tone = a.mean((0, 1)); a = .72 * a + .28 * tone; a = a * np.array([.99, .955, .86])
        pool = .72 + .5 * field(W, H, 90, seed) * (.6 + .4 * field(W, H, 22, seed + 1)); c = arr(wash); a = a * (1 - (1 - c) * np.clip(pool * strength, 0, 1.1)[..., None]) # watercolour dries unevenly
        worn = np.clip(.8 + .45 * field(W, H, 130, seed + 2) - .22 * (field(W, H, 5, seed + 3) > .72), 0, 1); k = arr(blur(ink, .8)); k = np.clip(k * 1.12, 0, 1) * worn; ghost = arr(blur(ink, 9)) * .1; k = np.clip(k * .93 + ghost, 0, 1)[..., None]; a = a * (1 - k) + np.array(INK, np.float32) / 255 * k
        y, x = np.mgrid[0:H, 0:W].astype(np.float32); edge = np.minimum(np.minimum(x, W - x), np.minimum(y, H - y)) / W; brown = np.exp(-edge / .018) * (.5 + .6 * field(W, H, 200, seed + 4)); foxed = np.clip(field(W, H, 15, seed + 5) * field(W, H, 260, seed + 6) * 3 - 1.95, 0, 1); stain = np.clip(field(W, H, 620, seed + 7) - .62, 0, 1)
        d = (.3 * brown + .36 * foxed + .42 * stain)[..., None] * np.array([.55, .85, 1.25]); a = a * np.clip(1 - d, .2, 1)
        for f in folds[0]: t = x - f * W; a = a * (1 - .2 * np.exp(-(t / 4) ** 2) - .07 * np.exp(-(t / 46) ** 2))[..., None] + (.07 * np.exp(-((t - 8) / 5) ** 2))[..., None]
        for f in folds[1]: t = y - f * H; a = a * (1 - .2 * np.exp(-(t / 4) ** 2) - .07 * np.exp(-(t / 46) ** 2))[..., None] + (.07 * np.exp(-((t - 8) / 5) ** 2))[..., None]
        return Image.fromarray((a.clip(0, 1) * 255).astype('uint8')).resize((w, h), Image.LANCZOS)

GREEN, OCHRE, ROSE, RED, BLUE, STONE, BROWN, GOLD = (196, 214, 150), (240, 214, 140), (240, 188, 168), (214, 104, 78), (170, 206, 208), (236, 222, 194), (206, 170, 124), (240, 200, 92)
def tree(p, x, y, r):
    q = [(x + math.cos(a) * r * (.62 + .1 * math.sin(a * 5 + x)), y - r * .95 + math.sin(a) * r * .8) for a in np.linspace(0, tau, 14)[:-1]]; p.line([(x, y - r * .2), (x, y + r * .35)], 4); p.poly(q, (150, 180, 110), 3); p.hatch([(a, b) for a, b in q if a > x - r * .1] + [(x, y - r * .3)], 7, .5, 2, 200); p.d.line([(x, y + r * .36), (x + r * .9, y + r * .36)], fill=150, width=2)
def ship(p, x, y, s, flip=1):
    X = lambda a, b: (x + a * s * flip, y + b * s); hull = [X(-3.6, -.6), X(-3.4, 1), X(2.6, 1.1), X(3.6, -.9), X(2.4, -.6), X(2.2, -.1), X(-1.8, 0), X(-2, -1.1), X(-3.5, -1.2)]
    for m, h, r in ((-2.4, -3.6, .8), (-.2, -5.4, 1.25), (1.9, -4.2, .95)):
        p.line([X(m, 0), X(m, h)], 4)
        for y0, y1, k in ((h + .4, h + 1.7, .72), (h + 1.9, -1, 1)): q = [X(m - r * k, y0), X(m + r * k, y0), X(m + r * k * 1.3, (y0 + y1) / 2), X(m + r * k * 1.1, y1), X(m - r * k * .9, y1), X(m - r * k * .7, (y0 + y1) / 2)]; p.poly(q, (250, 240, 214), 3); p.hatch(q[3:] + q[:1], 7, 1.4, 2, 150, .6)
        p.poly([X(m, h), X(m + 1.1, h - .3), X(m + .8, h + .05), X(m + 1.1, h + .3), X(m, h + .3)], RED, 2)
    p.poly(hull, BROWN, 4); p.hatch(hull, 7, .02, 2, 220); p.line([X(3.4, -.8), X(5, -1.9)], 4)
    for i in range(7): a = -4.4 + i * 1.4; p.line([X(a, 1.3), X(a + .35, 1.05), X(a + .7, 1.3)], 3)
def monster(p, x, y, s):
    X = lambda a, b: (x + a * s, y + b * s)
    for cx, r in ((3.4, .9), (1.2, 1.25)): q = [X(cx + math.cos(a) * r, -math.sin(a) * r * 1.25) for a in np.linspace(0, math.pi, 12)] + [X(cx - math.cos(a) * r * .5, -math.sin(a) * r * .55) for a in np.linspace(0, math.pi, 9)]; p.poly(q, (180, 200, 160), 4); p.hatch(q, 7, .8, 2, 200); [p.line([X(cx + math.cos(a) * r, -math.sin(a) * r * 1.25), X(cx + math.cos(a + .1) * r * 1.22, -math.sin(a + .1) * r * 1.55)], 4) for a in np.linspace(.4, 2.7, 6)]
    head = [X(-.4, 0), X(-.7, -1.5), X(-1.3, -2.3), X(-2.4, -2.6), X(-3.7, -2.1), X(-3.9, -1.75), X(-2.9, -1.8), X(-3.6, -1.35), X(-2.6, -1.25), X(-2, -.9), X(-2.1, 0)]; p.poly(head, (180, 200, 160), 4); p.hatch(head[:3] + head[-2:], 7, .8, 2, 200); p.d.ellipse([*X(-2.65, -2.3), *X(-2.35, -2.02)], fill=255); p.line([X(-1.3, -2.3), X(-1, -3), X(-.8, -2), X(-.3, -2.3), X(-.5, -1.2)], 4); p.line([X(4.5, -.2), X(5.3, -1.6), X(4.7, -2.1), X(5.5, -1.9), X(6.2, -2.4), X(5.7, -1.5), X(4.8, 0)], 4)
    for i in range(8): a = -3 + i * 1.15; p.line([X(a, .3), X(a + .3, .05), X(a + .6, .3)], 3)
def compass(p, x, y, r):
    for k in range(32): a = k * tau / 32; p.d.line([(x + math.sin(a) * r * 1.02, y - math.cos(a) * r * 1.02), (x + math.sin(a) * r * 9, y - math.cos(a) * r * 9)], fill=60, width=2)
    p.d.ellipse([x - r, y - r, x + r, y + r], fill=0, outline=255, width=4); p.c.ellipse([x - r, y - r, x + r, y + r], fill=(250, 236, 196)); p.d.ellipse([x - r * .86, y - r * .86, x + r * .86, y + r * .86], outline=230, width=2)
    for k in [i for i in range(16) if i % 2] + [2, 6, 10, 14, 0, 4, 8, 12]:
        a = k * tau / 16; R = r * (.98 if k % 4 == 0 else .74 if k % 2 == 0 else .55); t = (x + math.sin(a) * R, y - math.cos(a) * R)
        for g in (-1, 1): m = (x + math.sin(a + g * tau / 16) * r * .2, y - math.cos(a + g * tau / 16) * r * .2); p.poly([(x, y), t, m], (RED if k % 4 == 0 else BLUE) if g > 0 else None, 2); g > 0 and p.hatch([(x, y), t, m], 5, a, 2, 230)
    p.poly([(x, y - r * 1.42), (x - r * .16, y - r * 1.12), (x, y - r * 1.02), (x + r * .16, y - r * 1.12)], RED, 3)
def shield(p, x, y, s, kind):
    q = [(x - s, y - s), (x + s, y - s), (x + s, y + s * .25), (x + s * .62, y + s * .9), (x, y + s * 1.3), (x - s * .62, y + s * .9), (x - s, y + s * .25)]; p.poly([(x + (a - x) * 1.16, y + (b - y) * 1.14) for a, b in q], GOLD, 4); p.poly(q, (255, 252, 240) if kind == 'order' else (214, 104, 78), 4)
    if kind == 'order': [p.poly(z, (90, 80, 78), 3) or p.hatch(z, 5, .8, 3, 255) for z in ([(x - s * .16, y - s * .98), (x + s * .16, y - s * .98), (x + s * .16, y + s * 1.12), (x, y + s * 1.24), (x - s * .16, y + s * 1.12)], [(x - s * .98, y - s * .3), (x + s * .98, y - s * .3), (x + s * .98, y + .02 * s), (x - s * .98, y + .02 * s)])]
    else:
        z = [(x - s * .8, y + s * .42), (x - s * .8, y - s * .1)] + [(x - s * .8 + s * 1.6 * i / 8, y - s * (.1 if (i // 1) % 2 else .26)) for i in range(9)] + [(x + s * .8, y + s * .42)]; p.poly(z, STONE, 3); p.hatch(z, 9, 0, 2, 190)
        for g in (-1, 1): p.poly([(x + g * s * .5 - s * .17, y + s * .42), (x + g * s * .5 - s * .17, y - s * .5), (x + g * s * .5, y - s * .82), (x + g * s * .5 + s * .17, y - s * .5), (x + g * s * .5 + s * .17, y + s * .42)], STONE, 3)
        p.poly([(x - s * .14, y + s * .42), (x - s * .14, y + .1 * s), (x, y - .06 * s), (x + s * .14, y + .1 * s), (x + s * .14, y + s * .42)], INK, 3)
def cartouche(p, x, y, w, h, rows, col=(250, 236, 196)):
    """Strapwork: a tablet in a frame of cut and curling leather."""
    L = [(-1, -.62), (-1.12, -.8), (-1.2, -1.02), (-1.02, -1.16), (-.84, -1.06), (-.6, -1.18), (-.3, -1.1), (-.14, -1.34), (0, -1.4)]; q = L + [(-a, b) for a, b in L[-2::-1]]; q = q + [(a, -b) for a, b in q[::-1]]; q = [(a, b if b < 0 else b * .93) for a, b in q]; P = [(x + a * w, y + b * h) for a, b in q]; p.poly(P, GOLD, 5); p.hatch(P, 10, .78, 2, 120, .7)
    for a in (-1, 1):
        for b in (-1, 1):
            c = (x + a * w * 1.06, y + b * h * .97); [p.d.arc([c[0] - r, c[1] - r, c[0] + r, c[1] + r], 0, 300, fill=255, width=4) for r in (h * .17, h * .1)]; p.d.ellipse([c[0] - 8, c[1] - 8, c[0] + 8, c[1] + 8], fill=255)
        e = [(x + a * w * 1.0, y - h * .5), (x + a * w * 1.17, y - h * .28), (x + a * w * 1.1, y), (x + a * w * 1.17, y + h * .28), (x + a * w * 1.0, y + h * .5)]; p.poly(e, ROSE, 4); p.hatch(e, 8, 1.2, 2, 200)
    inner = [x - w * .93, y - h * .88, x + w * .93, y + h * .84]; p.d.rectangle(inner, fill=0, outline=255, width=5); p.c.rectangle(inner, fill=col); p.d.rectangle([inner[0] + 11, inner[1] + 11, inner[2] - 11, inner[3] - 11], outline=230, width=2)
    for t, px, kind, dy, gap in rows: p.text(t, x, y + dy * h, px, kind, gap, clear=0)

# ==== Livonia
def livonia():
    W, H, M = 3400, 2660, 92; p = Plate(W, H); X0, X1, Y0, Y1 = 19.35, 29.35, 55.72, 59.98
    def at(lon, lat): # as true as a man on a horse could measure it
        lon, lat = lon + .10 * math.sin(lat * 2.1 + 1) + .05 * math.sin(lon * 3.1), lat + .055 * math.sin(lon * 1.7 + .6) + .02 * math.sin(lon * 5.3); return M + (lon - X0) / (X1 - X0) * (W - 2 * M), M + (Y1 - lat) / (Y1 - Y0) * (H - 2 * M)
    land = Image.new('L', (W, H)); dl = ImageDraw.Draw(land); rings = []
    for f in json.load(open(f'{src}/land.json'))['features']:
        g = f['geometry']
        for poly in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
            o = [q[:2] for q in poly[0]]
            if min(a for a, _ in o) > 31 or max(a for a, _ in o) < 18 or min(b for _, b in o) > 61 or max(b for _, b in o) < 54: continue
            q = []
            for a, b in zip(o, o[1:]):
                n = max(1, int(math.dist(a, b) / .035)) if 17 < a[0] < 32 and 54 < a[1] < 62 else 1; q += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
            q = [at(a + (.016 * rng.normal() if 17 < a < 32 else 0), b + (.008 * rng.normal() if 54 < b < 62 else 0)) for a, b in q]; dl.polygon(q, fill=255); rings.append(q)
    lakes = [[(27.0, 58.92), (27.5, 59.02), (28.0, 58.95), (27.92, 58.6), (27.66, 58.36), (27.72, 58.1), (27.98, 57.88), (27.74, 57.86), (27.48, 58.1), (27.5, 58.25), (27.2, 58.4), (27.36, 58.55), (27.02, 58.7)], [(25.95, 58.4), (26.1, 58.43), (26.16, 58.25), (26.06, 58.08), (25.95, 58.2)], [(25.12, 57.79), (25.3, 57.8), (25.33, 57.7), (25.18, 57.69)], [(26.95, 56.78), (27.1, 56.8), (27.08, 56.68), (26.94, 56.68)]]
    lakes = [[(x + 7 * math.sin(i * 1.9), y + 6 * math.sin(i * 2.3 + 1)) for i, (x, y) in enumerate(soft([at(a, b) for a, b in l], 2))] for l in lakes[:3]]; [dl.polygon(l, fill=0) for l in lakes]; A = arr(land); near = arr(blur(land, 24))
    # Washes: a stronger edge along each country's border, as colourists did
    C = np.ones((H, W, 3), np.float32); part = lambda q: arr(blur((lambda i: (ImageDraw.Draw(i).polygon([at(*z) for z in q], fill=255), i)[1])(Image.new('L', (W, H))), 5)); inner = lambda m: arr(blur(Image.fromarray((m * 255).astype('uint8')), 30))
    for q, c in (([(22.8, 60.3), (29.0, 60.3), (28.1, 59.4), (27.6, 58.95), (27.0, 58.75), (26.4, 58.55), (25.6, 58.62), (24.9, 58.55), (24.0, 58.45), (23.3, 58.4), (23.0, 58.8), (21.9, 58.7), (21.9, 59.4)], OCHRE), ([(21, 58.75), (23.0, 58.8), (23.3, 58.4), (23.4, 57.8), (21.4, 57.8)], ROSE), ([(24.0, 58.45), (24.9, 58.55), (25.6, 58.62), (26.4, 58.55), (27.0, 58.75), (27.6, 58.2), (27.6, 57.6), (28.1, 57.2), (28.2, 56.3), (27.7, 55.85), (26.5, 55.9), (25.6, 56.5), (24.4, 56.85), (23.95, 57.05), (24, 58)], GREEN), ([(20.6, 57.8), (22.7, 57.9), (23.95, 57.05), (24.4, 56.85), (25.6, 56.5), (26.5, 55.9), (25, 56.2), (24, 56.3), (22, 56.4), (20.7, 56.0)], (238, 196, 148)), ([(20.6, 56.0), (22, 56.4), (24, 56.3), (25, 56.2), (26.5, 55.85), (30, 55.9), (30, 55), (19, 55)], (214, 206, 220)), ([(27.7, 55.85), (28.2, 56.3), (28.1, 57.2), (27.6, 57.6), (27.6, 58.95), (28.1, 59.4), (29, 60.4), (31, 60), (31, 55)], (226, 214, 170))):
        m = part(q) * A; e = np.clip((1.02 - inner(m)) * 1.9, 0, 1); k = (m * (.34 + .8 * e))[..., None]; C *= 1 - np.clip(k, 0, 1) * (1 - np.array(c, np.float32) / 255)
    s = (1 - A) * np.clip(near * 2.4, 0, 1) ** .8; C *= 1 - (s * .85 + (1 - A) * .16)[..., None] * (1 - np.array(BLUE, np.float32) / 255); p.wash = Image.fromarray((C * 255).clip(0, 255).astype('uint8')); p.c = ImageDraw.Draw(p.wash)
    # The sea: short dashes, thicker in along the shore
    for y in range(M, H - M, 17):
        for x in range(M, W - M, 34):
            a = x + rng.normal() * 7 + (y // 17 % 2) * 17; j, i = min(H - 1, y), min(W - 1, max(0, int(a)))
            if A[j, i] < .5: p.d.line([(a, y), (a + 11 + 5 * rng.random(), y + rng.normal())], fill=88, width=2)
    row = (np.arange(H)[:, None] % 11 < 3) * (1 - A) * np.clip((near - .1) * 4, 0, .9); p.ink = ImageChops.lighter(p.ink, Image.fromarray((row * 255 * (.75 + .25 * field(W, H, 14, 3))).clip(0, 255).astype('uint8'))); p.d = ImageDraw.Draw(p.ink)
    for q in rings: p.line([z for z in q + [q[0]] if -200 < z[0] < W + 200 and -200 < z[1] < H + 200] if len(q) < 60 else [], 6)
    e = np.asarray(land.filter(ImageFilter.MaxFilter(7))).astype(int) - np.asarray(land.filter(ImageFilter.MinFilter(3))).astype(int); p.ink = ImageChops.lighter(p.ink, Image.fromarray(e.clip(0, 255).astype('uint8'))); p.d = ImageDraw.Draw(p.ink)
    # Rivers, two banks where they are wide
    for q, w in (([(30, 55.6), (28.7, 55.75), (27.6, 55.82), (26.5, 55.92), (26.0, 56.3), (25.75, 56.52), (25.1, 56.62), (24.5, 56.82), (24.1, 56.95), (24.0, 57.07)], 15), ([(25.8, 57.02), (26.2, 57.12), (26.65, 57.27), (26.72, 57.45), (26.35, 57.6), (26.0, 57.66), (25.62, 57.6), (25.4, 57.5), (25.18, 57.32), (24.85, 57.16), (24.5, 57.1), (24.26, 57.17)], 10), ([(25.16, 57.76), (24.9, 57.88), (24.36, 57.77)], 7), ([(24.3, 56.2), (24.2, 56.42), (23.75, 56.62), (23.78, 56.9), (24.0, 57.02)], 8), ([(22.6, 56.1), (22.2, 56.35), (22.0, 56.9), (21.65, 57.15), (21.56, 57.42)], 8), ([(25.7, 59.0), (25.3, 58.6), (24.9, 58.42), (24.48, 58.38)], 8), ([(26.12, 58.38), (26.7, 58.38), (27.2, 58.42)], 8), ([(27.72, 58.98), (28.2, 59.35), (28.05, 59.47)], 10), ([(29.6, 57.7), (28.4, 57.8), (27.95, 57.92)], 9), ([(26.9, 57.3), (27.3, 57.5), (27.5, 58.1)], 5)):
        z = []; q = [at(*a) for a in q]
        for a, b in zip(q, q[1:]): n = max(2, int(math.dist(a, b) / 16)); v = ((b[1] - a[1]) / math.dist(a, b), -(b[0] - a[0]) / math.dist(a, b)); z += [(a[0] + (b[0] - a[0]) * i / n + v[0] * 7 * math.sin(i * 1.1 + a[0]) * math.sin(math.pi * i / n), a[1] + (b[1] - a[1]) * i / n + v[1] * 7 * math.sin(i * 1.1 + a[0]) * math.sin(math.pi * i / n)) for i in range(n)]
        z.append(q[-1]); p.d.line(z, fill=255, width=w + 6, joint='curve'); p.d.line(z, fill=0, width=w, joint='curve'); p.c.line(z, fill=BLUE, width=w + 2, joint='curve')
    for l in lakes: p.poly(l, BLUE, 5); p.hatch(l, 10, 0, 2, 150)
    TOWNS = [('RIGA', 24.12, 56.96, 3, -1.15, .3), ('Wenden', 25.27, 57.32, 3, 1.25, .1), ('Wolmar', 25.45, 57.56, 2, 1.1, -.2), ('Derpt', 26.72, 58.4, 3, 0, 1.25), ('REVAL', 24.75, 59.42, 3, 0, 1.3), ('Narva', 28.18, 59.35, 3, 1.1, .4), ('Pernaw', 24.52, 58.42, 2, 1.1, .1), ('Vellin', 25.6, 58.36, 2, 0, 1.25), ('Hapsal', 23.56, 58.93, 2, 1.05, .1), ('Arensburg', 22.5, 58.27, 2, 0, 1.2), ('Dunemund', 23.98, 57.13, 1, -1.35, -.5), ('Mitaw', 23.72, 56.64, 2, -1.05, .2), ('Goldingen', 22.0, 56.96, 2, 1.35, .1), ('Windaw', 21.6, 57.38, 2, 1.15, .1), ('Libaw', 21.06, 56.5, 1, 1.05, 0), ('Kokenhusen', 25.45, 56.68, 2, .2, -1.4), ('Duneburg', 26.55, 55.98, 2, .2, -1.35), ('Marienburg', 27.05, 57.42, 2, 0, 1.2), ('Rositen', 27.33, 56.5, 2, 0, 1.2), ('Segewolt', 24.86, 57.12, 1, 0, 1.2), ('Ronneburg', 25.75, 57.1, 1, 0, 1.2), ('Walck', 26.05, 57.8, 1, 1.1, 0), ('Wittenstein', 25.56, 58.89, 2, 0, 1.2), ('Wesenberg', 26.35, 59.33, 2, 0, 1.2), ('Lemsel', 24.72, 57.5, 1, 0, 1.2), ('Salis', 24.42, 57.77, 1, 1.0, -.55), ('Bauske', 24.2, 56.38, 1, -1.1, 0), ('Tuckum', 23.15, 56.96, 1, 0, 1.2), ('Candaw', 22.75, 57.1, 1, 0, -1.35), ('Overpalen', 26.0, 58.68, 1, 1.3, -.1), ('Smilten', 26.02, 57.4, 1, 1.15, 0), ('Seswegen', 26.32, 56.96, 1, 0, 1.2), ('Lutzen', 27.75, 56.6, 1, 1.05, 0), ('PLESCOW', 28.3, 57.8, 3, 0, 1.35), ('Selburg', 26.0, 56.42, 1, 1.15, .1), ('Karkus', 25.6, 58.08, 1, -1.05, 0), ('Helmet', 26.02, 57.98, 1, 1.0, 0), ('Nienhusen', 27.42, 57.72, 1, 0, 1.2), ('Leal', 23.85, 58.68, 1, .8, 0), ('Padis', 24.15, 59.22, 1, .85, 0), ('Doblen', 23.2, 56.6, 1, 0, 1.2), ('Hasenpot', 21.55, 56.72, 1, 1.2, .1), ('Birsen', 24.75, 56.18, 1, 1.0, 0)]
    busy = [((2926, 2460), 400)] + [(at(a, b), 74 + 14 * s) for _, a, b, s, *_ in TOWNS]; free = lambda x, y, r=0: all(abs(x - q[0]) > d + r or abs(y - q[1]) > d * .8 + r for q, d in busy) and M + 20 < x < W - M - 20 and M + 40 < y < H - M - 20 and A[int(min(H - 1, y)), int(min(W - 1, x))] > .5 and near[int(min(H - 1, y)), int(min(W - 1, x))] > .85
    names = [('LIVONIA', 26.85, 56.76, 92, 36, 0), ('ESTHIA', 25.35, 59.14, 70, 34, 0), ('CVRLANDIA', 22.72, 56.76, 54, 10, 0), ('SEMIGALLIA', 24.75, 56.44, 40, 6, 7), ('LETTIA', 26.75, 57.74, 44, 14, 0), ('OSILIA', 22.45, 58.5, 40, 6, 0), ('LITVANIAE  PARS', 23.4, 55.93, 52, 20, 0), ('RVSSIAE', 28.55, 57.3, 58, 16, 0), ('PARS', 28.55, 57.08, 48, 18, 0), ('INGRIA', 28.75, 59.12, 44, 12, 0), ('WIRLAND', 26.75, 59.08, 34, 8, 0), ('HARRIA', 24.45, 59.0, 32, 8, 0), ('ODENPE', 26.5, 58.08, 32, 6, 0)]
    for t, a, b, z, g, _ in names: x, y = at(a, b); n = len(t) * (z * .72 + g) / 2; busy += [((x - n + 60 + i * 100, y), 78) for i in range(int(2 * n / 100) + 1)]
    marks = [] # molehills and woods, each lit from the left
    for _ in range(5200):
        x, y = rng.random() * W, rng.random() * H; t = field_wood[int(y) % 2660, int(x) % 3400]
        if not free(x, y) or any(abs(x - a) < 34 and abs(y - b) < 30 for a, b, _ in marks): continue
        if t > .57: marks.append((x, y, 'tree'))
        elif t < .37: marks.append((x, y, 'hill'))
        elif rng.random() < .05: marks.append((x, y, 'grass'))
    for x, y, k in sorted(marks, key=lambda q: q[1]):
        if k == 'tree': tree(p, x, y, 17 + 5 * rng.random())
        elif k == 'grass': [p.d.line([(x + i * 6, y), (x + i * 8, y - 10)], fill=170, width=2) for i in (-1, 0, 1)]
        else: r = 24 + 12 * rng.random(); q = [(x - r, y)] + [(x + math.cos(a) * r * .95, y - math.sin(a) * r * .85 * (1 + .1 * math.sin(a * 7 + x))) for a in np.linspace(math.pi * .94, math.pi * .06, 9)] + [(x + r, y)]; p.poly(q, (214, 188, 140), 0); p.line(q, 4); [p.d.line([(x + r * (.1 + .16 * i), y - r * (.82 - .11 * i)), (x + r * (.3 + .13 * i), y - r * .1)], fill=205, width=2) for i in range(5)]
    for t, a, b, z, g, turn in names: x, y = at(a, b); p.text(t, x, y, z, 'caps', g, turn, clear=11)
    for t, a, b, z, g, turn, k in (('MARE  BALTICVM', 20.72, 58.05, 62, 14, 78, 'caps'), ('vulgo  de Oost See', 21.12, 57.72, 46, 0, 78, 'chan'), ('SINVS  LIVONICVS', 23.5, 57.72, 44, 7, 74, 'caps'), ('Sinus  Finnicus', 24.4, 59.75, 62, 6, 0, 'chan'), ('Lacus Peibas', 27.62, 58.72, 34, 0, -28, 'it'), ('Duna fl.', 25.05, 56.74, 30, 0, 12, 'it'), ('Aa fl.', 26.98, 57.38, 28, 0, 0, 'it'), ('DAGO', 22.62, 58.9, 30, 5, 0, 'caps'), ('Domesnes', 22.55, 57.88, 30, 0, 0, 'it'), ('Runo', 23.25, 57.93, 26, 0, 0, 'it'), ('Mona', 23.28, 58.7, 24, 0, 0, 'it')): x, y = at(a, b); p.text(t, x, y, z, k, g, turn, clear=9)
    for t, a, b, s, dx, dy in sorted(TOWNS, key=lambda q: -q[2]): # a town is a few towers in a huddle, more of them if it matters
        x, y = at(a, b); u = 11 + 2.2 * s
        for i, (ox, hh) in enumerate({1: [(0, 2.3)], 2: [(-.95, 1.7), (.85, 2.6)], 3: [(-1.7, 1.9), (1.7, 2.1), (-.1, 3.4), (.85, 1.6)]}[s]):
            c = x + ox * u; q = [(c - u * .5, y), (c - u * .5, y - u * hh * .62), (c + u * .5, y - u * hh * .62), (c + u * .5, y)]; p.poly(q, (244, 222, 206), 3); p.hatch([(c, y), (c, y - u * hh * .62), q[2], q[3]], 5, 1.57, 2, 230); p.poly([(c - u * .66, y - u * hh * .62), (c, y - u * hh * 1.12), (c + u * .66, y - u * hh * .62)], RED, 3); p.d.line([(c, y - u * hh * 1.12), (c, y - u * hh * 1.12 - 9)], fill=255, width=3)
        if s > 1: q = [(x - u * 1.5 * s / 2, y + 3), (x - u * 1.5 * s / 2, y - u * .5), (x + u * 1.5 * s / 2, y - u * .5), (x + u * 1.5 * s / 2, y + 3)]; p.poly(q, STONE, 3); p.hatch(q, 7, 0, 2, 170)
        p.d.ellipse([x - 6, y + 4, x + 6, y + 16], fill=0, outline=255, width=3)
        z = 30 + 5 * s; p.text(t, x + dx * (len(t) * z * .27 + 6 + (18 if dy < .9 and abs(dx) > .5 else 0)), y + (dy * 32 if dy > 0 else dy * 46) + (4 if abs(dx) > .5 else 0), z, 'caps' if t.isupper() else 'it', 1 if t.isupper() else 0, clear=7)
    compass(p, 350, 2290, 112); ship(p, 1290, 420, 23); ship(p, 340, 1850, 25, -1); ship(p, 2560, 230, 15); monster(p, 270, 1300, 25)
    cartouche(p, 565, 425, 370, 205, [('LIVONIAE', 80, 'caps', -.52, 14), ('NOVA DESCRIPTIO', 42, 'caps', -.14, 6), ('cum finitimis regionibus', 38, 'chan', .15, 0), ('ex veterum schedis accurate delineata', 29, 'it', .4, 0), ('ANNO  M . D . LXXV', 31, 'caps', .64, 4)]); shield(p, 215, 960, 62, 'order')
    x, y = 2626, H - 190; p.d.rectangle([x - 60, y - 88, x + 660, y + 62], fill=0, outline=255, width=4); p.c.rectangle([x - 60, y - 88, x + 660, y + 62], fill=(250, 236, 196)); p.text('Milliaria Germanica communia', x + 300, y - 50, 38, 'it', clear=0)
    for i in range(10): p.d.rectangle([x + i * 60, y + 2, x + i * 60 + 60, y + 18], fill=255 if i % 2 else 0, outline=255, width=3); i % 5 or p.text(str(i or 0), x + i * 60, y + 40, 30, clear=0)
    p.text('10', x + 600, y + 40, 30, clear=0); p.line([(x, y - 4), (x + 300, y - 22), (x + 600, y - 4)], 3); p.border(M, 40)
    for t, x, y, turn in (('SEPTENTRIO', W / 2, 24, 0), ('MERIDIES', W / 2, H - 24, 0), ('OCCIDENS', 24, H / 2, 90), ('ORIENS', W - 24, H / 2, -90)): p.text(t, x, y, 34, 'caps', 12, turn, clear=0)
    return p

# ==== The castle and town of Wenden, from the south
def wenden():
    W, H, M = 3400, 2468, 92; p = Plate(W, H); L = json.load(open(f'{src}/layout.json')); s = 11.2; EY = .60; CX, TOP = -112, 885; jobs = []
    def at(x, y, z): return M + (x - CX) * s, TOP + (z + 72) * s * EY - y * s * 1.08
    add = lambda z, f: jobs.append((z, f)); g0 = lambda x, z: 0
    # Ground: meadow, fields in strips, a town floor, roads
    p.c.rectangle([0, 560, W, H], fill=(226, 230, 178)); p.c.rectangle([0, 0, W, 560], fill=(214, 230, 232)); sky = p
    for i in range(6): cx, cy, r = 560 + i * 470 + rng.normal() * 60, 210 + 90 * rng.random(), 60 + 40 * rng.random(); [p.line([(cx + k * r * .8 + math.cos(a) * r * .6, cy + math.sin(a) * r * .34) for a in np.linspace(math.pi, tau, 7)], 3, 130) for k in (-1, 0, 1)]; p.line([(cx - r * 1.5, cy + 6), (cx + r * 1.6, cy + 6)], 3, 110)
    for y in range(M, 430, 15): p.d.line([(M, y), (W - M, y + rng.normal() * 2)], fill=int(55 * (1 - (y - M) / 340) + 14), width=2)
    for base, h, n, c, f in ((505, 95, 7, (196, 210, 200), 130), (575, 80, 9, (204, 216, 176), 170), (655, 60, 8, (214, 222, 160), 210)): # hills one behind another
        q = [(x, base - h * (.5 + .5 * math.sin(x / W * n * 2 + base) * math.sin(x / W * n * .7 + 2))) for x in range(M, W - M + 1, 40)]; p.poly([(M, 800)] + q + [(W - M, 800)], c, 0); p.line(q, 4, f + 40)
        for i, (x, y) in enumerate(q): [p.d.line([(x + j * 11, y + 8 + j * 3), (x + j * 11 + 16, y + 26 + j * 5)], fill=f, width=2) for j in range(3)]; i % 2 and rng.random() < .55 and tree(p, x, y + 30, 13 + (base - 480) * .06)
    river = [(M, 712), (420, 742), (820, 700), (1250, 728), (1720, 688), (2200, 716), (2700, 676), (W - M, 702)]; sm = [(x, np.interp(x, *zip(*river)) + 9 * math.sin(x / 70)) for x in range(M, W - M + 1, 20)]; p.poly(sm + [(x, y + 44) for x, y in sm[::-1]], BLUE, 0); p.line(sm, 5); p.line([(x, y + 44) for x, y in sm], 5); [p.d.line([(x + rng.random() * 14, y + 8 + 9 * k), (x + 26, y + 8 + 9 * k)], fill=150, width=2) for x, y in sm for k in range(4) if rng.random() < .6]; p.text('Treider  Aa  fluvius', 800, 733, 44, 'chan', clear=11)
    ship(p, 2230, 728, 9)
    for (x0, z0, w, h, a), c in (((-108, -52, 34, 20, .1), OCHRE), ((-106, -28, 26, 22, -.1), GREEN), ((60, -58, 40, 18, .12), OCHRE), ((104, -56, 36, 24, 0), (222, 200, 130)), ((62, -36, 32, 20, .1), GREEN), ((140, -26, 26, 30, 0), OCHRE), ((-108, 120, 40, 24, .05), (222, 200, 130)), ((-104, 92, 24, 20, 0), OCHRE)):
        R = lambda u, v: at(x0 + u * w - v * a * h, 0, z0 + v * h + u * a * w); q = [R(0, 0), R(1, 0), R(1, 1), R(0, 1)]; p.poly(q, c, 3, 170); [p.d.line([R(i / 12, 0), R(i / 12, 1)], fill=120, width=2) for i in range(1, 12)]
    town = [(66, 46), (92, 34), (128, 22), (158, 40), (166, 82), (150, 122), (112, 138), (70, 134), (44, 122), (52, 84)]; p.poly([at(a, 0, b) for a, b in town], (240, 224, 186), 0)
    for q, w in (([(168, 86), (140, 84), (112, 86), (84, 84), (56, 90)], 26), ([(112, 24), (110, 56), (112, 86), (108, 138), (112, 160)], 24), ([(-15, 40), (-14, 70), (0, 96), (30, 104), (56, 100)], 24), ([(-14, 70), (-30, 110), (-44, 160)], 24), ([(108, 24), (100, -20), (112, -74)], 20)): z = [at(a, 0, b) for a, b in q]; p.d.line(z, fill=150, width=w + 5, joint='curve'); p.d.line(z, fill=0, width=w, joint='curve'); p.c.line(z, fill=(246, 230, 194), width=w, joint='curve')
    # The mound and the ditch, in hachures
    c0 = (4, -4); mound = [(-34, -52), (-12, -66), (22, -46), (50, -20), (48, 10), (38, 42), (16, 50), (-14, 40), (-42, 32), (-46, 0)]; mound = soft([(4 + (a - 4) * 1.06, -4 + (b + 4) * 1.06) for a, b in mound], 2)
    def ring(q): z = []; [z.extend([(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in np.linspace(0, 1, 5)[:-1]]) for a, b in zip(q, q[1:] + q[:1])]; return z
    out = lambda q, k: (c0[0] + (q[0] - c0[0]) * k, c0[1] + (q[1] - c0[1]) * k); moat = [at(*(lambda u: (u[0], -1, u[1]))(out(q, 1.36))) for q in ring(mound)]; p.poly(moat, BLUE, 4); p.hatch(moat, 11, 0, 2, 135)
    inn = [at(*(lambda u: (u[0], 0, u[1]))(out(q, 1.17))) for q in ring(mound)]; p.poly(inn, (206, 214, 150), 4)
    for q in ring(mound): a, b = out(q, 1.03), out(q, 1.155); p.line([at(a[0], 1.5, a[1]), at(b[0], 0, b[1])], 3, 170, 1)
    # ---- Things that stand up
    def face(q, col, shade): p.poly(q, col, 3); shade and p.hatch(q, 7, 1.57 if shade == 1 else .7, 2, 215)
    tint = lambda c, k: tuple(int(v * k) for v in c)
    def wall(a, b, y0, y1, col=STONE, teeth=True, t=2.4):
        n = max(1, int(math.dist(a, b) / 6)); 
        for i in range(n):
            u, v = [a[k] + (b[k] - a[k]) * i / n for k in (0, 1)], [a[k] + (b[k] - a[k]) * (i + 1) / n for k in (0, 1)]
            def f(u=u, v=v, i=i):
                q = [at(u[0], y0, u[1]), at(v[0], y0, v[1]), at(v[0], y1, v[1]), at(u[0], y1, u[1])]; steep = abs(b[1] - a[1]) > abs(b[0] - a[0]) * 1.1; p.poly(q, tint(col, .86 if steep else 1), 0); steep and p.hatch(q, 7, 1.57, 2, 190)
                p.line([q[0], q[1]], 3); i == 0 and p.line([q[0], q[3]], 3); i == n - 1 and p.line([q[1], q[2]], 3); [p.d.line([(lambda A, B, r: (A[0] + (B[0] - A[0]) * r, A[1] + (B[1] - A[1]) * r))(q[3], q[2], r), (lambda A, B, r: (A[0] + (B[0] - A[0]) * r + 12, A[1] + (B[1] - A[1]) * r))(q[3], q[2], r)], fill=0, width=1) for r in ()]
                for j in range(3 if teeth else 0): r0, r1 = (j + .1) / 3, (j + .65) / 3; A, B = [(q[3][0] + (q[2][0] - q[3][0]) * r, q[3][1] + (q[2][1] - q[3][1]) * r) for r in (r0, r1)]; p.poly([A, B, (B[0], B[1] - 13), (A[0], A[1] - 13)], col, 3)
                p.line([q[3], q[2]], 3); mx, my = (q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2; [p.d.line([(mx + rng.normal() * 16, my + rng.normal() * 14)] * 2, fill=0) for _ in range(0)]; [(lambda x, y: p.d.line([(x, y), (x + 9, y)], fill=150, width=2))(mx + rng.normal() * 15, my + rng.normal() * abs(q[0][1] - q[3][1]) * .22) for _ in range(5)]
            add(max(u[1], v[1]), f)
    def tower(c, r, y0, y1, roof, col=STONE, flag=False, name=None):
        def f():
            n = 24; top = [at(c[0] + math.cos(a) * r, y1, c[1] + math.sin(a) * r) for a in np.linspace(0, math.pi, n)]; bot = [at(c[0] + math.cos(a) * r, y0, c[1] + math.sin(a) * r) for a in np.linspace(math.pi, 0, n)]; p.poly(top + bot, col, 4)
            for k in np.linspace(.05, .95, 15): a = math.acos(max(-1, min(1, k * 2 - 1))); x, z = c[0] + math.cos(a) * r, c[1] + math.sin(a) * r; k > .52 and p.line([at(x, y0 + (y1 - y0) * (0 if k > .66 else .12 * rng.random()), z), at(x, y1, z)], 2, 215); k > .8 and p.line([at(x + .22, y0, z), at(x + .22, y1, z)], 2, 215)
            for hy in np.arange(y0 + 2, y1 - 1, 2.1): [(lambda a: p.line([at(c[0] + math.cos(a) * r, hy, c[1] + math.sin(a) * r), at(c[0] + math.cos(a - .2) * r, hy, c[1] + math.sin(a - .2) * r)], 2, 150))(math.pi * (.45 + .5 * rng.random())) for _ in range(3)]
            for hy in (y0 + (y1 - y0) * .42, y0 + (y1 - y0) * .72):
                for a in (1.15, 1.95): x, y = at(c[0] + math.cos(a) * r, hy, c[1] + math.sin(a) * r); p.d.rectangle([x - 6, y - 20, x + 6, y + 8], fill=255)
            p.line([at(c[0] + math.cos(a) * r * 1.04, y1 - 1.6, c[1] + math.sin(a) * r * 1.04) for a in np.linspace(0, math.pi, n)], 4)
            R = r * 1.14; rim = [at(c[0] + math.cos(a) * R, y1, c[1] + math.sin(a) * R) for a in np.linspace(0, math.pi, n)]
            if roof: tip = at(c[0], y1 + roof, c[1]); p.poly(rim + [tip], RED, 4); [p.line([rim[i], tip], 2, 215) for i in range(1, 9)]; [p.line([rim[i], (tip[0] + (rim[i][0] - tip[0]) * .3, tip[1] + (rim[i][1] - tip[1]) * .3)], 2, 130) for i in range(10, n - 1, 2)]; p.line([tip, (tip[0], tip[1] - 34)], 4); flag and p.poly([(tip[0], tip[1] - 62), (tip[0] + 58, tip[1] - 54), (tip[0] + 40, tip[1] - 44), (tip[0] + 58, tip[1] - 32), (tip[0], tip[1] - 34)], (255, 250, 236), 3); flag and p.line([(tip[0], tip[1] - 34), (tip[0], tip[1] - 66)], 4)
            else:
                full = [at(c[0] + math.cos(a) * r, y1, c[1] + math.sin(a) * r) for a in np.linspace(0, tau, 40)]; p.poly(full, (214, 200, 170), 4)
                for a in np.linspace(0, tau, 15)[:-1]: x, y = at(c[0] + math.cos(a) * r, y1, c[1] + math.sin(a) * r); p.poly([(x - 9, y + 2), (x - 9, y - 18), (x + 9, y - 18), (x + 9, y + 2)], col, 3)
            if name in ('A', 'B'): p.text(name, *at(c[0], y1 * .25, c[1] + r), 38, 'caps', clear=13)
        add(c[1] + r * .8, f)
    def house(c, w, d, h, r, ang=0., wallc=(246, 232, 206), roofc=RED, win=2, steps=False, z=None, chimney=True):
        """w along its ridge."""
        co, si = math.cos(ang), math.sin(ang); X = lambda u, v, y: at(c[0] + u * co - v * si, y, c[1] + u * si + v * co)
        def f():
            u, v = w / 2, d / 2; faces = [((-u, v), (u, v)), ((u, v), (u, -v)), ((u, -v), (-u, -v)), ((-u, -v), (-u, v))]; norm = [(-si, co), (co, si), (si, -co), (-co, -si)]
            for i in sorted(range(4), key=lambda i: norm[i][1]):
                if norm[i][1] < .03: continue
                a, b = faces[i]; q = [X(*a, 0), X(*b, 0), X(*b, h), X(*a, h)]
                if i % 2: q = q[:3] + [X((a[0] + b[0]) / 2, 0, h + r)] + q[3:]
                dark = norm[i][0] > .25; p.poly(q, tint(wallc, .88 if dark else 1), 3); dark and p.hatch(q, 7, 1.57, 2, 200)
                L = math.dist(a, b); k = max(1, int(L / 3.6)) if win else 0
                for fl in range(1 if h < 5 else 2):
                    for j in range(k): t = (j + .5) / k; x, y = X(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h * (.45 if h < 5 else (.25, .68)[fl])); p.d.rectangle([x - 5, y - 9, x + 5, y + 7], fill=235)
            o = .5; q = [X(-u - o, v + o, h - .3), X(u + o, v + o, h - .3), X(u + o, 0, h + r), X(-u - o, 0, h + r)]; back = [X(-u - o, -v - o, h - .3), X(u + o, -v - o, h - .3), q[2], q[3]]
            for z, no in sorted(((q, co), (back, -co)), key=lambda t: t[1]):
                if no * (h + 9) * .6 + .55 < 0: continue
                p.poly(z, roofc if no > 0 else tint(roofc, .86), 3); m = max(3, int(w / 1.1)); [p.d.line([(z[0][0] + (z[1][0] - z[0][0]) * j / m, z[0][1] + (z[1][1] - z[0][1]) * j / m), (z[3][0] + (z[2][0] - z[3][0]) * j / m, z[3][1] + (z[2][1] - z[3][1]) * j / m)], fill=165, width=2) for j in range(1, m)]
            if chimney: x, y = X(u * .45, 0, h + r); p.poly([(x - 7, y + 8), (x - 7, y - 24), (x + 7, y - 24), (x + 7, y + 8)], ROSE, 3)
        add((c[1] + max(abs(w / 2 * si), abs(d / 2 * co)) * .55) if z is None else z, f)
    T = L['TOWERS']; tc = lambda k: T[k]['c']
    tower(tc('west'), 8.6, 0, 23, 13, flag=True, name='A'); tower(tc('south'), 7.4, 0, 25, 12, flag=True, name='B'); tower(tc('north'), 7.5, 0, 17, 10, name='C'); tower(tc('outer'), 7.9, 0, 12, 0); tower(tc('lademacher'), 6.4, 0, 17, 0, name='E')
    A = 20 * math.pi / 180; wing = (244, 230, 204) # the convent: four ranges round a court
    house((22, 14), 34, 11, 13, 7, A + math.pi / 2, wing, win=3); house((0, 24), 26, 10, 13, 7, A, wing, win=3); house((-15, -10), 40, 9, 12, 6, A + math.pi / 2 + .02, wing, win=3); house((9, -18), 34, 10, 13, 7, .75, wing, win=3); house((30, -8), 22, 11, 14, 9, A, (250, 238, 214), win=2)
    q = [w['pts'] for w in L['WALLS'] if w['id'] in ('west curtain', 'north enclosure', 'bailey wall, east')]
    for w in q:
        for a, b in zip(w, w[1:]): wall(a, b, 0, 6.5)
    for a, b in (((-7, -51), (28, -28)), ((-60, 40), (-94, 98)), ((-94, 98), (-60, 126)), ((-60, 126), (20, 136)), ((20, 136), (46, 127))): wall(a, b, 0, 6.5)
    for c in ((-94, 98), (-60, 126), (-18, 131), (46, 127), (67, 78)): tower(c, 3.8, 0, 9.5, 5)
    for a, b in zip(town, town[1:]): (a[0] < 60 and b[0] < 60) or wall(a, b, 0, 6)
    for c in town[1:8]: tower(c, 3.4, 0, 9, 5)
    for c, n in (((112, 138), 'F'), ((166, 84), 'G')): house(c, 9, 8, 12, 6, math.pi / 2, STONE, chimney=False, win=1); add(c[1] + 9, lambda c=c, n=n: p.text(n, *at(c[0], 3.5, c[1] + 4), 36, 'caps', clear=11))
    # St John's, and the houses along the streets
    house((86, 106), 34, 15, 11, 10, .06, (248, 238, 214), win=6, chimney=False); house((66, 105), 9, 9, 24, 0.1, .06, (248, 238, 214), win=1, chimney=False, z=113)
    def spire(): b = [at(66 + a, 24, 105 + c) for a, c in ((-5, 5), (5, 5), (5, -5), (-5, -5))]; t = at(66, 49, 105); p.poly([b[0], b[1], t], (150, 176, 160), 4); p.poly([b[1], b[2], t], (120, 146, 132), 3); p.hatch([b[1], b[2], t], 6, 1.4, 2, 220); p.line([t, (t[0], t[1] - 40)], 4); p.line([(t[0] - 13, t[1] - 25), (t[0] + 13, t[1] - 25)], 4); p.text('D', *at(66, 6, 110), 38, 'caps', clear=13)
    add(113.2, spire); rows = [(40, 92, 6), (56, 92, 6), (71, 92, 6), (95, 118, 6), (110, 118, 6), (124, 118, 6)]; inside = lambda x, z: sum((a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(town, town[1:] + town[:1])) % 2
    for z in (38, 50, 62, 74, 94, 106, 118, 129):
        x = 58 + 5 * rng.random()
        while x < 164:
            w = 7 + 4.5 * rng.random(); cx = x + w / 2; x += w + 1.2 + (3 if rng.random() < .2 else 0)
            if not all(inside(cx + a, z + b) for a in (-6, 6) for b in (-6, 6)) or abs(cx - 111) < 6 or (56 < cx < 108 and 92 < z < 119) or (abs(cx - 90) < 13 and z < 42) : continue
            gable = rng.random() < .5; house((cx, z + rng.normal() * .8), 8.5 if gable else w, w * .9 if gable else 7.5, 4 + 2.6 * rng.random(), 4 + 1.6 * rng.random(), (math.pi / 2 if gable else 0) + rng.normal() * .04, [(246, 232, 206), (240, 214, 180), (250, 240, 220), (232, 206, 170)][int(rng.integers(4))], [RED, RED, (206, 122, 84), (190, 150, 104)][int(rng.integers(4))])
    for c, w in (((-60, 84), 13), ((-40, 98), 11), ((-20, 108), 14), ((4, 112), 12), ((26, 116), 12), ((-72, 100), 10), ((44, 72), 12), ((34, 88), 10), ((92, 22), 16)): house(c, w, 8, 4.5, 5, rng.normal() * .2, roofc=(196, 160, 110))
    for _ in range(900): # trees where nothing else is
        x, z = -108 + 280 * rng.random(), -66 + 225 * rng.random(); k = field_wood[int(z * 8) % 2660, int(x * 9) % 3400]
        if k < .5 or inside(x, z) or math.hypot((x - 2) / 72, (z + 2) / 76) < 1 or (-96 < x < 60 and 40 < z < 136) or (x < -60 and z < 0) or (55 < x < 172 and -62 < z < 6) or abs(x + 40) < 12 or math.hypot(x + 88, z - 14) < 14 or z > 143 or any(math.hypot(x - a, z - b) < 7 for _, _, a, b in placed): continue
        placed.append((0, 0, x, z)); add(z, lambda x=x, z=z: tree(p, *at(x, 0, z), 34 + 8 * rng.random()))
    def bridge(): q = [at(-17.5, .5, 40), at(-13, .5, 40), at(-11, .5, 70), at(-15.5, .5, 70)]; p.poly(q, BROWN, 4); [p.line([(q[0][0] + (q[3][0] - q[0][0]) * t, q[0][1] + (q[3][1] - q[0][1]) * t), (q[1][0] + (q[2][0] - q[1][0]) * t, q[1][1] + (q[2][1] - q[1][1]) * t)], 2, 200) for t in np.linspace(.06, .94, 13)]
    add(41, bridge)
    def mill(): x, y = at(-88, 0, 20); q = [(x - 34, y), (x - 26, y - 92), (x, y - 126), (x + 26, y - 92), (x + 34, y)]; p.poly(q, BROWN, 4); p.hatch(q[2:], 8, 1.57, 2, 210); [(p.line([(x, y - 92), (x + math.cos(a) * 96, y - 92 + math.sin(a) * 96)], 4), p.poly([(x + math.cos(a) * 26 , y - 92 + math.sin(a) * 26), (x + math.cos(a) * 96, y - 92 + math.sin(a) * 96), (x + math.cos(a + .2) * 98, y - 92 + math.sin(a + .2) * 98), (x + math.cos(a + .6) * 32, y - 92 + math.sin(a + .6) * 32)], (250, 242, 220), 3)) for a in (.5, .5 + tau / 4, .5 + tau / 2, .5 + tau * .75)]
    add(20, mill)
    def rider(x, z, c): # somebody on the road
        x, y = at(x, 0, z); p.poly([(x - 24, y - 14), (x - 28, y - 34), (x - 10, y - 38), (x + 14, y - 36), (x + 24, y - 52), (x + 34, y - 46), (x + 24, y - 32), (x + 18, y - 14)], (176, 130, 92), 3); [p.line([(x + a, y - 16), (x + a + b, y + 6)], 5) for a, b in ((-20, -4), (-14, 5), (12, -4), (17, 6))]; p.poly([(x - 7, y - 34), (x - 9, y - 62), (x + 7, y - 62), (x + 8, y - 34)], c, 3); p.d.ellipse([x - 7, y - 78, x + 7, y - 63], fill=0, outline=255, width=3); p.line([(x - 12, y - 77), (x + 12, y - 77)], 6)
    for x, z, c in ((-33, 141, RED), (-40, 144, (110, 140, 170)), (126, 146, GOLD)): add(z, lambda x=x, z=z, c=c: rider(x, z, c))
    for n, k, y in (('C', 'north', 20), ('E', 'lademacher', 19)): add(999, lambda n=n, k=k, y=y: p.text(n, *at(tc(k)[0] - T[k]['r'] - 3.5, y, tc(k)[1]), 42, 'caps', clear=13))
    for _, f in sorted(jobs, key=lambda q: q[0]): f()
    w = 760; p.c.rectangle([W / 2 - w, 118, W / 2 + w, 262], fill=(250, 236, 196)); q = [(W / 2 - w, 118), (W / 2 + w, 118), (W / 2 + w + 90, 104), (W / 2 + w + 56, 190), (W / 2 + w + 90, 276), (W / 2 + w, 262), (W / 2 - w, 262), (W / 2 - w - 90, 276), (W / 2 - w - 56, 190), (W / 2 - w - 90, 104)]; p.poly(q, (250, 236, 196), 5); p.hatch(q[1:6], 8, .8, 2, 170); p.hatch(q[6:] + q[:1], 8, .8, 2, 170); p.text('WENDEN,  ARX ET OPPIDVM LIVONIAE', W / 2, 192, 62, 'caps', 4, clear=0)
    shield(p, 310, 250, 88, 'order'); shield(p, W - 310, 250, 88, 'town')
    cartouche(p, 500, H - 330, 330, 190, [('A   Turris Magistri', 36, 'it', -.62, 0), ('B   Turris Meridionalis', 36, 'it', -.4, 0), ('C   Turris Septentrionalis', 36, 'it', -.18, 0), ('D   Templum S. Iohannis', 36, 'it', .04, 0), ('E   Porta Arcis', 36, 'it', .26, 0), ('F, G   Portae Oppidi', 36, 'it', .48, 0), ('ANNO  M . D . LXXVI', 28, 'caps', .7, 3)]); p.border(M, 34, False); return p

field_wood = .62 * field(3400, 2660, 230, 21) + .38 * field(3400, 2660, 80, 22); placed = []
P = json.load(open(f'{root}/src/pictures.json'))['paper']; pic = Image.open(f'{root}/public/art/museum/pictures.webp').convert('RGB'); paper = pic.crop((int(P[0] * pic.width), int(P[3] * pic.height), int(P[1] * pic.width), int(P[2] * pic.height)))
if __name__ == '__main__':
    only = sys.argv[2:]; a = livonia().finish(5, 1700, 1330, ([.5], []), paper); b = wenden().finish(31, 1700, 1234, ([.5], []), paper.rotate(180), .8)
    s = Image.new('RGB', (1700, 2564)); s.paste(a, (0, 0)); s.paste(b, (0, 1330)); f = f'{root}/public/art/museum/maps.webp'; s.save(f, quality=84, method=6); print(os.path.getsize(f) // 1024, 'KB')
