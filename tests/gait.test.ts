import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Eyes, idle, stride } from '../src/alive';
import { Crowd } from '../src/crowd';
import { Gait } from '../src/gait';
import { OUTFITS, Person, Trail } from '../src/people';
import { Player } from '../src/player';
import { bvh, trees } from './helpers';

const flat = (_x: number, y: number) => ({ y, slope: 0 }), DT = 1 / 60;
/** Take a body along and watch the feet. */
function go(speed: (t: number) => number, turn: (t: number) => number, secs = 6) {
  const g = new Gait(0.78, 0.1), p = new THREE.Vector3(), down = [new THREE.Vector3(), new THREE.Vector3()], was = [-1, -1]; let yaw = 0, slid = 0, steps = 0, off = 0, n = 0, reach = 0;
  g.update(p, yaw, DT, 0, flat);
  for (let t = 0; t < secs; t += DT) {
    const v = speed(t); yaw += turn(t) * DT; p.x += Math.sin(yaw) * v * DT; p.z += Math.cos(yaw) * v * DT; g.update(p, yaw, DT, 0, flat); n++; if (g.feet.every(f => f.air >= 0)) off++;
    g.feet.forEach((f, i) => { if (f.air < 0) { if (was[i] < 0 && t > 1) slid = Math.max(slid, f.at.distanceTo(down[i])); if (was[i] >= 0) steps++; reach = Math.max(reach, Math.hypot(f.at.x - p.x, f.at.z - p.z)); } was[i] = f.air; down[i].copy(f.at); });
  }
  return { g, slid, rate: steps / secs, off: off / n, reach, p, yaw };
}
describe('walking and running', () => {
  it('a foot on the ground stays where it is, walking, running and turning', () => { for (const [v, w] of [[0.6, 0], [1.3, 0], [3.3, 0], [5.8, 0], [1.2, 0.9], [3, 1.2]]) expect(go(() => v, () => w).slid, `${v} m/s`).toBeLessThan(0.002); });
  it('walks at a walk and runs at a run', () => {
    const walk = go(() => 1.25, () => 0), run = go(() => 3.3, () => 0), fast = go(() => 5.8, () => 0);
    expect(walk.rate).toBeGreaterThan(1.5); expect(walk.rate).toBeLessThan(2.3); expect(walk.off).toBe(0); expect(run.rate).toBeLessThan(3.4); expect(run.off).toBeGreaterThan(0.15); expect(fast.rate).toBeLessThan(4); expect(fast.off).toBeGreaterThan(0.3);
  });
  it('gathers the feet after stopping, and steps round when turning on the spot', () => {
    const stop = go(t => t < 2 ? 3 : 0, () => 0, 5); expect(stop.g.feet.every(f => f.air < 0)).toBe(true); for (const f of stop.g.feet) expect(Math.hypot(f.at.x - stop.p.x, f.at.z - stop.p.z)).toBeLessThan(0.25);
    const turn = go(() => 0, t => t < 1.5 ? 1.5 : 0, 4); for (const f of turn.g.feet) expect(Math.abs(Math.atan2(Math.sin(f.yaw - turn.yaw), Math.cos(f.yaw - turn.yaw)))).toBeLessThan(0.7);
  });
  it('a friend you walk at steps aside instead of being herded along', () => {
    const you = new Player(bvh, trees), crowd = new Crowd(you), a = new Person(OUTFITS.f1), trail = new Trail(); you.place(-36, 70); trail.reset(you.pos); crowd.join(a, 0.22); a.put([-34.6, you.pos.y, 70.05]); const from = a.pos.clone();
    for (let i = 0; i < 90; i++) { you.update(DT, 3.3, 0, false); trail.add(you.pos); crowd.follow(a, trail, 1.7, 0, DT); a.tick(DT); } expect(a.pos.distanceTo(from)).toBeLessThan(1.6); expect(you.pos.x).toBeGreaterThan(a.pos.x + 1);
  });
  it('friends keep an even pace behind you, and come to rest', () => {
    const you = new Player(bvh, trees), crowd = new Crowd(you), trail = new Trail(), pals = [new Person(OUTFITS.f1), new Person(OUTFITS.f2)]; you.place(-36, 70); trail.reset(you.pos); for (const a of pals) { crowd.join(a, 0.28); crowd.beside(a, Math.PI); }
    const log: number[][] = [[], []], step = (w: number, keep: boolean) => { you.update(DT, 0.97 * w, -0.24 * w, false); trail.add(you.pos); let k = 0; [...pals].sort((a, b) => a.pos.distanceTo(you.pos) - b.pos.distanceTo(you.pos)).forEach(a => { const was = a.pos.clone(); crowd.follow(a, trail, 1.7 + 1.1 * k++, 0, DT); a.tick(DT); if (keep) log[pals.indexOf(a)].push(Math.hypot(a.pos.x - was.x, a.pos.z - was.z) / DT); }); };
    for (let i = 0; i < 380; i++) step(3.3, i > 200);
    for (const l of log) { const m = l.reduce((a, b) => a + b) / l.length; expect(m).toBeGreaterThan(2.9); expect(Math.sqrt(l.reduce((s, v) => s + (v - m) ** 2, 0) / l.length)).toBeLessThan(0.5); }
    for (let i = 0; i < 180; i++) step(0, false); const at = pals.map(a => a.pos.clone()); for (let i = 0; i < 60; i++) step(0, false); pals.forEach((a, i) => expect(a.pos.distanceTo(at[i])).toBeLessThan(0.02));
  });
});

describe('Ilze and Andris, as recorded', () => {
  it('moves smoothly round the stride, one side the mirror of the other', () => {
    for (const [pace, run] of [[0.2, 0], [0.45, 0], [0.7, 0.5], [1.1, 1]]) for (let u = 0; u < 1; u += 0.01) {
      const a = stride(u, pace, run), b = stride(u + 0.01, pace, run), m = stride(u + 0.5, pace, run); expect(Math.abs(a.twist - b.twist)).toBeLessThan(0.06); expect(m.twist).toBeCloseTo(-a.twist, 2); expect(m.bob).toBeCloseTo(a.bob, 2);
      for (const i of [0, 1]) { expect(Math.hypot(...a.hand[i])).toBeLessThan(1.02); expect(Math.hypot(...a.hand[i].map((q, c) => q - b.hand[i][c]))).toBeLessThan(0.12); } expect(m.hand[1][2]).toBeCloseTo(a.hand[0][2], 5); expect(a.hand[0][0]).toBeGreaterThan(0); expect(a.hand[1][0]).toBeLessThan(0);
    }
  });
  it('swings each arm against its leg', () => { for (const [pace, run] of [[0.4, 0], [1, 1]]) { const m = stride(0, pace, run); expect(m.hand[0][2]).toBeLessThan(m.hand[1][2]); } });
  it('keeps her feet still on the ground', () => { for (const v of [0.6, 1.3, 3.3]) { const g = new Gait(0.78, 0.1, 1, true), p = new THREE.Vector3(), was = [new THREE.Vector3(), new THREE.Vector3()], on = [false, false]; g.update(p, 0, DT, 0, flat); for (let t = 0; t < 5; t += DT) { p.z += v * DT; g.update(p, 0, DT, 0, flat); g.feet.forEach((f, i) => { expect(Number.isFinite(f.tip + f.lift)).toBe(true); if (f.air < 0) { expect(f.lift).toBeLessThan(0.001); if (on[i] && t > 1) expect(f.at.distanceTo(was[i])).toBeLessThan(0.002); } else expect(f.lift).toBeGreaterThanOrEqual(0); on[i] = f.air < 0; was[i].copy(f.at); }); } } });
  it('keeps the feet by the body on the banks of a trench', () => {
    const L = 0.78, bank = (z: number) => { const q = Math.max(0, Math.min(1, (Math.abs(((z % 8) + 8) % 8 - 4) - 2) / 0.5)); return -0.9 * (1 - q * q * (3 - 2 * q)); }, soil = (_x: number, y: number, z: number) => Math.abs(bank(z) - y) > 0.42 ? { y, slope: 0, far: true } : { y: bank(z), slope: 0 };
    for (const v of [1.3, 3.3, 5.8]) { const g = new Gait(L, 0.1, 1, true), p = new THREE.Vector3(), was = [0, 0]; g.update(p, 0, DT, 0, soil); for (let t = 0; t < 8; t += DT) { const h = p.y; p.z += v * DT; p.y = bank(p.z); g.update(p, 0, DT, 0, soil); g.feet.forEach((f, i) => { const y = f.at.y + f.lift - p.y; expect(y, `${v} m/s`).toBeLessThan(0.45 * L); expect(y).toBeGreaterThan(-0.45 * L); expect(Math.hypot(f.at.x - p.x, f.at.z - p.z)).toBeLessThan(0.72 * L); if (t > 0.5) expect(Math.abs(y - was[i]), `jump at ${v} m/s`).toBeLessThan(0.2 + Math.abs(p.y - h)); was[i] = y; }); } }
  });
  it('puts the feet down on the steps of a stair, up and down', () => {
    const L = 0.78, step = (z: number) => 0.19 * Math.floor(z / 0.28);
    for (const way of [1, -1]) for (const v of [0.8, 1.3, 2]) { const at = (z: number) => way * step(z), soil = (_x: number, y: number, z: number) => Math.abs(at(z) - y) > 0.42 ? { y, slope: 0, far: true } : { y: at(z), slope: 0 }, g = new Gait(L, 0.1, 1, true), p = new THREE.Vector3(), was = [-1, -1]; let n = 0, off = 0; g.update(p, 0, DT, 0, soil);
      for (let t = 0; t < 8; t += DT) { p.z += v * DT; p.y = way * 0.19 * (p.z / 0.28 - 0.5); g.update(p, 0, DT, 0, soil); g.feet.forEach((f, i) => { if (f.air < 0 && was[i] >= 0) { n++; if (Math.abs(f.at.y - at(f.at.z)) > 0.03) off++; } was[i] = f.air; expect(f.at.y + f.lift - p.y).toBeLessThan(0.5 * L); }); } expect(n).toBeGreaterThan(8); expect(off / n, `${way} ${v} m/s`).toBeLessThan(0.1); }
  });
  it('blinks right shut every few seconds, also when frames are slow', () => { for (const dt of [1 / 60, 1 / 12]) { let s = 7; const e = new Eyes(() => (s = (s * 16807) % 2147483647) / 2147483647); let n = 0, shut = false; for (let t = 0; t < 120; t += dt) { e.step(dt); if (e.blink > 0.95 && !shut) { n++; shut = true; } if (e.blink < 0.3) shut = false; expect(Math.abs(e.x) + Math.abs(e.y)).toBeLessThan(1); } expect(n, `${dt}`).toBeGreaterThan(15); expect(n).toBeLessThan(60); } });
  it('stands without a jump when the idling comes round', () => { const a = idle(0), b = idle(45.3); expect(b.sway).toBeCloseTo(a.sway, 6); expect(b.look).toBeCloseTo(a.look, 6); });
});
