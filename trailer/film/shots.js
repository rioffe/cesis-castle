// The shots. Times are the film's, in seconds: 100 beats a minute, so a bar is 2.4 s. See ../SCRIPT.md.
import { ground } from '/src/terrain.ts';
import { P, PASSAGE, WEST_IN, TOWERS, westLocal } from '/src/layout.ts';
import { southFrame, museumFrame, SOUTH_STAIR } from '/src/interiors.ts';
import { SOUTH_IN } from '/src/layout.ts';
import { MAIN } from '/src/westTower.ts';
import { MUSEUM } from '/src/layout.ts';
import { Frame } from '/src/solid.ts';

const BAR = 2.4, bar = n => (n - 1) * BAR, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, ramp = (t, a, b) => ease((t - a) / (b - a)), mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const up = ([x, z], h = 0) => [x, ground(x, z) + h, z], noise = (t, k) => Math.sin(t * 1.3 + k) * 0.5 + Math.sin(t * 2.9 + k * 2.1) * 0.3 + Math.sin(t * 5.3 + k * 3.7) * 0.2;
/** Along a line of points, evenly. */
const along = (pts, d) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(...a.map((v, k) => b[k] - v)); if (d <= L || i === pts.length - 1) return mix(a, b, Math.min(1, d / L)); d -= L; } };
const C = () => window.cesis, D = C().SPOT;

// ---------------------------------------------------------------- what a shot may use
/** Camera from a to b, looking from p to q, with a little hand-shake if asked. */
const cam = (o, a, p, fov = 50, shake = 0) => { o.at = a; o.to = p; o.fov = fov; o.shake = shake; };
/** Somebody walks or runs a path: d metres along it at time t. */
const go = (who, pts, d, dt, on = true) => { const p = along(pts, Math.max(0, d)), n = along(pts, Math.max(0, d) + 0.25), w = who.pos, s = Math.hypot(p[0] - w.x, p[2] - w.z); w.set(p[0], on ? ground(p[0], p[2]) : p[1], p[2]); if (Math.hypot(n[0] - p[0], n[2] - p[2]) > 0.02) who.face(n[0], n[2], dt ? Math.min(1, dt * 9) : 1); if (dt) who.walked(Math.min(s, 6 * dt), dt); who.tick(dt); };
const stand = (who, at, look, dt, talking = false, gaze = null) => { who.pos.set(...at); who.face(look[0], look[look.length - 1]); who.talking = talking; who.gaze = gaze; who.tick(dt); };
const westAt = (a, r, y) => { const s = WEST_IN.mainStair, p = westLocal(s.u + Math.cos(s.face + a) * r, s.v + Math.sin(s.face + a) * r); return [p[0], y, p[1]]; };
const tunnel = PASSAGE.path.map(([x, z, y]) => [x, y, z]), sees = p => ({ x: p[0], y: p[1], z: p[2], clone() { return this; } });
const den = PASSAGE.rooms[2], chest = [D.chest[0], den.floor + 0.56, D.chest[2]];
const S = [], shot = (id, from, to, o) => S.push({ id, a: bar(from), b: bar(to), ...o });

// ---------------------------------------------------------------- I. August
shot('01-castle', 1, 3, { far: true, light: 'afternoon', tall: o => { o.open = 1.75; }, move(o, t, u) { const k = ease(u * 0.5 + 0.25) * 1.4 - 0.2; cam(o, [lerp(13, 3, k), lerp(1.2, 9, ease(u)), lerp(120, 106, k)], [-4, 9 + 1 * u, 10], 42); } });
shot('02-friends', 3, 5, { light: 'afternoon', tall: (o, t, u) => { o.open = 1.5; o.to[0] += 0.75 * u; }, cast: ['f1', 'f2'], move(o, t, u, dt) {
  const { f1, f2 } = o.cast, d = 3.3 * t + 1; go(f1, [up([5, 100]), up([-4, 78]), up([-12.6, 66])], d, dt); go(f2, [up([6.7, 100.3]), up([-2.4, 78.6]), up([-11, 66])], d - 0.5 + 0.5 * Math.sin(t), dt);
  const m = f1.pos, k = ease(u); cam(o, [m.x + lerp(3.8, 1.9, k), ground(m.x, m.z) + lerp(0.7, 1.25, k), m.z + lerp(1.9, 4.4, k)], [m.x - 0.8, ground(m.x, m.z) + lerp(1.05, 1.7, k), m.z - lerp(0.8, 4, k)], 52, 0.5); } });
shot('03-hall', 5, 6, { light: 'afternoon', move(o, t, u) { const a = P(585, 610), b = P(552, 694); cam(o, up(mix(a, b, 0.44 + 0.2 * u), 1.5), up(P(528, 715), lerp(9, 6.5, u)), 62); } });
shot('04-courtyard', 6, 7, { light: 'afternoon', move(o, t, u) { const p = P(470, 545); cam(o, up([p[0] + lerp(-2, 2, u), p[1] - 1], 1.6), up(P(505, 700), lerp(6, 8, u)), 62); } });
const PIT = D.pitch;
const fight = (o, t, dt, on) => { const { f2 } = o.cast, k = t % 1.2, s = [1, -1, 0, 1][Math.floor(t / 1.2) % 4]; f2.pos.set(...up([PIT[0], PIT[2]])); f2.face(o.at[0], o.at[2]); f2.gaze = sees(o.at); f2.swing(s, k < 0.62 ? 0.1 * k : k < 0.8 ? (k - 0.62) / 0.18 : 1 - (k - 0.8) / 0.4); f2.tick(dt); };
const facing = (o, t, z) => cam(o, up([PIT[0] + 0.15 * Math.sin(t), PIT[2] + z], 1.32), up([PIT[0] - 0.4, PIT[2]], 1.62), 58, 0.6);
shot('05-sticks', 7, 8, { light: 'afternoon', tall: o => { o.to = up([PIT[0], PIT[2]], 0.95); }, wide: o => { o.to[0] -= 0.95; }, cast: ['f2'], move(o, t, u, dt) { facing(o, t, 2.5); fight(o, t, dt); } });
shot('06-knights', 8, 9, { light: 'afternoon', tall: o => { o.to = up([PIT[0], PIT[2]], 0.95); }, wide: o => { o.to[0] -= 0.95; }, cast: ['f2'], move(o, t, u, dt) { facing(o, t + 2.4, 2.5); fight(o, t + 2.4, dt); o.eyes = ramp(t, 0, 0.55); } });
// ---------------------------------------------------------------- II. Knights' eyes
shot('07-whole', 9, 11, { far: true, light: 'afternoon', wide: o => { o.open = 0.97; }, tall: (o, t, u) => { o.open = 2 + 0.35 * u; }, move(o, t, u) { const a = lerp(2.0, 1.5, ease(u) * 0.6 + u * 0.4); cam(o, [4 + Math.cos(a) * lerp(86, 70, u), lerp(10, 25, ease(u)), 8 + Math.sin(a) * lerp(86, 70, u)], [-2, lerp(12, 15.5, ease(u)), 6], 48); o.eyes = 1; } });
shot('08-court', 11, 12, { light: 'afternoon', move(o, t, u) { const p = P(490, 560); cam(o, up([p[0] - 1, p[1] + lerp(-3, 0, u)], 1.6), up(P(lerp(440, 415, u), 655), lerp(5, 13, ease(u))), 66); o.eyes = 1; } });
shot('09-stars', 12, 13, { light: 'dusk', player: true, move(o, t, u) { const p = westLocal(lerp(-1.6, -0.6, u), lerp(1.6, 0.6, u)), q = westLocal(1.0, -1.2); cam(o, [p[0], 6.4, p[1]], [q[0], 11.4, q[1]], 74); o.eyes = 1 - ramp(t, 1.45, 2.15); o.lamp = 1; } });
// ---------------------------------------------------------------- III. The next evening
shot('10-window', 13, 15, { light: 'evening', cast: ['f1', 'f2'], stage: ['windowEyes'], move(o, t, u, dt) {
  const { f1, f2 } = o.cast, w = D.window, h = D.hill, v = [w[0] - h[0], w[2] - h[2]], L = Math.hypot(...v), n = [v[0] / L, v[1] / L], s = [-n[1], n[0]], e = up([h[0] + n[0] * 1, h[2] + n[1] * 1], 1.7), q = (a, b) => up([h[0] + n[0] * a + s[0] * b, h[2] + n[1] * a + s[1] * b]);
  const near = o.shape === 'tall' ? 0.5 : 1; stand(f1, q(3.6, -0.85 * near), [w[0], w[2]], dt); stand(f2, q(3.4, 0.95 * near), [w[0], w[2]], dt); const k = ease(u); cam(o, mix(e, [e[0] + n[0] * 9, e[1] + 0.4, e[2] + n[1] * 9], k), [w[0], lerp(3.6, w[1], k), w[2]], lerp(44, 9, k * k * 0.4 + k * 0.6)); } });
shot('11-ilze', 15, 16, { light: 'dusk', cast: ['f1', 'f2'], move(o, t, u, dt) { const { f1, f2 } = o.cast, b = D.bridge, p = up([b[0] + 1.8, b[2] + 1]), c = [p[0] - 0.55, p[1] + 1.36, p[2] + 1.15 - 0.12 * u]; cam(o, c, [p[0] + 0.12, p[1] + 1.33, p[2]], 40, 0.3); stand(f1, p, [c[0], c[2]], dt, t > 0.15 && t < 2.1, sees(c)); stand(f2, up([b[0] + 2.7, b[2] + 0.2]), [p[0], p[2]], dt, false, sees([p[0], p[1] + 1.3, p[2]])); } });
shot('12-stair', 16, 18, { light: 'dusk', player: true, move(o, t, u) { const a0 = 3.2, a = a0 + 1.05 * t, y = MAIN.height(a), n = a + 1.25; o.lamp = 0.5; o.hold = true; cam(o, westAt(a, 0.62, y + 1.42 + 0.025 * Math.sin(t * 9)), westAt(n, 0.7, MAIN.height(n) + 0.75), 84, 0.8); } });
shot('13-foot', 18, 19, { light: 'dusk', player: true, stage: ['stairEyes'], move(o, t, u) { const e = Math.PI * 4 - 1.9, a = e + lerp(2.0, 1.35, ease(u * 1.3)); o.lamp = 0.28; const p = D.dogEyes; cam(o, westAt(a, 0.66, MAIN.height(a) + 1.35), [p[0], p[1] + 0.05, p[2]], 62, 0.9); } });
shot('14-run', 19, 21, { light: 'night', cast: ['f1', 'f2'], move(o, t, u, dt) { o.gain = 2.3; const { f1, f2 } = o.cast, A = up(P(411, 775)), B = up(P(419, 914)), Q = [A[0], 0.12, A[2]], R = [B[0], 0.12, B[2]], d = 4.6 * t; go(f2, [Q, R], d + 1.7, dt, false); go(f1, [[Q[0] + 0.45, 0.12, Q[2]], [R[0] + 0.45, 0.12, R[2]]], d + 0.2, dt, false); const z = A[2] + d + lerp(6.4, 3.6, u); cam(o, [lerp(A[0], B[0], (z - A[2]) / (B[2] - A[2])) + 0.2, 1.15, Math.min(z, B[2] + 1)], [A[0] + 0.4, lerp(1.7, 3.6, u), A[2] - 6], 58, 1.1); } });
// ---------------------------------------------------------------- IV. Four days
shot('15-south', 21, 22, { light: 'overcast', move(o, t, u) { const c = TOWERS.south.c; cam(o, up([c[0] + lerp(15, 13, u), c[1] + lerp(15, 18, u)], 1.4), [c[0], lerp(6, 12, u), c[1]], 64); } });
const S2 = SOUTH_IN.crawl, ring = (a, h, r = S2.r) => { const p = southFrame.world(Math.cos(a) * r, Math.sin(a) * r); return [p[0], S2.floor + h, p[1]]; };
shot('16-crawl', 22, 23, { light: 'overcast', player: true, move(o, t, u) { const a = lerp(1.9, 2.6, u); o.lamp = 1; o.hold = true; cam(o, ring(a, 0.62 + 0.02 * Math.sin(t * 8)), ring(a + 0.5, 0.5), 84, 1); } });
shot('17-letter', 23, 24, { light: 'overcast', tall: o => { o.open = 2.05; }, player: true, stage: ['letter'], move(o, t, u) { const l = C().world.stage.letter.position.toArray(); const k = ease(u), a = lerp(0.2, 0.75, k), d = lerp(0.46, 0.31, k); o.lamp = 0.24; o.flame = [l[0] - 0.42, l[1] + 0.26, l[2] - 0.12]; cam(o, [l[0] + Math.sin(a) * d, l[1] + lerp(0.36, 0.2, k), l[2] + Math.cos(a) * d], [l[0] + 0.005, l[1] - 0.012, l[2] + 0.012], 34, 0.07); } });
shot('18-rain', 24, 25, { light: 'rain', tall: o => { const a = o.cast.f1.pos, b = o.cast.f2.pos; o.open = 1.45; o.to = [(a.x + b.x) / 2, a.y + 1.7, (a.z + b.z) / 2]; }, cast: ['f1', 'f2'], move(o, t, u, dt) { o.gain = 1.9; const { f1, f2 } = o.cast, y = D.yard, f = museumFrame.world(0, -7), q = [y[0] + 1.5, 0, y[2] + 1]; const p1 = up([y[0], y[2]]), p2 = up([q[0], q[2]]); const v = [y[0] - f[0], y[2] - f[1]], L = Math.hypot(...v); cam(o, up([y[0] + v[0] / L * 4.2 + lerp(-0.8, 0.8, u), y[2] + v[1] / L * 4.2], 1.35), [f[0], 3.2, f[1]], 60, 0.4); stand(f1, p1, f, dt); stand(f2, p2, f, dt); } });
shot('19-keeper', 25, 26, { light: 'rain', cast: ['att'], player: true, move(o, t, u, dt) { const { att } = o.cast, w = (a, b) => { const p = museumFrame.world(a, b); return [p[0], 0.1, p[1]]; }; o.gain = 1.4; go(att, [w(4.6, 4), w(0.2, 4), w(-1, 4)], 1.15 * t + 0.6, dt, false); const c = w(-1.9, 5.5); cam(o, [c[0], 0.95, c[2]], [att.pos.x, 1.25, att.pos.z], 58, 0.3); } });
shot('20-care', 26, 27, { light: 'dusk', cast: ['care'], move(o, t, u, dt) { o.gain = 1.35; const { care } = o.cast, s = D.shed; go(care, [up([s[0] - 3.4, s[2] + 1]), up([s[0] - 4.2, s[2] + 8])], 1.2 * t + 0.5, dt); cam(o, up([s[0] - 5.4, s[2] + 7.6], 0.75), [care.pos.x, care.pos.y + 1.35, care.pos.z], 50, 0.4); } });
// ---------------------------------------------------------------- V. The last night
shot('21-night', 27, 29, { light: 'night', tall: o => { o.open = 1.75; }, cast: ['f1', 'f2'], player: true, move(o, t, u, dt) { o.gain = 2.2; const { f1, f2 } = o.cast, c = D.courtyard, p1 = up([c[0], c[2]]), p2 = up([c[0] + 1.3, c[2] + 0.5]), e = up([c[0] + 0.9 - 0.5 * u, c[2] + 2.7 - 0.95 * u], 1.38); o.lamp = 1; o.hold = true; cam(o, e, [c[0] + 0.65, p1[1] + 1.42, c[2]], 56, 0.4); stand(f1, p1, [e[0], e[2]], dt, false, sees(e)); stand(f2, p2, [e[0], e[2]], dt, false, sees(u > 0.55 ? [p1[0], p1[1] + 1.3, p1[2]] : e)); f1.scared = 0.85 * ramp(t, 1.7, 2.5); f2.scared = 0.85 * ramp(t, 2.0, 2.9); } });
shot('22-passage', 29, 31, { light: 'night', player: true, move(o, t, u) { const d = 1.75 * t + 1, line = tunnel.slice(1), p = along(line, d), q = along(line, d + 3.2); o.lamp = t < 4.35 ? 1 : Math.max(0, 1 - (t - 4.35) / 0.18) * (0.6 + 0.4 * Math.sin(t * 60)); o.hold = true; cam(o, [p[0], p[1] + 1.38 + 0.025 * Math.sin(t * 8), p[2]], [q[0], q[1] + 1.15, q[2]], 72, 0.8); } });
const D0 = [den.from[0] - 1.5, den.floor + 1.3, den.from[1] + 2.6];
/** Sitting on the chest: turned by `side` from the camera, head down, eyes open this far. */
const hound = (o, dt, side, open, bow, glow = 0.12) => { const { dog } = o.cast; dog.mood = 'sit'; dog.pos.set(chest[0], chest[1], chest[2]); { const a = Math.atan2(o.at[0] - chest[0], o.at[2] - chest[2]) + side; dog.face(chest[0] + Math.sin(a) * 9, chest[2] + Math.cos(a) * 9); } dog.wag = 0; dog.calm = 0; dog.want = bow; dog.lids = open; dog.shine = glow; dog.from(0); dog.tick(dt); };
shot('23-eyes', 31, 34, { light: 'night', player: true, dog: true, move(o, t, u, dt) { o.gain = 1.5; const e = mix(D0, chest, 0.25 + 0.2 * u); e[1] = den.floor + 1.85; cam(o, e, [chest[0], chest[1] + 1.06, chest[2]], 21, 0.3); const b = Math.abs(t - 4.7) < 0.12 ? 0.05 : 1; hound(o, dt, 0.28, ramp(t, 1.7, 2.5) * b, 0.3, 0.11); o.lamp = 0.2 * ramp(t, 3.6, 7); } });
shot('24-hound', 34, 35, { light: 'night', player: true, dog: true, move(o, t, u, dt) { o.gain = 1.15; const e = mix(D0, chest, 0.62 + 0.1 * u); e[1] = den.floor + 1.75; cam(o, e, [chest[0], chest[1] + 1.1, chest[2]], 18, 0.5); { const a = Math.atan2(e[0] - chest[0], e[2] - chest[2]) + 0.75; o.flame = [chest[0] + Math.sin(a) * 0.95, chest[1] + 1.45, chest[2] + Math.cos(a) * 0.95]; } hound(o, dt, 0.22, 1, 0.27, 0.075); o.lamp = 1.9; o.fade = t > 2.2 ? 1 : 0; } });
// ---------------------------------------------------------------- VI. The name
shot('25-title', 35, 38, { far: true, light: 'sunrise', tall: o => { o.open = 1.6; }, move(o, t, u) { const e = ease(0.15 + 0.7 * u); o.gain = 1.35; cam(o, [lerp(-50, -44, e), lerp(5, 11, e), lerp(74, 68, e)], [-4, 24, 6], 50); } });
shot('26-play', 38, 41, { far: true, light: 'evening', tall: o => { o.open = 1.7; }, move(o, t, u) { const a = 2.45 - 0.05 * t; cam(o, [2 + Math.cos(a) * 80, 9, 8 + Math.sin(a) * 80], [-2, 15, 6], 46); } });

// ---------------------------------------------------------------- The long cut: six bars over the church, twelve in the museum
/** What it puts in, and where: before bar `at` of the short one, `n` bars. */
export const EXTRA = [{ id: 'church', at: 5, n: 6 }, { id: 'museum', at: 25, n: 12 }];
const L = [], more = (part, id, from, n, o) => { const e = EXTRA.find(e => e.id === part), a = EXTRA.filter(q => q.at < e.at).reduce((s, q) => s + q.n, 0) + e.at + from; L.push({ id, a: bar(a), b: bar(a + n), ...o }); };
const church = new Frame([100, 138], -0.5438960219149788), at = (f, u, v, y) => { const p = f.world(u, v); return [p[0], y, p[1]]; }, ch = (u, v, y) => at(church, u, v, y), mu = (u, v, y) => at(museumFrame, u, v, y);
/** A smooth line through points, u from 0 to 1. */
const curve = (P, u) => { const n = P.length - 1, k = Math.min(n - 1, Math.floor(u * n)), t = u * n - k, q = i => P[clamp(i, 0, n)]; return P[0].map((_, i) => { const [a, b, c, d] = [q(k - 1)[i], q(k)[i], q(k + 1)[i], q(k + 2)[i]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }); };
more('church', '02a-rose', 0, 2, { light: 'afternoon', move(o, t, u) { const k = ease(u); cam(o, ch(lerp(-33.0, -42.8, k), lerp(1.7, 0.6, k), lerp(3.1, 2.1, k)), ch(-30.4, 2.2, lerp(3.62, 5.2, k)), lerp(38, 56, k)); } });
const OVER = [ch(-84, 40, 30), ch(-78, 56, 40), ch(-58, 66, 50), ch(-26, 62, 58), ch(6, 46, 63)], SEE = [ch(-22, 2, 40), ch(-22, 2, 42), ch(-22, 0, 44), ch(-24, -10, 43), ch(-26, -40, 39)];
more('church', '02b-over', 2, 4, { far: true, light: 'afternoon', move(o, t, u) { const k = lerp(u, ease(u), 0.5); o.gain = 1.12; cam(o, curve(OVER, k), curve(SEE, k), 52); } });
const T = MUSEUM.tower, rain = o => ({ light: 'rain', player: true, ...o });
more('museum', '18a-hall', 0, 2, rain({ cast: ['att'], move(o, t, u, dt) { const k = ease(u); o.gain = 1.4; cam(o, mu(lerp(0.9, -1.5, k), lerp(-6.6, -3.0, k), 1.55), mu(0.1, 0.6, lerp(1.7, 1.35, k)), 62, 0.2); const p = mu(0, 0.95, 0.1); stand(o.cast.att, p, [o.at[0], o.at[2]], dt, false, sees(o.at)); } }));
more('museum', '18b-salon', 2, 2, rain({ move(o, t, u) { const k = ease(u); o.gain = 1.4; cam(o, mu(lerp(-4.6, -6.6, k), lerp(5.6, 3.6, k), 1.65), mu(-12.6, lerp(0.6, -0.4, k), 1.75), 60, 0.2); } }));
more('museum', '18c-china', 4, 1, rain({ move(o, t, u) { o.gain = 1.4; cam(o, mu(lerp(-9.9, -8.6, u), -0.75, 1.5), mu(lerp(-9.6, -8.6, u), -1.75, 1.08), 44, 0.1); } }));
more('museum', '18d-siege', 5, 1, rain({ tall: (o, t, u) => { o.at = mu(lerp(8.9, 7.9, u), lerp(-0.1, -0.25, u), 1.85); o.open = 1.55; }, move(o, t, u) { o.gain = 1.4; cam(o, mu(lerp(7.4, 6.4, u), lerp(-0.1, -0.25, u), 1.75), mu(3.4, -0.3, 2.2), 50, 0.2); } }));
more('museum', '18e-armour', 6, 1, rain({ move(o, t, u) { o.gain = 1.4; cam(o, mu(lerp(6.0, 5.2, u), lerp(-5.0, -5.6, u), lerp(0.8, 1.3, u)), mu(3.87, -7.2, lerp(1.2, 1.65, u)), 50, 0.2); } }));
more('museum', '18f-model', 7, 1, rain({ tall: o => { o.open = 1.75; }, move(o, t, u) { o.gain = 1.4; cam(o, mu(lerp(8.9, 6.9, u), 0.1, lerp(1.95, 1.75, u)), mu(lerp(7.8, 7.6, u), -1.8, 1.12), 50, 0.1); } }));
more('museum', '18g-library', 8, 1, rain({ move(o, t, u) { o.gain = 1.4; cam(o, mu(T.u - 1.5, T.v - lerp(1.7, 1.3, u), 1.7), mu(T.u + lerp(0.9, 0.5, u), T.v + 2.2, 1.25), 74, 0.2); } }));
more('museum', '18h-study', 9, 1, rain({ tall: o => { o.open = 1.75; }, move(o, t, u) { o.gain = 1.4; const k = ease(u); cam(o, mu(T.u - lerp(0.2, 0.9, k), T.v + lerp(0.5, -0.4, k), T.study + lerp(1.65, 1.45, k)), mu(T.u - 1.85, T.v - 1.42, T.study + 0.88), 52, 0.2); } }));
more('museum', '18i-hound', 10, 2, rain({ tall: (o, t, u) => { o.open = 1.3 + 0.35 * u; }, move(o, t, u) { o.gain = 1.4; const k = ease(u), c = Math.cos(-1.03), s = Math.sin(-1.03), r = lerp(0.6, 2.35, k); cam(o, mu(T.u + c * r, T.v + s * r, T.study + lerp(1.7, 1.87, k)), mu(T.u + c * 3.35, T.v + s * 3.35, T.study + lerp(1.85, 1.95, k)), lerp(44, 34, k), 0.15); } }));

/** The cut that was asked for: its shots in order, and its length. */
const long = window.filmCut === 'long', later = t => t + 2.4 * EXTRA.filter(e => t >= bar(e.at) - 1e-6).reduce((s, e) => s + e.n, 0);
export const shots = long ? [...S.map(s => ({ ...s, a: later(s.a), b: later(s.a) + s.b - s.a })), ...L].sort((p, q) => p.a - q.a) : S, LONG = long ? later(96) : 96;
