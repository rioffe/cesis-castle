"""Models the museum's corner stove: majolica tiles pressed in relief, coloured glazes that pool in the hollows, a fireplace front and a rococo crown. Nothing is scanned: every scroll and leaf is a stroke of clay laid down here.
   python3 tools/stove.py     writes public/art/museum/stove.bin and stove-c, -n and -m.webp
The corner of the room is at x = z = 0, the walls run along |x| = z, and the front looks towards +z. Metres."""
import math, os, struct, sys
import numpy as np
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); pi, tau, sin, cos = math.pi, math.tau, math.sin, math.cos; rng = np.random.default_rng(1770)
CREAM, PALE, BLUE, NAVY, OLIVE, MOSS, OCHRE, ROSE, TAN = [np.array(c) / 255 for c in ((232, 224, 200), (244, 239, 222), (104, 130, 152), (54, 76, 102), (112, 112, 56), (62, 74, 42), (168, 126, 66), (196, 160, 138), (206, 182, 152))]
def blur(a, r):
    h, w = a.shape[:2]; p = int(r * 3) + 2; b = np.pad(a, [(p, p), (p, p)] + [(0, 0)] * (a.ndim - 2), 'edge'); f = lambda n: np.exp(-2 * (pi * r * np.fft.fftfreq(n)) ** 2)
    k = f(b.shape[0])[:, None] * f(b.shape[1])[None, :b.shape[1] // 2 + 1]; k = k[..., None] if a.ndim > 2 else k; return np.fft.irfft2(np.fft.rfft2(b, axes=(0, 1)) * k, s=b.shape[:2], axes=(0, 1))[p:p + h, p:p + w]
def noise(h, w, n, seed=0): r = np.random.default_rng(seed); return np.asarray(Image.fromarray((r.random((h // n + 3, w // n + 3)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float) / 255
mix = lambda a, b, t: a + (b - a) * t
ease = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

class Clay:
    """A slab w x h metres, its middle bottom at (0, 0). z: height, c: glaze."""
    def __init__(s, w, h, px, col=CREAM): s.w, s.h, s.W, s.H = w, h, px, round(px * h / w); s.k = px / w; s.x, s.y = np.meshgrid((np.arange(s.W) + .5) / s.k - w / 2, h - (np.arange(s.H) + .5) / s.k); s.z = np.zeros((s.H, s.W)); s.c = np.ones((s.H, s.W, 3)) * col; s.both = True
    def lay(s, box, height, inside, col, over=0.0):
        """Puts clay on top of what is there, wherever it stands higher."""
        z = s.z[box]; up = inside & (height > z - over); s.z[box] = np.where(up, np.maximum(height, z), z); s.c[box] = np.where(up[..., None], col, s.c[box])
    def box(s, x0, x1, y0, y1): a = lambda v, n: int(min(n, max(0, v))); return (slice(a((s.h - y1) * s.k - 1, s.H), a((s.h - y0) * s.k + 2, s.H)), slice(a((x0 + s.w / 2) * s.k - 1, s.W), a((x1 + s.w / 2) * s.k + 2, s.W)))
    def stroke(s, p, w, col, h, z0=0.0, vein=0.0, tip=None, mirror=None):
        """A roll of clay along p, as wide as w says at each point. vein: a groove down its middle. tip: the glaze runs to this colour."""
        p = np.asarray(p, float); w = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(np.atleast_1d(w))), np.atleast_1d(w)); m = w.max()
        for sign in ((1, -1) if (s.both if mirror is None else mirror) else (1,)):
            q = p * [sign, 1]; b = s.box(q[:, 0].min() - m, q[:, 0].max() + m, q[:, 1].min() - m, q[:, 1].max() + m); x, y = s.x[b], s.y[b]
            if not x.size: continue
            best = np.full(x.shape, 9.0); at = np.zeros(x.shape); n = len(q) - 1; wide = np.full(x.shape, m)
            for i in range(n):
                d = q[i + 1] - q[i]; L = max(1e-12, d @ d); t = np.clip(((x - q[i, 0]) * d[0] + (y - q[i, 1]) * d[1]) / L, 0, 1); ww = w[i] + (w[i + 1] - w[i]) * t; r = np.hypot(x - q[i, 0] - t * d[0], y - q[i, 1] - t * d[1]) / np.maximum(ww, 1e-5); g = r < best; best = np.where(g, r, best); at = np.where(g, (i + t) / n, at); wide = np.where(g, ww, wide)
            f = np.sqrt(np.clip(1 - best ** 2, 0, 1)); f = f * (1 - vein * np.exp(-(best / .28) ** 2)); c = np.ones(x.shape + (3,)) * col if tip is None else mix(np.asarray(col), np.asarray(tip), at[..., None] ** 1.4); s.lay(b, z0 + h * f * (wide / m) ** .55, best < 1, c)
        return s
    def dome(s, x, y, rx, ry, col, h, z0=0.0, flat=2.0, mirror=None):
        for sign in ((1, -1) if (s.both if mirror is None else mirror) and x else (1,)): b = s.box(sign * x - rx, sign * x + rx, y - ry, y + ry); r = np.hypot((s.x[b] - sign * x) / rx, (s.y[b] - y) / ry); s.lay(b, z0 + h * np.clip(1 - r ** flat, 0, 1) ** .5, r < 1, col)
        return s
    def spiral(s, x, y, r, a, turns, w, col, h, z0=0.0, eye=PALE, tip=None, squash=1.0, mirror=None):
        """A volute winding in from angle a, a pearl at its heart. turns < 0 winds the other way."""
        t = np.linspace(0, 1, 34); R = r * (1 - t * .8) ** 1.05; A = a + turns * tau * t; p = np.stack([x + np.cos(A) * R, y + np.sin(A) * R * squash], 1); s.stroke(p, [w, w * .95, w * .6], col, h, z0, .25, tip, mirror); s.dome(x, y, r * .3, r * .3 * squash, eye, h * 1.35, z0, mirror=mirror); return p[0]
    def leaf(s, p, w, col, h, z0=0.0, tip=None, lobes=5, reach=1.0, sides=(1, -1), mirror=None):
        """Acanthus: a rib, and lobes that curl away from it on either side."""
        p = np.asarray(p, float); n = len(p); T = np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
        lobes = max(2, round(lobes * .72))
        for i in range(lobes):
            k = (i + .35) / lobes; j = min(n - 1, int(k * (n - 1))); o, d = p[j], T[j]; L = w * 2.5 * reach * (1 - .55 * k) * (.75 + .5 * sin(pi * min(1, k + .25)))
            for g in sides: e = np.array([-d[1], d[0]]) * g; u = np.linspace(0, 1, 9)[:, None]; s.stroke(o + d * L * (.95 * u - .55 * u ** 3) + e * L * (.95 * u ** 1.3), [w * .42, w * .56, w * .44, w * .14], col, h * .8, z0, .35, tip, mirror)
        s.stroke(p, [w * .32, w * .4, w * .26, w * .08], col, h, z0, .15, tip, mirror); return s
    def shell(s, x, y, r, a0, a1, n, col, tip, h, z0=0.0, mirror=None, inner=.25):
        for i in range(n): a = mix(a0, a1, (i + .5) / n); R = r * (1 - .12 * abs((i + .5) / n * 2 - 1) ** 2); q = abs(a1 - a0) / n * r * .52; s.stroke([(x + cos(a) * R * t, y + sin(a) * R * t) for t in np.linspace(inner, .93, 6)], [q * .3, q * .7, q * 1.05], col, h, z0, 0, tip, mirror)
        return s
    def lattice(s, mask, col, line, step, h, z0):
        u, v = (s.x + s.y) / step, (s.x - s.y) / step; e = np.minimum(np.abs(u - np.round(u)), np.abs(v - np.round(v))); r = np.clip(1 - e / .13, 0, 1) ** .5; dot = np.clip(1 - np.hypot(u - np.floor(u) - .5, v - np.floor(v) - .5) / .17, 0, 1) ** .5; s.z = np.where(mask, z0 + h * np.maximum(r, dot * .8), s.z); s.c = np.where(mask[..., None], mix(np.asarray(col), np.asarray(line), np.maximum(r, dot)[..., None]), s.c)
    def fired(s, seed=1, rough=.13):
        """Out of the kiln: thin on the ridges, deep in the hollows, run a little at the edges, and crazed with age."""
        px = 1 / s.k; mm = .001; z = s.z; c = blur(s.c, max(.8, .0011 * s.k)); hp = z - blur(z, .0045 * s.k); high, low = np.clip(hp / (2.6 * mm), 0, 1)[..., None], np.clip(-hp / (2.2 * mm), 0, 1)[..., None]; own = (c.max(2) - c.min(2))[..., None]; c = mix(c, PALE, high * .52 * np.clip(.35 + own * 2.2, 0, 1)); c = c * (1 - low * mix(.30, .5, np.clip(own * 3, 0, 1)))
        shade = np.clip((blur(z, .012 * s.k) - z) / (7 * mm), 0, 1)[..., None]; c = c * (1 - .34 * shade); c = c * (.93 + .12 * noise(s.H, s.W, 60, seed)[..., None]) * (1 + (noise(s.H, s.W, 140, seed + 1)[..., None] - .5) * [.03, 0, -.07])
        g = np.random.default_rng(seed); n = int(s.w * s.h * 70000); q = g.random((n, 2)) * [s.W, s.H]; cell = int(.018 * s.k); d1 = np.full((s.H, s.W), 1e9); d2 = d1.copy() # crazing: the edges between scattered points
        for a, b in q: X, Y = slice(max(0, int(a) - cell), int(a) + cell), slice(max(0, int(b) - cell), int(b) + cell); yy, xx = np.ogrid[Y.start:min(s.H, Y.stop), X.start:min(s.W, X.stop)]; d = np.hypot(xx - a, yy - b); o1, o2 = d1[Y, X], d2[Y, X]; d2[Y, X] = np.minimum(np.maximum(o1, d), o2); d1[Y, X] = np.minimum(o1, d)
        c = c * (1 - .075 * np.exp(-((d2 - d1) / .9) ** 2) * (noise(s.H, s.W, 90, seed + 2) > .45))[..., None]; m = np.dstack([np.ones_like(z), rough + .1 * noise(s.H, s.W, 40, seed + 3) + .25 * low[..., 0], np.zeros_like(z)]); s.out = c, relief(z, px), m; return s
def relief(z, px, k=1.15): gx, gy = np.gradient(z, px, axis=1) * k, np.gradient(z, px, axis=0) * k; n = 1 / np.sqrt(1 + gx ** 2 + gy ** 2); return np.dstack([-gx * n, gy * n, n]) * .5 + .5
MM = .001; line = lambda *p: np.array(p, float)
def curve(*p, n=16):
    """Smooth, through the points."""
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for i in range(1, len(q) - 2): t = np.linspace(0, 1, n, endpoint=i == len(q) - 3)[:, None]; a, b, c, d = q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(o)

TW, TH = .19, .21
def frame(s, seam=.0016):
    """The rim of a tile: a dark joint, a rounded edge, a flat band and a fine bead inside it."""
    e = np.minimum(s.w / 2 - np.abs(s.x), np.minimum(s.y, s.h - s.y)); s.z += 4.5 * MM * ease(seam * .5, seam * 3.2, e); s.c = mix(np.array([.30, .27, .22]), s.c, ease(seam * .35, seam * 1.1, e)[..., None]); return e
def tile():
    s = Clay(TW, TH, 512); e = frame(s); inner = e > .030; k = noise(s.H, s.W, 3, 5); s.z -= 2.4 * MM * ease(.028, .032, e); s.c = np.where(inner[..., None], TAN * 1.04, s.c); s.z = np.where(inner, s.z + 1.0 * MM * (k > .55), s.z) # stippled ground
    for d in (.0265, .0215): s.z += 1.7 * MM * np.exp(-((e - d) / .0014) ** 2)
    cy = TH / 2; z = 2.2 * MM
    for v in (1, -1): # everything has its twin above and below
        Y = lambda y: cy + v * y
        for a, b in (((.026, .030), (.060, .034)), ((.022, .036), (.050, .058)), ((.010, .046), (.022, .068))): # blue leaves, thrown out to the corners
            m = curve((a[0], Y(a[1])), ((a[0] + b[0]) / 2 + .004, Y((a[1] + b[1]) / 2 - .003)), (b[0], Y(b[1])), n=9); s.leaf(m, .0088, NAVY, 5 * MM, z, BLUE * 1.3, 4, .7)
        for a, g in ((.35, 1), (1.05, -1)): s.stroke([(.047 + .017 * cos(a + g * t) * (1 - t * .16), Y(.047 + .017 * sin(a + g * t) * (1 - t * .16))) for t in np.linspace(0, 3.4, 16)], [.0036, .003, .0012], BLUE * .85, 5.5 * MM, z, .2, PALE)
        s.shell(0, Y(.074), .021, v * pi * .02, v * pi * .98, 5, MOSS, OLIVE * 1.25, 5 * MM, z); s.dome(0, Y(.079), .0055, .008, np.array([.42, .27, .18]), 8 * MM, z); s.stroke(curve((.004, Y(.074)), (.013, Y(.069)), (.018, Y(.077)), (.013, Y(.083)), n=8), [.003, .0034, .0014], OLIVE, 5.5 * MM, z, 0, OCHRE)
        q = (.0705, Y(.0805)); s.shell(q[0], q[1], .0205, v * -pi * .05 + (pi if v > 0 else pi), v * pi * 1.1 + (pi if v > 0 else pi), 7, OCHRE * .9, OCHRE * 1.35, 4.2 * MM, z); s.spiral(q[0], q[1], .0205, v * -pi * .30, v * 1.45, .0052, OLIVE * .95, 7 * MM, z, PALE, PALE * .95)
    s.shell(.042, cy, .030, -pi * .40, pi * .40, 7, NAVY, BLUE * 1.35, 5 * MM, z); s.stroke([(.0405 + .012 * cos(a), cy + .021 * sin(a)) for a in np.linspace(-1.9, 1.9, 18)], .0022, PALE, 6 * MM, z)
    s.leaf(line((.074, cy), (.079, cy), (.086, cy)), .009, OLIVE * .8, 4.5 * MM, z, OCHRE, 2, 1.0); [s.leaf(curve((.078, cy + g * .002), (.0785, cy + g * .010), (.0745, cy + g * .018), n=6), .006, MOSS, 4.5 * MM, z, OLIVE, 2) for g in (1, -1)]
    for a0, x, y, rx, ry in ((pi / 2, 0, .017, .021, .0225), (-pi / 2, 0, -.017, .021, .0225), (0, .013, 0, .021, .019)): s.stroke([(x + rx * cos(a0 + a), cy + y + ry * sin(a0 + a)) for a in np.linspace(-1.75, 1.75, 26)], [.0026, .0036, .0026], PALE, 8.5 * MM, z) # the quatrefoil
    X, V = np.abs(s.x), s.y - cy; lob = np.minimum(np.minimum(np.hypot(X / .0195, (V - .017) / .021), np.hypot(X / .0195, (V + .017) / .021)), np.hypot((X - .013) / .0195, V / .0175)); r = np.hypot(X / .036, V / .043); s.z = np.where(lob < 1, np.maximum(s.z, z + 3 * MM + 10 * MM * np.sqrt(np.clip(1 - r ** 2.2, 0, 1))), s.z); s.c = np.where((lob < 1)[..., None], PALE, s.c)
    dash = (lob > .76) & (lob < .90) & (np.sin(np.arctan2(V, X) * 34) > -.2); s.c = np.where(dash[..., None], mix(PALE, BLUE, .75), s.c); return s
def half():
    s = Clay(TW / 2, TH, 256); e = frame(s); z = 2 * MM; cy = TH / 2; s.z += 1.6 * MM * np.exp(-((e - .012) / .0014) ** 2); s.c = np.where((e > .015)[..., None], TAN * 1.04, s.c); s.z -= 2 * MM * ease(.013, .017, e)
    for v in (1, -1):
        Y = lambda y: cy + v * y; s.spiral(.0215, Y(.070), .0175, v * -pi * .35, v * 1.4, .0046, OLIVE, 6.5 * MM, z, PALE, PALE); s.shell(.0215, Y(.070), .0165, 0, tau, 9, OCHRE * .9, OCHRE * 1.3, 3 * MM, z); s.leaf(curve((.006, Y(.012)), (.021, Y(.024)), (.017, Y(.047)), n=10), .011, NAVY, 5 * MM, z, BLUE * 1.25, 4); s.leaf(line((0, Y(.060)), (0, Y(.074)), (0, Y(.092))), .010, MOSS, 5 * MM, z, OLIVE, 3)
    s.dome(0, cy, .0165, .026, PALE, 9 * MM, z); s.stroke([(.018 * cos(a), cy + .028 * sin(a)) for a in np.linspace(-pi / 2, pi / 2, 24)], .0028, PALE, 7 * MM, z); s.shell(.017, cy, .021, -pi * .36, pi * .36, 5, NAVY, BLUE * 1.35, 4 * MM, z); return s

FW, FH, AW, AS, AC = .80, .94, .185, .44, .63 # fireplace front; its arch: half width, where it springs, crown
archy = lambda x: AS + (AC - AS) * np.sqrt(np.clip(1 - (np.abs(x) / AW) ** 2.3, 0, 1))
def front():
    s = Clay(FW, FH, 1008); X = np.abs(s.x); s.z += 4 * MM; z = 4 * MM; e = np.minimum(FW / 2 - X, np.minimum(s.y, FH - s.y)); s.z -= 4 * MM * (1 - ease(.001, .006, e))
    for g in (.292,): s.z -= 4 * MM * np.exp(-((X - g) / .0016) ** 2); s.c = mix(s.c, s.c * .45, np.exp(-((X - g) / .0014) ** 2)[..., None])
    for y in (.075, .665): d = np.exp(-((s.y - y) / .0015) ** 2) * (X > .292); s.z -= 3.5 * MM * d; s.c = mix(s.c, s.c * .5, d[..., None])
    q = np.maximum(np.abs(X - .346) - .0225, np.abs(s.y - .37) - .235); s.z += 3.5 * MM * np.exp(-((q - .005) / .0028) ** 2); inn = q < 0; k = noise(s.H, s.W, 2, 3); s.c = np.where(inn[..., None], ROSE * .74 * (.78 + .45 * k[..., None]), s.c); s.z = np.where(inn, s.z - 3 * MM * ease(0, -.004, q), s.z) # the pilasters' tawny panels
    th = np.linspace(-pi / 2, pi / 2, 60)
    for off, w, c, h in ((.012, .0085, PALE, 7), (.027, .0035, OLIVE, 5)): xs = np.concatenate([np.full(12, AW + off), (AW + off) * np.cos(np.linspace(0, pi / 2, 30))]); ys = np.concatenate([np.linspace(.0, AS, 12, endpoint=False), AS + (AC - AS + off) * np.sin(np.linspace(0, pi / 2, 30)) ** .92]); s.stroke(np.stack([xs, ys], 1), w, c, h * MM, z)
    # Over the arch: trellis panels held in green scrolls, a cream boss in the middle, shells on the shoulders
    a, b = (X - .150) / .083, (s.y - .800 - .02 * np.sin(X * 26)) / .046; pan = (np.abs(a) ** 2.6 + np.abs(b) ** 2.6 < 1); s.lattice(pan, ROSE * .94, ROSE * 1.18, .0155, 2.2 * MM, z)
    G, D, O = OLIVE, MOSS, OCHRE
    for p, w in ((curve((.058, .772), (.082, .742), (.140, .738), (.200, .752), (.238, .790)), .0072), (curve((.062, .838), (.100, .862), (.160, .858), (.205, .846), (.236, .802)), .0068)): s.stroke(p, [w * .6, w, w * .6], G, 9 * MM, z, .3, PALE)
    s.leaf(curve((.236, .800), (.262, .826), (.262, .868), (.236, .892)), .021, D, 9 * MM, z, G * 1.3, 6); s.leaf(curve((.230, .792), (.258, .770), (.272, .735)), .017, D, 8 * MM, z, O, 5); s.spiral(.236, .797, .019, pi, 1.3, .0056, G, 10 * MM, z, PALE, PALE)
    s.leaf(curve((.200, .860), (.150, .884), (.100, .880), (.070, .900)), .015, D, 8 * MM, z, G * 1.3, 6); s.spiral(.054, .884, .017, -pi * .1, -1.3, .005, O, 9 * MM, z)
    s.dome(0, .812, .036, .043, PALE, 15 * MM, z, 2.4); [s.stroke(curve((x0, y0), (x1, y1), (x2, y2)), [.004, .0075, .003], c, 11 * MM, z, .3, PALE) for x0, y0, x1, y1, x2, y2, c in ((.004, .876, .036, .862, .046, .826, G), (.046, .826, .048, .784, .012, .752, G * .9), (.016, .754, .040, .742, .052, .762, O))]
    s.shell(0, .868, .042, pi * .16, pi * .84, 7, O, PALE, 8 * MM, z); s.shell(0, .757, .046, -pi * .86, -pi * .14, 7, BLUE * .9, PALE, 7 * MM, z); s.dome(0, .756, .010, .010, PALE, 12 * MM, z); s.leaf(curve((.026, .738), (.066, .716), (.112, .702), (.150, .672)), .017, D, 8 * MM, z, G * 1.35, 6)
    s.shell(.190, .652, .074, -pi * .02, pi * .56, 8, O * 1.05, np.array([.82, .72, .50]), 8 * MM, z); s.shell(.190, .652, .042, -pi * .02, pi * .56, 6, BLUE, PALE, 9.5 * MM, z); s.spiral(.200, .648, .017, pi * .5, -1.2, .005, PALE, 11 * MM, z)
    # Down either side: a chain of scrolls, a rosy medallion, long leaves, a pearl
    c = lambda y: .2475 + .006 * sin(y * 17)
    s.stroke(curve((.274, .60), (.220, .575), (.218, .50), (.232, .452)), [.004, .0085, .004], G, 9 * MM, z, .3, PALE); s.stroke(curve((.228, .60), (.274, .57), (.277, .50), (.262, .452)), [.004, .0085, .004], G, 9 * MM, z, .3, PALE); s.dome(.2475, .520, .020, .031, ROSE, 9 * MM, z); s.stroke([(.2475 + .022 * cos(a), .520 + .034 * sin(a)) for a in np.linspace(0, tau, 40)], .0032, PALE, 7 * MM, z)
    s.leaf(curve((.2475, .455), (.262, .400), (.236, .345), (.250, .275)), .021, D, 9 * MM, z, G * 1.35, 8, .85); s.shell(.2475, .462, .024, -pi * .95, -pi * .05, 5, O, PALE, 7 * MM, z)
    s.stroke(curve((.262, .285), (.226, .262), (.220, .205), (.240, .165)), [.004, .008, .004], G * .9, 9 * MM, z, .3, PALE); s.stroke(curve((.234, .285), (.272, .256), (.274, .205), (.258, .165)), [.004, .008, .004], G * .9, 9 * MM, z, .3, PALE); s.dome(.2475, .215, .017, .026, PALE, 10 * MM, z); s.leaf(curve((.2475, .172), (.262, .130), (.246, .090)), .017, D, 8 * MM, z, O, 5); s.spiral(.238, .062, .023, pi * .4, 1.4, .0062, G, 9 * MM, z); s.spiral(.268, .096, .013, -pi * .5, -1.2, .004, O, 8 * MM, z)
    # The pilasters: a tall leaf up the outer edge, flowers above
    s.leaf(curve((.386, .10), (.379, .22), (.389, .34), (.378, .46), (.386, .57)), .0165, D, 8 * MM, z, G * 1.35, 11, .8); s.spiral(.379, .092, .015, pi * .6, -1.3, .0045, G, 9 * MM, z)
    s.stroke(curve((.322, .690), (.350, .730), (.338, .790), (.362, .850), (.350, .900)), [.004, .0055, .002], G, 7 * MM, z, 0, MOSS); [s.leaf(curve((x, y), ((x + u) / 2 + .004, (y + v) / 2 + .006), (u, v)), .0105, D, 6 * MM, z, G * 1.4, 3) for x, y, u, v in ((.345, .725, .380, .738), (.340, .770, .308, .792), (.350, .825, .384, .842), (.355, .865, .322, .882), (.330, .70, .305, .72))]
    for x, y, r, col in ((.366, .775, .0165, ROSE * 1.08), (.325, .835, .0145, BLUE * 1.35), (.352, .905, .0135, ROSE * 1.1), (.331, .752, .0115, PALE)): s.shell(x, y, r, 0, tau, 6, col * .85, np.clip(col * 1.12, 0, 1), 7 * MM, z + 2 * MM, inner=.35); s.dome(x, y, r * .32, r * .32, O, 10 * MM, z + 2 * MM)
    s.z = np.where((X < AW) & (s.y < archy(s.x)), 4 * MM, s.z); return s

CW, CH = .98, .50 # the crown, and its outline
TOP = np.array([(0, .455), (.05, .452), (.092, .425), (.122, .372), (.142, .305), (.170, .255), (.215, .222), (.280, .188), (.340, .172), (.385, .180), (.422, .214), (.447, .272), (.470, .318), (.49, .322)]); TOP = curve(*TOP); topy = lambda x: np.interp(np.abs(x), *TOP.T)
def crown():
    s = Clay(CW, CH, 1176); X = np.abs(s.x); z = 3 * MM; s.z += z; edge = np.stack([np.linspace(0, .485, 90), topy(np.linspace(0, .485, 90)) - .010], 1); s.stroke(edge, .0095, PALE, 9 * MM, z); s.stroke(edge - [0, .020], .0036, OLIVE, 6 * MM, z, 0, OCHRE)
    m = np.hypot(X / .078, (s.y - .262) / .108) < 1; s.lattice(m, ROSE * .95, np.clip(ROSE * 1.25, 0, 1), .021, 3 * MM, z + 5 * MM); s.stroke([(.081 * cos(a), .262 + .111 * sin(a)) for a in np.linspace(-pi / 2, pi / 2, 50)], [.006, .0085, .006], PALE, 14 * MM, z); G, D, O = OLIVE, MOSS, OCHRE
    s.leaf(curve((.022, .150), (.085, .150), (.116, .215), (.112, .300), (.072, .385)), .027, D, 12 * MM, z, G * 1.35, 9, .8); s.shell(0, .372, .066, pi * .10, pi * .90, 9, O, PALE, 11 * MM, z); s.dome(0, .376, .014, .013, PALE, 16 * MM, z); s.spiral(.060, .404, .022, -pi * .2, 1.3, .0064, G, 12 * MM, z); s.shell(0, .150, .055, -pi * .95, -pi * .05, 9, BLUE * .95, PALE, 10 * MM, z); s.spiral(.052, .140, .021, pi * .5, -1.3, .006, O, 11 * MM, z)
    s.leaf(curve((.130, .155), (.190, .188), (.250, .150), (.318, .128)), .024, D, 9 * MM, z, G * 1.4, 8, .8); s.stroke(curve((.138, .225), (.190, .205), (.235, .175), (.280, .165)), [.006, .007, .002], O, 9 * MM, z, .3, PALE); s.spiral(.338, .118, .027, pi * .8, -1.5, .0072, G, 11 * MM, z)
    for x, y, r, c in ((.205, .122, .021, ROSE * 1.08), (.262, .108, .017, BLUE * 1.35), (.166, .112, .015, PALE)): s.shell(x, y, r, 0, tau, 6, c * .85, np.clip(c * 1.12, 0, 1), 8 * MM, z + 2 * MM, inner=.35); s.dome(x, y, r * .3, r * .3, O, 12 * MM, z + 2 * MM)
    s.leaf(curve((.375, .085), (.425, .125), (.440, .190), (.466, .270)), .024, D, 11 * MM, z, G * 1.35, 7, .8); s.spiral(.452, .278, .026, -pi * .4, 1.3, .0075, G, 13 * MM, z, PALE, PALE); s.spiral(.412, .100, .021, pi * .9, 1.3, .006, O, 11 * MM, z)
    y = s.y; s.z = np.where(y < .052, 3 * MM + 5 * MM * np.sqrt(np.clip(1 - ((y - .026) / .024) ** 2, 0, 1)), s.z); s.c = np.where((y < .055)[..., None], CREAM, s.c); [s.leaf(line((i * .035, .008), (i * .035, .026), (i * .035, .046)), .011, OLIVE if i % 2 else OCHRE, 5 * MM, 6 * MM, PALE, 2, .7, mirror=i > 0) for i in range(14)]; return s
def side():
    s = Clay(.44, .34, 384); s.both = False; z = 3 * MM; s.z += z; E = np.stack([np.linspace(-.22, .22, 60), sidey(np.linspace(-.22, .22, 60)) - .010], 1); s.stroke(E, .009, PALE, 8 * MM, z); s.stroke(E - [0, .02], .0035, OLIVE, 6 * MM, z, 0, OCHRE); s.leaf(curve((-.09, .085), (-.15, .12), (-.17, .19), (-.198, .27)), .024, MOSS, 11 * MM, z, OLIVE * 1.35, 7, .8); s.spiral(-.182, .275, .026, pi * 1.4, -1.3, .0075, OLIVE, 12 * MM, z); s.leaf(curve((-.06, .10), (.02, .125), (.09, .10), (.17, .115)), .021, MOSS, 8 * MM, z, OLIVE * 1.35, 7, .8); s.shell(-.03, .1, .02, 0, tau, 6, ROSE, PALE, 8 * MM, z)
    s.z = np.where(s.y < .052, 3 * MM + 5 * MM * np.sqrt(np.clip(1 - ((s.y - .026) / .024) ** 2, 0, 1)), s.z); s.c = np.where((s.y < .055)[..., None], CREAM, s.c); [s.leaf(line((x, .008), (x, .026), (x, .046)), .011, (OLIVE, OCHRE)[i % 2], 5 * MM, 6 * MM, PALE, 2, .7) for i, x in enumerate(np.arange(-.21, .22, .035))]; return s
sidey = lambda x: np.interp(-np.asarray(x), [-.22, .02, .10, .16, .19, .22], [.150, .165, .185, .235, .300, .322])
def frieze():
    s = Clay(.76, .12, 1024); s.both = False; s.z += 3 * MM; z = 3 * MM
    for i in range(4):
        x = -.285 + i * .19; g = 1 if i % 2 else -1; s.stroke(curve((x - .092, .06), (x - .045, .06 + g * .030), (x, .06), (x + .045, .06 - g * .030), (x + .092, .06)), [.004, .006, .004], BLUE * .9, 7 * MM, z, .3, PALE); s.leaf(curve((x - .07, .06 + g * .012), (x - .04, .06 - g * .012), (x - .012, .06 - g * .034)), .017, MOSS, 7 * MM, z, OLIVE * 1.35, 4); s.leaf(curve((x + .02, .06 + g * .002), (x + .05, .06 + g * .016), (x + .078, .06 + g * .036)), .017, NAVY, 7 * MM, z, BLUE * 1.35, 4); s.shell(x, .06, .021, 0, tau, 8, OCHRE, PALE, 7 * MM, z + MM); s.dome(x, .06, .008, .008, PALE, 12 * MM, z)
    e = np.minimum(s.y, .12 - s.y); s.z += 3 * MM * np.exp(-((e - .007) / .003) ** 2); return s
def leafband():
    s = Clay(.76, .06, 1024); s.both = False; s.z += 2 * MM
    for i in range(24): x = -.38 + (i + .5) * .76 / 24; s.stroke(line((x, .056), (x, .03), (x, .010)), [.0125, .0135, .004], MOSS * 1.05, 8 * MM, 0, .55, OLIVE * 1.2); s.stroke([(x + .0145 * cos(a), .028 + .024 * sin(a)) for a in np.linspace(-pi, 0, 14)], .0018, PALE, 7 * MM, 2 * MM); s.dome(x + .76 / 48, .012, .0036, .006, OCHRE, 7 * MM, 2 * MM)
    return s
def plain(): s = Clay(.76, .10, 1024); s.z += 1.2 * MM * noise(s.H, s.W, 70, 9); [exec('s.z -= 2.5*MM*np.exp(-((s.x-x)/.0013)**2); s.c = mix(s.c, s.c*.5, np.exp(-((s.x-x)/.0012)**2)[...,None])', dict(s=s, x=x, np=np, mix=mix, MM=MM)) for x in (-.19, 0, .19)]; return s
def granite(): s = Clay(.76, .12, 1024, np.array([.52, .42, .34])); k, q = noise(s.H, s.W, 3, 1), noise(s.H, s.W, 5, 2); s.c = s.c * (.72 + .5 * k)[..., None]; s.c = mix(s.c, np.array([.80, .74, .64]), (q > .74)[..., None] * .7); s.c = mix(s.c, np.array([.20, .16, .14]), (q < .24)[..., None] * .7); s.out = blur(s.c, .7), relief(k * .4 * MM, 1 / s.k), np.dstack([np.ones_like(k), .42 + .2 * k, 0 * k]); return s
def iron(w, h, px, draw=None):
    s = Clay(w, h, px); 
    if draw: draw(s)
    k, q = noise(s.H, s.W, 4, 7), noise(s.H, s.W, 50, 8); hp = np.clip((s.z - blur(s.z, 4)) / (1.2 * MM), -1, 1); v = np.clip(.56 + .10 * q + .34 * hp + .04 * k, .06, .9)[..., None]; s.out = v * [1.0, .97, .92], relief(s.z + .12 * MM * k, 1 / s.k), np.dstack([np.ones_like(k), np.clip(.40 + .2 * q - .15 * hp, .2, .8), np.ones_like(k) * .7]); return s
def hoodart(s): z = 0; s.shell(0, .075, .05, pi * .08, pi * .92, 9, PALE, PALE, 5 * MM); s.leaf(curve((.03, .05), (.08, .035), (.12, .07), (.15, .055)), .018, PALE, 4 * MM, 0, None, 7); s.spiral(.052, .085, .020, pi, 1.3, .005, PALE, 5 * MM); s.spiral(.128, .095, .017, 0, -1.3, .0045, PALE, 5 * MM); s.leaf(curve((.05, .11), (.09, .135), (.13, .12)), .014, PALE, 4 * MM, 0, None, 5)
def drawerart(s): s.stroke(curve((0, .034), (.03, .036), (.055, .062), (.05, .076)), [.004, .006, .003], PALE, 7 * MM); s.dome(0, .036, .009, .009, PALE, 9 * MM); s.shell(.05, .078, .013, 0, tau, 6, PALE, PALE, 4 * MM); e = np.minimum(.185 - np.abs(s.x), np.minimum(s.y, .13 - s.y)); s.z += 3 * MM * np.exp(-((e - .012) / .003) ** 2)
def bricks():
    s = Clay(.4, .4, 400); r = np.floor(s.y / .066); u = (s.x + (r % 2) * .065) / .13; e = np.minimum(np.abs(u - np.round(u)) * .13, np.abs(s.y / .066 - np.round(s.y / .066)) * .066); k, q = noise(s.H, s.W, 5, 4), noise(s.H, s.W, 80, 6); s.z = 3 * MM * ease(.002, .006, e) + MM * k; c = np.array([.17, .12, .10]) * (.5 + .7 * k * q + .3 * ease(.002, .006, e))[..., None] * mix(1.3, .45, np.clip(s.y / .4, 0, 1))[..., None]; s.out = c, relief(s.z, 1 / s.k), np.dstack([np.ones_like(k), .95 + 0 * k, 0 * k]); return s

# ==== The sheet
N = 2048; C, Nm, M = np.ones((N, N, 3)) * CREAM, np.ones((N, N, 3)) * [.5, .5, 1], np.ones((N, N, 3)) * [1, .2, 0]; cells = {}
def place(name, s, x, y, *a):
    if not hasattr(s, 'out'): s.fired(len(cells) + 1, *a)
    for T, q in zip((C, Nm, M), s.out): q = np.pad(q, [(4, 4), (4, 4), (0, 0)], 'edge'); y0, x0 = max(0, y - 4), max(0, x - 4); h, w = min(N, y + s.H + 4) - y0, min(N, x + s.W + 4) - x0; T[y0:y0 + h, x0:x0 + w] = q[y0 - y + 4:y0 - y + 4 + h, x0 - x + 4:x0 - x + 4 + w]
    cells[name] = (s, (x + .5) / N, (y + .5) / N, (s.W - 1) / N, (s.H - 1) / N)
place('front', front(), 4, 4); place('tile', tile(), 1040, 4); place('half', half(), 1564, 4); place('iron', iron(.1, .1, 200), 1832, 4); place('side', side(), 4, 1220); place('crown', crown(), 400, 1220); place('brick', bricks(), 1584, 1220); place('hood', iron(.4, .2, 440, hoodart), 1584, 1632)
place('frieze', frieze(), 1020, 580); place('leaves', leafband(), 1020, 752); place('plain', plain(), 1020, 844); place('granite', granite(), 1020, 990); place('drawer', iron(.37, .13, 440, drawerart), 1584, 1864)

# ==== The shape
P, Nn, UV, K, I = [], [], [], [], []; count = 0
def mesh(p, n, uv, tri, tint=1.0):
    global count; p = np.asarray(p, float).reshape(-1, 3); n = np.broadcast_to(np.asarray(n, float), p.shape); tri = np.asarray(tri).reshape(-1, 3); a, b, c = p[tri[:, 0]], p[tri[:, 1]], p[tri[:, 2]]; flip = np.einsum('ij,ij->i', np.cross(b - a, c - a), n[tri[:, 0]]) < 0; tri = np.where(flip[:, None], tri[:, ::-1], tri); P.append(p); Nn.append(n / np.linalg.norm(n, axis=1)[:, None]); UV.append(np.asarray(uv, float).reshape(-1, 2)); K.append(np.broadcast_to(np.asarray(tint, float) * np.ones(3), p.shape)); I.append(tri + count); count += len(p)
def net(r, c): a = np.arange(r * c).reshape(r, c); q = a[:-1, :-1].ravel(), a[:-1, 1:].ravel(), a[1:, 1:].ravel(), a[1:, :-1].ravel(); return np.concatenate([np.stack([q[0], q[1], q[2]], 1), np.stack([q[0], q[2], q[3]], 1)])
def spot(name, u, v): s, x, y, w, h = cells[name]; return np.stack([x + np.clip(u, 0, 1) * w, y + (1 - np.clip(v, 0, 1)) * h], -1)
def height(name, u, v): s = cells[name][0]; z = getattr(s, 'soft', None); z = s.__dict__.setdefault('soft', blur(s.z, .0016 * s.k)) if z is None else z; x, y = np.clip(u, 0, 1) * (s.W - 1), (1 - np.clip(v, 0, 1)) * (s.H - 1); i, j = np.minimum(x.astype(int), s.W - 2), np.minimum(y.astype(int), s.H - 2); a, b = x - i, y - j; return (z[j, i] * (1 - a) + z[j, i + 1] * a) * (1 - b) + (z[j + 1, i] * (1 - a) + z[j + 1, i + 1] * a) * b
up = np.array([0, 1, 0.])
def panel(name, o, right, out, u, v, w, h, tint=1.0, deep=1.0): p = o + (u[..., None] - .5) * w * right + v[..., None] * h * up + (height(name, u, v) * deep)[..., None] * out; mesh(p, out, spot(name, u, v), net(*u.shape), tint)
grid = lambda a, b: np.meshgrid(np.linspace(0, 1, a + 1), np.linspace(0, 1, b + 1))
def tiles(a, b, y0, rows, full, h):
    """Covers the wall from a to b, seen from outside, every other row shifted by half a tile."""
    a, b = np.array([a[0], 0, a[1]]), np.array([b[0], 0, b[1]]); L = np.linalg.norm(b - a); r = (b - a) / L; out = np.cross(r, up); w = L / full
    for j in range(rows):
        q = [('tile', (i + .5) * w, w) for i in range(full)] if j % 2 == 0 else [('half', w / 4, w / 2)] + [('tile', (i + 1) * w, w) for i in range(full - 1)] + [('half', L - w / 4, w / 2)]
        for name, x, ww in q: t = 1 + (rng.random() - .5) * .10; panel(name, a + r * x + up * (y0 + j * h), r, out, *(grid(22, 24) if name == 'tile' else grid(12, 24)), ww, h, np.array([t, t * (1 + (rng.random() - .5) * .02), t * (1 + (rng.random() - .5) * .05)]))
def sweep(path, prof, name, y0, v=None):
    """Runs a moulding (outwards, up) along the plan, mitred at the corners."""
    path, prof = np.array(path, float), np.array(prof, float); d = np.diff(path, axis=0); L = np.linalg.norm(d, axis=1); d /= L[:, None]; nrm = np.stack([-d[:, 1], d[:, 0]], 1); nrm = nrm if (nrm[len(nrm) // 2][1] > 0) else -nrm
    mit = [nrm[0]] + [(nrm[i] + nrm[i + 1]) / (1 + nrm[i] @ nrm[i + 1]) for i in range(len(nrm) - 1)] + [nrm[-1]]; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]); s = s / s[-1] if v is None else np.array(v); t = np.gradient(prof, axis=0); pn = np.stack([t[:, 1], -t[:, 0]], 1); pn /= np.linalg.norm(pn, axis=1)[:, None] + 1e-9
    for i in range(len(d)):
        m = max(1, round(L[i] / .19)); u = np.linspace(0, 1, m + 1); a, b = path[i], path[i + 1]; pts, ns, uv = [], [], []
        for j, (o, y) in enumerate(prof): q = (a + mit[i] * o)[None] * (1 - u[:, None]) + (b + mit[i + 1] * o)[None] * u[:, None]; pts.append(np.stack([q[:, 0], np.full(m + 1, y0 + y), q[:, 1]], 1)); ns.append(np.tile([nrm[i][0] * pn[j, 0], pn[j, 1], nrm[i][1] * pn[j, 0]], (m + 1, 1))); uv.append(spot(name, u * min(1, L[i] / .76), np.full(m + 1, s[j])))
        mesh(np.array(pts), np.array(ns).reshape(-1, 3), np.array(uv), net(len(prof), m + 1))
def flat(poly, y, name='plain'): p = np.array([(a, y, b) for a, b in poly]); mesh(p, up, spot(name, np.linspace(.05, .2, len(p)), np.linspace(.3, .7, len(p))), [(0, i, i + 1) for i in range(1, len(p) - 1)])
arc = lambda cx, cy, r, a0, a1, n=7: [(cx + r * cos(a), cy + r * sin(a)) for a in np.linspace(a0, a1, n)]
LOW = [(-.66, .66), (-.40, .92), (.40, .92), (.66, .66)]; HI = [(-.38, .34), (-.38, .79), (.38, .79), (.38, .34)]; B = .15 # where the tiles begin
sweep(LOW, [(.030, 0), (.030, .10)], 'granite', 0); sweep(LOW, [(.030, .10), (.036, .102)] + arc(.030, .114, .012, -pi / 2, pi / 2) + [(.018, .128), (.010, .136), (.004, .15), (0, .15)], 'plain', 0)
tiles(LOW[0], LOW[1], B, 4, 2, FH / 4); tiles(LOW[2], LOW[3], B, 4, 2, FH / 4)
# The front, round its arch
o, rt, out = np.array([0, B, .92]), np.array([1, 0, 0.]), np.array([0, 0, 1.]); n0, n1 = 44, 52; xs = np.sin(np.linspace(-pi / 2, pi / 2, 49)) * AW
for x, y0, y1, n in ([(np.linspace(-.4, -AW, 25), 0 * np.ones(25), AS * np.ones(25), n0), (np.linspace(AW, .4, 25), 0 * np.ones(25), AS * np.ones(25), n0), (np.linspace(-.4, -AW, 25), AS * np.ones(25), FH * np.ones(25), n1), (np.linspace(AW, .4, 25), AS * np.ones(25), FH * np.ones(25), n1), (xs, archy(xs), FH * np.ones(49), n1)]): t = np.linspace(0, 1, n + 1)[:, None]; panel('front', o, rt, out, np.tile(x / FW + .5, (n + 1, 1)), (y0 + (y1 - y0) * t) / FH, FW, FH)
ax, ay = np.concatenate([[-AW], xs, [AW]]), np.concatenate([[0], archy(xs), [0]]); tx, ty = np.gradient(ax), np.gradient(ay); q = np.hypot(tx, ty); nx, ny = ty / q, -tx / q # its reveal, and the firebox behind
for name, z0, z1 in (('plain', .012, -.035), ('iron', -.035, -.050), ('brick', -.050, -.24)):
    r = .012 if name == 'iron' else 0; p = np.array([np.stack([ax + nx * a * r, ay + B + ny * a * r, np.full(len(ax), .92 + z)], 1) for a, z in ((0 if name != 'brick' else 0, z0), (1, z1))]); u = np.linspace(0, 1, len(ax)); mesh(p, np.tile(np.stack([nx, ny, 0 * nx + (.5 if name == 'iron' else 0)], 1), (2, 1)), np.array([spot(name, u, np.full(len(ax), v)) for v in (.2, .8)]), net(2, len(ax)))
mesh([(-.2, B, .68), (.2, B, .68), (.2, B + .66, .68), (-.2, B + .66, .68)], out, spot('brick', np.array([0, 1, 1, 0]), np.array([0, 0, 1, 1])), [(0, 1, 2), (0, 2, 3)]); mesh([(-.2, B + .002, .68), (.2, B + .002, .68), (.2, B + .002, .93), (-.2, B + .002, .93)], up, spot('brick', np.array([0, 1, 1, 0]), np.array([0, 0, .6, .6])), [(0, 1, 2), (0, 2, 3)])
# Iron: a hood, three bars with knobs, an ash drawer
def bowed(name, x, y, bulge, tint=1.0):
    X, Y = x, y; z = .92 - .035 + bulge; p = np.stack([X, Y + B, z], -1); a, b = np.gradient(p, axis=1), np.gradient(p, axis=0); n = np.cross(a, b); n *= np.sign(n[..., 2:3] + 1e-9); mesh(p, n.reshape(-1, 3), spot(name, *np.meshgrid(np.linspace(0, 1, x.shape[1]), np.linspace(0, 1, x.shape[0]))), net(*x.shape), tint)
hx = np.sin(np.linspace(-pi / 2, pi / 2, 31)) * (AW - .001); lowe = AS + .015 - .035 * np.cos(hx / AW * pi * 1.5) * (np.abs(hx) < AW); lowe = np.minimum(lowe, archy(hx) - .0005); t = np.linspace(0, 1, 15)[:, None]; HX = np.tile(hx, (15, 1)); HY = lowe + (archy(hx) - lowe) * t; bowed('hood', HX, HY, .055 * np.sqrt(np.clip(1 - (HX / AW) ** 2, 0, 1)) * np.sqrt(np.clip(1 - t ** 2, 0, 1)) + .002)
gx = np.linspace(-AW, AW, 25); bow = lambda x: .050 * (1 - (x / AW) ** 2)
def tube(p, r, name='iron', m=8):
    p = np.asarray(p, float); T = np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; r = np.broadcast_to(r, len(p)); a = np.linspace(0, tau, m + 1); s1 = np.cross(T, [0, 1, 0.] if abs(T[0][1]) < .9 else [1, 0, 0.]); s1 /= np.linalg.norm(s1, axis=1)[:, None]; s2 = np.cross(T, s1); n = np.cos(a)[None, :, None] * s1[:, None] + np.sin(a)[None, :, None] * s2[:, None]; mesh(p[:, None] + n * r[:, None, None], n.reshape(-1, 3), spot(name, np.tile(a / tau, len(p)), np.repeat(np.linspace(0, 1, len(p)), m + 1)), net(len(p), m + 1))
def ball(c, r): a, b = np.meshgrid(np.linspace(0, tau, 13), np.linspace(0, pi, 9)); n = np.stack([np.sin(b) * np.cos(a), np.cos(b), np.sin(b) * np.sin(a)], -1); mesh(np.array(c) + n * r, n.reshape(-1, 3), spot('iron', (a / tau).ravel(), (b / pi).ravel()), net(9, 13))
for y in (.175, .208, .241): tube(np.stack([gx, np.full(25, B + y), .885 + bow(gx)], 1), .0085)
for x in (-.13, -.065, 0, .065, .13): tube([(x, B + .15, .885 + bow(x)), (x, B + .258, .885 + bow(x))], .005); ball((x, B + .268, .885 + bow(x)), .0145)
for x in np.linspace(-.16, .16, 9): tube([(x, B + .10, .885 + bow(x) - .012), (x, B + .245, .885 + bow(x) - .012)], .004)
GX, GY = np.meshgrid(gx, np.linspace(.012, .142, 7)); bowed('drawer', GX, GY, bow(GX) * 1.05); sh = np.array([np.stack([gx, np.full(25, B + .144), .885 + bow(gx) * w - .0], 1) for w in (0, 1.15)]); mesh(sh, up, np.array([spot('iron', np.linspace(0, 1, 25), np.full(25, v)) for v in (.2, .8)]), net(2, 25))
# Cornice and shelf
T0 = B + FH; sweep(LOW, [(0, 0), (.006, .002)] + arc(.006, .010, .008, -pi / 2, pi / 2, 5) + [(.006, .020)], 'plain', T0); sweep(LOW, [(.010, .018), (.022, .070)], 'leaves', T0); sweep(LOW, [(.022, .070), (.034, .072), (.040, .080), (.054, .092), (.060, .094)] + arc(.060, .108, .013, -pi / 2, pi / 2) + [(.050, .121), (-.05, .1215), (-.30, .122)], 'plain', T0); T1 = T0 + .122
flat([(-.62, .62), (-.35, .89), (.35, .89), (.62, .62), (.2, .2), (-.2, .2)], T1 - .0004)
# Tower
sweep(HI, [(.050, 0), (.050, .022), (.044, .030)] + arc(.030, .040, .012, -pi / 3, pi / 2) + [(.018, .054), (.010, .066), (.002, .074), (0, .076)], 'plain', T1); T2 = T1 + .076; RH = .212
tiles((-.38, .41), (-.38, .79), T2, 5, 2, RH); tiles((-.38, .79), (.38, .79), T2, 5, 4, RH); tiles((.38, .79), (.38, .41), T2, 5, 2, RH); T3 = T2 + 5 * RH
sweep(HI, [(0, 0), (.004, .002)] + arc(.006, .012, .009, -pi / 2, pi / 2, 5) + [(.004, .023), (.004, .026)], 'plain', T3); sweep(HI, [(.002, .025), (.002, .125)], 'frieze', T3); sweep(HI, [(.002, .125), (.012, .127), (.014, .135)], 'plain', T3); sweep(HI, [(.014, .135), (.030, .180)], 'leaves', T3); sweep(HI, [(.030, .180), (.044, .184), (.052, .196), (.070, .206)] + arc(.072, .217, .011, -pi / 2, pi / 2) + [(.060, .229), (-.10, .230)], 'plain', T3); T4 = T3 + .229
# Crown: a front, two sides, and a rounded rim
def cresting(name, o, r, out, W, H, top, n, m, s=1): u = np.linspace(0, 1, n + 1); x = (u - .5) * W; y = top(x); v = np.linspace(0, 1, m + 1)[:, None] * y[None] / H; panel(name, o, r, out, np.tile(u, (m + 1, 1)), v, W, H, 1.0, 1.6); e = o + x[:, None] * r + y[:, None] * up; dx = np.gradient(y, x); nn = up[None] - dx[:, None] * r; rim = np.array([e + out * a - nn * b for a, b in ((.004, .0), (-.012, -.004), (-.030, -.002), (-.045, .01))]); mesh(rim, np.concatenate([nn + out * c for c in (.8, .25, -.25, -.8)]), np.array([spot('plain', u, np.full(n + 1, w)) for w in (.2, .4, .6, .8)]), net(4, n + 1)); mesh(np.array([o + x[:, None] * r - out * .045 + a * y[:, None] * up for a in (0, 1)]), -out, np.array([spot('plain', u, np.full(n + 1, w)) for w in (.2, .8)]), net(2, n + 1), .7)
F = .79 + .040; cresting('crown', np.array([0, T4 - .004, F]), rt, out, CW * .94, CH, lambda x: topy(x / .94), 120, 36)
for g in (-1, 1): cresting('side', np.array([g * .425, T4 - .004, F - .21]), np.array([0, 0, g * -1.]) if g > 0 else np.array([0, 0, 1.]), np.array([g, 0, 0.]), .42, .34, (lambda x: sidey(x / .42 * .44)) if g > 0 else (lambda x: sidey(-x / .42 * .44)), 40, 18) if g > 0 else None
p0 = len(P)
# The left side is the right one in a mirror
q = [(P[i], Nn[i], UV[i], K[i], I[i]) for i in range(p0 - 3, p0)]
for p, n, uv, k, t in q: base = t.min(); mesh(p * [-1, 1, 1], n * [-1, 1, 1], uv, t - base, k)
P, Nn, UV, K, I = [np.concatenate(x) for x in (P, Nn, UV, K, I)]; back = P[:, 2] < np.abs(P[:, 0]) - .06; keep = ~back[I].all(1); I = I[keep]; used, inv = np.unique(I, return_inverse=True); P, Nn, UV, K, I = P[used], Nn[used], UV[used], K[used], inv.reshape(-1) # nothing deep inside the walls
lo, hi = P.min(0), P.max(0); q = [struct.pack('<II6f', len(P), len(I), *lo, *(hi - lo)), ((P - lo) / (hi - lo) * 65535).round().astype('<u2').tobytes(), (UV * 65535).round().astype('<u2').tobytes(), np.pad((Nn * 127).round().astype('i1'), [(0, 0), (0, 1)]).tobytes(), np.pad((K / K.max() * 255).round().clip(0, 255).astype('u1'), [(0, 0), (0, 1)], constant_values=255).tobytes(), I.astype('<u4').tobytes()]
f = f'{root}/public/art/museum/stove'; open(f + '.bin', 'wb').write(b''.join(x + b'\0' * (-len(x) % 4) for x in q)); print(len(P), 'points', len(I) // 3, 'triangles, size', (hi - lo).round(2), os.path.getsize(f + '.bin') // 1024, 'KB')
for k, a, z in (('c', C, 88), ('n', Nm, 90), ('m', M, 80)): Image.fromarray((a.clip(0, 1) * 255).round().astype('uint8')).save(f'{f}-{k}.webp', quality=z, method=6); print(k, os.path.getsize(f'{f}-{k}.webp') // 1024, 'KB')
