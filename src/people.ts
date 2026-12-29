import * as THREE from 'three';
import type { MeshBVH } from 'three-mesh-bvh';
import { Paint } from './props';
import { Frame } from './solid';
import { paper } from './look';
import { Clay, CLOTH, HAIR, HARD } from './sculpt';
import { Figure, hasPerson, type Look, type Pose } from './humanoit';
import { Eyes, idle, stride } from './alive';
import { strawHat } from './hat';
import type { Crowd } from './crowd';
import { Gait, type Soil } from './gait';
import type { V2 } from './layout';
import type { V3 } from './story/quest';

const F0 = new Frame([0, 0], 0);
const mat = paper({ vertex: true, kind: 'body' }), ghost = paper({ vertex: true, ghost: true });
const stickMat = paper({ vertex: true });
const mesh = (p: Paint, m: THREE.Material) => { const o = new THREE.Mesh(p.painted(), m); o.castShadow = m !== ghost; o.receiveShadow = true; return o; };

export interface Outfit extends Look { crest?: string; cap?: 'flat' | 'sun' | 'helmet'; /** Walks and runs as recorded, stands, looks about and blinks as people in Humanoit do. */ alive?: boolean }
/** The cast. Ilze, Andris and Vera were made for this; the grown-ups are Inga, Juris and Maris, many years older. */
export const OUTFITS: Record<string, Outfit> = {
  f1: { who: 'ilze', h: 1.5, alive: true, head: 1.02, shoulders: 0.88, torso: 0.9, limbs: 0.88, hair: '#c39a5c', dye: 0.55, freckles: 0.25, blush: 0.25, tone: '#fffaf6', face: {}, top: '#ffffff', legs: '#9fb0d0', denim: true, shoes: '#ffffff', crest: '#2f5d8a' },
  f2: { who: 'andris', h: 1.46, alive: true, head: 1.03, shoulders: 0.84, torso: 0.86, limbs: 0.86, hair: '#9a7050', dye: 1, freckles: 0.15, blush: 0.25, face: {}, top: '#ffffff', legs: '#6f7890', denim: true, shoes: '#ffffff', crest: '#c8432f' },
  care: { who: 'maris', h: 1.76, head: 0.93, torso: 0.93, limbs: 0.93, shoulders: 0.8, age: 1, stubble: 0.75, blush: 0.75, tone: '#efd2bc', hair: '#8d8a84', dye: 0.9, face: { wide: 0.03, cheeks: -0.05, jaw: 0.09, long: 0.13, chin: 0.004, nose: [0.26, -0.003, 0.005, 0.0035], eyes: [0.93, 0, -0.1], brows: [-0.0035, -0.002], mouth: [0.08, -0.25] }, top: '#565a49', pattern: 4, legs: '#4a4742', shoes: '#4c3d30', hat: [0.108, -0.1], cap: 'flat' },
  arch: { who: 'vera', h: 1.7, blush: 0, face: {}, top: '#ffffff', legs: '#6b705c', shoes: '#ffffff', hair: '#a88c58', dye: 0.75, hat: [0.112, -0.08], cap: 'sun' },
  att: { who: 'inga', h: 1.63, slight: true, head: 0.98, torso: 1.02, limbs: 0.95, shoulders: 0.98, hips: 1.1, age: 0.95, blush: 0.5, tone: '#f3dccd', hair: '#a19b95', dye: 0.95, face: { wide: 0.03, cheeks: 0.02, jaw: 0.07, long: 0.09, chin: 0.001, nose: [0.12, -0.002, 0.003, 0.002], eyes: [0.94, 0, -0.08], brows: [-0.001, -0.0015], mouth: [0.04, -0.15] }, top: '#75596f', pattern: 3, legs: '#8a6f5e', shoes: '#3a2d28', skirt: '#4a4550' },
  rest: { who: 'juris', h: 1.79, head: 0.94, torso: 0.84, limbs: 0.88, shoulders: 0.8, age: 0.3, stubble: 0.45, blush: 0.3, tone: '#f3dcc8', face: { jaw: 0.05, long: 0.11, chin: 0.004, nose: [0.08, -0.001, 0.002, 0.003], eyes: [0.96, 0, -0.03], brows: [-0.002, 0.0005] }, top: '#cf6420', pattern: 3, legs: '#5a6070', denim: true, shoes: '#7a5a38', hat: [0.1, -0.04], cap: 'helmet' },
};

function ember() { const k = document.createElement('canvas'); k.width = k.height = 32; const x = k.getContext('2d')!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#ff7a4a'); g.addColorStop(0.35, '#ff2a1260'); g.addColorStop(1, '#ff2a1200'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(k); }
/** Moves toward a wanted angle by the short way round. */
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** Somebody made of a few simple limbs. Faces +Z when unturned. */
export class Actor {
  readonly group = new THREE.Group(); protected limbs: THREE.Object3D[] = []; protected phase = 0; protected speed = 0;
  /** Set when they share the ground with others. */ crowd: Crowd | null = null;
  get pace() { return this.speed; }
  get pos() { return this.group.position; }
  put(v: V3 | THREE.Vector3) { if (Array.isArray(v)) this.pos.set(...v); else this.pos.copy(v); this.speed = this.stride = this.spin = 0; return this; }
  face(x: number, z: number, k = 1) { const dx = x - this.pos.x, dz = z - this.pos.z; if (dx * dx + dz * dz > 0.01) this.group.rotation.y = turn(this.group.rotation.y, Math.atan2(dx, dz), k); }
  protected stride = 0; private spin = 0; private strode = false; /** How fast they are being taken along, m/s. */ get going() { return this.stride; }
  /** Turn towards a point as a body does, getting into the turn and out of it. */
  steer(x: number, z: number, dt: number, quick = 5.5) { const dx = x - this.pos.x, dz = z - this.pos.z; if (dx * dx + dz * dz < 1e-4 || dt <= 0) return; const y = this.group.rotation.y, e = Math.atan2(dx, dz) - y, a = Math.atan2(Math.sin(e), Math.cos(e)); this.spin += (Math.max(-quick, Math.min(quick, a * 8)) - this.spin) * (1 - Math.exp(-dt * 16)); this.group.rotation.y = y + this.spin * dt; }
  private looking = false;
  /** Standing about: the head can do it alone until the angle gets uncomfortable, then the feet follow. */
  attend(x: number, z: number, dt: number) { const e = Math.atan2(x - this.pos.x, z - this.pos.z) - this.group.rotation.y, a = Math.abs(Math.atan2(Math.sin(e), Math.cos(e))); if (a > 0.75) this.looking = true; else if (a < 0.12) this.looking = false; if (this.looking) this.steer(x, z, dt, 3.2); else this.spin = 0; }
  /** Head for a point; returns the distance left. Nobody is at full speed at once. */
  toward(t: { x: number; y: number; z: number }, most: number, dt: number) {
    this.strode = true; this.stride += Math.max(-10 * dt, Math.min(7 * dt, most - this.stride)); const max = this.stride; const d = this.pos.distanceTo(t as THREE.Vector3), s = Math.min(d, max * dt); if (!this.crowd) this.walked(s, dt);
    if (d > 0.02) { if (Math.hypot(t.x - this.pos.x, t.z - this.pos.z) > 0.05) this.steer(t.x, t.z, dt); if (!this.crowd) this.pos.lerp(t as THREE.Vector3, s / d); else { const was = this.pos.clone(); this.crowd.step(this, was.clone().lerp(t as THREE.Vector3, s / d), dt); this.walked(was.distanceTo(this.pos), dt); } }
    return this.crowd ? this.pos.distanceTo(t as THREE.Vector3) : d - s;
  }
  /** Keep the legs in time with the ground covered. */
  walked(s: number, dt: number) { this.speed += (s / Math.max(dt, 1e-4) - this.speed) * Math.min(1, dt * 10); }
  protected settle(dt: number) { if (!this.strode) this.stride = Math.max(0, this.stride - 10 * dt); this.strode = false; }
  tick(dt: number) { this.settle(dt); this.phase += this.speed * dt * 3.4; const a = Math.min(0.75, this.speed * 0.24); this.limbs.forEach((l, i) => { l.rotation.x = Math.sin(this.phase + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * a * (i > 1 ? 0.8 : 1); }); this.speed *= Math.max(0, 1 - dt * 6); }
}
export class Person extends Actor {
  private fig: Figure | null = null; private stick: THREE.Object3D; private t = Math.random() * 60; private gait: Gait | null = null; /** What is under a foot. */ soil: Soil = (_x, y) => ({ y, slope: 0 }); private sink = 0; private side: number | null = null; private strike = 0; private blink = 2; private turnY = 0; private turnX = 0; private smile = 0; private eyes = new Eyes(); private ex = 0; private ey = 0; private rest = Math.random() * 45;
  /** Set each frame: whether they are speaking, and whose eyes to meet. */ talking = false; gaze: THREE.Vector3 | null = null;
  private p: Pose = { drop: 0, sway: 0, pitch: 0, twist: 0, lean: 0, look: 0, nod: 0, tilt: 0, hands: [new THREE.Vector3(), new THREE.Vector3()], elbow: [new THREE.Vector3(), new THREE.Vector3()], feet: [new THREE.Vector3(), new THREE.Vector3()], tip: [0, 0], toe: [0.14, -0.14], grip: 0.3, fold: 0, hipTurn: 0, hipRoll: 0 };
  /** Metres of space overhead, and how far they are bent down to fit: 0 upright, 1 right down. */ over = 9; low = 0;
  get tall() { return this.fit.h * (1 - 0.42 * this.low); }
  constructor(readonly fit: Outfit) {
    super(); const g = this.group, k = fit.h / 1.5, hip = 0.74 * k, sh = 1.17 * k; this.stick = mesh(new Paint().in('#8a6a42').bar([0, 0, -0.16], [0, 0, 0.78], 0.03), stickMat); this.stick.visible = false; g.add(this.stick);
    if (hasPerson(fit.who)) { const f = this.fig = new Figure(fit); this.gait = new Gait(f.hips * f.scale, 0.1 * f.scale, fit.skirt ? 0.8 : 1, fit.alive); g.add(f.group); if (fit.cap) { const o = new THREE.Mesh(CAPS[fit.cap](), mat); o.castShadow = o.receiveShadow = true; f.head.add(o); } this.tick(0); }
    if (fit.crest) { const q = 0.125 * Math.sqrt(k), a = new Paint().in('#c9ced2').drum([0, 0], q * 1.3, q * 1.25, sh + 0.05, sh + 0.24 * k, 16).drum([0, 0], q * 1.25, 0.02, sh + 0.24 * k, sh + 0.42 * k, 16).in(fit.crest).drum([0, 0], 0.235 * k, 0.21 * k, hip - 0.24, sh, 14).in('#f1e6cd').box(F0, -0.03, 0.03, 0.2 * k, 0.235 * k, hip, sh - 0.05).box(F0, -0.11, 0.11, 0.2 * k, 0.235 * k, sh - 0.22, sh - 0.16).in(fit.crest).bar([0, sh + 0.4 * k, 0], [0, sh + 0.62 * k, -0.12], 0.05); g.add(mesh(a, ghost)); }
  }
  override put(v: V3 | THREE.Vector3) { super.put(v); this.gait?.reset(); return this; }
  /** The feet as they are now, for checking. */ get steps() { return this.gait; }
  override tick(dt: number) {
    super.tick(dt); const need = Math.max(0, Math.min(1, (this.fit.h + 0.07 - this.over) / (0.42 * this.fit.h))); this.low += (need - this.low) * Math.min(1, dt * (need > this.low ? 11 : 5)); if (this.low < 0.002) this.low = 0; const f = this.fig; if (!f) return; this.t += dt; const p = this.p, t = this.t, soft = Math.min(1, dt * 6), L = f.hips, G = this.gait!, yaw = this.group.rotation.y, k = f.scale;
    G.update(this.pos, yaw, dt, this.low, this.soil); const w = G.go, run = G.run, c = this.low, v = G.v, walk = 1 - run, fwd = Math.max(-1, Math.min(1, G.ahead)), u0 = G.phase, TAU = Math.PI * 2, mid = Math.cos(TAU * (u0 - G.duty / 2)), hop = Math.cos(2 * TAU * (u0 - G.duty / 2)), brisk = Math.min(1, v / 1.2), rest = Math.sin(t * 0.19 + this.t0) * (1 - w), cy = Math.cos(yaw), sy = Math.sin(yaw);
    // The hips rise over the straight leg in a walk and dip into the bent one in a run; they swing to the leg that carries, turn with the stride and sag a little on the other side.
    p.sway = 0.02 * rest + w * (0.02 * walk + 0.008 * run) * mid; p.hipTurn = -w * fwd * (0.075 * walk * brisk + 0.13 * run) * Math.cos(TAU * u0); p.hipRoll = w * (0.05 * walk * brisk + 0.055 * run) * mid + 0.035 * rest; p.twist = w * fwd * (0.07 * walk * brisk + 0.2 * run) * Math.cos(TAU * (u0 - 0.02));
    p.pitch = 0.015 + 0.007 * Math.sin(t * 1.55) + w * fwd * (0.03 * walk * brisk + (0.11 + 0.012 * v) * run) + Math.max(-0.1, Math.min(0.14, G.push * 0.022)); p.lean = -0.025 * rest - w * 0.02 * mid - Math.max(-0.16, Math.min(0.16, G.spin * v * 0.022)); let sink = 0.01 + 0.004 * Math.sin(t * 1.55) + w * ((0.024 - 0.016 * hop * brisk) * walk + (0.05 + 0.03 * hop) * run); let need2 = 0;
    for (const i of [0, 1] as const) { const q = G.feet[i], [z, up] = G.ankle(q.tip, f.ankle * k), dx = q.at.x - this.pos.x + Math.sin(q.yaw) * z, dz = q.at.z - this.pos.z + Math.cos(q.yaw) * z, s = i ? -1 : 1; p.feet[i].set((dx * cy - dz * sy) / k, f.ankle + (q.at.y - this.pos.y + up + q.lift) / k, (dx * sy + dz * cy) / k); p.tip[i] = q.tip - q.slope; const e = q.yaw - yaw; p.toe[i] = Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(e), Math.cos(e))));
      { const hx = s * f.hipWide + p.sway, hy = L - f.hipDrop - sink, a = p.feet[i], x = a.x - hx, y = a.y - hy, z = a.z, d = Math.hypot(x, y, z), m = 0.5 * f.leg; if (d < m && d > 0.01 && c < 0.05) a.set(hx + x * m / d, hy + y * m / d, z * m / d); } // a knee only folds so far
      if (q.air < 0) { const h = Math.hypot(p.feet[i].x - s * f.hipWide - p.sway, p.feet[i].z), l = f.leg * 0.992; need2 = Math.max(need2, L - f.hipDrop - p.feet[i].y - Math.sqrt(Math.max(0.01, l * l - h * h))); } }
    this.sink += (Math.min(0.2 * L, Math.max(0, need2 - sink)) - this.sink) * (1 - Math.exp(-dt * 22)); sink += this.sink; p.drop = sink;
    // Arms swing against the legs: long and easy in a walk, bent and pumping in a run.
    { const [x, y, zs] = f.shoulder, [a1, a2] = f.arm, lean = Math.sin(p.pitch * 0.85) * (y - L), down = (1 - Math.cos(p.pitch * 0.85)) * (y - L); for (const i of [0, 1]) { const s = i ? -1 : 1, front = -Math.cos(TAU * (u0 + i * 0.5 - 0.03)) * fwd, amp = w * (Math.min(0.36, 0.1 + 0.17 * v) * walk + 0.62 * run), th = 0.03 + 0.02 * Math.sin(t * 0.8 + i * 2) + amp * front - (0.3 * run + 0.1 * walk) * w, bend = 0.2 + w * ((0.02 + 0.13 * Math.max(0, front) * brisk) * walk + (1.42 + 0.22 * front) * run), out = 0.05 + 0.012 * Math.sin(t * 0.7 + i) - w * run * (0.05 + 0.1 * Math.max(0, front));
      p.hands[i].set(s * (x + out) + p.sway, y - p.drop - down - a1 * Math.cos(th) - a2 * Math.cos(th + bend) + 0.006, zs + lean - s * x * Math.sin(p.twist) + a1 * Math.sin(th) + a2 * Math.sin(th + bend)); p.elbow[i].set(s * (0.3 + 0.25 * run), 0, -1); } }
    if (this.fit.alive) this.live(p, f, w * Math.max(0, fwd) * (1 - c), run, v / Math.sqrt(9.81 * L * k), u0, sink - w * ((0.024 - 0.016 * hop * brisk) * walk + (0.05 + 0.03 * hop) * run));
    // Eyes and head: towards whoever is near, otherwise idly about.
    let wantY = Math.sin(t * 0.43) * 0.16 + Math.sin(t * 0.17) * 0.12, wantX = Math.sin(t * 0.31) * 0.05; const seen = [0, 0]; let sees = false; if (this.gaze) { const d = V1.copy(this.gaze).sub(this.pos), y = Math.atan2(d.x, d.z) - this.group.rotation.y, a = Math.atan2(Math.sin(y), Math.cos(y)), far = Math.hypot(d.x, d.z); if (Math.abs(a) < 1.7 && far < 5) { wantY = Math.max(-1.05, Math.min(1.05, a)); wantX = Math.max(-0.5, Math.min(0.45, -Math.atan2(d.y - this.tall * 0.92, far))); sees = true; seen[0] = a; seen[1] = wantX; if (this.fit.alive) wantY *= 0.82; } }
    if (this.talking) { wantX += 0.035 * Math.sin(t * 5.1) + 0.03 * Math.sin(t * 2.3); wantY += 0.05 * Math.sin(t * 1.7); } this.turnY += (wantY - this.turnY) * soft; this.turnX += (wantX - this.turnX) * soft; p.look = Math.max(-1.1, Math.min(1.1, this.turnY - p.twist * 0.9)); p.nod = this.turnX; p.tilt = 0.03 * Math.sin(t * 0.37) + (this.talking ? 0.03 * Math.sin(t * 1.3) : 0); if (this.fit.alive) { const q = idle(this.rest), e = (sees ? 0.45 : 1) * (1 - 0.6 * w); p.look += q.look * e; p.nod += q.nod * e; p.tilt = q.tilt * e + (this.talking ? 0.03 * Math.sin(t * 1.3) : 0); }
    if (this.talking) for (const i of [0, 1]) { const k = Math.max(0, Math.sin(t * 1.1 + i * 2.2)) ** 2 * (1 - w) * (i ? 0.55 : 0.8), h = p.hands[i]; h.y += 0.2 * k + 0.02 * k * Math.sin(t * 6); h.z += 0.2 * k; h.x -= (i ? -1 : 1) * 0.05 * k; }
    // The stick fight: the hand and the stick show the side well before the blow lands.
    if (this.side !== null) { const s = this.side, a = this.strike, [x, y] = f.shoulder, h = p.hands[0], g = p.hands[1]; h.set(x * 0.2 + s * 0.17 * (1 - a) + 0.02, y + 0.12 * (1 - a) + (s ? 0 : 0.16 * (1 - a)) - 0.12 * a, 0.39 + 0.07 * a); V1.set(s * (0.95 - 1.15 * a), s ? 0.62 * (1 - a) + 0.12 : 1.2 * (1 - a) + 0.12, 0.25 + 0.9 * a).normalize(); g.copy(h).addScaledVector(V1, -0.13); p.elbow[0].set(1, -0.8, 0.25); p.elbow[1].set(-1, -0.8, 0.25); p.twist = s * 0.3 * (1 - a); p.feet[0].set(0.11, f.ankle, 0.14); p.feet[1].set(-0.11, f.ankle, -0.14); p.tip[0] = p.tip[1] = 0; p.toe[0] = 0.14; p.toe[1] = -0.3; p.hipTurn = p.hipRoll = 0; this.gait!.reset(); p.drop = 0.045; p.pitch = 0.06 + 0.1 * a; p.grip = 1;
      V2.copy(h).addScaledVector(V3.set(0, -0.03, 0.035), 1); this.stick.position.copy(V2).multiplyScalar(f.scale); this.stick.quaternion.setFromUnitVectors(V3.set(0, 0, 1), V1); } else p.grip = 0.32;
    // Under a low roof: down on bent knees, back folded over, hands ready to touch the floor.
    if (!this.fit.alive) p.fold = 0; if (c > 0) {
      const e = c * c * (3 - 2 * c), [sx, sy] = f.shoulder; p.drop += 0.56 * L * e; p.fold += (0.5 - p.fold) * e; p.pitch += 1.12 * e; p.nod -= 0.1 * e; const y = L - p.drop + Math.cos(p.pitch * 0.85) * (sy - L), z = Math.sin(p.pitch * 0.85) * (sy - L);
      for (const i of [0, 1]) { const s = i ? -1 : 1, a = -Math.cos((u0 + i * 0.5) * TAU) * w; p.feet[i].x += s * 0.045 * e; p.feet[i].z += 0.06 * e; p.tip[i] += 0.3 * e; p.feet[i].y += 0.035 * e; V1.set(s * (sx + 0.03), Math.max(0.13, y - f.reach * 0.78), z + 0.16 + 0.1 * a); p.hands[i].lerp(V1, e); p.elbow[i].set(s * (0.35 + 0.35 * e), 0, -1); }
    }
    f.pose(p); this.blink -= dt; if (this.blink < -0.22) this.blink = 1.5 + Math.random() * 4; const lid = 0.07 + 0.2 * Math.min(1, this.fit.age ?? 0), b = Math.max(lid, this.blink < 0 ? Math.sin(Math.min(1, -this.blink / 0.2) * Math.PI) : 0), jaw = this.talking ? Math.max(0, 0.16 + 0.16 * Math.sin(t * 13) + 0.12 * Math.sin(t * 21.7 + 1)) : 0; this.smile += ((this.gaze || this.talking ? 0.22 : 0.06) * (this.fit.age && this.fit.age > 0.9 ? 0.3 : 1) - this.smile) * soft * 0.5;
    if (this.fit.alive) { this.feel(f, dt, sees ? seen : null, p.look, p.nod); return; }
    f.mood({ blinkL: b, blinkR: b, jaw, smileL: this.smile, smileR: this.smile * 0.85, browIn: this.talking ? 0.2 + 0.2 * Math.sin(t * 1.9) : 0 });
  }
  private t0 = Math.random() * 6;
  /** Body and arms from the recorded stride, or from standing about. go: how much they are under way; sink: how far the legs already bring the hips down. */
  private live(p: Pose, f: Figure, go: number, run: number, pace: number, phase: number, sink: number) {
    const m = stride(phase, pace, run), q = idle(this.rest), [x, y, z] = f.shoulder, [a1, a2] = f.arm, L = f.hips, still = 1 - this.gait!.go, put = (k: 'sway' | 'hipTurn' | 'hipRoll' | 'twist' | 'pitch' | 'lean', moving: number, standing: number) => { p[k] += (standing - p[k]) * still; p[k] += (moving - p[k]) * go; };
    const push = Math.max(-0.1, Math.min(0.14, this.gait!.push * 0.022)), turn = Math.max(-0.16, Math.min(0.16, this.gait!.spin * this.gait!.v * 0.022));
    put('sway', m.sway * L, q.sway * 0.85); put('hipTurn', m.hipTurn, q.hipTurn); put('hipRoll', m.hipRoll, q.hipRoll); put('twist', m.twist, q.twist); put('pitch', m.pitch + push, 0.015 + q.pitch); put('lean', m.lean - turn, q.lean); p.fold = m.fold * go; p.drop += (sink + (0.02 + 0.03 * run) * L - m.bob * L - p.drop) * go - q.rise * still;
    for (const i of [0, 1]) {
      const s = i ? -1 : 1; TURN.setFromEuler(EUL.set(p.pitch, p.twist, p.lean, 'XYZ')); V1.set(s * x, y - L, z).applyQuaternion(TURN); V1.x += p.sway; V1.y += L - p.drop; // the shoulder
      const th = 0.03 + q.arm[i], b = th + q.bend[i], out = 0.05 + q.out[i] * 0.5; V2.set(s * out + V1.x, V1.y - a1 * Math.cos(th) - a2 * Math.cos(b), V1.z + a1 * Math.sin(th) + a2 * Math.sin(b)); p.hands[i].lerp(V2, still);
      V2.fromArray(m.hand[i]).multiplyScalar(a1 + a2).applyQuaternion(TURN).add(V1); p.hands[i].lerp(V2, go); V3.fromArray(m.elbow[i]).addScaledVector(V2.fromArray(m.hand[i]), -0.55).multiplyScalar(3).add(V2.set(s * 0.15, 0, -0.5)).applyQuaternion(TURN); p.elbow[i].lerp(V3, go);
    }
  }
  /** The face: eyes that find you before the head does, and lids, cheeks, brows and lips that go with them. */
  private feel(f: Figure, dt: number, seen: number[] | null, look: number, nod: number) {
    const e = this.eyes, t = this.t, q = idle(this.rest), k = 1 - Math.exp(-dt * 22), talk = this.talking; e.step(dt, seen ? 1 : 0); this.rest += dt; const lim = (a: number) => Math.max(-0.85, Math.min(0.85, a));
    this.ex += ((seen ? lim((look - seen[0]) / 0.6) : 0) - this.ex) * k; this.ey += ((seen ? lim((nod - seen[1]) / 0.5) : 0) - this.ey) * k; const x = lim(this.ex + e.x * (seen ? 0.6 : 1)), y = lim(this.ey + e.y * (seen ? 0.6 : 1) - 0.055 * e.blink), open = 1 - e.blink;
    this.smile += ((seen || talk ? 0.24 : 0.07) - this.smile) * Math.min(1, dt * 3); const say = talk ? Math.max(0, Math.sin(t * 2.7) * 0.5 + 0.7) : 0, jaw = talk ? Math.max(0, 0.14 + 0.15 * Math.sin(t * 13) + 0.12 * Math.sin(t * 21.7 + 1)) * say : 0.01, lift = talk ? Math.max(0, Math.sin(t * 1.9)) ** 3 * 0.35 : 0;
    f.mood({ blinkL: Math.max(0.03 + 0.12 * Math.max(0, -y), e.blink), blinkR: Math.max(0.03 + 0.12 * Math.max(0, -y), e.blink * 0.98), lookR: Math.max(0, x) * open, lookL: Math.max(0, -x) * open, lookU: Math.max(0, y) * open, lookD: Math.max(0, -y) * open, squint: q.cheek + 0.12 * e.squeeze + 0.3 * this.smile, jaw, round: talk ? Math.max(0, Math.sin(t * 7.3 + 0.6)) * 0.3 * say : 0, wide: talk ? Math.max(0, Math.sin(t * 9.1 + 2)) * 0.16 * say : 0, smileL: this.smile + q.corner, smileR: this.smile * 0.86 + q.corner, browIn: q.brow + (talk ? 0.12 : 0) + lift * 0.6, browUp: q.brow + lift });
  }
  /** Stick pose for the duel: -1 left, 0 above, 1 right, null for none. */
  swing(side: number | null, t = 0) { this.side = side; this.strike = Math.max(0, Math.min(1, t)); this.stick.visible = side !== null; }
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), TURN = new THREE.Quaternion(), EUL = new THREE.Euler();
/** Hats, in metres round the middle of a head of size 1. */
const CAPS: Record<'flat' | 'sun' | 'helmet', () => THREE.BufferGeometry> = {
  sun: strawHat,
  flat: () => new Clay().in('#5a5c50', CLOTH).egg([0, 0.078, -0.02], [0.1, 0.046, 0.112], 0.02).egg([0, 0.066, 0.02], [0.088, 0.032, 0.09], 0.03).egg([0, 0.056, 0.088], [0.06, 0.006, 0.05], 0.012).geometry(0.0062),
  helmet: () => new Clay().in('#e8e5dc', HARD).egg([0, 0.07, -0.012], [0.092, 0.085, 0.106], 0.02).egg([0, 0.062, 0.078], [0.09, 0.012, 0.045], 0.02).egg([0, -0.045, 0], [0.13, 0.1, 0.15], 0.01, true).geometry(0.0062),
};
export class Dog extends Actor {
  private body = new THREE.Group(); private head = new THREE.Group(); private tail = new THREE.Group(); private eyes = new THREE.MeshBasicMaterial({ color: '#ff3018', fog: false }); private pose = 0; private glow = new THREE.SpriteMaterial({ map: ember(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); private fur: ReturnType<typeof paper>;
  mood: 'sit' | 'stand' | 'lie' = 'sit'; wag = 0; calm = 0;
  constructor() {
    super(); const c = '#131215', m = this.fur = paper({ vertex: true, kind: 'body' }), add = (p: Clay, to: THREE.Object3D, cell = 0.014) => { const o = new THREE.Mesh(p.geometry(cell), m); o.castShadow = o.receiveShadow = true; to.add(o); }, fur = () => new Clay().in(c, HAIR);
    add(fur().egg([0, -0.01, 0.24], [0.165, 0.225, 0.24]).limb([0, 0.02, 0.2], [0, 0.03, -0.32], 0.17, 0.135, 0.08).egg([0, 0.0, -0.34], [0.14, 0.17, 0.17], 0.08).limb([0, 0.07, 0.34], [0, 0.34, 0.56], 0.15, 0.1, 0.1).egg([-0.115, -0.02, 0.29], [0.07, 0.16, 0.1], 0.06).egg([0.115, -0.02, 0.29], [0.07, 0.16, 0.1], 0.06), this.body);
    const h = fur().egg([0, 0.01, -0.01], [0.098, 0.092, 0.115]).limb([0, -0.015, 0.07], [0, -0.035, 0.235], 0.063, 0.045, 0.04).limb([0, -0.06, 0.05], [0, -0.078, 0.2], 0.04, 0.028, 0.02).egg([-0.045, 0.058, 0.07], [0.028, 0.017, 0.03], 0.02).egg([0.045, 0.058, 0.07], [0.028, 0.017, 0.03], 0.02);
    for (const s of [-1, 1]) h.limb([s * 0.075, 0.075, -0.03], [s * 0.125, 0.0, -0.015], 0.032, 0.03, 0.015, 0.5).limb([s * 0.125, 0.0, -0.015], [s * 0.128, -0.07, 0.0], 0.03, 0.016, 0.02, 0.5).egg([s * 0.047, 0.036, 0.112], [0.017, 0.012, 0.014], 0.012, true); h.in('#050506', HARD).egg([0, -0.012, 0.275], [0.026, 0.02, 0.018], 0.008); add(h, this.head, 0.0085);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 14, 10), this.eyes); e.position.set(s * 0.045, 0.036, 0.094); const h = new THREE.Sprite(this.glow); h.position.copy(e.position).setZ(0.12); h.scale.setScalar(0.17); this.head.add(e, h); }
    this.head.position.set(0, 0.4, 0.64); this.body.add(this.head); add(fur().limb([0, 0, 0], [0, 0.03, -0.24], 0.042, 0.04, 0.03).limb([0, 0.03, -0.24], [0, 0.13, -0.48], 0.04, 0.012, 0.04), this.tail); this.tail.position.set(0, 0.06, -0.46); this.body.add(this.tail);
    for (const [x, z] of [[-0.1, 0.3], [0.1, 0.3], [0.1, -0.36], [-0.1, -0.36]]) { const l = new THREE.Group(), back = z < 0; l.position.set(x, 0.74, z); const p = fur(); if (back) p.egg([0, -0.06, 0.02], [0.062, 0.17, 0.115]).limb([0, -0.18, 0.04], [0, -0.42, -0.07], 0.06, 0.034, 0.05).limb([0, -0.42, -0.07], [0, -0.68, 0.0], 0.034, 0.03, 0.03); else p.limb([0, 0.02, 0], [0, -0.36, -0.015], 0.066, 0.042, 0.05).limb([0, -0.36, -0.015], [0, -0.68, 0.01], 0.04, 0.032, 0.03); p.egg([0, -0.705, 0.045], [0.044, 0.034, 0.065], 0.03); for (const t of [-1, 0, 1]) p.egg([t * 0.024, -0.712, 0.092], [0.015, 0.022, 0.026], 0.008); add(p, l); this.group.add(l); this.limbs.push(l); }
    this.group.add(this.body);
  }
  /** 0: burning eyes, 1: brown ones. */
  soften(k: number) { this.calm += (k - this.calm) * 0.02; this.eyes.color.set('#ff3018').lerp(new THREE.Color('#5a3416'), this.calm); this.glow.opacity = Math.max(0, 1 - this.calm * 1.6); this.fur.color.setScalar(1 + this.calm * 1.6); }
  override tick(dt: number) {
    super.tick(dt); const want = this.mood === 'stand' || this.speed > 0.4 ? 0 : this.mood === 'sit' ? 1 : 2; this.pose += Math.sign(want - this.pose) * Math.min(Math.abs(want - this.pose), dt * 1.4);
    const s = Math.max(0, 1 - Math.abs(this.pose - 1)), l = Math.max(0, this.pose - 1), b = this.body, t = performance.now() / 1000;
    // Sitting: chest up on straight front legs, haunches down. Lying: flat, front legs stretched forward.
    b.position.set(0, 0.8 - 0.2 * s - 0.56 * l + 0.008 * Math.sin(t * 2), -0.05 * s); b.rotation.x = -0.75 * s; this.head.rotation.x += (0.75 * s + 0.1 * l + (this.want ?? 0) - this.head.rotation.x) * Math.min(1, dt * 3);
    const [f0, f1, b0, b1] = this.limbs; for (const f of [f0, f1]) { f.position.set(f.position.x, 0.74 - 0.62 * l, 0.3 - 0.12 * s); if (l > 0) f.rotation.x = -1.52 * l; } for (const h of [b0, b1]) { h.position.set(h.position.x, 0.74 - 0.62 * Math.min(1, s + l), -0.36 + 0.02 * s - 0.08 * l); if (s + l > 0.01) h.rotation.x = -1.5 * Math.min(1, s + l); h.scale.y = 1 - 0.4 * Math.min(1, s + l); }
    this.tail.rotation.set(-0.7 - 0.3 * s, Math.sin(t * 9) * 0.6 * this.wag, 0);
  }
  want?: number; look = false;
}

/** A grown-up walking a regular round. Pure enough to test. */
export class Watch {
  seen = 0; private leg = 0; private wait = 0; private ray = new THREE.Ray();
  constructor(readonly who: Person, public path: V3[], private bvh: MeshBVH, private range = 13) {}
  reset() { this.seen = 0; this.leg = 0; this.wait = 0; if (this.path[0]) this.who.put(this.path[0]); }
  /** Can they see a child standing here? Crouching, and a covered lantern, make you harder to spot. */
  sees(at: THREE.Vector3, h: number, lit: boolean) {
    const p = this.who.pos, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz), r = this.range * (h < 1 ? 0.6 : 1) * (lit ? 1.25 : 1);
    if (d > r || Math.abs(at.y - p.y) > 2.2) return 0; const a = this.who.group.rotation.y, dot = (Math.sin(a) * dx + Math.cos(a) * dz) / Math.max(d, 0.01); if (dot < 0.5 && d > 1.3) return 0;
    this.ray.origin.set(p.x, p.y + 1.55, p.z); const t = new THREE.Vector3(at.x, at.y + h * 0.85, at.z), L = this.ray.origin.distanceTo(t); this.ray.direction.copy(t).sub(this.ray.origin).normalize();
    const hit = this.bvh.raycastFirst(this.ray, THREE.DoubleSide); if (hit && hit.distance < L - 0.3) return 0; return 1.25 - d / r;
  }
  /** Returns true once they are certain. */
  step(dt: number, at: THREE.Vector3, h: number, lit: boolean) {
    const s = this.sees(at, h, lit); this.seen = Math.max(0, Math.min(1, this.seen + (s > 0 ? s * 1.1 : -0.35) * dt));
    if (s > 0.6 || (this.seen > 0.1 && s > 0)) this.who.steer(at.x, at.z, dt, 4);
    else if (this.wait > 0) this.wait -= dt;
    else if (this.path.length) { const t = this.path[this.leg]; const p = this.who.pos; if (this.who.toward({ x: t[0], y: t[1], z: t[2] }, Math.min(1.25, 0.25 + Math.sqrt(3 * Math.hypot(t[0] - p.x, t[2] - p.z))), dt) < 0.15) { this.leg = (this.leg + 1) % this.path.length; this.wait = 1.2; } }
    this.who.tick(dt); return this.seen >= 1;
  }
}

/** Friends walk exactly where you walked, a few steps behind, so stairs and crawls just work. */
export class Trail {
  private pts: THREE.Vector3[] = [];
  reset(p: THREE.Vector3, back?: V2) { this.pts = []; if (back) for (let i = 0; i < 6; i++) this.pts.push(new THREE.Vector3(p.x + back[0] * (1 - i / 6), p.y, p.z + back[1] * (1 - i / 6))); this.pts.push(p.clone()); }
  add(p: THREE.Vector3) { const l = this.pts[this.pts.length - 1]; if (!l || l.distanceTo(p) > 0.35) { this.pts.push(p.clone()); if (this.pts.length > 160) this.pts.shift(); } }
  /** Where a follower at p should head to stay this far back: null if already close enough. Returns the metres still to go. */
  next(p: THREE.Vector3, you: THREE.Vector3, back: number, out: THREE.Vector3, clear: (to: THREE.Vector3) => boolean = () => false): number | null {
    if (p.distanceTo(you) <= back + 0.2 && Math.abs(p.y - you.y) < 1) return null; const l = this.pts; let at = -1, near = 0, low = 1e9; for (let i = l.length - 1; i >= 0; i--) { const h = Math.hypot(l[i].x - p.x, l[i].z - p.z), dy = Math.abs(l[i].y - p.y); if (dy < 0.6 && h < 0.3) { at = i; break; } if (h + dy < low) { low = h + dy; near = i; } }
    // Off the path, perhaps because someone else stands on it: join it as far along as you can walk straight to.
    let join = false; if (at < 0) for (let i = l.length - 1; i >= 0; i--) if (Math.abs(l[i].y - p.y) < 0.6 && Math.hypot(l[i].x - p.x, l[i].z - p.z) < 1.4 && clear(l[i])) { at = i; join = true; break; }
    if (at < 0) { out.copy(l[near]); return low; } let left = at < l.length - 1 ? you.distanceTo(l[l.length - 1]) : you.distanceTo(p); for (let i = at; i < l.length - 1; i++) left += l[i].distanceTo(l[i + 1]);
    if (left <= back + 0.2) return null; const hit = l[at], then = l[at + 1], on = !join && (Math.hypot(hit.x - p.x, hit.z - p.z) < 0.15 || !!then && Math.hypot(then.x - p.x, then.z - p.z) < Math.hypot(then.x - hit.x, then.z - hit.z)); out.copy(l[Math.min(on ? at + 1 : at, l.length - 1)]); return left - back;
  }
  /** How many metres back along your path this place is, for somebody up to `wide` to a side of it: null if it is not by the path. */
  along(p: THREE.Vector3, you: THREE.Vector3, wide: number): number | null {
    let a = you, d = 0, best: number | null = null, low = wide + 0.9; for (let i = this.pts.length - 1; i >= 0; i--) { const b = this.pts[i], x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z), t = l < 1e-4 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (l * l))), h = Math.hypot(a.x + x * t - p.x, a.z + z * t - p.z), full = a.distanceTo(b);
      if (Math.abs(a.y + (b.y - a.y) * t - p.y) < 0.6 && h < low - 0.02) { low = h; best = d + full * t; } else if (best !== null && low < wide + 0.25 && d > best + 1.5) break; d += full; if (d > 16) break; a = b; } return best;
  }
  /** The point this many metres back along your path. */
  behind(p: THREE.Vector3, d: number, out = new THREE.Vector3()) {
    let a = p; for (let i = this.pts.length - 1; i >= 0; i--) { const b = this.pts[i], l = a.distanceTo(b); if (l >= d) return out.copy(a).lerp(b, d / l); d -= l; a = b; } return out.copy(a);
  }
}
