import { CASTLE_TURN } from '../src/layout';
import { Frame } from '../src/solid';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { P, WEST_IN as T, SOUTH_IN, PASSAGE, westLocal, type V2 } from '../src/layout';
import { ground } from '../src/terrain';
import { Player } from '../src/player';
import { bvh, trees, dist } from './helpers';
import { STEPS, SPOT, type V3 } from '../src/story/quest';
import { southFrame } from '../src/interiors';
import { Actor, Person, Watch, Trail, OUTFITS } from '../src/people';
import { Crowd } from '../src/crowd';
import { SHED_ROUND, MUSEUM_ROUND, g3 } from '../src/rounds';

const TAU = Math.PI * 2, dt = 1 / 30, L = westLocal;
/** How close two people may come: the sum of their sizes, less a hair. */
const YOU = 0.32 + 0.22 - 0.04, PALS = 0.44 - 0.02;
const inWall = (p: THREE.Vector3) => { const a = p.clone().setY(p.y + 0.55), s = new THREE.Sphere(a, 0.1); return bvh.intersectsSphere(s); };

/** You and two friends, moved just as the game moves you. */
class Party {
  you = new Player(bvh, trees); crowd = new Crowd(this.you); pals = [new Person(OUTFITS.f1), new Person(OUTFITS.f2)]; trail = new Trail(); swaps = 0; low = 9; between = 9; walls = 0; last = new THREE.Vector3(); jump = 0; clock = 0; where: string[] = [];
  constructor(at: V2, y = ground(...at)) { for (const p of this.pals) this.crowd.join(p, 0.22); this.you.place(...at, y); this.trail.reset(this.you.pos); this.crowd.lose(); }
  tick(wx: number, wz: number) {
    const { you, crowd, trail, pals } = this; you.update(dt, wx, wz, false); trail.add(you.pos); let k = 0; const was = pals.map(p => p.pos.clone()), lost = pals.map(p => crowd.of(p).lost);
    for (const p of [...pals].sort((a, b) => { const d = a.pos.distanceTo(you.pos) - b.pos.distanceTo(you.pos); return Math.abs(d) < 0.3 ? 0 : d; })) { crowd.follow(p, trail, 1.7 + 1.1 * k++, 0, dt); p.tick(dt); }
    pals.forEach((p, i) => { if (!lost[i]) this.jump = Math.max(this.jump, p.pos.distanceTo(was[i])); });
    const s = crowd.stuck(); if (s) { this.swaps++; crowd.swap(s); }
    const near = (a: THREE.Vector3, b: THREE.Vector3) => Math.abs(a.y - b.y) < 1.3 ? Math.hypot(a.x - b.x, a.z - b.z) : 9;
    if ((this.clock += dt) > 0.5) { for (const p of pals) { this.low = Math.min(this.low, near(p.pos, you.pos)); if (inWall(p.pos)) { this.walls++; this.where.push(p.pos.toArray().map(n => n.toFixed(2)).join(' ') + ' you ' + you.pos.toArray().map(n => n.toFixed(2)).join(' ')); } } this.between = Math.min(this.between, near(pals[0].pos, pals[1].pos)); }
  }
  go(route: V2[], close = 0.45, v = 3.3) {
    for (const to of route) { let t = 0; while (Math.hypot(to[0] - this.you.pos.x, to[1] - this.you.pos.z) > close) { const dx = to[0] - this.you.pos.x, dz = to[1] - this.you.pos.z, d = Math.hypot(dx, dz); this.tick(dx / d * v, dz / d * v); if ((t += dt) > 20) throw new Error(`stuck at ${this.you.pos.toArray().map(n => n.toFixed(1))} heading for ${to.map(n => n.toFixed(1))}; friends ${this.pals.map(p => p.pos.toArray().map(n => n.toFixed(1)).join(' ')).join(' / ')}`); } }
    return this;
  }
  rest(s = 3) { for (let t = 0; t < s; t += dt) this.tick(0, 0); return this; }
  check(name: string) { expect(this.low, `${name}: you and a friend`).toBeGreaterThan(YOU); expect(this.between, `${name}: two friends`).toBeGreaterThan(PALS); expect(this.walls, `${name}: friends in walls ${this.where.filter((_, i) => i % 5 === 0).join(' | ')}`).toBeLessThan(4); for (const p of this.pals) expect(p.pos.distanceTo(this.you.pos), `${name}: left behind`).toBeLessThan(6); return this; }
}
const spiral = (s: { u: number; v: number; face: number }, a0: number, a1: number): V2[] => { const n = Math.ceil(Math.abs(a1 - a0) / 0.35); return Array.from({ length: n + 1 }, (_, i) => { const a = s.face + a0 + (a1 - a0) * i / n; return L(s.u + Math.cos(a) * 0.58, s.v + Math.sin(a) * 0.58); }); };
const m = T.mainStair;

describe('people are solid', () => {
  it('you cannot walk or run through anybody, from any side', () => {
    const at = P(500, 1078); for (const v of [3.3, 5.8]) for (let i = 0; i < 12; i++) {
      const you = new Player(bvh, trees), c = new Crowd(you), who = new Person(OUTFITS.arch); c.join(who, 0.26); who.put(g3(at)); const a = i / 12 * TAU, off = (i % 3 - 1) * 0.2; let low = 9;
      you.place(at[0] + Math.cos(a) * 3 - Math.sin(a) * off, at[1] + Math.sin(a) * 3 + Math.cos(a) * off); for (let t = 0; t < 2; t += dt) { you.update(dt, -Math.cos(a) * v, -Math.sin(a) * v, false); low = Math.min(low, dist([you.pos.x, you.pos.z], at)); }
      expect(low).toBeGreaterThan(0.54);
    }
  });
  it('friends on open ground step aside and come back', () => {
    const p = new Party(P(500, 1078)); p.rest(1); for (let i = 0; i < 8; i++) { const f = p.pals[i % 2].pos; p.go([[f.x + (f.x - p.you.pos.x) * 2, f.z + (f.z - p.you.pos.z) * 2]]); p.rest(1); } p.check('pitch'); expect(p.swaps).toBe(0);
  });
  it('with friends: courtyard to the attic, back down, and into the cellar', () => {
    const p = new Party(P(431, 645)), room = L(2.8, m.v); const climb = (a: number, b: number) => { p.go(spiral(m, a * TAU, b * TAU), 0.35).go([room]).go([L(0, 0)]).rest(2).check(`turn ${b}`).go([room]); };
    p.go([P(418, 680), L(11.2, T.entrance.v), L(6, T.entrance.v), L(2.8, 1.5), room]); climb(2, 4); climb(4, 8); climb(8, 4); climb(4, 2); climb(2, 0); climb(0, 2); expect(p.jump).toBeLessThan(1); expect(p.swaps, 'squeezing past').toBeLessThan(3);
  });
  it('turning round half way up the stair never traps you', () => {
    const p = new Party(P(431, 645)), room = L(2.8, m.v); p.go([P(418, 680), L(11.2, T.entrance.v), L(6, T.entrance.v), L(2.8, 1.5), room]).go(spiral(m, 2 * TAU, 3.2 * TAU), 0.35).rest(1).go(spiral(m, 3.2 * TAU, 2 * TAU), 0.35).go([room]).rest(2).check('turned round'); expect(Math.abs(p.you.pos.y - T.ground.floor)).toBeLessThan(0.4); expect(p.swaps, 'squeezing past').toBe(0);
  });
  it('every place friends can start beside you is clear', () => {
    const w = new Frame([SPOT.arch[0], SPOT.arch[2]], CASTLE_TURN).world(1.1, 0), front: V3 = [w[0], -2.6, w[1]]; // the arch itself is solid: before its door
    const bad: string[] = []; for (const s of [...STEPS.filter(s => s.with).flatMap(s => [s.spawn, s.at === SPOT.arch ? front : s.at]), SPOT.prison, SPOT.hatch, SPOT.master, SPOT.stairFoot, SPOT.cellar, SPOT.inside]) { if (Math.abs(s[1] - 11) < 3) continue; const p = new Party([s[0], s[2]], s[1]); p.rest(1.2); const a = p.pals.map(f => f.pos.distanceTo(p.you.pos)); if (p.low < YOU || p.between < PALS || p.walls || Math.max(...a) > 4.5) bad.push(`${s.map(n => n.toFixed(1))} low ${p.low.toFixed(2)} between ${p.between.toFixed(2)} walls ${p.walls} ${a.map(n => n.toFixed(1))}`); } expect(bad).toEqual([]);
  });
  it('grown-ups on their rounds go round you, or wait, and never through', () => {
    for (const [path, r] of [[SHED_ROUND, 0.26], [MUSEUM_ROUND, 0.26]] as [V3[], number][]) for (let leg = 0; leg < path.length; leg++) {
      const you = new Player(bvh, trees), c = new Crowd(you), who = new Person(OUTFITS.care); c.join(who, r); const w = new Watch(who, path, bvh); w.reset(); const a = path[leg], b = path[(leg + 1) % path.length]; you.place((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, (a[1] + b[1]) / 2); let low = 9, moved = 0; const was = who.pos.clone();
      for (let t = 0; t < 45; t += dt) { you.update(dt, 0, 0, false); w.step(dt, new THREE.Vector3(500, 0, 500), 1.5, false); low = Math.min(low, Math.hypot(who.pos.x - you.pos.x, who.pos.z - you.pos.z)); moved += who.pos.distanceTo(was); was.copy(who.pos); } expect(low, `leg ${leg}`).toBeGreaterThan(0.54); expect(moved, `leg ${leg} moved`).toBeGreaterThan(18);
    }
  }, 30000);
  it('the restorer does not block the South Tower door', () => {
    const p = new Party([SPOT.towerDoor[0] + 3, SPOT.towerDoor[2] + 1]), who = new Person(OUTFITS.rest); p.crowd.join(who, 0.26); who.put(g3([SPOT.towerDoor[0] + 1, SPOT.towerDoor[2] - 1.1])); p.go([[SPOT.towerDoor[0], SPOT.towerDoor[2]], southFrame.world(0, 0)] as V2[], 0.6); expect(p.you.pos.y).toBeLessThan(SOUTH_IN.room.floor + 0.5);
  });
  it('two friends who start at the same spot on your path both get going', () => {
    const c = southFrame.world(0, 0) as V2; for (const [x, z] of [[-2, 0], [2, 0], [0, 2], [0, -2], [1.4, -1.4]] as V2[]) { const p = new Party(c, SOUTH_IN.room.floor); p.trail.reset(p.you.pos, [x, z]); p.pals.forEach((f, i) => { f.put([c[0] + x * 0.9 + 0.25 - 0.5 * i, SOUTH_IN.room.floor, c[1] + z * 0.9]); p.crowd.of(f).lost = false; }); const a = SOUTH_IN.entrance.dir; p.go([1, 3, 5, 7, 9, 11].map(r => southFrame.world(Math.cos(a) * r, Math.sin(a) * r) as V2)).rest(3).check(`from ${x},${z}`); }
  });
  it('friends run side by side on open ground, so that you see both', () => {
    for (const v of [3.3, 5.8]) for (const bend of [0, 0.35]) {
      const p = new Party([-36, 70]); p.rest(1); let a = -0.25, n = 0, side = 0, far = 0; const gaps: number[] = [];
      for (let t = 0; t < 5; t += dt) { a += bend * dt; const x = Math.cos(a), z = Math.sin(a); p.tick(x * v, z * v); if (t < 2) continue; n++; const [l, r] = p.pals.map(f => { const dx = f.pos.x - p.you.pos.x, dz = f.pos.z - p.you.pos.z; far = Math.max(far, Math.hypot(dx, dz)); return Math.atan2(dx * z - dz * x, -(dx * x + dz * z)); }); gaps.push(Math.abs(l - r)); if (Math.abs(l - r) > 0.2 && Math.abs(l - r) < 1.1) side++; }
      expect(side / n, `${v} m/s, bend ${bend}: ${gaps.filter((_, i) => i % 9 === 0).map(g => g.toFixed(2)).join(' ')}`).toBeGreaterThan(0.9); expect(far).toBeLessThan(6); p.rest(2).check('side by side');
    }
  });
  it('friends duck in the low crawl, and stand up again outside', () => {
    const I = SOUTH_IN, polar = (a: number, r: number) => southFrame.world(Math.cos(a) * r, Math.sin(a) * r) as V2, p = new Party(southFrame.world(0, 0) as V2, I.room.floor); p.rest(1); for (const f of p.pals) expect(f.low).toBeLessThan(0.05); p.you.crouch = true;
    const arc = Array.from({ length: 10 }, (_, i) => polar(I.crawl.from + 1.6 * i / 9, I.crawl.r)); let worst = 9; const tick = p.tick.bind(p); p.tick = (x, z) => { tick(x, z); for (const f of p.pals) { const h = bvh.raycastFirst(new THREE.Ray(f.pos.clone().setY(f.pos.y + 0.5), new THREE.Vector3(0, 1, 0)), THREE.DoubleSide); if (h) worst = Math.min(worst, h.distance + 0.5 - f.tall); } };
    p.go([polar(I.crawl.from, 2), polar(I.crawl.from, 3.8), ...arc], 0.35, 3.3).rest(2); for (const f of p.pals) expect(f.low, 'inside').toBeGreaterThan(0.8); p.check('in the crawl');
    p.go([...arc.reverse(), polar(I.crawl.from, 3.8), polar(I.crawl.from, 1.5), southFrame.world(0, -1) as V2], 0.35, 3.3); p.you.crouch = false; p.rest(3).check('out again'); for (const f of p.pals) expect(f.low, 'outside').toBeLessThan(0.05); expect(worst, 'head against the roof').toBeGreaterThan(-0.12);
  });
  it('the dog waits for you in the passage, and you can get past it', () => {
    const q = PASSAGE.path, you = new Player(bvh, trees), c = new Crowd(you), d = new Actor(); c.join(d, 0.2, false); const go = (n: number, i: number) => [q[n][0] + (q[i][0] - q[n][0]) * 0.5, q[n][1] + (q[i][1] - q[n][1]) * 0.5] as V2;
    for (let n = 1; n < q.length - 1; n++) { const at = go(n, n + 1), y = (q[n][2] + q[n + 1][2]) / 2; you.place(q[n][0], q[n][1], q[n][2] + 0.1); d.put([at[0], y, at[1]]); let low = 9, t = 0; const to = q[n + 1], l = dist(q[n], to), sx = -(to[1] - q[n][1]) / l, sz = (to[0] - q[n][0]) / l;
      while (dist([you.pos.x, you.pos.z], to) > 0.8 && t < 12) { const off = (you.pos.x - q[n][0]) * sx + (you.pos.z - q[n][1]) * sz, near = ((dist([you.pos.x, you.pos.z], at) < 1.2 ? 0.55 : 0) - off) * 3; you.update(dt, (to[0] - q[n][0]) / l * 3 + sx * near * 1.5, (to[1] - q[n][1]) / l * 3 + sz * near * 1.5, false); d.toward({ x: q[n][0], y: q[n][2], z: q[n][1] }, 0, dt); low = Math.min(low, Math.hypot(you.pos.x - d.pos.x, you.pos.z - d.pos.z)); t += dt; } expect([n, low > 0.3, t < 12, low.toFixed(2), you.pos.toArray().map(v => v.toFixed(1)).join(' ')]).toEqual([n, true, true, expect.anything(), expect.anything()]); }
  });
});
