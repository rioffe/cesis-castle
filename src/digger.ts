// The archaeologist at work: she trowels and brushes in the trench, takes the earth up to be sieved, studies what was in it under a glass, and writes it all down.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DIG, TRENCH, type V2 } from './layout';
import { ground } from './terrain';
import { hash } from './build';
import { paper } from './look';
import type { Person } from './people';
import type { Figure, Pose } from './humanoit';
import type { Soft } from './player';

export type Job = 'trowel' | 'sieve' | 'study' | 'write' | 'survey' | 'brush';
type Spot = Exclude<keyof typeof DIG, 'table' | 'heap' | 'gap'>;
interface Task { job: Job; at: Spot; face: V2; secs: number; kneel?: boolean }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Her round, over and over. */
export const ROUND: Task[] = [
  { job: 'trowel', at: 'trowel', face: [DIG.trowel[0] - 2, DIG.trowel[1]], secs: 17, kneel: true },
  { job: 'sieve', at: 'sieve', face: DIG.heap.c, secs: 14 },
  { job: 'study', at: 'bench', face: DIG.table, secs: 15 },
  { job: 'write', at: 'bench', face: DIG.table, secs: 13 },
  { job: 'survey', at: 'rim', face: TRENCH.c, secs: 13 },
  { job: 'brush', at: 'brush', face: [DIG.brush[0], DIG.brush[1] + 2], secs: 16, kneel: true },
];
/** Where one can walk straight from one place to the next. */
const WAYS: [Spot, Spot][] = [['trowel', 'brush'], ['trowel', 'inside'], ['brush', 'inside'], ['inside', 'step'], ['step', 'slope'], ['slope', 'top'], ['top', 'bench'], ['top', 'meet'], ['bench', 'rim'], ['rim', 'sieve'], ['bench', 'sieve']];
export function route(from: Spot[], to: Spot): Spot[] {
  const come = new Map<Spot, Spot | null>(from.map(s => [s, null])), line = [...from];
  for (const s of line) { if (s === to) break; for (const [a, b] of WAYS) for (const [p, q] of [[a, b], [b, a]]) if (p === s && !come.has(q)) { come.set(q, s); line.push(q); } }
  const out: Spot[] = []; for (let s: Spot | null = to; s; s = come.get(s) ?? null) out.unshift(s); return out;
}
/** Where the table keeps people off. */
export const TABLE: { x: number; z: number; r: number }[] = [-0.5, 0, 0.5].map(u => ({ x: DIG.table[0] + u, z: DIG.table[1], r: 0.33 }));

// ---- What she uses. Each is made about the place where the hand holds it; +z is the way it points.
const tint = (g: THREE.BufferGeometry, c: string) => { const o = g.index ? g.toNonIndexed() : g, k = new THREE.Color(c), n = o.attributes.position.count; o.deleteAttribute('uv'); o.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [k.r, k.g, k.b][i % 3]), 3)); return o; };
const rod = (r0: number, r1: number, z0: number, z1: number, c: string, n = 12) => { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, n); g.rotateX(Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2); return tint(g, c); };
const slab = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, turn = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateZ(turn); g.translate(x, y, z); return tint(g, c); };
const lathe = (p: [number, number][], c: string, n = 24) => tint(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n), c);
const tools = {
  trowel() { const s = new THREE.Shape([[-0.012, 0], [-0.042, 0.03], [0, 0.135], [0.042, 0.03], [0.012, 0]].map(q => new THREE.Vector2(...q as [number, number]))), g = new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, -0.018, 0.115); return [rod(0.012, 0.014, -0.055, 0.0, '#8a5a34'), rod(0.014, 0.01, 0, 0.055, '#8a5a34'), rod(0.005, 0.005, 0.05, 0.1, '#777b7d'), slab(0.008, 0.022, 0.03, 0, -0.008, 0.108, '#777b7d'), tint(g, '#a3a8aa')]; },
  brush() { return [rod(0.007, 0.011, -0.09, 0.02, '#c49a5a'), rod(0.011, 0.014, 0.02, 0.05, '#c49a5a'), rod(0.016, 0.018, 0.05, 0.075, '#9b9da0'), rod(0.018, 0.027, 0.075, 0.13, '#d9cba4'), rod(0.027, 0.012, 0.13, 0.145, '#cbb98c')]; },
  /** Open, lying on the hand: x along the lines, y up from the page, z towards the top of the page. */
  book() { const o = [slab(0.232, 0.004, 0.166, 0, -0.004, 0, '#5b2f2a')]; for (const s of [-1, 1]) { o.push(slab(0.106, 0.008, 0.156, s * 0.056, 0.004, 0, '#f0ead8', s * 0.06)); for (let i = 0; i < (s < 0 ? 11 : 6); i++) o.push(slab(0.055 + 0.03 * hash(i + s * 9), 0.0006, 0.0022, s * 0.056 + 0.006 * (hash(i + 4) - 0.5), 0.0088, 0.064 - i * 0.0112, '#4a5672', s * 0.06)); } o.push(slab(0.04, 0.0006, 0.0016, 0.056, 0.0088, -0.02, '#7a5f4a', 0.06), slab(0.0016, 0.0006, 0.034, 0.04, 0.0085, -0.036, '#7a5f4a', 0.06), slab(0.0016, 0.0006, 0.034, 0.074, 0.0095, -0.036, '#7a5f4a', 0.06), slab(0.036, 0.0006, 0.0016, 0.056, 0.0088, -0.052, '#7a5f4a', 0.06)); return o; },
  pencil() { return [rod(0.0042, 0.0042, -0.09, 0.05, '#c9952f', 6), rod(0.0042, 0.001, 0.05, 0.066, '#e3cba0', 6), rod(0.0044, 0.0044, -0.098, -0.09, '#b8392c', 6)]; },
  sherd() { const R = 0.13, o: THREE.BufferGeometry[] = [], pts = (r: number, k: number) => Array.from({ length: 7 }, (_, i) => { const a = 0.32 * (i / 6 - 0.5) * 1.6, top = [0.03, 0.041, 0.036, 0.043, 0.039, 0.044, 0.034][i], low = [-0.022, -0.034, -0.04, -0.031, -0.038, -0.028, -0.02][i]; return V(Math.sin(a) * r, k ? top : low, Math.cos(a) * r - R); }), put = (a: THREE.Vector3[], b: THREE.Vector3[], c: string) => { const p: number[] = []; for (let i = 0; i < 6; i++) p.push(...a[i].toArray(), ...a[i + 1].toArray(), ...b[i + 1].toArray(), ...a[i].toArray(), ...b[i + 1].toArray(), ...b[i].toArray()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); o.push(tint(g, c)); };
    const oL = pts(R, 0), oH = pts(R, 1), iL = pts(R - 0.008, 0), iH = pts(R - 0.008, 1); put(oL, oH, '#4f7a5a'); put(iH, iL, '#b0724c'); put(oH, iH, '#9a5c3c'); put(iL, oL, '#9a5c3c'); const band = (h: number, c: string) => { const a = pts(R + 0.0006, 0), b = pts(R + 0.0006, 0); a.forEach(v => v.setY(h)); b.forEach(v => v.setY(h + 0.006)); put(a, b, c); }; band(0.01, '#d9c27a'); band(-0.008, '#d9c27a'); return o; },
  loupe() { const t = new THREE.TorusGeometry(0.033, 0.0035, 8, 28); t.translate(0, 0, 0.09); return [tint(t.rotateY(0), '#b08a3e'), rod(0.0075, 0.006, -0.05, 0.054, '#3a2a20')]; },
  sieve() { const o = [lathe([[0.17, 0.07], [0.17, 0], [0.163, 0], [0.163, 0.07], [0.17, 0.07]], '#b08d5e', 32)]; for (let i = -6; i <= 6; i++) { const u = i * 0.024, l = 2 * Math.sqrt(0.163 ** 2 - u * u); o.push(slab(0.0022, 0.0022, l, u, 0.004, 0, '#8d8f8f'), slab(l, 0.0022, 0.0022, 0, 0.006, u, '#8d8f8f')); } return o; },
  bucket() { const o = [lathe([[0, 0.012], [0.108, 0.012], [0.142, 0.262], [0.147, 0.266], [0.147, 0.256], [0.112, 0], [0, 0]], '#8f9799', 28)], h = new THREE.TorusGeometry(0.146, 0.0035, 6, 24, Math.PI); h.translate(0, 0.25, 0); o.push(tint(h, '#5f6567'), rod(0.011, 0.011, -0.05, 0.05, '#8a5a34').rotateY(Math.PI / 2).translate(0, 0.396, 0)); return o; },
};
type Tool = keyof typeof tools;
const Y = V(0, 1), Z = V(0, 0, 1), A = V(), B = V(), C = V(), D = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
/** Turns a thing so that its z points one way and its y as near as can be another. */
const aim = (o: THREE.Object3D, z: THREE.Vector3, y: THREE.Vector3) => { C.copy(z).normalize(); B.crossVectors(y, C).normalize(); A.crossVectors(C, B); o.quaternion.setFromRotationMatrix(M.makeBasis(B, A, C)); };

export class Digger {
  /** What she is doing: walking, bending to put down or take up the bucket, working, or giving somebody her attention. */ state: 'walk' | 'turn' | 'put' | 'work' | 'take' = 'turn';
  n = 0; /** Seconds into the work, and how far she has got into its pose. */ t = 0; deep = 0; private stoop = 0; private path: Spot[] = []; private last: Spot = 'trowel'; private called = false; private clock = 0; private glance = 0; private held = true;
  private hand: Partial<Record<Tool, THREE.Mesh>> = {}; readonly bucket: THREE.Mesh; private rest: THREE.Mesh; private load: THREE.Mesh; private crumbs: THREE.InstancedMesh; readonly things: Soft[];
  constructor(readonly who: Person, scene: THREE.Object3D, there: () => boolean) {
    const mat = paper({ vertex: true, double: true, rough: 0.7 }), make = (k: Tool) => { const m = new THREE.Mesh(mergeGeometries(tools[k]())!, mat); m.castShadow = m.receiveShadow = true; m.visible = false; return m; };
    for (const k of ['trowel', 'brush', 'book', 'pencil', 'sherd', 'loupe', 'sieve'] as const) who.group.add(this.hand[k] = make(k)); this.bucket = make('bucket'); this.rest = make('sieve'); scene.add(this.bucket, this.rest);
    const soil = (r: number, h: number) => { const g = new THREE.SphereGeometry(r, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.12 * Math.sin(p.getX(i) * 90 + 1) * Math.cos(p.getZ(i) * 80); p.setXYZ(i, p.getX(i), p.getY(i) * h / r * k, p.getZ(i)); } g.computeVertexNormals(); return tint(g, '#5d4632'); };
    this.load = new THREE.Mesh(soil(0.128, 0.07), mat); this.load.position.y = 0.19; this.bucket.add(this.load); const inSieve = new THREE.Mesh(soil(0.12, 0.035), mat); inSieve.position.y = 0.008; this.hand.sieve!.add(inSieve);
    const [x, z] = DIG.sieve, sx = x + 0.75, sz = z + 0.45; this.rest.position.set(sx, ground(sx, sz) + 0.16, sz); this.rest.rotation.set(-1.15, 0.4, 0);
    this.crumbs = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.006), paper({ color: '#4d3826', rough: 1 }), 60); this.crumbs.frustumCulled = false; this.crumbs.visible = false; who.group.add(this.crumbs);
    this.things = TABLE.map(t => ({ pos: V(t.x, ground(t.x, t.z), t.z), r: t.r, on: there })); who.act = (p, f) => this.pose(p, f); who.after = f => this.hold(f); this.reset();
  }
  get task() { return ROUND[this.n]; }
  /** Puts her at work somewhere in her round. */
  reset(n = 0) { this.n = n; this.t = this.stoop = 0; this.deep = 1; this.state = 'work'; this.called = false; this.path = []; const s = this.task.at, p = DIG[s]; this.last = s; this.who.put([p[0], ground(...p), p[1]]); this.who.group.rotation.y = Math.atan2(this.task.face[0] - p[0], this.task.face[1] - p[1]); this.held = false; this.stand(); }
  private stand() { const a = this.who.group.rotation.y, p = this.who.pos, side = this.task.kneel ? 0.62 : 0.42, on = this.task.kneel ? 0.1 : 0.12, x = p.x + Math.cos(a) * side + Math.sin(a) * on, z = p.z - Math.sin(a) * side + Math.cos(a) * on; this.bucket.position.set(x, ground(x, z), z); this.bucket.rotation.set(0, a, 0); }
  private go(to: Spot) { this.path = route(this.path.length ? [this.last, this.path[0]] : [this.last], to); this.state = 'walk'; if (this.path[0] === this.last && this.path.length > 1) this.path.shift(); }
  /** you: where the player is; call: she is wanted for a talk; busy: she is in one. */
  step(dt: number, you: THREE.Vector3, call: boolean, busy = false) {
    const { who } = this, p = who.pos, on = who.group.visible; this.bucket.visible = this.rest.visible = on; if (!on) return; const dy = Math.abs(you.y - p.y), far = Math.hypot(you.x - p.x, you.z - p.z), meet = DIG.meet;
    this.clock += dt; const want = busy || call && dy < 3 && (far < 3.6 || Math.hypot(you.x - meet[0], you.z - meet[1]) < 4.5); if (want !== this.called) { this.called = want; if (!want && this.state === 'walk') this.go(this.task.at); }
    // Up from what she was at, and to where she can be talked to
    const down = (this.state === 'work' && !want) ? 1 : 0; this.deep = clamp(this.deep + (down ? dt : -dt) / (this.task.kneel ? 1.3 : 0.75)); this.glance += (((!want && far < 5 && this.state === 'work' && this.clock % 9 < 1.7) ? 1 : 0) - this.glance) * Math.min(1, dt * 4);
    if (want) { if (this.deep > 0) { who.tick(dt); return; }
      if (this.stoop > 0) { this.lower(dt); who.tick(dt); return; }
      const away = Math.hypot(p.x - meet[0], p.z - meet[1]); if (!busy && far > (this.state === 'walk' ? 2 : 2.7) && away > 0.3) { if (this.state !== 'walk' || this.path[this.path.length - 1] !== 'meet') this.go('meet'); this.walk(dt); } else who.attend(you.x, you.z, dt); who.tick(dt); return; }
    const home = DIG[this.task.at]; if (this.state !== 'walk' && Math.hypot(p.x - home[0], p.z - home[1]) > 0.5) this.go(this.task.at); // she was called away: back to it
    if (this.state === 'walk') { if (this.path.length) this.walk(dt); else this.state = 'turn'; }
    else if (this.state === 'turn') { const [x, z] = this.task.face, e = Math.atan2(x - p.x, z - p.z) - who.group.rotation.y; if (Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) > 0.06) who.steer(x, z, dt, 3); else { this.state = this.held ? 'put' : 'work'; this.stoop = 0; } }
    else if (this.state === 'put' || this.state === 'take') { if (this.lower(dt)) { if (this.state === 'put') this.state = 'work'; else { const was = this.task; this.n = (this.n + 1) % ROUND.length; if (this.task.at === was.at) this.state = 'turn'; else this.go(this.task.at); } } }
    else { if (this.deep >= 1) this.t += dt; if (this.t > this.task.secs) { this.deep -= 2 * dt / (this.task.kneel ? 1.3 : 0.75); if (this.deep <= 0) { this.deep = 0; this.t = 0; const next = ROUND[(this.n + 1) % ROUND.length]; if (next.at === this.task.at) this.n = (this.n + 1) % ROUND.length; else { this.state = 'take'; this.stoop = 0; } } } }
    who.tick(dt);
  }
  /** Bends down to the bucket and comes up again; at the lowest it changes between hand and ground. True when done. */
  private lower(dt: number) { const was = this.stoop; this.stoop = Math.min(2, this.stoop + dt / 0.75); if (was < 1 && this.stoop >= 1) { if (this.state === 'take') this.held = true; else if (this.held) { this.held = false; this.stand(); } } if (this.stoop < 2) return false; this.stoop = 0; return true; }
  private walk(dt: number) {
    const { who } = this, p = who.pos, q = DIG[this.path[0]], end = this.path.length === 1, d = Math.hypot(q[0] - p.x, q[1] - p.z); A.set(q[0], p.y, q[1]); who.toward(A, end ? Math.min(1.25, 0.3 + Math.sqrt(3 * d)) : 1.25, dt); p.y = ground(p.x, p.z);
    if (Math.hypot(q[0] - p.x, q[1] - p.z) < (end ? 0.05 : 0.2)) { this.last = this.path.shift()!; }
  }

  // ---- How she holds herself. Lengths in the body's own measure; hand 0 is the left one, on her +x side.
  private pose(p: Pose, f: Figure) {
    const k = ease(0, 1, this.deep), t = this.t, c = this.clock, job = this.task.job, [sx, sy] = f.shoulder, L = f.hips, look = p.look, nod = p.nod; p.grip = 0.32;
    // The bucket in her left hand, and down to it
    if (this.held) { const h = p.hands[0]; h.x = sx + 0.11; h.z = h.z * 0.35 + 0.02; h.y = sy - p.drop - (f.arm[0] + f.arm[1]) * 0.97; p.lean += 0.05; p.elbow[0].set(0.4, 0, -1); }
    const s = this.stoop <= 1 ? ease(0, 1, this.stoop) : ease(2, 1, this.stoop); if (s > 0 && (this.state === 'put' || this.state === 'take')) { p.drop += 0.2 * s; p.pitch += 0.85 * s; p.fold += 0.35 * s; p.nod += 0.2 * s; const h = p.hands[0], side = (this.task.kneel ? 0.62 : 0.42) / f.scale - 0.02; h.lerp(A.set(side - (this.task.kneel ? 0.16 : 0), 0.45, 0.16), s); p.elbow[0].set(0.6, 0.2, -1); p.lean -= (this.task.kneel ? 0.3 : 0.12) * s; p.hands[1].lerp(A.set(-0.16, L * 0.62, 0.3), s); }
    if (k <= 0) return; const to = (i: number, x: number, y: number, z: number, e?: [number, number, number]) => { p.hands[i].lerp(A.set(x, y, z), k); if (e) p.elbow[i].lerp(A.set(...e), k); }, set = (key: 'pitch' | 'fold' | 'twist' | 'lean' | 'sway', v: number) => { p[key] = mix(p[key], v, k); }; let n = nod, l = look; const breath = 0.008 * Math.sin(c * 1.6); p.grip = mix(0.32, 0.85, k);
    if (this.task.kneel) { // right knee on the ground, left foot forward
      const hip = 0.5, up = Math.sin(Math.PI * k); p.drop = mix(p.drop, L - hip - f.hipDrop, k); set('sway', 0); set('fold', 0.42); p.hipTurn *= 1 - k; p.hipRoll *= 1 - k;
      p.feet[0].lerp(A.set(0.13, f.ankle, 0.3), k); p.feet[0].y += 0.05 * up; p.feet[1].lerp(A.set(-0.1, f.ankle + 0.045, -0.36), k); p.tip[0] *= 1 - k; p.tip[1] = mix(p.tip[1], 1.15, k); p.toe[0] = mix(p.toe[0], 0.1, k); p.toe[1] = mix(p.toe[1], 0, k); }
    if (job === 'trowel') { // four pulls towards her, then a look, then what is loose into the bucket
      const u = t % 6.2, pull = u < 4 ? u % 1 : 0, r = pull < 0.65 ? ease(0, 0.65, pull) : 1 - ease(0.65, 1, pull), lift = pull < 0.65 ? 0 : Math.sin((pull - 0.65) / 0.35 * Math.PI), toss = ease(4.3, 4.9, u) * (1 - ease(5.5, 6.1, u)), side = 0.07 * Math.sin(Math.floor(t) * 2.4);
      set('pitch', 1.02 + 0.05 * r + breath); set('twist', 0.12 - 0.1 * r + 0.42 * toss); set('lean', 0); to(1, mix(-0.1 + side, 0.36, toss), mix(0.2 + 0.05 * lift, 0.42, Math.sqrt(toss)), mix(0.66 - 0.17 * r, 0.42, toss), [-0.9, 0.5, -0.6]); to(0, mix(0.19, 0.27, toss), 0.6, 0.4, [1, 0.3, -0.5]); n = 0.05; l = 0.35 * toss; }
    else if (job === 'brush') { const sweep = Math.sin(t * 7.5), rest = ease(9.2, 10, t % 12) * (1 - ease(11.4, 12, t % 12)); set('pitch', 1.0 - 0.25 * rest + breath); set('twist', 0.1 + 0.03 * sweep); set('lean', 0.04); to(1, -0.02 + 0.06 * sweep * (1 - rest), 0.29 + 0.09 * rest, 0.56 - 0.08 * rest + 0.02 * Math.sin(t * 1.3), [-0.9, 0.5, -0.6]); to(0, 0.19, 0.6, 0.4, [1, 0.3, -0.5]); n = 0.05 + 0.1 * rest; l = 0.15 * Math.sin(t * 0.7) * rest; }
    else if (job === 'sieve') { const shake = ease(0.2, 0.8, t) * (1 - ease(8.6, 9.2, t)), pick = ease(9.6, 10.4, t), hold = ease(10.8, 11.6, t), w = Math.sin(t * 10.5) * 0.045 * shake, h = sy * 0.72; p.sway += w * 0.25 * k; set('pitch', 0.22 + breath); set('twist', w * 0.5); to(0, 0.235 + w, h, 0.33 + 0.012 * Math.cos(t * 10.5) * shake, [0.8, -0.3, -0.7]); to(1, mix(-0.235 + w, -0.02, pick), mix(h, mix(h + 0.09, sy + 0.02, hold), pick), mix(0.33 + 0.012 * Math.cos(t * 10.5) * shake, 0.31, pick), [-0.8, -0.3, -0.7]); n = mix(0.5, 0.18, hold); l = 0; }
    else if (job === 'study') { // takes the piece from the tray, turns it under the glass, compares, lays it back
      const from = 1 - ease(0.6, 1.8, t) + ease(12.8, 14, t), near = ease(2, 3, t) * (1 - ease(11.8, 12.6, t)), cmp = ease(7, 7.6, t) * (1 - ease(8.8, 9.4, t)); set('pitch', mix(0.13, 0.5, from) + breath); set('fold', 0.12 * from); set('twist', 0.05 * Math.sin(t * 0.8)); to(1, mix(-0.05, -0.06, from), mix(sy + 0.03 - 0.17 * cmp, 0.98, from), mix(0.3, 0.52, from), [-0.6, -1.3, -0.4]); to(0, mix(0.2, 0.075, near), mix(sy - 0.3, sy + 0.05, near), mix(0.26, 0.2, near), [0.6, -1.3, -0.3]); n = mix(mix(0.2, 0.45, from), 0.6, cmp); l = mix(0.03, -0.2, cmp); }
    else { // writing, on her feet: looks at what she describes, then writes it down
      const every = job === 'survey' ? 5.2 : 4.4, u = t % every, see = ease(every - 1.9, every - 1.5, u) * (1 - ease(every - 0.4, every, u)), turn = Math.sin(Math.floor(t / every) * 2.1), row = (t * 0.55) % 1, pen = 1 - see; set('pitch', 0.1 + breath); set('twist', 0.06 * turn * see);
      to(0, 0.1, sy - 0.3, 0.25, [0.9, -0.6, -0.5]); to(1, -0.045 + (0.06 * row + 0.004 * Math.sin(t * 19)) * pen, sy - 0.215 + (0.003 * Math.sin(t * 23)) * pen + 0.03 * see, 0.24 + 0.02 * see, [-0.9, -0.6, -0.4]); n = mix(0.5, job === 'survey' ? 0.24 : 0.42, see); l = mix(0.04, (job === 'survey' ? 0.55 : 0.4) * turn, see); }
    const g = this.glance; p.nod = mix(nod, mix(n + (this.task.kneel ? 0.35 : 0), nod - (this.task.kneel ? 0.45 : 0), g), k); p.look = mix(look, mix(l, look, g), k); p.tilt *= 1 - 0.5 * k;
  }
  /** Puts things into the hands, once these are where they are. */
  private hold(f: Figure) {
    const k = this.deep, t = this.t, job = this.task.job, s = f.scale, on = k > 0.45 && this.state === 'work' || k > 0.6, H = this.hand, [l, r] = f.palm, ar = f.along[1], show = (n: Tool, v: boolean) => { H[n]!.visible = v; return v; }, at = (o: THREE.Object3D, v: THREE.Vector3) => o.position.copy(v).multiplyScalar(s);
    if (show('trowel', on && job === 'trowel')) { at(H.trowel!, r); aim(H.trowel!, D.copy(ar).multiplyScalar(0.4).add(A.set(0.05, -0.6, 0.5)), A.set(0, 0.7, 0.7)); }
    if (show('brush', on && job === 'brush')) { at(H.brush!, r); aim(H.brush!, D.copy(ar).multiplyScalar(0.35).add(A.set(0.05 + 0.16 * Math.sin(t * 7.5 - 0.5), -0.7, 0.45)), Z); }
    const book = on && (job === 'write' || job === 'survey'); if (show('book', book)) { const o = H.book!; at(o, l); o.position.x -= 0.06; o.position.y += 0.035; o.position.z += 0.03; aim(o, A.set(0, 0.5, 0.86), D.set(0, 0.86, -0.5)); }
    if (show('pencil', book)) { at(H.pencil!, r); H.pencil!.position.y += 0.01; aim(H.pencil!, A.set(0.42, -0.72, 0.42), Z); }
    if (show('loupe', on && job === 'study')) { at(H.loupe!, l); aim(H.loupe!, A.set(-0.55, 0.8, 0.12), Z); }
    const found = on && (job === 'study' && t > 0.5 && t < 13.6 || job === 'sieve' && t > 10.3); if (show('sherd', found)) { at(H.sherd!, r); H.sherd!.position.add(A.set(0.02, 0.045, 0.02)); H.sherd!.rotation.set(0.2 + 0.25 * Math.sin(t * 0.9), Math.PI + 0.9 * Math.sin(t * 0.75), 0.15 * Math.sin(t * 1.3)); }
    if (show('sieve', on && job === 'sieve')) { const o = H.sieve!, w = Math.sin(t * 10.5) * 0.045 * ease(0.2, 0.8, t) * (1 - ease(8.6, 9.2, t)); at(o, l); o.position.x -= 0.17; o.position.y -= 0.02; o.position.z += 0.03; o.rotation.set(0.05, w * 2, w * 1.2); const load = o.children[0]; load.scale.set(1, 1 - 0.85 * ease(1, 9, t), 1); load.scale.x = load.scale.z = 1 - 0.55 * ease(3, 9, t); } this.rest.visible = this.who.group.visible && !H.sieve!.visible;
    // Earth through the mesh
    const pour = on && job === 'sieve' && t > 0.4 && t < 9.4; if (this.crumbs.visible = pour) { const o = H.sieve!.position, low = 0.05; for (let i = 0; i < 60; i++) { const u = (t * 1.9 + hash(i)) % 1, a = hash(i + 7) * 6.283 + Math.floor(t * 1.9 + hash(i)), q = 0.13 * Math.sqrt(hash(i + 31)), h = o.y - 4.9 * (u * 0.53) ** 2 * 0.95; this.crumbs.setMatrixAt(i, M.compose(A.set(o.x + Math.cos(a) * q * (1 + 0.25 * u), Math.max(low, h), o.z + Math.sin(a) * q * (1 + 0.25 * u)), Q.setFromAxisAngle(Y, i), B.setScalar(0.5 + 0.9 * hash(i + 3)))); } this.crumbs.instanceMatrix.needsUpdate = true; }
    // The bucket hangs from her hand; it is full on the way to the sieve
    this.load.visible = job === 'trowel' ? t > 5 || this.state === 'take' : job === 'sieve' && !(this.state === 'work' && t > 0.2) && this.state !== 'take'; if (job === 'sieve' && this.state !== 'work' && this.state !== 'take') this.load.visible = true;
    if (this.held) { const y = this.who.group.rotation.y; A.copy(l).multiplyScalar(s).applyAxisAngle(Y, y).add(this.who.pos); const go = Math.min(1, this.who.pace); this.bucket.position.set(A.x, A.y - 0.396, A.z); this.bucket.rotation.set(0.05 * go * Math.sin(this.clock * 6.4), y + Math.PI / 2, 0); }
  }
}
