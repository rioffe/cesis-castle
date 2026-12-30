"""Draws the map on the museum's globes as an engraver of about 1770 might have: the coasts are Natural Earth's (public domain), without what nobody in Europe had charted yet.
   python3 tools/globe.py <folder with land.json and rivers.json>     (ne_50m_land and ne_50m_rivers_lake_centerlines, as GeoJSON)
   writes public/art/museum/globe.webp: the map, and under it the paper for the wooden ring round the globe"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W, H = 8192, 4096; INK = (58, 38, 22); rng = np.random.default_rng(1770)
F = '/System/Library/Fonts/Supplemental/'; font = lambda px, it=False: ImageFont.truetype(F + 'Baskerville.ttc', px, index=0) if not it else ImageFont.truetype(F + 'Baskerville.ttc', px, index=3)
px = lambda lon, lat: ((lon + 180) / 360 * W, (90 - lat) / 180 * H)
blur = lambda im, r: im.filter(ImageFilter.GaussianBlur(r)); arr = lambda im: np.asarray(im).astype(np.float32) / 255
def smooth(scale, seed): r = np.random.default_rng(seed); n = max(2, W // scale); a = r.random((n // 2 + 1, n)); a[:, -1] = a[:, 0]; return np.asarray(Image.fromarray((a * 255).astype('uint8')).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255

# ---- What was known
known = Image.new('L', (W, H), 255); d = ImageDraw.Draw(known); hide = lambda *p: d.polygon([px(*q) for q in p], fill=0)
hide((-180, -58), (180, -58), (180, -90), (-180, -90)); hide((-168, 90), (-168, 48), (-125.5, 41), (-122, 47), (-118, 60), (-112, 67), (-96, 66), (-84, 69), (-72, 73), (-50, 79), (-15, 78), (-15, 90)); hide((-180, 58), (-168, 58), (-168, 50), (-180, 50))
hide((143, -9.5), (156, -9.5), (156, -42), (146, -42), (139, -36.5), (139, -20), (143, -14)); hide((175, -33), (180, -33), (180, -48), (170.5, -48), (173, -41)); hide((-162, 24), (-153, 24), (-153, 17), (-162, 17)); hide((36, 78.5), (112, 77.5), (112, 90), (36, 90))
known = blur(known, 46)
land = Image.new('L', (W, H)); line = Image.new('L', (W, H)); dl, di = ImageDraw.Draw(land), ImageDraw.Draw(line)
for f in json.load(open(f'{src}/land.json'))['features']:
    g = f['geometry']
    for poly in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
        for k, ring in enumerate(poly):
            p = [px(*q[:2]) for q in ring]
            if len(p) > 2: dl.polygon(p, fill=0 if k else 255)
            for a, b in zip(p, p[1:]):
                if 6 < min(a[0], b[0]) or max(a[0], b[0]) < W - 6: di.line([a, b], fill=255, width=5)
river = Image.new('L', (W, H)); dr = ImageDraw.Draw(river)
for f in json.load(open(f'{src}/rivers.json'))['features']:
    g, r = f['geometry'], f['properties'].get('scalerank', 9)
    if g and r <= 5:
        for l in (g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]):
            if len(l) > 1 and not (112 < l[0][0] < 155 and l[0][1] < -11): dr.line([px(*q[:2]) for q in l], fill=170, width=4 if r < 3 else 3)
K, L = arr(known), arr(land) * arr(known); near = arr(blur(land, 26)) * K; inner = arr(blur(land, 34))

# ---- Paper, washes of colour, engraving
old = smooth(900, 1) * .5 + smooth(240, 2) * .3 + smooth(50, 3) * .2; base = np.array([226, 205, 156], np.float32) * (0.86 + .22 * old)[..., None]
lon = np.linspace(-180, 180, W)[None, :]; lat = np.linspace(90, -90, H)[:, None]
def part(*p): im = Image.new('L', (W // 8, H // 8)); ImageDraw.Draw(im).polygon([(x / 8, y / 8) for x, y in (px(*q) for q in p)], fill=255); return arr(blur(im, 1).resize((W, H), Image.BILINEAR))
wash = [((-170, 85), (-10, 85), (-10, 60), (-50, 45), (-60, 13), (-77, 8), (-82, 8), (-120, 8), (-170, 40), (196, 148, 86)), ((-77, 13), (-60, 13), (-30, 0), (-30, -60), (-85, -60), (-85, 0), (-82, 8), (150, 160, 92)), ((-26, 72), (-10, 80), (60, 82), (60, 52), (50, 47), (40, 43), (28, 41), (24, 34.5), (-6, 36), (-12, 36), (206, 132, 112)), ((60, 82), (180, 82), (180, -12), (90, -12), (55, 10), (43, 12), (34, 28), (35, 34), (24, 34.5), (28, 41), (40, 43), (50, 47), (60, 52), (214, 178, 84)), ((-20, 36), (-6, 36), (12, 38), (24, 34), (34, 31), (34, 28), (43, 12), (53, 13), (53, -40), (10, -40), (-20, 0), (126, 158, 124)), ((108, -10), (156, -10), (180, -30), (180, -50), (108, -50), (190, 140, 130))]
out = base.copy(); sea = (1 - L)[..., None]; out = out * (1 - sea * .30) + np.array([150, 164, 140], np.float32) * sea * .30
for *p, c in wash: m = part(*p) * L; e = np.clip(1.15 - inner, 0, 1) * 1.5; a = (m * (.22 + .5 * np.clip(e, 0, 1)))[..., None]; out = out * (1 - a) + out * np.array(c, np.float32) / 215 * a
ink = np.zeros((H, W), np.float32); ink = np.maximum(ink, arr(line) * K * .95); ink = np.maximum(ink, arr(river) * K * arr(land) * .75)
row = (np.arange(H)[:, None] % 13 < 3); ink = np.maximum(ink, row * (1 - L) * np.clip((near - .06) * 3.2, 0, .62)) # sea along the coasts, ruled
rule = Image.new('L', (W, H)); q = ImageDraw.Draw(rule)
for a in range(-180, 180, 10): q.line([px(a, 80), px(a, -80)], fill=96, width=2)
for b in range(-80, 90, 10): q.line([px(-180, b), px(180, b)], fill=96, width=2)
for b in (23.45, -23.45, 66.55, -66.55): [q.line([(x, px(0, b)[1]), (x + 26, px(0, b)[1])], fill=190, width=4) for x in range(0, W, 40)]
for i in range(360): x0, x1 = px(i - 180, 0)[0], px(i - 179, 0)[0]; y = H / 2; q.line([(x0, y - 9), (x1, y - 9)], fill=220, width=3); q.line([(x0, y + 9), (x1, y + 9)], fill=220, width=3); i % 2 and q.rectangle([x0, y - 8, x1, y + 8], fill=200)
fx = px(-17.67, 0)[0] # the first meridian runs through Ferro
for i in range(160): y0, y1 = px(0, 80 - i)[1], px(0, 79 - i)[1]; q.line([(fx - 7, y0), (fx - 7, y1)], fill=210, width=3); q.line([(fx + 7, y0), (fx + 7, y1)], fill=210, width=3); i % 2 and q.rectangle([fx - 6, y0, fx + 6, y1], fill=180)
ecl = [px(a, 23.45 * math.sin(math.radians(a))) for a in np.arange(-180, 180.5, .5)]; [q.line([ecl[i], ecl[i + 1]], fill=200, width=6) for i in range(len(ecl) - 1) if i % 3]
rose = [(-32, 12), (72, -34), (-128, -4)]
for c in rose:
    for k in range(32): a = k * math.pi / 16; x, y = px(*c); q.line([(x, y), (x + math.cos(a) * 1700, y + math.sin(a) * 1700)], fill=62, width=2)
R = arr(rule); ink = np.maximum(ink, R * np.where(L > .4, .55, 1.0) * .85)

# ---- Words and little pictures, stretched sideways towards the poles so that they look right on the ball
draw = Image.new('L', (W, H)); red = Image.new('L', (W, H)); halo = Image.new('L', (W, H))
def stamp(im, lon, lat, turn=0, on=None, clear=True):
    k = 1 / max(.2, math.cos(math.radians(lat))); im = im.rotate(turn, expand=True, resample=Image.BICUBIC); im = im.resize((max(1, int(im.width * k)), im.height), Image.LANCZOS); x, y = px(lon, lat); at = (int(x - im.width / 2), int(y - im.height / 2)); t = on or draw; t.paste(ImageChops.lighter(t.crop((*at, at[0] + im.width, at[1] + im.height)), im), at)
    if clear: halo.paste(ImageChops.lighter(halo.crop((*at, at[0] + im.width, at[1] + im.height)), im), at)
def words(s, lon, lat, size, gap=0, turn=0, it=False, on=None):
    f = font(size, it); w = sum(f.getlength(c) + gap for c in s); im = Image.new('L', (int(w + 40), int(size * 1.7))); e = ImageDraw.Draw(im); x = 20
    for c in s: e.text((x, size * .2), c, font=f, fill=255); x += f.getlength(c) + gap
    stamp(im, lon, lat, turn, on)
for a in [('AFRICA', 19, 6.5, 128, 90), ('NIGRITIA', 3, 14, 50, 26), ('Desertum', 12, 24, 44, 10, 0, True), ('AEGYPTUS', 29.5, 26.5, 34, 4), ('ABISSINIA', 39, 9.5, 38, 6), ('CONGO', 17, -5, 40, 8), ('MONOMOTAPA', 30, -17.5, 36, 4), ('CAFRARIA', 25, -28.5, 40, 6), ('MADAGASCAR', 47, -19.5, 28, 0, 68), ('BARBARIA', 1, 32.5, 36, 14),
          ('IMPERIUM  RUSSICUM', 66, 60.8, 62, 16), ('SIBERIA', 118, 63.5, 76, 34), ('TARTARIA  MAGNA', 92, 47, 74, 38), ('CHINA', 108, 31, 78, 34), ('INDIA', 78, 23, 62, 18), ('PERSIA', 55, 33, 56, 16), ('ARABIA', 46, 23.5, 56, 16), ('NATOLIA', 33, 39, 32, 5), ('SIAM', 101.5, 16, 30, 2), ('BORNEO', 114, 1, 32, 4), ('SUMATRA', 101.5, 0, 28, 2, -46), ('IAPONIA', 141, 40, 32, 4, 50), ('Kamtschatka', 159, 56, 28, 0, 62, True),
          ('GERMANIA', 10.6, 50.6, 34, 3), ('GALLIA', 2.2, 47, 36, 5), ('HISPANIA', -4, 40, 36, 3), ('ITALIA', 13, 42.6, 28, 1, -42), ('POLONIA', 21, 52, 34, 4), ('SVECIA', 15.5, 62, 38, 4, 62), ('ANGLIA', -1.7, 52.7, 26, 0), ('HIBERNIA', -8, 53.3, 20, 0), ('ISLANDIA', -18.6, 65, 28, 1), ('UCRANIA', 32, 49.5, 32, 5), ('Moscua', 38.5, 55.3, 26, 0, 0, True),
          ('AMERICA', -101, 45.5, 104, 62), ('SEPTENTRIONALIS', -99, 40, 58, 18), ('CANADA', -73, 50.5, 58, 24), ('LOUISIANA', -92, 34, 46, 10), ('NOVA HISPANIA', -102.5, 24, 40, 5, -42), ('FLORIDA', -82.5, 29.8, 24, 0), ('CUBA', -78.5, 21.7, 24, 2, -14), ('CALIFORNIA', -113.6, 27.4, 24, 0, -56), ('PARTES  INCOGNITAE', -128, 58, 56, 22, 0, True), ('GROENLANDIA', -43, 70, 42, 8, 0), ('Mare Hudsonis', -86, 59.5, 30, 2, 0, True),
          ('AMERICA', -58, -4, 92, 40), ('MERIDIONALIS', -56, -9.5, 54, 12), ('BRASILIA', -45, -15.5, 50, 12), ('PERUVIA', -73, -12.6, 36, 5, -48), ('PARAGUAY', -58.5, -24, 34, 3), ('CHILI', -70.7, -33, 26, 6, 84), ('TERRA MAGELLANICA', -68.2, -43, 26, 1, 66),
          ('NOVA', 128, -21, 66, 30), ('HOLLANDIA', 127.5, -26, 60, 18), ('Terra Diemen', 146.5, -46, 28, 1, 0, True), ('Nova Zeelandia', 166, -39, 32, 2, 56, True), ('NOVA GUINEA', 140, -5, 30, 2, -14),
          ('OCEANUS', -46, 34, 74, 40, 0, True), ('ATLANTICUS', -44, 28.5, 74, 34, 0, True), ('OCEANUS AETHIOPICUS', -14, -24, 62, 24, 0, True), ('OCEANUS  INDICUS', 82, -13, 76, 34, 0, True), ('MARE  PACIFICUM', -142, 16, 84, 34, 0, True), ('vulgo  Mar del Sur', -146, 11, 52, 14, 0, True), ('MARE  GLACIALE', 60, 77, 52, 26, 0, True), ('TERRAE  AUSTRALES  INCOGNITAE', 30, -64, 74, 30, 0, True), ('Mare Caspium', 50.8, 42, 20, 0, 72, True), ('Tropicus Cancri', -160, 25, 32, 8, 0, True), ('Tropicus Capricorni', -108, -25, 32, 8, 0, True), ('Circulus Polaris Arcticus', -10, 68, 28, 6, 0, True), ('AEQUATOR', -20, 1.6, 34, 22), ('Ecliptica', -166, -7.4, 32, 8, 12, True)]: words(*a)
words('LIVONIA', 25.6, 57.7, 26, 1, 0, False, red)
for n, a, b, dx, dy in [('Riga', 24.1, 56.95, -1.9, -.1), ('Wenden', 25.27, 57.3, 2.6, -.35), ('Petropolis', 30.3, 59.9, 3.6, .3), ('Warsovia', 21, 52.2, 0, -1.6), ('Berolinum', 13.4, 52.5, 0, .9), ('Parisii', 2.35, 48.85, 0, .9), ('Londinum', -.1, 51.5, 2.2, -.7), ('Roma', 12.5, 41.9, -1.4, -.9), ('Constantinopolis', 29, 41, 1, 1.1), ('Madritum', -3.7, 40.4, 0, -1.4), ('Pekin', 116.4, 39.9, 0, 1), ('Boston', -71, 42.3, 2.8, 0), ('Mexico', -99.1, 19.4, 0, -1)]:
    x, y = px(a, b); w = 5 / math.cos(math.radians(b)); ImageDraw.Draw(red).ellipse([x - w, y - 5, x + w, y + 5], fill=255); words(n, a + dx, b + dy, 19, 0, 0, True)
def hills(pts, n, s=17):
    for i in range(n):
        t = i / max(1, n - 1) * (len(pts) - 1); k = min(int(t), len(pts) - 2); a = [pts[k][j] + (pts[k + 1][j] - pts[k][j]) * (t - k) + (rng.random() - .5) * 1.3 for j in (0, 1)]; im = Image.new('L', (s * 3, s * 2)); e = ImageDraw.Draw(im); e.arc([s * .3, s * .3, s * 2.4, s * 3], 190, 350, fill=235, width=3); [e.line([(s * 1.5 + j * 4, s * .5 + j * 2.4), (s * 1.6 + j * 5, s * 1.4)], fill=190, width=2) for j in range(4)]; stamp(im, *a, clear=False)
hills([(-78, 0), (-76, -10), (-68, -18), (-70, -30), (-72, -45)], 46); hills([(6, 45), (10, 46.6), (14, 47)], 9, 12); hills([(72, 35), (82, 30), (95, 28.5)], 26); hills([(60, 66), (59, 52)], 16); hills([(41, 43.4), (48, 41.5)], 9, 12); hills([(-8, 31), (8, 35)], 12, 13); hills([(80, 43), (98, 50), (118, 56)], 24); hills([(-84, 34), (-73, 43)], 14, 13); hills([(-105, 26), (-107, 38)], 14); hills([(9, 60), (17, 67)], 10, 12); hills([(20, 49), (25, 47)], 7, 11)
def ship(s): # three masts under full sail
    im = Image.new('L', (s * 10, s * 9)); e = ImageDraw.Draw(im); e.polygon([(s, s * 6.4), (s * 9, s * 6), (s * 8.4, s * 7.8), (s * 2, s * 7.8)], outline=255, width=4); [e.line([(s * 1.4 + j * 8, s * 6.9), (s * 8.4 - j * 3, s * 6.7)], fill=200, width=3) for j in range(3)]
    for m, h in ((2.8, 2), (5, .7), (7, 1.8)):
        e.line([(m * s, h * s), (m * s, s * 6.4)], fill=255, width=4); top = h * s + s * .4
        for j in range(3): y0, w = top + j * (s * 5.6 - h * s) / 3, s * (.7 + j * .22); y1 = y0 + (s * 5.2 - h * s) / 3; e.polygon([(m * s - w, y0), (m * s + w, y0), (m * s + w * 1.35, y1), (m * s - w * .75, y1)], outline=255, width=3); e.arc([m * s - w * .4, y0, m * s + w * 1.5, y1], -70, 70, fill=170, width=2)
        e.line([(m * s, h * s), (m * s + s * .9, h * s - s * .25), (m * s, h * s + s * .3)], fill=255, width=3)
    for j in range(4): e.arc([s * (j * 2.3 + .2), s * 7.6, s * (j * 2.3 + 2.4), s * 8.8], 200, 340, fill=200, width=3)
    return im
stamp(ship(34), -30, -37); stamp(ship(30), -158, -14); stamp(ship(26), 66, -4)
def compass(s):
    im = Image.new('L', (s * 2 + 60, s * 2 + 60)); e = ImageDraw.Draw(im); c = s + 30; e.ellipse([c - s * .6, c - s * .6, c + s * .6, c + s * .6], outline=230, width=4); e.ellipse([c - s * .52, c - s * .52, c + s * .52, c + s * .52], outline=200, width=2)
    for k in range(16):
        a, r = k * math.pi / 8, s * (.94 if k % 4 == 0 else .7 if k % 2 == 0 else .5); t = (c + math.sin(a) * r, c - math.cos(a) * r)
        for sg in (-1, 1): b = a + sg * math.pi / 16; m = (c + math.sin(b) * s * .2, c - math.cos(b) * s * .2); e.polygon([(c, c), t, m], outline=255, width=2, fill=230 if sg > 0 else 0)
    e.polygon([(c, c - s - 24), (c - 15, c - s * .96), (c + 15, c - s * .96)], fill=255); return im
for c, s in zip(rose, (105, 95, 85)): stamp(compass(s), *c)
# The title, in a frame of leaves
im = Image.new('L', (1240, 760)); e = ImageDraw.Draw(im); C = (620, 380)
for k in range(86):
    a = k / 86 * math.tau; x, y = C[0] + math.cos(a) * 540, C[1] + math.sin(a) * 305
    for sg in (-1, 1): b = a + math.pi / 2 + sg * .75; e.ellipse([x + math.cos(b) * 26 - 13, y + math.sin(b) * 26 - 10, x + math.cos(b) * 26 + 13, y + math.sin(b) * 26 + 10], outline=240, width=3); e.line([(x, y), (x + math.cos(b) * 34, y + math.sin(b) * 34)], fill=220, width=3)
for r in (0, 12): e.ellipse([C[0] - 495 + r, C[1] - 262 + r, C[0] + 495 - r, C[1] + 262 - r], outline=250, width=5 - r // 4)
for s, y, z, it in (('GLOBUS', 185, 96, False), ('TERRESTRIS', 285, 82, False), ('ex novissimis observationibus', 385, 46, True), ('accurate delineatus', 438, 46, True), ('MDCCLXX', 498, 74, False)): f = font(z, it); e.text((C[0] - f.getlength(s) / 2, y - z * .1), s, font=f, fill=255)
box = Image.new('L', im.size); ImageDraw.Draw(box).ellipse([C[0] - 500, C[1] - 268, C[0] + 500, C[1] + 268], fill=255); clear = Image.new('L', (W, H)); stamp(box, -128, -42, 0, clear, False); stamp(im, -128, -42)
D, Rd, near_words, C0 = arr(draw), arr(red), np.clip(arr(blur(halo, 7)) * 3.2, 0, 1), arr(clear)
ink = np.maximum(ink * (1 - .72 * near_words) * (1 - C0), D * .97); out = out * (1 - C0[..., None] * .35) + np.array([236, 214, 164], np.float32) * C0[..., None] * .35
grain = .82 + .18 * smooth(12, 9); out = out * (1 - (ink * grain)[..., None]) + np.array(INK, np.float32) * (ink * grain)[..., None]; out = out * (1 - Rd[..., None] * .9) + np.array([140, 38, 24], np.float32) * Rd[..., None] * .9
# ---- Two hundred years: varnish gone brown, the joins of the twelve paper gores, cracks and rubbed places
seam = np.zeros((1, W), np.float32)
for k in range(12): seam += np.exp(-((np.arange(W)[None, :] - k * W / 12 - W / 24) / 3.2) ** 2)
wear = np.clip(smooth(330, 5) * 1.2 + smooth(70, 6) * .5 - 1.15, 0, 1) * 1.6; dirt = np.clip(smooth(420, 7) + .35 * smooth(90, 8) - .72, 0, 1); out *= (1 - .26 * seam)[..., None]; out = out * (1 - .32 * dirt[..., None] * np.array([.7, 1, 1.5])) ; out = out * (1 - .5 * np.clip(wear, 0, 1)[..., None]) + np.array([216, 186, 128], np.float32) * .5 * np.clip(wear, 0, 1)[..., None]
out *= np.array([.97, .9, .75], np.float32) * 1.02; top = Image.fromarray(out.clip(0, 255).astype('uint8')).resize((4096, 2048), Image.LANCZOS)

# ---- The ring: degrees, the signs, the months
w, h = 8192, 256; r = Image.new('RGB', (w, h), (222, 198, 148)); e = ImageDraw.Draw(r)
for y in (10, 52, 150, 246): e.line([(0, y), (w, y)], fill=INK, width=4)
for i in range(360): x = i * w / 360; e.line([(x, 10), (x, 52 if i % 10 == 0 else 38 if i % 5 == 0 else 28)], fill=INK, width=3)
for i in range(365): x = i * w / 365; e.line([(x, 246), (x, 230)], fill=INK, width=2)
for i, (z, m) in enumerate(zip('ARIES TAURUS GEMINI CANCER LEO VIRGO LIBRA SCORPIUS SAGITTARIUS CAPRICORNUS AQUARIUS PISCES'.split(), 'MARTIUS APRILIS MAIUS IUNIUS IULIUS AUGUSTUS SEPTEMBER OCTOBER NOVEMBER DECEMBER IANUARIUS FEBRUARIUS'.split())):
    x = (i + .5) * w / 12; e.line([(i * w / 12, 52), (i * w / 12, 246)], fill=INK, width=4)
    for s, y, z0, c in ((z, 66, 70, (128, 40, 26)), (m, 160, 62, INK)): f = font(z0); e.text((x - f.getlength(s) / 2, y), s, font=f, fill=c)
a = np.asarray(r).astype(np.float32); n = np.asarray(Image.fromarray((np.random.default_rng(4).random((8, 200)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255; a *= (.78 + .3 * n)[..., None] * np.array([.97, .9, .76]); r = Image.fromarray(a.clip(0, 255).astype('uint8')).resize((4096, 128), Image.LANCZOS)
full = Image.new('RGB', (4096, 2176)); full.paste(top, (0, 0)); full.paste(r, (0, 2048)); p = f'{root}/public/art/museum/globe.webp'; full.save(p, quality=82, method=6); print(os.path.getsize(p) // 1024, 'KB')
