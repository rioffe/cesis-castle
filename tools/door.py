"""Paints the old oak door in the west cellar: python3 tools/door.py   writes public/art/door-c.webp and door-n.webp
The boards come from the scanned planks (public/art/07, Poly Haven, CC0); the scratches, the damp and the rust are put on here.
550 dots to the metre. Left: the front of the door, its top left corner at 0, 0. Right, from 640: iron, with a keyhole at the bottom. src/door.ts knows this layout."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
art = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/art'); K, N, W = 550, 1024, 640
BOARDS = [0, .152, .318, .455, .622, .768, .93, 1.07]                       # src/door.ts has the same
rnd = np.random.default_rng(1577); load = lambda f: np.asarray(Image.open(f'{art}/{f}').convert('RGB').transpose(Image.ROTATE_90)).astype(np.float32) / 255
def noise(w, h, cell, seed):
    r = np.random.default_rng(seed); return np.asarray(Image.fromarray(r.random((max(2, round(h / cell[1])) + 1, max(2, round(w / cell[0])) + 1)).astype(np.float32)).resize((w, h), Image.BICUBIC))
c, hh = load('07c.webp'), load('07n.webp')[..., 2]
seams = [N - s for s in (986, 906, 826, 748, 669, 590, 512, 434, 355, 276, 197, 118, 40)]                                    # between the scanned planks, once turned upright
col, high = np.zeros((N, N, 3), np.float32), np.full((N, N), .5, np.float32)
for i, pick in enumerate([1, 9, 4, 7, 2, 10, 5]):
    x0, x1 = [round(b * K) for b in BOARDS[i:i + 2]]; a, b = seams[pick] + 6, seams[pick + 1] - 6; roll = int(rnd.integers(N))
    def cut(m): m = np.roll(m[:, a:b], roll, 0); return np.stack([np.asarray(Image.fromarray(m[..., k]).resize((x1 - x0, N), Image.BICUBIC)) for k in range(m.shape[2])], -1)
    p, h = cut(c), cut(hh[..., None])[..., 0]; g = p @ np.array([.3, .55, .15], np.float32); g = g / g.mean()
    # old oak: brown where it is sheltered, silver grey where it is bare
    bare = np.clip(noise(x1 - x0, N, (60, 300), 20 + i) * 1.5 - .3, 0, 1)[..., None]; tone = np.array([.36, .255, .165]) * (1 - bare) + np.array([.40, .345, .28]) * bare
    e = np.minimum(np.arange(x1 - x0), x1 - x0 - 1 - np.arange(x1 - x0)); round_ = np.clip(e / 5, 0, 1) ** .6
    col[:, x0:x1] = tone * (g ** 1.25)[..., None] * (1.1 + .3 * rnd.random()) * (.35 + .65 * round_)[None, :, None]; high[:, x0:x1] = .35 + .3 * h + .25 * round_[None]
# Cuts: each a line drawn into the wood, sharp at one side
S = 3; cuts, pale = Image.new('L', (W * S, N * S)), Image.new('L', (W * S, N * S)); dc, dp = ImageDraw.Draw(cuts), ImageDraw.Draw(pale)
def score(x, y, ang, long, wide, deep, light, bend=0.):
    n = 26; q = []
    for k in range(n + 1): t = k / n; a = ang + bend * t; q.append((x, y, wide * max(0, np.sin(np.pi * t ** .65)) ** .6 * (1 + .25 * rnd.random()))); x += np.cos(a) * long / n; y += np.sin(a) * long / n
    for (xa, ya, wa), (xb, yb, _) in zip(q, q[1:]):
        for d, v in ((dc, deep), (dp, light)): d.line([xa * S, ya * S, xb * S, yb * S], fill=int(v), width=max(1, round(wa * S)))
for _ in range(120): score(rnd.uniform(5, 585), rnd.uniform(90, 1000), rnd.choice([1.57, 1.57, .2, 2.9, .8]) + rnd.normal(0, .35), rnd.uniform(15, 130), rnd.uniform(.5, 1.3), rnd.uniform(40, 110), rnd.uniform(20, 90), rnd.normal(0, .2))
def paw(x, y, ang, long, gap, deep):                                          # four claws, drawn down together
    for k in range(4): score(x + k * gap + rnd.normal(0, 1.5), y + [10, 0, 2, 14][k] + rnd.normal(0, 4), ang + rnd.normal(0, .03), long * [.75, 1, .95, .7][k] * rnd.uniform(.9, 1.1), 4.2, deep, 245, .12)
for a in [(330, 520, 1.72, 230, 17, 235), (405, 590, 1.62, 190, 16, 215), (180, 640, 1.42, 200, 17, 205), (240, 760, 1.6, 150, 16, 190), (440, 760, 1.8, 140, 15, 180), (90, 800, 1.45, 110, 15, 150)]: paw(*a)
shrink = lambda im: np.asarray(im.resize((W, N), Image.LANCZOS)).astype(np.float32) / 255
cut_, pale_ = shrink(cuts), shrink(pale); col[:, :W] = col[:, :W] * (1 - .8 * pale_[..., None]) + np.array([.60, .47, .32]) * (.75 + .4 * noise(W, N, (2, 40), 5))[..., None] * (.8 * pale_)[..., None]
col[:, :W] *= (1 - .55 * np.clip(np.roll(cut_, 2, 1) - cut_ * .6, 0, 1))[..., None]; high[:, :W] -= .55 * cut_
# Long cracks with the grain
for x, y, l in [(38, 700, 300), (128, 60, 210), (215, 860, 150), (300, 250, 260), (382, 830, 180), (470, 330, 170), (550, 640, 340)]:
    for k in range(l): px = x + 5 * np.sin(k / 47 + x) + 2 * np.sin(k / 13); w = 1.3 * np.sin(np.pi * k / l); r = np.exp(-((np.arange(W) - px) / (w + .3)) ** 2) * min(1, w) if y + k < N else 0; j = min(N - 1, y + k); col[j, :W] *= (1 - .8 * r)[..., None] if np.ndim(r) else 1; high[j, :W] -= .16 * r
# Damp and moss from below, soot above, rust under the iron
Y = np.arange(N)[:, None] / N; damp = np.clip((Y - .8) * 4.5 + noise(W, N, (40, 60), 8) - .75, 0, 1)[..., None]; col[:, :W] = col[:, :W] * (1 - .55 * damp) + np.array([.045, .06, .025]) * .8 * damp
col[:, :W] *= (.82 + .3 * noise(W, N, (150, 180), 9))[..., None]
rust = np.zeros((N, W), np.float32)
for y in (.61, 1.45):                                                        # the straps: metres from the top
    j = round(y * K); fall = np.clip(1 - np.abs(np.arange(N) - j) / 26, 0, 1)[:, None]; rust = np.maximum(rust, .75 * fall * (np.arange(W) < 500)); drip = noise(W, 1 + 1, (9, 1), int(y * 100))[0]
    down = np.clip(1 - (np.arange(N) - j) / 170, 0, 1)[:, None] * (np.arange(N) >= j)[:, None] * np.clip(drip * 2.2 - 1, 0, 1)[None] * (np.arange(W) < 500); rust = np.maximum(rust, .7 * down)
rust = np.asarray(Image.fromarray((rust * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)))[..., None] / 255; col[:, :W] = col[:, :W] * (1 - .55 * rust) + np.array([.17, .075, .03]) * .55 * rust
# Iron: forged, dark, rusty in patches
w = N - W; a = .5 * noise(w, N, (9, 9), 31) + .3 * noise(w, N, (4, 4), 32) + .2 * noise(w, N, (28, 28), 33); r = np.clip(noise(w, N, (24, 34), 34) * 1.9 - 1 + .5 * noise(w, N, (3, 3), 35), 0, 1)[..., None]
col[:, W:] = (np.array([.13, .125, .12]) * (1 - r) + np.array([.20, .125, .085]) * r) * (.6 + .8 * a)[..., None]; high[:, W:] = .3 + .5 * a - .1 * r[..., 0]
im = Image.new('L', (w * S, N * S)); d = ImageDraw.Draw(im); x, y = 60 * S, 950 * S; d.ellipse([x - 5 * S, y - 12 * S, x + 5 * S, y - 2 * S], fill=255); d.polygon([(x - 2 * S, y - 5 * S), (x + 2 * S, y - 5 * S), (x + 4.5 * S, y + 12 * S), (x - 4.5 * S, y + 12 * S)], fill=255); hole = np.asarray(im.resize((w, N), Image.LANCZOS)).astype(np.float32) / 255
col[:, W:] *= (1 - .97 * hole)[..., None]; high[:, W:] -= .3 * hole
gy, gx = np.gradient(high); n = np.dstack([-gx * 5.5, -gy * 5.5, np.ones_like(high)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(f'{art}/door-c.webp', quality=86, method=6); Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).save(f'{art}/door-n.webp', quality=88, method=6)
