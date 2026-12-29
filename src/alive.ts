// What makes somebody look alive: a recorded walk and run, and Humanoit's way of standing, glancing and blinking.
import { RUN, WALK, type Stride } from './moves';

const TAU = Math.PI * 2, RAD = Math.PI / 180, clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
type Track = Exclude<keyof Stride, 'pace'>;
/** A track at a moment of the stride, smoothly between the recorded ones. */
export function read(s: Stride, k: Track, u: number) { const a = s[k], n = a.length, x = (u - Math.floor(u)) * n, i = Math.floor(x), f = x - i, [p, q, r, t] = [a[(i + n - 1) % n], a[i % n], a[(i + 1) % n], a[(i + 2) % n]]; return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - t + f * (3 * (q - r) + t - p))); }
const mean = (s: Stride, k: Track) => s[k].reduce((a, b) => a + b) / s[k].length;
/** How long the foot is down in the recordings, and how soon after the start it lands. */
const DOWN = { walk: 0.63, run: 0.36 }, LAND = { walk: 0.02, run: 0.05 };
/** The sole of a foot, on the ground (air below 0; u: how far through) or in the air: how it tips, and how high its lowest point is, in legs. */
export function sole(u: number, air: number, run: number): [number, number] {
  const at = (s: Stride, d: number, l: number): [number, number] => { const x = l + (air < 0 ? u * d : d + air * (1 - d)); return [read(s, 'tip', x), air < 0 ? 0 : Math.max(0, read(s, 'lift', x)) * Math.sin(Math.PI * air) ** 0.35]; };
  const a = at(WALK, DOWN.walk, LAND.walk), b = at(RUN, DOWN.run, LAND.run); return [a[0] + (b[0] - a[0]) * run, a[1] + (b[1] - a[1]) * run];
}
export interface Body { fold: number; hipTurn: number; hipRoll: number; pitch: number; twist: number; lean: number; sway: number; bob: number; hand: [number[], number[]]; elbow: [number[], number[]] }
const AVG = Object.fromEntries([WALK, RUN].map((s, i) => [i, Object.fromEntries((Object.keys(s) as Track[]).filter(k => (k as string) !== 'pace').map(k => [k, mean(s, k)]))])) as Record<number, Record<Track, number>>;
/** The body at a moment of the stride. pace: speed by the root of g times the leg. Somebody slower or faster than the recording moves less or more. */
export function stride(phase: number, pace: number, run: number): Body {
  const amp = [clamp((pace / WALK.pace) ** 0.6, 0.45, 1.35), clamp((pace / RUN.pace) ** 0.5, 0.85, 1.15)], lean = { pitch: [0.05, 0.21], fold: [0, 0.07] };
  const one = (k: Track, u: number, i: number) => { const s = i ? RUN : WALK, m = AVG[i][k], l = i ? LAND.run : LAND.walk; return ((lean as Partial<Record<Track, number[]>>)[k]?.[i] ?? m) + (read(s, k, u + l) - m) * amp[i]; }, get = (k: Track, u = phase) => { const a = one(k, u, 0); return a + (one(k, u, 1) - a) * run; };
  const side = (k: 'hand' | 'elbow', i: number) => { const u = phase + i * 0.5; return [(i ? -1 : 1) * Math.max(k === 'hand' ? 0.1 : 0.06, get(`${k}X`, u)), get(`${k}Y`, u), get(`${k}Z`, u)]; };
  return { fold: get('fold'), hipTurn: get('hipTurn'), hipRoll: get('hipRoll'), pitch: get('pitch'), twist: get('twist'), lean: get('lean'), sway: get('sway'), bob: get('bob'), hand: [side('hand', 0), side('hand', 1)], elbow: [side('elbow', 0), side('elbow', 1)] };
}

// ---- From Humanoit (src/motion/clip.js and src/portrait/eye-motion.js), Copyright (c) 2026 Avetis Zakharyan and Humanoit contributors, MIT License: see public/LICENSE-HUMANOIT.txt.
/** Standing about: weight going from leg to leg, breath, small turns. Angles in radians, sway in metres. It comes round after 45 seconds. */
export function idle(t: number) {
  const phase = t * TAU / 45.3, wave = (n: number, o = 0) => Math.sin(n * phase + o), air = 11 * phase + 0.36 * wave(3) + 0.19 * wave(2), breath = Math.sin(air) + 0.12 * Math.sin(2 * air), follow = Math.sin(air - 0.5);
  const weight = 0.76 * wave(5, 0.35) + 0.24 * wave(2), twist = 3.6 * wave(4, -0.2) + 1.4 * wave(7), glance = 3.8 * wave(6) + 2.1 * wave(11, 0.5), nod = 3.6 * wave(3, -0.4) + 1.7 * wave(8) - 0.9 * wave(13, 0.8), tilt = 2.45 * wave(4, -0.4) + 1.15 * wave(7, 0.8), swing = (i: number) => wave(7, i ? -0.8 : 0.8) + (i ? 0.23 : -0.23) * twist;
  return { sway: 0.021 * weight, hipTurn: -0.45 * twist * RAD, hipRoll: 0.8 * weight * RAD, twist: 0.55 * twist * RAD, lean: -0.34 * weight * RAD, pitch: -1.1 * breath * RAD, look: glance * RAD, nod: -nod * RAD, tilt: tilt * RAD, rise: 0.0012 * breath - 0.0013 * weight * weight, arm: [1.7 * swing(0) * RAD, 1.7 * swing(1) * RAD], bend: [0.37 + 0.022 * wave(7, 0.35), 0.31 + 0.022 * wave(7, -1.25)], out: [0.65 * follow * RAD - 0.58 * weight * RAD, 0.65 * follow * RAD + 0.58 * weight * RAD], cheek: 0.032 + 0.012 * follow, brow: 0.018 + 0.014 * wave(6, 0.25), corner: 0.034 + 0.02 * wave(4, 0.14) };
}
/** Short glances away and longer looks back, tiny shifts in between, and blinks that shut fast and open slowly, now and then two together. */
export class Eyes {
  /** Where they look, right and up, -1 to 1; how shut the lids are, and how much the cheeks help. */ x = 0; y = 0; blink = 0; squeeze = 0;
  private t = 0; private glance = 0.52; private micro = 0.26; private away = false; private blinkAt: number; private from = [0, 0]; private to = [0, 0]; private now = [0, 0]; private start = 0; private span = 0.09; private m = [0, 0]; private amount = 1; private speed = 1; private again = false; private end = 0; private phase: number;
  constructor(private r: () => number = Math.random) { this.phase = r() * TAU; this.blinkAt = 1.7 + r() * 0.65; }
  private shift(u: number, v: number) { this.from = [...this.now]; this.to = [u, v]; this.start = this.t; this.span = 0.061 + 0.123 * Math.sqrt(Math.hypot(u - this.now[0], v - this.now[1])); }
  /** steady: how much somebody has their attention, 0 to 1. */
  step(dt: number, steady = 0) {
    const { r } = this, t = this.t += dt;
    if (t >= this.glance) { this.away = !this.away && r() > steady * 0.7 || r() < 0.18 * (1 - steady); if (this.away) { this.shift((r() < 0.5 ? -1 : 1) * (0.135 + r() * 0.245), r() * 0.3 - 0.19); this.glance = t + 0.48 + 0.79 * r(); } else { this.shift((r() - 0.5) * 0.058, (r() - 0.5) * 0.042); this.glance = t + 1.08 + 1.85 * r(); } }
    const a = ease(this.start, this.start + this.span, t); this.now = [0, 1].map(i => this.from[i] + (this.to[i] - this.from[i]) * a);
    if (t >= this.micro) { this.m = [(r() - 0.5) * 0.031, (r() - 0.5) * 0.024]; this.micro = t + 0.27 + r() * 0.76; } const fade = Math.exp(-dt * 2.6); this.m = this.m.map(q => q * fade);
    if (t >= this.blinkAt) { const twice = !this.again && r() < 0.11; this.speed = 0.88 + 0.25 * r(); this.amount = this.end > 0 && !this.again && r() < 0.13 ? 0.56 + 0.24 * r() : 1; this.end = this.blinkAt + 0.39 * this.speed; this.blinkAt = this.end + (twice ? 0.105 + 0.12 * r() : 1.63 + 4.55 * r()); this.again = twice; }
    const p = (t - this.end) / this.speed + 0.39, b = p > 0.131 && p - dt / this.speed < 0.098 ? 0.131 : p; // a slow frame must not miss the moment they are shut
    this.blink = this.amount * ease(0, 0.098, b) * clamp(1 - 0.91 * ease(0.131, 0.302, b) - 0.09 * ease(0.215, 0.39, b), 0, 1); this.squeeze = this.amount * ease(0.022, 0.124, b) * (1 - ease(0.15, 0.39, b));
    this.x = this.now[0] + this.m[0] + 0.0037 * Math.sin(t * 3.2 + this.phase) + 0.0022 * Math.sin(6.7 * t); this.y = this.now[1] + this.m[1] + 0.0031 * Math.sin(t * 4.7) + 0.002 * Math.cos(t * 2.3 + this.phase);
  }
}
