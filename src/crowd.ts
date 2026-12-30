import * as THREE from 'three';
import { Player, type Soft } from './player';
import { footing } from './terrain';
import { Person, type Actor, type Trail } from './people';

/** One person (or the dog) taking up room. */
interface Member { who: Actor; r: number; legs: Player | null; crumbs: THREE.Vector3[]; side: number; plan: number; ang: number | null; push: THREE.Vector3; pressed: number; lost: boolean; from: THREE.Vector3; jam: number; /** Following, not waiting. */ off: boolean; /** Which side of your path they keep to where there is room, and how far to that side they are now. */ lane: number; aside: number }
const V = new THREE.Vector3(), Q = new THREE.Vector3(), Q2 = new THREE.Vector3(), HIGH = 1.4, NEAR = 0.12, ASIDE = 0.6;
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
const spin = (d: THREE.Vector3, a: number, out: THREE.Vector3) => out.set(d.x * Math.cos(a) - d.z * Math.sin(a), 0, d.x * Math.sin(a) + d.z * Math.cos(a));

/** Keeps people out of each other. Walkers go round whoever is in the way or wait; friends make room when you walk at them. */
export class Crowd {
  readonly all: Member[] = []; private you: Soft; /** Things put up for a while, such as a table: nobody walks through them. */ readonly things: Soft[] = [];
  constructor(readonly player: Player) { this.you = { pos: player.pos, r: 0.32, on: () => !player.fly }; }
  /** `legs`: can find their own way over the ground, not just wait. */
  join(who: Actor, r: number, legs = true) {
    const feet = legs ? new Player(this.player.bvh, this.player.trees) : null; if (feet) { feet.tall = feet.h = 0.82; feet.crouch = true; feet.blocks = this.player.blocks; }
    const m: Member = { who, r, legs: feet, crumbs: [], side: 1, plan: 0, ang: null, push: new THREE.Vector3(), pressed: 0, lost: false, from: new THREE.Vector3(), jam: 0, off: false, lane: 0, aside: 0 };
    this.all.push(m); this.player.others.push({ pos: who.pos, r, on: () => who.group.visible }); who.crowd = this; if (who instanceof Person) who.soil = (x, y, z, dx, dz) => this.soil(x, y, z, dx, dz); return m;
  }
  /** What a foot would come down on here. */
  private soil(x: number, y: number, z: number, dx: number, dz: number) {
    const { ray } = this, g = footing(x, y, z); ray.origin.set(x, y + 0.5, z); ray.direction.set(0, -1, 0); const h = this.player.bvh.raycastFirst(ray, THREE.DoubleSide), f = h ? y + 0.5 - h.distance : -99, at = Math.max(f, g); if (Math.abs(at - y) > 0.42) return { y, slope: 0, far: true };
    return { y: at, slope: f > g ? 0 : Math.max(-0.5, Math.min(0.5, Math.atan2(footing(x + dx * 0.14, y, z + dz * 0.14) - footing(x - dx * 0.06, y, z - dz * 0.06), 0.2))) };
  }
  of(who: Actor) { return this.all.find(m => m.who === who)!; }
  /** Distance to spare between this place and everybody else. */
  room(m: Member, at: THREE.Vector3) {
    let d = 99; const see = (o: Soft) => { if (o.on() && Math.abs(o.pos.y - at.y) < HIGH) d = Math.min(d, Math.hypot(o.pos.x - at.x, o.pos.z - at.z) - o.r - m.r); };
    see(this.you); this.things.forEach(see); for (const o of this.all) if (o !== m) see({ pos: o.who.pos, r: o.r, on: () => o.who.group.visible }); return d;
  }
  private may(m: Member, to: THREE.Vector3) { const a = this.room(m, to); return a >= 0 || a > this.room(m, m.who.pos) + 1e-5; }
  /** Really walk a little way from `from`: walls, trees and drops count. False if it cannot be done. */
  private stride(m: Member, from: THREE.Vector3, dir: THREE.Vector3, speed: number, dt: number, out: THREE.Vector3) {
    const f = m.legs!, x = from.x, y = from.y, z = from.z; f.pos.copy(from); f.vel.set(dir.x * speed, 0, dir.z * speed); f.grounded = true; f.update(dt, dir.x * speed * 2, dir.z * speed * 2, false); out.copy(f.pos);
    return f.grounded && y - f.pos.y < 0.3 + speed * dt && Math.hypot(out.x - x, out.z - z) > speed * dt * 0.25; // `out` may be `from`
  }
  /** Take one step towards a point, never into anybody. Called by everyone who walks. */
  step(who: Actor, to: THREE.Vector3, dt: number) {
    const m = this.of(who), p = who.pos; if (!who.group.visible) { p.copy(to); return; }
    if (this.may(m, to)) { this.go(m, to); return; }
    const flat = Math.hypot(to.x - p.x, to.z - p.z); if (!m.legs || dt <= 0 || flat < 1e-5) return; const s = flat / dt; V.set((to.x - p.x) / flat, 0, (to.z - p.z) / flat);
    const d = new THREE.Vector3(), dir = V.clone(); for (const k of [1, -1]) for (const a of [0.6, 1.1, 1.6]) if (this.stride(m, p, spin(dir, a * k * m.side, d), s, dt, Q) && this.may(m, Q)) { if (k < 0) m.side = -m.side; this.go(m, Q); return; }
  }
  private go(m: Member, to: THREE.Vector3) { const c = m.crumbs, l = c[c.length - 1]; if (m.ang === null && (!l || l.distanceTo(m.who.pos) > 0.3)) { c.push(m.who.pos.clone()); if (c.length > 300) c.shift(); } m.who.pos.copy(to); }

  /** Is somebody walking at this friend? If so make room: aside if there is space, else back the way they came. */
  yield(who: Actor, dt: number) {
    const m = this.of(who), p = who.pos, press: { pos: THREE.Vector3; dir: THREE.Vector3; r: number }[] = [], you = this.player; m.plan -= dt;
    if (you.wish.length() > 0.5 && !you.fly) press.push({ pos: you.pos, dir: you.wish.clone().normalize(), r: 0.32 });
    for (const o of this.all) if (o !== m && o.ang !== null && o.who.group.visible) press.push({ pos: o.who.pos, dir: o.push, r: o.r });
    // Wedged between somebody and a wall, going nowhere: whoever touches you moves off, wherever they stand.
    const x0 = p.x - you.pos.x, z0 = p.z - you.pos.z, d0 = Math.hypot(x0, z0), still = m.from.distanceTo(you.pos) < you.wish.length() * dt * 0.2; m.from.copy(you.pos);
    if (still && you.wish.length() > 0.5 && Math.abs(p.y - you.pos.y) < HIGH && d0 < m.r + 0.32 + NEAR) m.jam = Math.min(1, m.jam + dt); else m.jam = Math.max(0, m.jam - dt); if (m.jam > 0.3 && d0 > 1e-3) press.unshift({ pos: you.pos, dir: new THREE.Vector3(x0 / d0, 0, z0 / d0), r: 0.32 });
    const by = press.find(q => { const x = p.x - q.pos.x, z = p.z - q.pos.z, d = Math.hypot(x, z), gap = q.r + m.r; return Math.abs(p.y - q.pos.y) < HIGH && d < gap + 0.4 && q.dir.x * x + q.dir.z * z > d * 0.2 && Math.abs(q.dir.x * z - q.dir.z * x) < gap + 0.04; });
    if (!by) { if (m.plan < 0) m.ang = null; m.pressed = Math.max(0, m.pressed - dt * 2); return m.ang !== null; }
    const speed = Math.max(3.4, by.pos === you.pos ? you.wish.length() * 1.05 : 3.4), gap = by.r + m.r, off = (q: THREE.Vector3) => Math.abs(by.dir.x * (q.z - by.pos.z) - by.dir.z * (q.x - by.pos.x)), d = new THREE.Vector3(), q = new THREE.Vector3(), was = p.clone();
    if (m.plan < 0 || m.ang === null) { // look before you step
      m.plan = 0.3; m.ang = 9; let best = 9; const s = by.dir.x * (p.z - by.pos.z) - by.dir.z * (p.x - by.pos.x) >= 0 ? 1 : -1;
      for (const a of [1.35, -1.35, 0.8, -0.8]) { q.copy(p); let ok = true, len = 0; for (let i = 0; i < 6 && ok && off(q) < gap + 0.06; i++) { ok = this.stride(m, q, spin(by.dir, a * s, d), 2.5, 0.08, q) && this.room(m, q) > Math.min(0, this.room(m, p)) - 0.02; len++; } if (ok && off(q) >= gap + 0.05 && len < best) { best = len; m.ang = a * s; } }
    }
    let done = false;
    if (m.ang !== 9) done = this.stride(m, p, spin(by.dir, m.ang!, d), speed, dt, q) && this.may(m, q);
    if (!done) { m.ang = 9; const c = m.crumbs; let at = -1, d0 = 0.7; c.forEach((v, i) => { const e = v.distanceTo(p); if (e < d0 - 0.02) { d0 = e; at = i; } }); if (at >= 0) c.length = at + 1; while (c.length && c[c.length - 1].distanceTo(p) < 0.12) c.pop(); const l = c[c.length - 1], far = l ? l.distanceTo(p) : 0;
      if (l && far < 1.2 && l.distanceTo(by.pos) > p.distanceTo(by.pos) - 0.03) { q.copy(p).lerp(l, Math.min(1, speed * dt / far)); done = this.may(m, q); }
      if (!done) for (const a of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) if (this.stride(m, p, spin(by.dir, a, d), speed, dt, q) && this.may(m, q)) { done = true; break; } }
    if (done) { m.push.set(q.x - p.x, 0, q.z - p.z).normalize(); who.walked(p.distanceTo(q), dt); p.copy(q); who.steer(by.pos.x, by.pos.z, dt); }
    m.pressed = p.distanceTo(was) < speed * dt * 0.25 && Math.hypot(p.x - by.pos.x, p.z - by.pos.z) < gap + NEAR ? m.pressed + dt : 0; return true;
  }
  /** A friend you have been walking at who has nowhere left to go. */
  stuck() { return this.all.find(m => m.pressed > 0.8 && m.who.pos.distanceTo(this.player.pos) < m.r + 0.32 + NEAR * 2)?.who; }
  /** Squeeze past: change places. */
  swap(who: Actor) { const m = this.of(who), a = who.pos.clone(), b = this.player.pos.clone(); who.put(b); m.crumbs = []; m.pressed = 0; m.ang = null; this.player.place(a.x, a.z, a.y); }

  /** Everyone who follows you has to find you again: you were just moved somewhere else. */
  lose() { for (const m of this.all) { m.lane = m.aside = 0; m.lost = true; m.crumbs = []; m.ang = null; m.pressed = 0; } }
  /** Stand somebody near you, on ground they can walk to from where you are, clear of everybody. */
  beside(who: Actor, yaw = 0) {
    const m = this.of(who), best = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3(), base = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); let top = -9;
    for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, 3.1]) { q.copy(this.player.pos); for (let i = 0; i < 16; i++) { const p = d.clone(); if (!this.stride(m, p.copy(q), spin(base, a, d), 1.6, 0.0625, q)) { q.copy(p); break; } const r = Math.min(this.room(m, q), 0.5); if (r > top + 0.02) { top = r; best.copy(q); } } if (top >= 0.45) break; }
    if (top <= 0) return false; who.put(best); m.crumbs = []; m.lost = false; return true;
  }
  private ray = new THREE.Ray();
  /** Can somebody walk straight from here to there? */
  private open(a: THREE.Vector3, b: THREE.Vector3) {
    const x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z); if (d < 1e-3) return true; const { ray } = this; for (const s of [-0.22, 0, 0.22]) { ray.origin.set(a.x - z / d * s, a.y + 0.45, a.z + x / d * s); ray.direction.set(x / d, (b.y - a.y) / d, z / d).normalize(); const h = this.player.bvh.raycastFirst(ray, THREE.DoubleSide); if (h && h.distance < d + 0.1) return false; } return true;
  }
  /** How much space is overhead, here and just ahead, so they duck in time. */
  private feel(m: Member) {
    const who = m.who; if (!(who instanceof Person)) return; const { ray } = this, p = who.pos, a = who.group.rotation.y, x = Math.sin(a), z = Math.cos(a), bvh = this.player.bvh, from = 0.5; let over = 9;
    for (const s of who.pace > 0.4 ? [0, -0.25, -0.5, 0.3, 0.6, 0.9] : [0, -0.2, 0.3]) { if (s) { ray.origin.set(p.x, p.y + from, p.z); ray.direction.set(x * Math.sign(s), 0, z * Math.sign(s)); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (h && h.distance < Math.abs(s)) continue; } ray.origin.set(p.x + x * s, p.y + from, p.z + z * s); ray.direction.set(0, 1, 0); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (h) over = Math.min(over, h.distance + from); }
    who.over = over;
  }
  /** The place `d` metres back along your path and `aside` to the right of it. */
  private beam(trail: Trail, d: number, aside: number, out: THREE.Vector3) { const you = this.player.pos; trail.behind(you, Math.max(0, d - 0.5), A); trail.behind(you, d + 0.5, B); const x = A.x - B.x, z = A.z - B.z, l = Math.hypot(x, z) || 1; trail.behind(you, d, out); out.x -= z / l * aside; out.z += x / l * aside; return out; }
  /** Is there level, open ground beside your path there? */
  private roomy(trail: Trail, d: number, aside: number) {
    this.beam(trail, d, 0, C); this.beam(trail, d, aside + Math.sign(aside) * 0.3, Q); const g = this.soil(Q.x, C.y, Q.z, 0, 1); if (g.far || Math.abs(g.y - C.y) > 0.35) return false; Q.y = g.y; if (!this.open(C, Q)) return false;
    return this.player.trees.every(t => Math.hypot(t.x - Q.x, t.z - Q.z) > 0.55);
  }
  /** Two friends run beside each other where they can, so that you see both when you turn round; else one behind the other. */
  private spread(m: Member, trail: Trail, back: number, dt: number) {
    const p = m.who.pos, you = this.player.pos, d = trail.along(p, you, Math.abs(m.aside)); if (d === null) { m.aside = 0; return null; }
    if (!m.lane) { const o = this.all.find(o => o !== m && o.lane && o.who.group.visible); trail.behind(you, Math.max(0, d - 0.5), A); trail.behind(you, d + 0.5, B); m.lane = o ? -o.lane : (p.x - B.x) * -(A.z - B.z) + (p.z - B.z) * (A.x - B.x) >= 0 ? 1 : -1; }
    const want = m.lane * ASIDE, ok = [0.4, 1.2, 2].every(q => d - q < 0.3 || this.roomy(trail, d - q, want)), to = ok ? want : 0; m.aside += Math.max(-1.6 * dt, Math.min(1.6 * dt, to - m.aside)); return back - 0.7 * Math.max(0, back - 1.7) * Math.abs(m.aside) / ASIDE;
  }
  /** Where to head for in their lane: false if they had better keep to your very steps. */
  private lead(m: Member, trail: Trail, back: number, out: THREE.Vector3): number | null | false {
    const p = m.who.pos, you = this.player.pos; if (Math.abs(m.aside) < 0.08) return false; if (p.distanceTo(you) <= back + 0.2 && Math.abs(p.y - you.y) < 1) return null; const d = trail.along(p, you, Math.abs(m.aside)); if (d === null) return false; if (d <= back + 0.2) return null;
    this.beam(trail, d - 0.45, m.aside, out); const g = this.soil(out.x, out.y, out.z, 0, 1); if (g.far) return false; out.y = g.y; return this.open(p, out) ? d - back : false;
  }
  /** Walk with you, along the path you took. */
  follow(who: Actor, trail: Trail, back: number, yaw: number, dt: number) {
    const m = this.of(who), p = who.pos, you = this.player.pos; if (m.lost || p.distanceTo(you) > 14) { if (!this.beside(who, yaw)) return; } this.feel(m);
    if (this.yield(who, dt)) return; back = this.spread(m, trail, back, dt) ?? back;
    const ahead = () => { const l = this.lead(m, trail, back, V); return l === false ? trail.next(p, you, back, V, q => this.open(p, q)) : l; }, next = ahead(); if (next === null) { m.off = false; who.attend(you.x, you.z, dt); return; }
    // Set off when you are properly away, keep your pace, hurry when left behind, and slow down to arrive.
    if (!m.off && next < 0.35 && p.distanceTo(you) < back + 1.2) { who.attend(you.x, you.z, dt); return; } m.off = true; const yours = Math.min(6.2, this.player.wish.length()), most = Math.min(7.5, Math.max(next > 0.6 ? yours : 0, 0.5 + Math.sqrt(8.5 * Math.max(0, next)))) * (who instanceof Person ? 1 - 0.45 * who.low : 1);
    // Points on your path lie close together: what is left of a step goes on to the next one.
    let rest = dt; for (let i = 0; i < 4 && rest > 1e-4; i++) { const d = p.distanceTo(V), part = Math.min(rest, Math.max(1e-3, d / Math.max(0.5, who.going))), was = Q2.copy(p); who.toward(V.clone(), most, part); rest -= part; if (was.distanceTo(p) < 1e-5 || ahead() === null) break; }
  }
  /** Stand at a post; step aside and come back. */
  stand(who: Actor, post: THREE.Vector3, dt: number) {
    const m = this.of(who), you = this.player.pos, p = who.pos; this.feel(m); if (this.yield(who, dt)) return; const gap = p.distanceTo(post), busy = Math.hypot(you.x - post.x, you.z - post.z) < m.r + 1.1;
    if (gap > 0.1 && !(busy && gap < 2.5)) who.toward(post, Math.min(3.4, 0.4 + Math.sqrt(6 * gap)), dt); else if (p.distanceTo(you) < 8) who.attend(you.x, you.z, dt);
  }
}
