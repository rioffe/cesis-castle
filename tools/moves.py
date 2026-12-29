"""Turns recordings of a real person walking and running into src/moves.ts, a small table the game can follow.
    python3 tools/moves.py <folder with Neutral_FW.bvh and Rushed_FR.bvh>
The recordings are from the 100STYLE dataset by Ian Mason, Sebastian Starke and Taku Komura, CC BY 4.0: https://doi.org/10.5281/zenodo.8127870
Every steady step is cut out and turned to face the same way, and the steps are averaged, left with right. What is kept is how the
hips, chest and hands move and how the feet tip and lift; where the feet go is up to the game (src/gait.ts). Needs numpy."""
import sys, numpy as np
K = 24; FPS = 60; LEG = .4374 + .4321; ARM = .3115 + .2554

def load(path):
    lines = open(path).read().split('\n'); names, par, off, chans, i, cur = [], [], [], [], 0, -1
    while not lines[i].startswith('MOTION'):
        t = lines[i].split()
        if t and t[0] in ('ROOT', 'JOINT', 'End'): names.append(t[1] if t[0] != 'End' else names[cur] + 'End'); par.append(cur); cur = len(names) - 1; off.append(None)
        elif t and t[0] == 'OFFSET': off[cur] = [float(x) for x in t[1:]]
        elif t and t[0] == 'CHANNELS': chans.append((cur, t[2:]))
        elif t and t[0] == '}': cur = par[cur]
        i += 1
    d = np.array([[float(x) for x in l.split()] for l in lines[i + 3:] if l.strip()]); T, n, k = len(d), len(names), 0
    def about(axis, a):
        c, s, o, z = np.cos(a), np.sin(a), np.ones(T), np.zeros(T); m = {'X': [[o, z, z], [z, c, -s], [z, s, c]], 'Y': [[c, z, s], [z, o, z], [-s, z, c]], 'Z': [[c, -s, z], [s, c, z], [z, z, o]]}[axis]
        return np.stack([np.stack(q, -1) for q in m], -2)
    W = np.tile(np.eye(3), (T, n, 1, 1)); P = np.zeros((T, n, 3)); off = np.array(off) / 100
    for j, cs in chans:
        for x in cs:
            if x.endswith('position'): P[:, j, 'XYZ'.index(x[0])] = d[:, k] / 100
            else: W[:, j] = W[:, j] @ about(x[0], np.radians(d[:, k]))
            k += 1
    for j in range(1, n): W[:, j] = W[:, par[j]] @ W[:, j]; P[:, j] = P[:, par[j]] + np.einsum('tij,j->ti', W[:, par[j]], off[j])
    return {x: i for i, x in enumerate(names)}, P, W

def smooth(a, n): return np.convolve(np.pad(a, n // 2, 'edge'), np.ones(n) / n, 'valid')
def cycle(path, cut, speeds, bend):
    ix, P, W = load(path); P, W = P[cut], W[cut]; T = len(P)
    way = np.stack([smooth(P[:, 0, k], 41) for k in (0, 2)], 1); v = np.gradient(way, 1 / FPS, axis=0); speed = np.linalg.norm(v, axis=1); yaw = np.unwrap(np.arctan2(v[:, 0], v[:, 1])); c, s, z = np.cos(yaw), np.sin(yaw), np.zeros(T)
    H = np.stack([np.stack([c, z, -s], -1), np.stack([z, z + 1, z], -1), np.stack([s, z, c], -1)], -2)
    X = np.einsum('tij,tkj->tki', H, P - np.stack([way[:, 0], z, way[:, 1]], 1)[:, None]); G = np.einsum('tij,tkjl->tkil', H, W); half = []
    flip = np.array([-1, 1, 1.]); F = np.outer(flip, flip); swap = [ix[n.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')] for n in ix]
    for side, (x, g) in {'Left': (X, G), 'Right': (X[:, swap] * flip, G[:, swap] * F)}.items():  # the mirror image makes every right step a left one
        reach = x[:, ix['LeftAnkle'], 2] - x[:, 0, 2]; tops = [i for i in range(12, T - 12) if reach[i] == reach[i - 12:i + 13].max() and reach[i] > .12]
        for i, j in zip(tops, tops[1:]):
            if .45 < (j - i) / FPS < 1.5 and np.ptp(yaw[i:j]) < bend and speeds[0] < speed[i:j].mean() < speeds[1] and np.ptp(speed[i:j]) < .6 * speeds[1]:
                t = np.linspace(i, j, K, endpoint=False); q = t.astype(int); w = (t - q)[:, None, None]; half.append((x[q] * (1 - w) + x[q + 1] * w, g[np.round(t).astype(int)], speed[i:j].mean(), (j - i) / FPS))
    x = np.mean([h[0] for h in half], 0); u, _, vt = np.linalg.svd(np.mean([h[1] for h in half], 0)); g = u @ vt
    # The foot is down from when it stops going forward over the ground.
    v0, T0 = np.mean([h[2] for h in half]), np.mean([h[3] for h in half]); print(path.split('/')[-1], len(half), 'steps averaged,', round(v0, 2), 'm/s,', round(120 / T0), 'steps a minute')
    return ix, x, g, v0

def turns(M): return np.arcsin(np.clip(-M[:, 1, 2], -1, 1)), np.arctan2(M[:, 0, 2], M[:, 2, 2]), np.arctan2(M[:, 1, 0], M[:, 1, 1])  # pitch, yaw, roll
def table(ix, x, g):
    r = {}; hip, chest, foot = g[:, 0], g[:, ix['Chest4']], g[:, ix['LeftAnkle']]; a, b, c = turns(hip); r['fold'], r['hipTurn'], r['hipRoll'] = a, b, c; a, b, c = turns(chest); r['pitch'], r['twist'], r['lean'] = a, b, c
    r['sway'] = (x[:, 0, 0] - x[:, 0, 0].mean()) / LEG; r['bob'] = (x[:, 0, 1] - x[:, 0, 1].mean()) / LEG
    sh = x[:, ix['LeftShoulder']]
    for k, n in (('hand', 'LeftWrist'), ('elbow', 'LeftElbow')):
        d = np.einsum('tji,tj->ti', chest, x[:, ix[n]] - sh) / ARM
        for i in range(3): r[k + 'XYZ'[i]] = d[:, i]
    toe = x[:, ix['LeftToe']] - x[:, ix['LeftAnkle']]; tip = np.arctan2(-toe[:, 1], np.hypot(toe[:, 0], toe[:, 2])); flat = np.arctan2(.097, .1915); r['tip'] = tip - flat
    heel = x[:, ix['LeftAnkle']] + np.einsum('tij,j->ti', foot, np.array([0, -.097, -.05])); ball = x[:, ix['LeftToe']][:, 1]; low = np.minimum(heel[:, 1], ball); r['lift'] = (low - np.sort(low)[:K // 4].mean()).clip(0) / LEG
    return r
def symmetric(r):  # what belongs to the whole body: the second half of a stride is the mirror of the first
    for k in ('hipTurn', 'hipRoll', 'twist', 'lean', 'sway'): r[k] = (r[k] - np.roll(r[k], K // 2)) / 2
    for k in ('fold', 'pitch', 'bob'): r[k] = (r[k] + np.roll(r[k], K // 2)) / 2
    return r
def soft(a, n=6): f = np.fft.rfft(a); f[n:] = 0; return np.fft.irfft(f, K)

if __name__ == '__main__':
    out = {}; d = sys.argv[1].rstrip('/')
    for name, args in {'walk': (d + '/Neutral_FW.bvh', slice(327, 7445), (.75, 1.1), .8), 'run': (d + '/Rushed_FR.bvh', slice(200, -200), (2.2, 3.4), .8)}.items():
        ix, x, g, v = cycle(*args); r = symmetric(table(ix, x, g)); r = {k: soft(a) for k, a in r.items()}; r['lift'] = r['lift'].clip(0); out[name] = (v / np.sqrt(9.81 * LEG), r)
        for k, a in r.items(): print('  %-8s mean %6.2f  from %6.2f to %6.2f' % (k, a.mean(), a.min(), a.max()))
    with open('src/moves.ts', 'w') as f:
        f.write('// Made by tools/moves.py from recordings of a real person: the 100STYLE dataset by Ian Mason, Sebastian Starke and Taku Komura (CC BY 4.0, https://doi.org/10.5281/zenodo.8127870), averaged and fitted.\n')
        f.write('/** One stride in %d moments, beginning as the left foot lands. Angles in radians, lengths in legs (sway, bob, lift) and arms (hand, elbow: from the shoulder, as the chest sees it). pace: speed by the root of g times the leg. */\n' % K)
        f.write('export interface Stride { pace: number; ' + ' '.join(k + ': number[];' for k in r) + ' }\n')
        for n, (pace, r) in out.items(): f.write('export const %s: Stride = { pace: %.3f, ' % (n.upper(), pace) + ', '.join(k + ': [' + ', '.join(('%.3f' % q).rstrip('0').rstrip('.').replace('-0.', '-0.') or '0' for q in a) + ']' for k, a in r.items()) + ' };\n')
