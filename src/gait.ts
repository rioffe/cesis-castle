import * as THREE from 'three';
import { sole } from './alive';

/** Height of the ground under a foot, and how steeply it rises that way. */
export type Soil = (x: number, y: number, z: number, dx: number, dz: number) => { y: number; slope: number; /** Too high or too low to step on: `y` is only a guess. */ far?: boolean };
/** One foot. `at` is the spot on the ground it stands on, or passes over; it does not move while the foot is down. */
export interface Foot { at: THREE.Vector3; yaw: number; slope: number; /** 0-1 through the air, or -1 on the ground. */ air: number; from: THREE.Vector3; yaw0: number; slope0: number; to: THREE.Vector3; yaw1: number; slope1: number; tip: number; lift: number; /** Where it left the ground, seen from the body. */ off: THREE.Vector3 }
const G = 9.81, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const foot = (): Foot => ({ at: new THREE.Vector3(), yaw: 0, slope: 0, air: -1, from: new THREE.Vector3(), yaw0: 0, slope0: 0, to: new THREE.Vector3(), yaw1: 0, slope1: 0, tip: 0, lift: 0, off: new THREE.Vector3() });

/**
 * How a body gets from place to place on two legs. It only watches where the body goes, and works out the steps that would take it there:
 * walking, running with both feet off the ground, shuffling round on the spot, and gathering the feet after a stop.
 */
export class Gait {
  readonly feet: [Foot, Foot] = [foot(), foot()]; /** Metres a second, smoothed. */ readonly vel = new THREE.Vector3(); v = 0; /** 0 walking, 1 running. */ run = 0; /** 0 standing, 1 under way. */ go = 0; phase = 0; duty = 0.62; /** Turning, radians a second. */ spin = 0; /** Speeding up along the way you face. */ push = 0; moving = false; /** Along the way they face: 1 forwards, -1 backwards. */ ahead = 1;
  private last = new THREE.Vector3(); private yaw = 0; private fresh = true; private idle = 0; /** Going up or down, metres a second. */ private climb = 0;
  /** leg: hip to ground, in metres. wide: half the distance between the feet. */
  constructor(readonly leg: number, readonly wide: number, /** Shorter steps than most, in a skirt. */ private reach = 1, /** The feet tip and lift as in the recordings. */ private recorded = false) {}
  reset() { this.fresh = true; }
  private home(i: number, pos: THREE.Vector3, yaw: number, out: THREE.Vector3) { const s = i ? -1 : 1, c = Math.cos(yaw), n = Math.sin(yaw), z = 0.03 * s * this.leg; return out.set(pos.x + s * this.wide * c + z * n, pos.y, pos.z - s * this.wide * n + z * c); }
  /** Where the foot is to come down. On a steep bank it comes down closer by, where it need not be lifted or let down far. `t`: seconds until then. */
  private aim(f: Foot, i: number, yaw: number, soil: Soil, pos: THREE.Vector3, t = 0) {
    const y = pos.y + this.climb * t, sx = Math.sin(yaw), sz = Math.cos(yaw), up = UP * this.leg, down = DOWN * this.leg, { x, z } = f.to, ok = (g: ReturnType<Soil>) => !g.far && g.y - y < up && y - g.y < down; let g = soil(x, y, z, sx, sz);
    if (!ok(g)) { this.home(i, pos, yaw, H); const hx = H.x + this.vel.x * t, hz = H.z + this.vel.z * t; let a = 0, b = 1; for (let n = 0; n < 5; n++) { const m = (a + b) / 2; if (ok(soil(hx + (x - hx) * m, y, hz + (z - hz) * m, sx, sz))) a = m; else b = m; } f.to.x = hx + (x - hx) * a; f.to.z = hz + (z - hz) * a; g = soil(f.to.x, y, f.to.z, sx, sz); }
    f.to.y = clamp(g.y, y - down, y + up); f.slope1 = g.slope; f.yaw1 = yaw + (i ? -1 : 1) * mix(0.14, 0.05, this.run);
  }
  /** A foot left high on the bank, far below or far behind, while the body moves on, comes along. */
  private keep(f: Foot, pos: THREE.Vector3) { const x = f.at.x - pos.x, y = f.at.y - pos.y, z = f.at.z - pos.z, k = Math.min(1, (y > 0 ? UP : DOWN) * this.leg / Math.max(1e-6, Math.abs(y)), FAR * this.leg / Math.max(1e-6, Math.hypot(x, z))); if (k < 1) f.at.set(pos.x + x * k, pos.y + y * k, pos.z + z * k); }
  private rise(f: Foot) { f.from.copy(f.at); f.yaw0 = f.yaw; f.slope0 = f.slope; f.air = 0; f.off.copy(f.at).sub(this.last); }
  private land(f: Foot) { f.at.copy(f.to); f.yaw = f.yaw1; f.slope = f.slope1; f.air = -1; f.lift = 0; }

  update(pos: THREE.Vector3, yaw: number, dt: number, low: number, soil: Soil) {
    const d = V.copy(pos).sub(this.last); if (this.fresh || Math.hypot(d.x, d.z) > 1.2 || Math.abs(d.y) > 1.2) { this.fresh = false; this.last.copy(pos); this.yaw = yaw; this.vel.set(0, 0, 0); this.climb = this.v = this.run = this.go = this.push = this.spin = 0; this.moving = false; this.feet.forEach((f, i) => { this.home(i, pos, yaw, f.to); this.aim(f, i, yaw, soil, pos); this.land(f); f.tip = 0; }); return; }
    if (dt <= 0) return; this.last.copy(pos); const k = 1 - Math.exp(-dt * 14), was = this.vel.x * Math.sin(yaw) + this.vel.z * Math.cos(yaw); this.vel.x += (d.x / dt - this.vel.x) * k; this.vel.z += (d.z / dt - this.vel.z) * k; const v = this.v = Math.hypot(this.vel.x, this.vel.z); this.climb += (clamp(d.y / dt, -1.5 * v, 1.5 * v) - this.climb) * (1 - Math.exp(-dt * 9)); const fwd = this.vel.x * Math.sin(yaw) + this.vel.z * Math.cos(yaw);
    this.push += (clamp((fwd - was) / dt, -8, 8) - this.push) * (1 - Math.exp(-dt * 7)); this.spin += (wrap(yaw - this.yaw) / dt - this.spin) * (1 - Math.exp(-dt * 8)); this.yaw = yaw; this.ahead += ((v > 0.1 ? fwd / v : 1) - this.ahead) * (1 - Math.exp(-dt * 8));
    const L = this.leg, size = Math.sqrt(0.9 / L), root = Math.sqrt(G * L), pace = v * size, r = ease(0.64, 0.86, v / root) * (1 - low) * clamp(this.ahead * 2, 0, 1); this.run += (r - this.run) * (1 - Math.exp(-dt * 9)); const run = this.run, began = !this.moving; this.moving = this.moving ? v > 0.1 : v > 0.22; this.go += ((this.moving ? ease(0.05, 0.6, v) : 0) - this.go) * (1 - Math.exp(-dt * 9));
    // Length and number of steps: walking, both grow with speed; running, mostly the length does.
    const steps = mix(v / (L * (0.32 + 0.35 * pace) * (1 - 0.35 * low) * this.reach), (2.5 + 0.13 * v) * size, run), T = 2 / Math.max(steps, 0.6), duty = this.duty = mix(0.63 - 0.02 * pace, clamp(0.37 - 0.035 * (v - 2.6), 0.25, 0.37), run), lead = mix(0.47, 0.4, run);
    if (this.moving) {
      this.idle = 0; if (began) { const back = (f: Foot) => (f.at.x - pos.x) * this.vel.x + (f.at.z - pos.z) * this.vel.z, i = this.feet[1].air >= 0 ? 1 : this.feet[0].air >= 0 ? 0 : back(this.feet[0]) < back(this.feet[1]) ? 0 : 1; this.phase = (duty + (1 - duty) * Math.max(0, this.feet[i].air) + i * 0.5 + 1) % 1; } else this.phase = (this.phase + dt / T) % 1;
      const wide = this.wide * mix(0.72, 0.4, run) * (1 + 0.5 * low), c = Math.cos(yaw), n = Math.sin(yaw);
      this.feet.forEach((f, i) => {
        const u = (this.phase + i * 0.5) % 1, s = i ? -1 : 1; if (u < duty) { if (f.air >= 0) this.land(f); } else { if (f.air < 0) this.rise(f); f.air = (u - duty) / (1 - duty); }
        if (f.air >= 0) { const t = (1 - u) * T + duty * T * lead; f.to.set(pos.x + this.vel.x * t + s * wide * c, pos.y, pos.z + this.vel.z * t - s * wide * n); this.aim(f, i, yaw, soil, pos, (1 - u) * T); }
        else this.keep(f, pos);
      });
    } else {
      // Standing: put the feet back under the body one at a time, and step round when the body has turned.
      this.idle += dt; const off = this.feet.map((f, i) => { this.home(i, pos, yaw, V); return Math.hypot(V.x - f.at.x, V.z - f.at.z) / (0.1 * L / 0.8) + Math.abs(wrap(yaw - f.yaw)) / 0.62; }), up = this.feet.some(f => f.air >= 0); if (!up) { const i = off[0] > off[1] ? 0 : 1; if (off[i] > 1) this.rise(this.feet[i]); }
      this.feet.forEach((f, i) => { if (f.air < 0) return; this.home(i, pos, yaw + clamp(this.spin * 0.16, -0.5, 0.5), f.to); this.aim(f, i, yaw + clamp(this.spin * 0.16, -0.5, 0.5), soil, pos); f.air += dt / 0.3; if (f.air >= 1) this.land(f); });
    }
    // The sole: heel first, flat, then up on the toes; through the air it trails behind and comes forward for the next heel.
    const strike = mix(0.32 * clamp(v / 1.1, 0, 1), 0.06, run) * clamp(this.ahead, 0, 1) * (1 - low), toe = mix(0.8 * clamp(v / 1.15, 0, 1), 1.0, run) * mix(0.35, 1, clamp(this.ahead, 0, 1)), scale = L / 0.8;
    this.feet.forEach((f, i) => {
      if (f.air < 0) { const u = this.moving ? ((this.phase + i * 0.5) % 1) / duty : 0.3; const want = u < 0.16 ? -strike * (1 - u / 0.16) : toe * Math.pow(clamp((u - mix(0.6, 0.45, run)) / mix(0.4, 0.55, run), 0, 1), 1.7); f.tip = this.moving ? want : f.tip + (0 - f.tip) * (1 - Math.exp(-dt * 12)); f.lift = 0; return; }
      const q = f.air, e = mix(q * q * (3 - 2 * q), q, 0.15), dy = f.to.y - f.from.y; f.at.lerpVectors(f.from, f.to, e);
      // In a run the leg swings through with the body, instead of reaching far out in front of it.
      if (this.moving && run > 0.01) { const g = ease(-0.04, 0.9, q), k = run * 0.85; f.at.x += (pos.x + mix(f.off.x, f.to.x - pos.x - this.vel.x * ((1 - duty) * (1 - q) * T), g) - f.at.x) * k; f.at.z += (pos.z + mix(f.off.z, f.to.z - pos.z - this.vel.z * ((1 - duty) * (1 - q) * T), g) - f.at.z) * k; } f.at.y = f.from.y + dy * (dy > 0 ? ease(0, 0.6, q) : ease(0.35, 1, q)); this.keep(f, pos); f.yaw = f.yaw0 + wrap(f.yaw1 - f.yaw0) * e; f.slope = mix(f.slope0, f.slope1, e);
      if (this.moving) { f.tip = toe * (1 - ease(0, mix(0.55, 0.8, run), q)) - strike * ease(0.55, 1, q) + 0.12 * run * Math.sin(Math.PI * Math.min(1, q * 1.5)); f.lift = scale * (mix(0.045, Math.min(0.21, 0.1 + 0.032 * v), run) * Math.sin(Math.PI * Math.pow(q, mix(0.9, 0.84, run))) + 0.35 * Math.min(0.2, Math.abs(dy)) * Math.sin(Math.PI * q)); } else { f.tip = 0.3 * Math.sin(Math.PI * q); f.lift = 0.028 * scale * Math.sin(Math.PI * q); }
    });
    if (this.recorded && this.moving) this.feet.forEach((f, i) => { const u = (this.phase + i * 0.5) % 1, k = clamp(v / 0.9, 0, 1) * (1 - low) * clamp(this.ahead, 0, 1), [tip, lift] = sole(Math.min(1, u / duty), f.air, run), dy = Math.abs(f.to.y - f.from.y); f.tip += (tip - f.tip) * k; if (f.air >= 0) f.lift += (L * lift + 0.35 * Math.min(0.2, dy) * Math.sin(Math.PI * f.air) - f.lift) * k; });
    for (const f of this.feet) if (f.lift > 0) f.lift *= 1 - 0.7 * clamp((f.at.y - pos.y) / (UP * L), 0, 1); // already high on the slope
  }
  /** How far the ankle moves, forwards and up, when the sole tips about the ball of the foot or the heel. */
  ankle(tip: number, high: number): [number, number] { const k = this.leg / 0.8, a = Math.abs(tip), c = Math.cos(a), s = Math.sin(a); if (tip >= 0) { const b = 0.115 * k; return [b - b * c + high * s, b * s + high * c - high]; } const h = 0.045 * k; return [h * c - high * s - h, h * s + high * c - high]; }
}
/** How far above and below the body a foot is put down, in legs. */
const UP = 0.3, DOWN = 0.42; /** How far to any side. */ const FAR = 0.7;
const V = new THREE.Vector3(), H = new THREE.Vector3();
