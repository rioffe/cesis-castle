#!/usr/bin/env python3
"""The trailer's soundtrack: the tune from SCRIPT.md arranged for kokle, strings and drums and played by FluidSynth, and the game's own
sounds (which it makes from noise and simple tones) made the same way here.   python3 trailer/sound.py  -> work/sound.wav, 96 s, -14 LUFS
python3 trailer/sound.py long  -> work/sound-long.wav, with the church and the museum"""
import os, re, struct, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.environ.get('TRAILER_WORK') or os.path.join(HERE, 'work'); AMBIENT = float(os.environ.get('AMBIENT') or 1); SR = 48000; BAR = 2.4; Q = .6; CUT = (sys.argv[1:] or [''])[0]
# The long cut: before these bars of the short one, so many more (as in film/shots.js). Everything here is written in the short one's time, and moved
EXTRA = [(5, 6), (25, 12)] if CUT == 'long' else []
def later(t, end=False): return t + BAR * sum(n for b, n in EXTRA if (t > (b - 1) * BAR + 1e-6 if end else t >= (b - 1) * BAR - 1e-6))
LONG = later(96.0); N = int(round(SR * LONG)); moved = True
def when(t, end=False): return later(t, end) if moved else t
FONTS = [os.environ.get('SOUNDFONT', ''), os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3'), os.path.join(HERE, '..', '..', 'kashtan', 'trailer', 'work', 'soundfont', 'MuseScore_General.sf3')]
bar = lambda n: (n - 1) * BAR

# ---------------------------------------------------------------- the score
CH = {'Dm': (2, 5, 9), 'C': (0, 4, 7), 'F': (5, 9, 0), 'G': (7, 11, 2), 'A': (9, 1, 4), 'Asus': (9, 2, 4), 'D': (2, 6, 9), 'Bm': (11, 2, 6), 'Bb': (10, 2, 5), 'Gm': (7, 10, 2)}
def parse(block='', bars=40):
    abc = open(os.path.join(HERE, 'SCRIPT.md'), encoding='utf-8').read().split('```abc' + block + '\n', 1)[1].split('```', 1)[0].split('K:Ddor\n')[-1]; nat = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11); out = []
    for i, raw in enumerate(b for b in '\n'.join(l for l in abc.splitlines() if not l.startswith('%')).split('|') if b.strip()):
        t, acc, notes, chord = 0, {}, [], None
        for tok in re.findall(r'"[^"]*"|[_^]?[A-Ga-gz],?\d*', raw):
            if tok[0] == '"': chord = CH[tok[1:-1]]; continue
            a, l, o, n = re.fullmatch(r'([_^]?)([A-Ga-gz])(,?)(\d*)', tok).groups(); d = int(n or 1)
            if l != 'z':
                if a: acc[l] = 1 if a == '^' else -1
                notes.append((bar(i + 1) + t * Q / 2, d * Q / 2, 60 + nat[l.upper()] + 12 * l.islower() - 12 * bool(o) + acc.get(l, 0)))
            t += d
        assert t == 8, f'bar {i + 1} has {t} eighths'; out.append((chord, notes))
    assert len(out) == bars, len(out); return out

# stem, channel, program, volume, pan
PARTS = {'kokle': ('kokle', 0, 15, 116, 58), 'nylon': ('kokle', 1, 24, 90, 72), 'harp': ('kokle', 2, 46, 96, 84), 'cello': ('low', 0, 42, 104, 74), 'bass': ('low', 1, 43, 108, 64), 'drone': ('low', 2, 48, 86, 54),
         'str': ('strings', 0, 48, 104, 46), 'trem': ('strings', 1, 44, 92, 80), 'pizz': ('strings', 2, 45, 112, 60), 'stac': ('strings', 3, 40, 100, 48), 'horn': ('brass', 0, 60, 110, 76), 'brass': ('brass', 1, 61, 92, 60), 'flute': ('winds', 0, 73, 104, 78), 'choir': ('winds', 1, 52, 100, 64), 'glock': ('winds', 2, 9, 84, 88), 'bell': ('winds', 3, 14, 100, 54), 'box': ('kokle', 3, 10, 112, 70),
         'timp': ('drums', 0, 47, 122, 64), 'taiko': ('drums', 1, 116, 120, 64), 'kit': ('drums', 9, 48, 112, 64)}
def arrange(B):
    E = []; add = lambda p, t, d, m, v: E.append((p, max(0, t), d, int(m), int(max(1, min(127, v))))); near = lambda pc, lo: lo + (pc - lo) % 12; C = lambda b: B[b - 1][0]; T = lambda b: B[b - 1][1]
    def tune(p, a, b, tr, v, leg=.96):
        for k in range(a, b + 1):
            for t, d, m in T(k): add(p, t, d * leg, m + tr, v)
    def kokle(a, b, v, low=True):
        for k in range(a, b + 1):
            for t, d, m in T(k): add('kokle', t, d + 1.4, m + 12, v); add('nylon', t + .012, d + .8, m, v - 26)
            if low and C(k):
                r = near(C(k)[0], 38)
                for i, m in enumerate((r, near(C(k)[2], r + 1), r + 12, near(C(k)[1], r + 12))): add('nylon', bar(k) + i * Q, 2.2, m, v - 24); add('harp', bar(k) + i * Q + .3, 1.6, near(C(k)[(i + 1) % 3], 62), v - 44)
    def pad(a, b, v, lo=55, p='str'):
        for k in range(a, b + 1):
            for pc in C(k): add(p, bar(k), BAR * 1.02, near(pc, lo), v)
    # I. August
    kokle(1, 8, 92); pad(3, 6, 40); pad(7, 8, 56); tune('flute', 5, 6, 12, 74)
    for k in range(3, 9): add('cello', bar(k), BAR, near(C(k)[0], 38), 62 + 3 * k)
    for i in range(4): add('taiko', bar(7) + i * Q, .4, 48, 52 + 6 * i); add('pizz', bar(7) + i * Q, .3, near(C(7)[i % 3], 50), 88)
    for i in range(8): add('timp', bar(8) + i * Q / 2, .3, 45, 50 + 8 * i)
    for i, m in enumerate((62, 66, 69, 74, 78, 81, 86)): add('glock', bar(8) + .05 + i * .07, 1, m + 12, 88); add('kokle', bar(8) + .05 + i * .07, 1.5, m, 84)
    # II. Knights' eyes
    kokle(9, 12, 100); tune('horn', 9, 11, 0, 116); tune('str', 9, 11, 12, 104); tune('brass', 10, 11, 0, 92); pad(9, 11, 84); pad(9, 11, 84, 48, 'choir')
    for k in (9, 10, 11):
        add('bass', bar(k), BAR, near(C(k)[0], 33), 104); add('kit', bar(k), 2, 49, 96 if k == 9 else 60); add('timp', bar(k), 1.2, near(C(k)[0], 38), 118); add('timp', bar(k) + 3 * Q, .5, near(C(k)[2], 38), 92)
        for x, v in ((0, 118), (1.5, 82), (2, 104), (3, 92), (3.5, 74)): add('taiko', bar(k) + x * Q, .4, 45, v)
    pad(12, 12, 64, 67); add('choir', bar(12), 1.7, 69, 80); add('cello', bar(12) + 1.6, 1.4, 38, 92); add('trem', bar(12) + 1.7, .9, 58, 70)
    # III. The next evening
    for k in range(13, 21): add('drone', bar(k), BAR * 1.03, 38, 74); add('drone', bar(k), BAR * 1.03, 45, 58); add('cello', bar(k), BAR, near((C(k))[0], 36), 72)
    tune('kokle', 14, 17, 0, 88); tune('nylon', 14, 17, 0, 60); tune('flute', 15, 16, 0, 72); pad(14, 14, 52, 57, 'trem')
    for i, m in enumerate((74, 75)): add('trem', bar(13) + 1.2 + i * .02, 2.6, m, 62)
    for k in (16, 17):
        for i in range(8): add('pizz', bar(k) + i * Q / 2, .2, near(C(k)[(0, 2, 1, 2)[i % 4]], 50), 74 + 3 * (k - 16) + (12 if i % 4 == 0 else 0))
    for m in (61, 62, 68): add('trem', bar(18), 2.3, m, 88)
    add('timp', bar(18), 1.4, 33, 112); add('brass', bar(18), .5, 37, 104); add('brass', bar(18), .5, 44, 98)
    tune('stac', 19, 20, 0, 108, .8); tune('horn', 19, 20, -12, 88); pad(19, 20, 74, 57, 'trem')
    for k in (19, 20):
        for i in range(8): add('taiko', bar(k) + i * Q / 2, .3, 41 if i % 4 == 0 else 48, 108 if i % 4 == 0 else 72 + 4 * i); add('bass', bar(k) + i * Q / 2, .2, near(C(k)[0], 33), 96)
    # IV. Four days
    for k in range(21, 27):
        v = 84 + 6 * (k - 21); tune('stac', k, k, 0, v + 6, .6); tune('pizz', k, k, 0, v, .5); pad(k, k, 60 + 6 * (k - 21)); add('kit', bar(k), 1.2, 55 if k % 2 else 57, 70); add('timp', bar(k), .8, near(C(k)[0], 36), v + 12); add('horn', bar(k), BAR * .95, near(C(k)[0], 48), v - 4); add('horn', bar(k), BAR * .95, near(C(k)[2], 53), v - 10)
        for i in range(8): add('bass', bar(k) + i * Q / 2, .22, near(C(k)[0], 33), 100 if i % 2 == 0 else 80); add('taiko', bar(k) + i * Q / 2, .3, 43 if i in (0, 3, 6) else 50, v + 14 if i in (0, 3, 6) else v - 20)
        if k >= 24: tune('str', k, k, 12, v)
        if k == 26: [add('taiko', bar(k) + 2 * Q + i * Q / 4, .2, 48, 76 + 5 * i) for i in range(8)]
    # V. The last night: almost nothing, a heart, and then nothing
    add('taiko', bar(27), 1.5, 38, 108); add('timp', bar(27), 2, 38, 90)
    for k in range(27, 31): add('drone', bar(k), BAR * 1.03, 38, 60); add('drone', bar(k), BAR * 1.03, 45, 44); add('cello', bar(k), BAR, near(C(k)[0], 36), 58)
    tune('kokle', 27, 29, 0, 80); add('choir', bar(28), 5.2, 62, 48); add('choir', bar(28), 5.2, 69, 42)
    for k in (29, 30):
        for x in (0, .32, 1.2, 1.52): add('taiko', bar(k) + x, .3, 36, 74 if x in (0, 1.2) else 54)
    for i, m in enumerate((62, 63)): add('trem', bar(32) + .7 + .5 * i, 5.9, m, 54 + 8 * i)
    for i in range(9): add('taiko', bar(32) + 1.1 + i * .62, .4, 34, 56 + 6 * i)
    add('bass', bar(33), 2.3, 26, 80); add('drone', bar(33), 2.4, 37, 60)
    for m in (26, 38, 44, 45, 50, 51): add('brass', bar(34), 1.6, m, 120); add('trem', bar(34), 2.1, m + 24, 118)
    add('timp', bar(34), 2, 38, 127); add('taiko', bar(34), 2, 36, 127); add('kit', bar(34), 2, 57, 112)
    # VI. The name
    kokle(35, 40, 100); tune('horn', 35, 37, 0, 112); tune('str', 35, 38, 12, 100); tune('brass', 36, 37, 0, 84); pad(35, 37, 86); pad(35, 37, 90, 48, 'choir'); pad(38, 39, 56); pad(38, 39, 54, 57, 'choir'); tune('flute', 38, 39, 12, 78)
    for k in range(35, 40): add('bass', bar(k), BAR, near(C(k)[0], 33), 100 if k < 38 else 70); add('cello', bar(k), BAR, near(C(k)[0], 38), 88 if k < 38 else 66)
    for k in (35, 36, 37):
        add('kit', bar(k), 2, 49, 104 if k == 35 else 56); add('timp', bar(k), 1.4, near(C(k)[0], 38), 120)
        for x, v in ((0, 116), (1.5, 80), (2, 100), (3, 90)): add('taiko', bar(k) + x * Q, .4, 45, v)
    for m in (38, 50, 57, 62, 66, 69): add('str', bar(40), 2.3, m, 54); add('kokle', bar(40) + (m - 38) * .012, 2.4, m + 12, 72)
    return E
def more(X):
    """The music of the long cut's own bars, in the long cut's time."""
    E = []; add = lambda p, t, d, m, v: E.append((p, max(0, t), d, int(m), int(max(1, min(127, v))))); near = lambda pc, lo: lo + (pc - lo) % 12
    def tune(p, k, t0, tr, v, leg=.96):
        for t, d, m in X[k][1]: add(p, t - bar(k + 1) + t0, d * leg, m + tr, v)
    for k in range(6): # the church
        c, t0 = X[k][0], later(bar(5)) - 6 * BAR + k * BAR; v = 70 + 6 * k
        tune('kokle', k, t0, 12, 88); tune('str', k, t0, 0 if k < 2 else 12, v + 6); add('bass', t0, BAR, near(c[0], 33), v); add('cello', t0, BAR, near(c[0], 38), v)
        for pc in c: add('str', t0, BAR * 1.02, near(pc, 55), v - 14); add('choir', t0, BAR * 1.02, near(pc, 55), v - 20 if k > 1 else 34)
        for i in range(4): add('harp', t0 + i * Q + .3, 1.6, near(c[i % 3], 62), 56)
        if k > 1: tune('horn', k, t0, 0, v + 8); add('timp', t0, 1.2, near(c[0], 38), v + 10); add('taiko', t0 + 3 * Q, .4, 45, v - 6)
        for i in ((0, 2) if k in (0, 2, 4) else (0,)): add('bell', t0 + i * Q, 4, near(c[0], 58) if i == 0 else near(c[2], 58), 104 - 14 * (i > 0))
        if k == 2: add('kit', t0, 2, 49, 88)
    for k in range(12): # the museum
        c, t0 = X[6 + k][0], later(bar(25)) - 12 * BAR + k * BAR; dark = k >= 8
        tune('box', 6 + k, t0, 12, 100 - 14 * (k > 9), .98); tune('glock', 6 + k, t0, 0, 40)
        for i in range(4): add('pizz', t0 + i * Q, .3, near(c[(0, 1, 2, 1)[i]], 50), 62 if i else 78); add('nylon', t0 + i * Q + .3, .8, near(c[(1, 2, 0, 2)[i]], 57), 50)
        add('cello', t0, BAR, near(c[0], 38), 60 + 3 * k); [add('trem' if dark else 'str', t0, BAR * 1.02, near(pc, 55), 36 + 5 * dark + 4 * max(0, k - 8)) for pc in c]
        if k in (4, 5): tune('horn', 6 + k, t0, -12, 84); add('taiko', t0, .5, 41, 92); add('taiko', t0 + 3 * Q, .4, 48, 70); add('timp', t0, 1.2, near(c[0], 38), 84)
        if 2 <= k < 8: tune('flute', 6 + k, t0, 0 if k < 6 else 12, 58)
        if k >= 10: add('drone', t0, BAR * 1.03, 38 if k == 10 else 33, 70); [add('taiko', t0 + x, .3, 36, (70 if x in (0, 1.2) else 52) + 14 * (k - 10)) for x in (0, .32, 1.2, 1.52)]
    return E
def midi(E, stem, path):
    ev = []; tick = lambda t: int(round(t * 960))
    for p, (s, c, prog, vol, pan) in PARTS.items():
        if s == stem: ev += [(0, 0, bytes([0xC0 | c, prog])), (0, 0, bytes([0xB0 | c, 7, vol])), (0, 0, bytes([0xB0 | c, 10, pan]))]
    for p, t, d, m, v in E:
        if PARTS[p][0] == stem: c = PARTS[p][1]; ev += [(tick(t), 2, bytes([0x90 | c, m, v])), (tick(t + d), 1, bytes([0x80 | c, m, 0]))]
    var = lambda n: bytes([*([0x80 | n >> 21 & 127] if n >> 21 else []), *([0x80 | n >> 14 & 127] if n >> 14 else []), *([0x80 | n >> 7 & 127] if n >> 7 else []), n & 127]); data, last = b'\x00\xff\x51\x03' + (1000000).to_bytes(3, 'big'), 0
    for t, _, b in sorted(ev, key=lambda e: (e[0], e[1])): data += var(t - last) + b; last = t
    data += b'\x00\xff\x2f\x00'; open(path, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 960) + b'MTrk' + struct.pack('>I', len(data)) + data)
def read(p, *a): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout, '<f4').reshape(-1, 2).astype(float)
def fit(x): return np.vstack([x[:N], np.zeros((max(0, N - len(x)), 2))])
def write(p, x):
    with wave.open(p, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())

# ---------------------------------------------------------------- the sounds
rng = np.random.default_rng(1984); fx = np.zeros((N, 2)); hall = np.zeros((N, 2)) # hall: what echoes in the tower and the cave
def band(x, lo, hi, soft=.4):
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9; return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / f) ** (2 / soft)) / (1 + (f / hi) ** (2 / soft)), len(x))
def unit(x): return x / (np.sqrt((x ** 2).mean()) + 1e-12)
def put(x, at, db, pan=0., echo=0.):
    i = int(when(at) * SR); x = x[:max(0, N - i)] * 10 ** (db / 20); th = (np.asarray(pan) + 1) * np.pi / 4; s = np.stack([x * np.cos(th), x * np.sin(th)], 1); fx[i:i + len(x)] += s; hall[i:i + len(x)] += s * echo
def hiss(at, lo, hi, d, db, pan=0., echo=0., curve=5.): n = int(d * SR); t = np.arange(n) / n; put(unit(band(rng.standard_normal(n), lo, hi)) * np.exp(-t * curve) * np.minimum(1, t * n / 90), at, db, pan, echo)
def tone(at, f0, f1, d, db, pan=0., echo=0., saw=False, cut=6000, k=4.): n = int(d * SR); t = np.arange(n) / n; ph = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** t) / SR; x = sum(np.sin(j * ph) / j for j in range(1, 14)) if saw else np.sin(ph) + .25 * np.sin(2 * ph); put(unit(band(x, 25, cut)) * np.exp(-t * k) * np.minimum(1, t * n / 200) * np.minimum(1, (1 - t) * 20), at, db, pan, echo)
def bed(a, b, lo, hi, db, ins=.6, out=.6, slow=.25): 
    long = when(b, True) - when(a); b = a + long; n = int(long * SR); t = np.arange(n) / SR; g = np.clip(t / ins, 0, 1) * np.clip((b - a - t) / out, 0, 1)
    for pan in (-.8, .8): put(unit(band(rng.standard_normal(n), lo, hi)) * g * (1 - slow + slow * np.sin(t * .8 + pan * 2)), a, db, pan)
def steps(a, b, every, db, stone=False, echo=0., pan=0.):
    t = a; k = 0
    while t < b: hiss(t, *((500, 1700, .09) if stone else (1500, 5200, .13)), db + rng.uniform(-2, 1), pan + (.15 if k % 2 else -.15), echo); (stone and tone(t, 120, 70, .08, db - 3, pan, echo)); t += every * rng.uniform(.94, 1.06); k += 1
def bird(at, db, pan): [tone(at + i * .24, 1550 + rng.uniform(0, 200), 950, .12, db, pan, 0, True, 3200, 3) for i in range(rng.integers(1, 4))]
def growl(at, d, db, echo=.3): n = int(d * SR); t = np.arange(n) / SR; f = 58 + 6 * np.sin(t * 5) + 4 * np.sin(t * 13); s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + unit(band(rng.standard_normal(n), 60, 500)) * .5; put(unit(band(s, 45, 480)) * (.55 + .45 * np.sin(2 * np.pi * 21 * t + 2 * np.sin(t * 7))) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .6, at, db, 0, echo)
def breath(at, db): n = int(.9 * SR); t = np.arange(n) / n; put(unit(band(rng.standard_normal(n), 300, 1100)) * np.sin(np.pi * t) ** 2, at, db, .1, .6); put(unit(band(rng.standard_normal(n), 200, 700)) * np.sin(np.pi * t) ** 2, at + 1.0, db - 2, .1, .6)
def clack(at, db): tone(at, 640, 310, .1, db, .2, .05); hiss(at, 1000, 3000, .06, db, .2, .05)
def rain():
    if CUT: bed(55.2, 57.6, 1800, 9000, -31, .1, .05, .05); bed(57.6, 60, 1800, 9000, -31, .1, .1, .05)
    else: bed(55.2, 60, 1800, 9000, -31, .1, .1, .05)
def extra():
    """The sounds of the long cut's own bars, in its own time."""
    c, m = later(bar(5)) - 6 * BAR, later(bar(25)) - 12 * BAR
    for i, k in enumerate((0, 2, 4)): tone(c + k * BAR + .02, 233 if i % 2 else 175, 174, 4.5, -31, .2, .7, k=3); tone(c + k * BAR + .02, 419, 417, 3, -37, .2, .7, k=4) # the bells, far off
    [bird(c + t, -37, p) for t, p in ((1.1, .5), (5.6, -.5), (9.3, .4), (12.2, -.2))]; bed(c + 5, c + 14.4, 200, 900, -39, 2, .8) # wind up there
    bed(m, m + 28.8, 200, 1300, -41, .3, .3, .1); hiss(m + .02, 90, 700, .5, -25, -.1, .8, 6); tone(m + .02, 120, 70, .2, -24, -.1, .8) # rain outside; the oak door
    for i in range(int(4.8 / Q) * 1): hiss(m + i * Q, 1800, 5200, .035, -27 - 2 * (i % 2), .35, .5, 7); tone(m + i * Q, 1150 - 260 * (i % 2), 900, .04, -33, .35, .5) # the clock
    steps(m + .5, m + 4.6, .62, -32, True, .5); steps(m + 5, m + 9.4, .66, -36, True, .4); steps(m + 21.7, m + 23.8, .6, -34, True, .5)
    growl(m + 26.6, 2.1, -29, .9)
def sounds():
    global moved
    bed(0, 16.9, 250, 1500, -40, 1.5, .8); [bird(t, -39 + rng.uniform(-3, 3), rng.uniform(-.8, .8)) for t in (.9, 2.6, 4.4, 7.7, 10.6, 12.6, 13.4)]
    steps(4.85, 9.6, .3, -31, pan=.1); steps(4.95, 9.6, .29, -34, pan=-.4); steps(9.7, 14.3, .52, -36, True, .25)
    for k in range(4): clack(14.4 + 1.2 * k + .78, -20); hiss(14.4 + 1.2 * k + .58, 500, 2500, .22, -30, 0, 0, 1.5)
    hiss(16.8, 1500, 9000, 1.3, -31, 0, .3, 3); bed(19.2, 26.4, 300, 1800, -42)
    hiss(27.9, 600, 5000, .7, -32, 0, .3, 3); bed(28.8, 33.6, 200, 1000, -39); tone(30.0, 230, 420, .8, -37, -.4, .9, False, 900, 1); tone(30.75, 420, 255, 2.2, -36, -.4, .9, False, 900, 1.6)
    bed(33.6, 36, 200, 1200, -42, .1, .1); [tone(33.7 + i * .45 + j * .055, 4300, 4300, .04, -44, .5) for i in range(5) for j in range(4)]; hiss(35.75, 1800, 8000, .5, -23, .3, .2, 3)
    steps(36.05, 40.7, .46, -25, True, .8); growl(40.9, 2.2, -21, .7); steps(43.2, 48, .3, -23, pan=.1); steps(43.3, 48, .31, -26, True, .1, -.2)
    bed(48, 50.4, 250, 1500, -40, .1, .1); steps(50.45, 52.7, .5, -26, True, .9); hiss(53.6, 1800, 6000, .2, -27, 0, .3); hiss(53.8, 2600, 8000, .2, -28, 0, .3); rain(); bed(57.6, 60, 60, 500, -36, .05, .1); steps(57.8, 59.9, .6, -25, True, .35, .2); steps(60.1, 62.3, .55, -28)
    bed(62.4, 67.2, 200, 900, -40, .5, .2); [tone(62.8 + i * .9 + j * .06, 4300, 4300, .04, -43, -.5) for i in range(5) for j in range(4)]
    steps(67.3, 71.5, .5, -25, True, .9); [tone(t, 1300 + 900 * rng.random(), 700, .1, -30, rng.uniform(-.8, .8), 1, k=6) for t in (67.9, 69.3, 70.6, 72.6, 74.6)]; hiss(71.52, 500, 3500, .5, -22, .2, .9, 5)
    bed(71.6, 81.4, 40, 160, -34, 1, .2); breath(72.9, -27); breath(75.4, -23); breath(77.6, -21); growl(77.9, 1.5, -26, .8); growl(79.2, 2.1, -13, .6); tone(79.2, 210, 88, .22, -9, 0, .8, True, 1000, 3); hiss(79.2, 200, 900, .2, -12, 0, .8)
    bed(81.6, 95.6, 250, 1500, -39, 1, 1); [bird(t, -38, p) for t, p in ((83.3, .5), (86.2, -.6), (89.4, .3), (91.9, -.3), (93.6, .7))]; [tone(90.2 + i * 2.1, f, f * .998, 3.2, d, .4, .5) for i in range(2) for f, d in ((196, -36), (392, -42), (588, -47))]
    if CUT: moved = False; extra(); moved = True
    n = int(2.6 * SR); h = rng.standard_normal((n, 2)) * ((1 - np.arange(n) / n) ** 3.2)[:, None]; h = np.stack([band(h[:, c], 150, 4200) for c in (0, 1)], 1); h /= np.sqrt((h ** 2).sum(0)); M = N + n
    return fx + np.fft.irfft(np.fft.rfft(hall, M, axis=0) * np.fft.rfft(h, M, axis=0), M, axis=0)[:N] * .5

LEVEL = {'kokle': -21, 'low': -25, 'strings': -24, 'brass': -23.5, 'winds': -26, 'drums': -22}
def main():
    font = next((f for f in FONTS if f and os.path.exists(f)), None) or sys.exit('No SoundFont: put MuseScore_General.sf3 in trailer/work/soundfont/ or name one in SOUNDFONT'); os.makedirs(os.path.join(WORK, 'stems'), exist_ok=True); E = arrange(parse()); E = [(p, later(t), d, m, v) for p, t, d, m, v in E] + (more(parse(' long', 18)) if CUT else []); tag = (f'-{CUT}' if CUT else '') + ('' if AMBIENT == 1 else f'-ambient{AMBIENT:g}')
    def play(s): m, w = (os.path.join(WORK, 'stems', f'{s}{tag}.{x}') for x in ('mid', 'wav')); midi(E, s, m); subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.6', '-r', str(SR), '-R', '1', '-C', '0', '-o', 'synth.reverb.room-size=0.75', '-o', 'synth.reverb.level=0.5', '-F', w, font, m], check=True, capture_output=True); return fit(read(w))
    with ThreadPoolExecutor(6) as ex: S = dict(zip(LEVEL, ex.map(play, LEVEL)))
    music = np.zeros((N, 2))
    for s, x in S.items(): w = SR // 2; e = np.sqrt((x[:N // w * w].reshape(-1, w, 2) ** 2).mean((1, 2))); on = e[e > e.max() * .15]; music += x * 10 ** (LEVEL[s] / 20) / np.sqrt((on ** 2).mean())
    t = np.arange(N) / SR; at = lambda *q: [later(z) for z in q]; music *= np.interp(t, at(0, bar(27) - .02, bar(27), 71.45, 71.75, 73, 81.35, 81.55, 81.6, 95, 96), [1, 1, 1, 1, .08, 1, 1, 0, 1, 1, 0])[:, None]; f = sounds(); f *= np.interp(t, at(0, 81.35, 81.55, 81.6, 95, 96), [1, 1, .1, 1, 1, 0])[:, None]
    x = music + f * AMBIENT; raw, out = os.path.join(WORK, f'mix{tag}.wav'), os.path.join(WORK, f'sound{tag}.wav'); pk = np.abs(x).max(); write(raw, x / pk * .97); write(os.path.join(WORK, f'music{tag}.wav'), music / pk * .97)
    loud = lambda p: float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1]); g = -14 - loud(raw)
    for _ in range(3): subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af', f'volume={g:.2f}dB,aresample=192000,alimiter=limit=0.84:attack=3:release=80:level=0,aresample={SR}', '-c:a', 'pcm_s24le', out], check=True); g += -14 - loud(out)
    y = read(out); m = lambda a, b, z: 20 * np.log10(np.sqrt((z[int(later(a) * SR):int(later(b, True) * SR)] ** 2).mean()) + 1e-9); print(f'{len(E)} notes, {len(y) / SR:.2f} s, {loud(out):.1f} LUFS, peak {20 * np.log10(np.abs(y).max()):.1f} dB'); print('  level by part:', '  '.join(f'{n} {m(a, b, y):.0f}' for n, a, b in (('August', 0, 16.8), ('eyes', 19.2, 26.4), ('evening', 28.8, 43), ('days', 48, 62.4), ('night', 62.4, 71.4), ('dark', 72, 79), ('dog', 79.2, 81), ('name', 81.6, 88.8), ('end', 88.8, 95))))
def splice(src, out, *parts):
    """Bars of a finished soundtrack one after another (from:length, in seconds), for a film of some of its shots."""
    y = read(src); w = int(.012 * SR); up = np.sin(np.linspace(0, np.pi / 2, w))[:, None]; end = 0.; P = [tuple(map(float, p.split(':'))) for p in parts]; x = np.zeros((int(round(sum(d for _, d in P) * SR)) + w, 2)); last = None
    for a, d in P: # where two parts did not follow each other, one goes softly into the next
        i, j, n = int(round(a * SR)), int(round(end * SR)), int(round((end + d) * SR)) - int(round(end * SR)); s = y[i:i + n + w].copy(); s = np.vstack([s, np.zeros((n + w - len(s), 2))]); s[-w:] *= up[::-1]
        if last is None: s[:w] *= up if i else 1
        else: s[:w] *= up
        if last is not None and abs(last - a) < 1e-4: s[:w] = y[i:i + w] - x[j:j + w]  # it does follow: as it was
        x[j:j + n + w] += s; end += d; last = a + d
    x = x[:-w]; k = min(len(x), int(.35 * SR)); x[-k:] *= np.linspace(1, 0, k)[:, None]; write(out, x)
if CUT == 'splice': splice(*sys.argv[2:])
else: main()
