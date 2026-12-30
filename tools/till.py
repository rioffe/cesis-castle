"""Paints the cash register that tools/till.blend.py built, and packs it for the game: enamel, keys, number wheels, the stamped plate, the paper.
   python3 tools/till.py <work folder>       writes public/art/museum/till.bin and till-c, -n and -m.webp       (then tools/lite.py)"""
import json, math, os, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = sys.argv[1]; J = json.load(open(f'{D}/till.json')); P = np.load(f'{D}/pos.npy')[..., :3] * 1000; ID = np.rint(np.load(f'{D}/part.npy')[..., 0] * 32).astype(int); AO = np.load(f'{D}/ao.npy')[..., 0]; full = np.load(f'{D}/part.npy')[..., 3] > 0; N = ID.shape[0]; rng = np.random.default_rng(4)
X, Y, Z = P[..., 0], P[..., 2], -P[..., 1]; part = lambda n: full & (ID == J['names'].index(n)) if n in J['names'] else np.zeros_like(full)
lin = lambda h: ((np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255 + .055) / 1.055) ** 2.4
C = np.full((N, N, 3), .1); R = np.full((N, N), .6); M = np.zeros((N, N)); H = np.zeros((N, N)) # colour, roughness, metal, height in mm
def noise(k, seed=0): r = np.random.default_rng(seed); a = r.random((k, k)).astype(np.float32); return np.asarray(Image.fromarray(a).resize((N, N), Image.BICUBIC))
def cloud(s, seed): # soft noise in space, so that it runs on over the seams of the sheet
    g = np.random.default_rng(seed).random((64, 64, 64)).astype(np.float32); q = [(a / s) % 64 for a in (X, Y, Z)]; i = [np.floor(a).astype(int) % 64 for a in q]; f = [(a - np.floor(a)) for a in q]; f = [a * a * (3 - 2 * a) for a in f]; o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + g[(i[0] + a) % 64, (i[1] + b) % 64, (i[2] + c) % 64] * (f[0] if a else 1 - f[0]) * (f[1] if b else 1 - f[1]) * (f[2] if c else 1 - f[2])
    return o
def fill(m, col, rough, metal=0): C[m] = lin(col); R[m] = rough; M[m] = metal
def lay(m, im, u, v, scale):
    """Reads a drawing, `scale` dots to the mm, at u, v mm from its lower left corner."""
    a = np.asarray(im).astype(np.float32) / 255; h, w = a.shape[:2]; x = np.clip(u[m] * scale - .5, 0, w - 1.001); y = np.clip(h - v[m] * scale - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); fx, fy = x - i, y - j
    if a.ndim == 3: fx, fy = fx[:, None], fy[:, None]
    return (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy
narrow = lambda s: ImageFont.truetype('/System/Library/Fonts/Supplemental/PTSans.ttc', s, index=7); plainf = lambda s: ImageFont.truetype('/System/Library/Fonts/Supplemental/PTSans.ttc', s, index=2)
def text(d, x, y, s, font, fill, wide=1., im=None): # centred; wide: squeezed or stretched
    l, t, r, b = font.getbbox(s); g = Image.new('L', (r - l + 8, b - t + 8)); ImageDraw.Draw(g).text((4 - l, 4 - t), s, font=font, fill=255); g = g.resize((max(1, int(g.width * wide)), g.height), Image.LANCZOS); im.paste(fill, (int(x - g.width / 2), int(y - g.height / 2)), g)

# ---- The case: blue hammered enamel, the seams between its plates, the slots the keys come out of
case = part('case'); fill(case | part('enamel'), '#558fa8', .3); e = case | part('enamel'); C[e] *= (.95 + .1 * cloud(38, 1)[e])[:, None]; R[e] += (.12 * (cloud(9, 2) - .5))[e]; H[e] += (.055 * cloud(1.5, 3))[e]
ny = lambda a, b: np.abs(a - b)
def seam(m, d, w=.55): k = m & (d < w); C[k] *= .12; R[k] = .8; H[k] -= .5; k = m & (d >= w) & (d < w + .7); C[k] = C[k] * .75 + .25 * lin('#9fd0de') * .7
front, high = Z > 100, Y > 138
(la, lz), (lb, lz2) = J['ledge']; sl = np.array([lb - la, lz2 - lz], float); L = np.hypot(*sl); sl /= L; s = (Y - la) * sl[0] + (Z - lz) * sl[1]; off = np.abs((Y - la) * -sl[1] + (Z - lz) * sl[0]); on = case & (off < 2) & (s > 0) & (s < L + 1); drum = case & front & high & (X > 86) & ~on & (Y < 297.5)
seam(drum & (Z > 171), ny(X, 338), .75); seam(case & (Y > 290) & (Y < 300) & (X > 90) & (X < 338) & (Z < 185) & (Z > 150), ny(Z, 170), .8)
def slot(x0, x1, y0, y1): # the grey casting seen through a slot in the cover
    m = drum & (X > x0) & (X < x1) & (Y > y0) & (Y < y1) & (Z > 172); g = cloud(.9, 5) + .6 * cloud(3, 6); C[m] = lin('#c9c8c0') * (.74 + .34 * g[m])[:, None]; R[m] = .62; M[m] = .1; H[m] = -1.0 + .12 * g[m]; edge = m & (np.minimum(X - x0, x1 - X) < .7); C[edge] *= .3
for x in J['cols']: slot(x - 9.5, x + 11.5, 184, 300)
slot(96, 114.5, 194, 300)
for x in J['cols']: m = drum & (np.abs(X - x) < 2.6) & (Y > 184) & (Y < 300) & (Z > 172); C[m] *= .35
seam(on, np.maximum(ny(X, 234) - 97.5, 0) + 99 * (ny(X, 234) > 98.3) + np.minimum(ny(s, L * .97), ny(s, L * .76)), .45); seam(on & (s > L * .76) & (s < L * .97), np.minimum(ny(X, 137), ny(X, 331)), .45)
for i in range(7): m = on & (ny(X, 154.2 + i * 27.95) < 3.6) & (ny(s, L * .865) < 4.6); fill(m, '#0d0f10', .25); H[m] -= .8
m = on & ((X - 278.7)**2 + (s - L * .84)**2 < 1.5); fill(m, '#e9e6d8', .5); m = on & (ny(X, 119) < 12) & (ny(s, L * .875) < 3.4); fill(m, '#33505a', .6); H[m] -= .6; m = on & (ny(X, 346) < 2.4) & (ny(s, L * .865) < 5.2); fill(m, '#8d9391', .5, .7); m &= ny(X, 346) < .7; C[m] *= .15
BACK = case & (Z < Y * .078 + 1.5) & (Y < 372); seam(BACK & (Y < 288), ny(X, 47)); seam(BACK & (X < 47), ny(Y, 288)); LEFT = case & (X < .6); seam(LEFT & (Z < 240), ny(Y, 288) + 99 * (Z > 191), .9); m = LEFT & (Y > 212) & (Y < 262) & (Z > 108) & (Z < 158); fill(m, '#0b0c0d', .8)
hole = case & (X < 87.7) & (X > .8) & (Y > 244) & (Y < 274) & (Z < 192) & (Z > 106); fill(hole, '#101314', .7) # the dark behind the receipt
well = case & (((X > J['front'][0] - 1) & (X < J['front'][1] + 1) & (Y > J['front'][2] - 1) & (Y < J['front'][3] + 1) & (Z > 60) & (Z < 133 - 28 * (Y - 316) / 76 - 2.9)) | ((X > J['rear'][0] - 1) & (X < J['rear'][1] + 1) & (Y > J['rear'][2] - 1) & (Y < J['rear'][3] + 1) & (Z > Y * .078 + 2.9) & (Z < 60))); fill(well, '#15181a', .5)
m = case & (X > J['paper'][0] - .3) & (X < J['paper'][1] + .3) & (s > J['paper'][2] - .5) & (s < J['paper'][3] + .5) & (off > .6); fill(m, '#6c7472', .5, .5)
scar = case | part('enamel'); wear = cloud(2.2, 8) * .6 + cloud(7, 9) * .55; corner = (AO > .985) & (wear > .83); edge = (ny(Y, 103) < 6) & (Z > 349); C[scar & corner & edge & (cloud(26, 10) > .6)] = lin('#8a7a6a') # a few knocks

# ---- The numbers. A figure of the wheels, drawn with one even stroke
def figure(d, c, x, y, h, col, w): # x, y: middle; h: height; in dots
    a, r = h * .265, h / 2; arc = lambda cx, cy, rx, ry, f, t: [(cx + rx * math.cos(q), cy + ry * math.sin(q)) for q in np.linspace(math.radians(f), math.radians(t), 40)]
    paths = {'0': [arc(x, y, a, r, 0, 360)], '1': [[(x, y - r), (x, y + r)]], '2': [arc(x, y - r + a, a, a, 185, 380) + [(x - a, y + r), (x + a, y + r)]], '3': [[(x - a, y - r), (x + a * .85, y - r), (x - a * .1, y - h * .1)] + arc(x - a * .1, y + r - h * .3, a * 1.05, h * .3, -90, 125)], '6': [[(x + a * .45, y - r), (x - a * .72, y + r - h * .4)], arc(x, y + r - h * .29, a, h * .29, 0, 360)]}[c]
    for q in paths:
        d.line(q, fill=col, width=int(w), joint='curve')
        for p in q: d.ellipse((p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2), fill=col)
def wheels(w, h, at, dot, K, H0, blank=None):
    im = Image.new('RGB', (int(w * K), int(h * K)), (17, 18, 19)); d = ImageDraw.Draw(im); pale = (226, 222, 196)
    for x, c, col in at:
        X0 = x * K; d.rectangle((X0 - 8.6 * K, 0, X0 + 8.6 * K, h * K), fill=(29, 30, 31))
        for q, g in ((-9.2, 150), (-8.2, 70), (8.4, 165), (9.6, 64)): d.line((X0 + q * K, 5 * K, X0 + q * K, (h - 5) * K), fill=(g, g, g - 6), width=max(1, int(.35 * K)))
        if c: figure(d, c, X0, h / 2 * K, H0 * K, col or pale, 1.75 * K)
    d.ellipse((dot * K - 1.5 * K, (h / 2 + H0 / 2 - 2.4) * K, dot * K + 1.5 * K, (h / 2 + H0 / 2 + .6) * K), fill=(240, 238, 222))
    if blank: d.rectangle((0, 0, blank * K, h * K), fill=(20, 19, 18)); d.line((blank * K, 2 * K, blank * K, (h - 2) * K), fill=(120, 118, 110), width=int(.5 * K))
    d.rectangle((1 * K, 1 * K, (w - 1) * K, (h - 1) * K), outline=(138, 140, 138), width=int(.7 * K)); return im.filter(ImageFilter.GaussianBlur(K * .06))
def shown(name, im, u, v, K): m = part(name); c = lay(m, im, u, v, K); C[m] = ((c + .055) / 1.055) ** 2.4; R[m] = .16; M[m] = 0
F, B = J['front'], J['rear']; w, h = F[1] - F[0] + 2, F[3] - F[2] + 2; shown('front', wheels(w, h, [(x - F[0] + 1, c, k) for x, c, k in ((191, '1', (226, 170, 92)), (220.5, '', 0), (250, '0', 0), (279.6, '3', 0), (309, '6', 0), (338.6, '2', 0))], 294.3 - F[0] + 1, 14, 18.5), X - F[0] + 1, Y - F[2] + 1, 14)
w, h = B[1] - B[0] + 2, B[3] - B[2] + 2; shown('rear', wheels(w, h, [(B[1] + 1 - x, c, 0) for x, c in ((147, '0'), (127, '3'), (105, '6'), (85, '2'))], B[1] + 1 - 116.2, 14, 19.5, B[1] + 1 - 160), B[1] + 1 - X, Y - B[2] + 1, 14)

# ---- Keys
key = part('key'); XYZ = np.stack([X, Y, Z], -1); near = np.full((N, N), 1e9); who = np.zeros((N, N), int)
for i, k in enumerate(J['keys']): n = np.array([0, *k['n']]); d = np.linalg.norm(XYZ - (np.array([k['x'], k['y'], k['z']]) - n * 4), axis=-1); q = d < near; near[q] = d[q]; who[q] = i
for i, k in enumerate(J['keys']):
    m = key & (who == i); q = XYZ - np.array([k['x'], k['y'], k['z']]); u = q[..., 0]; v = q[..., 1] * k['t'][0] + q[..., 2] * k['t'][1]; w = q[..., 1] * k['n'][0] + q[..., 2] * k['n'][1]; fill(m, '#e9e4d3' if k['white'] else '#121214', .34); C[m] *= (.93 + .1 * cloud(5, 20 + i % 5)[m])[:, None]
    if k['text']:
        K = 24; im = Image.new('L', (20 * K, 20 * K)); text(None, 10 * K, 10 * K, k['text'], narrow(int(11.8 * K)), 255, .9 if k['text'].isdigit() else .84, im); t = m & (w > -1.2) & (np.abs(u) < 9) & (np.abs(v) < 9); a = lay(t, im, u + 10, v + 10, K)[:, None]; C[t] = C[t] * (1 - a) + lin('#17171a' if k['white'] else '#ece8da') * a

# ---- The stamped plate
pl = part('plate'); fill(pl, '#bdbdb8', .42, .4); x0, x1, y0, y1 = J['plate']; K = 26; w, h = int((x1 - x0) * K), int((y1 - y0) * K); im = Image.new('L', (w, h), 128)
def stamp(x, y, s, size, wide=1.): text(None, x * K, y * K, s, plainf(int(size * K)), 235, wide, im)
d = ImageDraw.Draw(im); d.rectangle((7.4 * K, 1.4 * K, 43.5 * K, (y1 - y0 - 1.4) * K), outline=225, width=int(.45 * K)); stamp(25.5, 4.7, 'А1Т-4-400-2', 4.9, 1.05); stamp(25.5, 10, 'N 860906', 5, 1.15); stamp(25.5, 15, 'ГОСТ 11476-72', 4.4, 1.05); stamp(71, 4.9, 'СДЕЛАНО В СССР', 5, 1.12); stamp(71, 10.2, 'Завод счетно-аналитических машин', 4.1, .84); stamp(71, 15.2, '1979 г.', 4.6, 1.1); im = im.filter(ImageFilter.GaussianBlur(K * .07))
t = pl & (Z > 354.2); a = lay(t, im, X - x0, Y - y0, K); H[t] = (a - .5) * .9; C[t] *= (.52 + .22 * cloud(1, 31)[t] + .75 * np.clip(a - .5, 0, 1))[:, None]; R[t] += .1 * cloud(.8, 32)[t]

# ---- Paper: the control tape behind its window, the receipt coming out, one lying on the plinth
ink = (92, 74, 140)
def slip(w, h, K, lines, paper=(222, 214, 176)):
    im = Image.new('RGB', (int(w * K), int(h * K)), paper); g = np.asarray(im).astype(np.float32) * (1 + .05 * (np.random.default_rng(7).random((im.height, im.width, 1)) - .5)); im = Image.fromarray(g.clip(0, 255).astype('uint8'))
    for x, y, s, size, wide, turn in lines:
        f = plainf(int(size * K)); l, t, r, b = f.getbbox(s); q = Image.new('L', (r - l + 6, b - t + 6)); ImageDraw.Draw(q).text((3 - l, 3 - t), s, font=f, fill=255); q = q.resize((int(q.width * wide), q.height), Image.LANCZOS); q = q.rotate(turn, expand=True); fade = np.asarray(q).astype(np.float32) * (.55 + .45 * np.random.default_rng(int(y * 10)).random((q.height, q.width))); im.paste(ink, (int(x * K - q.width / 2), int(y * K - q.height / 2)), Image.fromarray(fade.clip(0, 255).astype('uint8')))
    return im.filter(ImageFilter.GaussianBlur(K * .05))
def sheet(m, im, u, v, K, rough=.85): C[m] = ((lay(m, im, u, v, K) + .055) / 1.055) ** 2.4; R[m] = rough; M[m] = 0
TICKET = [(13, 9, 'XX.XX', 5, 1.1, 0), (22.5, 9, '4', 3.2, 1.1, 90), (31, 9, '0484', 4.2, 1.25, 0), (18, 33, '14', 4, 1.3, 0), (29, 33, 'ИЮН', 3.4, .95, 0), (22, 45, 'К А С С А', 5.4, 1.2, 0), (22, 52.5, 'N 860906', 5.4, 1.25, 0)]
m = part('slip'); im = slip(44, 60, 16, TICKET); r = np.clip((Z - 330) / 61, 0, 1); left = -54 + 2 * r; right = -14 + 5 * r; sheet(m, im, np.clip((X - left) / (right - left), 0, 1) * 44, (1 - r) * 60, 16)
m = part('receipt'); im = slip(44, 120, 12, [(22, 103, 'К А С С А', 5.4, 1.2, 180), (22, 95.5, 'N 860906', 5.4, 1.25, 180), (24, 113, '03.62  0485', 4.2, 1.1, 180)], (232, 230, 222)); sheet(m, im, X - 41, np.clip(268 - Z, 0, 118), 12)
m = part('tape'); w, h = J['paper'][1] - J['paper'][0] + 2, J['paper'][3] - J['paper'][2] + 2; im = slip(w, h, 26, [(q, 2.2 + i * 5.4, t, 3.3, 1.05, 180) for i, n in enumerate((61, 60, 59, 58, 57)) for q, t in ((10, f'07{n}'), (27, '00.00' if n != 60 else '03.62'))], (196, 194, 184)); g = ImageDraw.Draw(im); g.rounded_rectangle((.8 * 26, 11 * 26, (w - .8) * 26, 21 * 26), int(1.2 * 26), outline=(120, 120, 114), width=6); g.rectangle((0, 0, w * 26, 1.2 * 26), fill=(110, 112, 110)); sheet(m, im, X - J['paper'][0] + 1, s - J['paper'][2] + 1, 26, .2)

# ---- Metal, bakelite, rubber
m = part('steel'); fill(m, '#c4c2ba', .36, .7); C[m] *= (.7 + .35 * cloud(3, 40)[m])[:, None]; R[m] += .2 * cloud(1.4, 41)[m]
m = part('brass'); fill(m, '#a8813f', .35, 1); m = part('grey'); fill(m, '#8b98ab', .22); m = part('black'); fill(m, '#131415', .5)
m = part('plinth'); fill(m, '#131211', .3); C[m] *= (.8 + .5 * cloud(30, 50)[m])[:, None]; R[m] += .16 * (cloud(19, 51)[m] - .4); q = m & (AO > .97) & (wear > .93) & ((Y > -4) | (ny(X, 190.5) > 244)) & ((ny(X, 190.5) > 240) | (Z > 400) | (Z < -6)); C[q] = lin('#6b5a48')
rub = m & (Z > 414.4); seam_ = 0
m = part('mat'); fill(m, '#1d1c1b', .8); inner = m & (Y > 2.4) & (X > 6) & (X < 357) & (Z > 362) & (Z < 399); p = 3.9; gx, gz = np.abs((X - 6) % p - p / 2), np.abs((Z - 362) % p - p / 2); groove = inner & (np.maximum(gx, gz) > p / 2 - .55); H[groove] -= .9; C[groove] *= .35; C[m] += (.02 * cloud(1.3, 61)[m] + .035 * np.clip(cloud(14, 62)[m] - .5, 0, 1))[:, None] # dust

# ---- Light that corners keep out, relief, and the files
dust = np.clip(AO, 0, 1); C *= (.42 + .58 * dust ** 1.2)[..., None]; C[~full] = C[case].mean(0)
g = np.stack([np.linalg.norm(np.diff(P, axis=1, append=P[:, -1:]), axis=-1), np.linalg.norm(np.diff(P, axis=0, append=P[-1:]), axis=-1)]); size = np.ones((N, N))
for i, n in enumerate(J['names']): m = full & (ID == i); q = g[0][m]; size[m] = np.median(q[q < 3]) if m.any() else 1; print(n.ljust(8), int(m.sum()), 'dots,', round(1 / size[m].mean(), 1), 'to the mm')
same = lambda ax: (np.roll(ID, 1, ax) == ID) & (np.roll(ID, -1, ax) == ID) & full & np.roll(full, 1, ax) & np.roll(full, -1, ax) & (np.linalg.norm(np.roll(P, 1, ax) - np.roll(P, -1, ax), axis=-1) < size * 5)
dx = np.where(same(1), (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2 / size, 0); dy = np.where(same(0), (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2 / size, 0); nrm = np.stack([-dx, dy, np.ones_like(dx)], -1); nrm[..., :2] = nrm[..., :2].clip(-1.5, 1.5); nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
srgb = lambda a: np.where(a < .0031308, a * 12.92, 1.055 * np.clip(a, 1e-6, None) ** (1 / 2.4) - .055); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/art/museum')
for k, a, q in (('c', srgb(C.clip(0, 1)), 88), ('n', nrm * .5 + .5, 90), ('m', np.stack([np.zeros_like(R), R.clip(.08, 1), M], -1), 82)): im = Image.fromarray((a.clip(0, 1) * 255).round().astype('uint8')); im.save(f'{D}/till-{k}.png'); im.save(f'{out}/till-{k}.webp', quality=q, method=6); print(f'till-{k}.webp', os.path.getsize(f'{out}/till-{k}.webp') // 1024, 'KB')
q = np.load(f'{D}/mesh.npz'); co = q['co'] - np.array([.1905, 0, -J['plinth'] / 1000]); pos = np.stack([co[:, 0], co[:, 2], -co[:, 1] - .2], 1); nor = np.stack([q['nor'][:, 0], q['nor'][:, 2], -q['nor'][:, 1]], 1); uv = np.stack([q['uv'][:, 0], 1 - q['uv'][:, 1]], 1); pos[:, 1] -= 0; low = pos[pos[:, 1] > -.03, 1].min()
lo = np.array([pos[:, 0].min(), pos[:, 1].min(), pos[:, 2].min()]); size = pos.max(0) - lo; U = np.rint((pos - lo) / size * 65535).astype('<u2'); T = np.rint(uv.clip(0, 1) * 65535).astype('<u2'); V = np.zeros((len(nor), 4), np.int8); V[:, :3] = np.rint(nor * 127); rows = np.concatenate([U, T, V.view(np.uint8)], 1).astype(np.int64); u, first, back = np.unique(rows, axis=0, return_index=True, return_inverse=True); I = back.reshape(-1)[q['tri']].astype('<u2'); assert len(u) < 65536
pad = lambda b: b + b'\0' * (-len(b) % 4); b = struct.pack('<2I6f', len(u), I.size, *lo, *size) + pad(U[first].tobytes()) + T[first].tobytes() + V[first].tobytes() + pad(I.tobytes()); open(f'{out}/till.bin', 'wb').write(b); print(len(I), 'triangles,', len(u), 'points,', len(b) // 1024, 'KB; from', lo.round(3), 'size', size.round(3))
