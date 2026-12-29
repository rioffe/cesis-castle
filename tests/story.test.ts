import { describe, it, expect } from 'vitest';
import { P, type V2 } from '../src/layout';
import { ground } from '../src/terrain';
import { Player } from '../src/player';
import { bvh, trees, dist } from './helpers';
import { STEPS, SPOT, FIND_AT, fresh, advance, isSave, HOLE_ANGLE, type V3 } from '../src/story/quest';
import { CHAPTERS, GOALS, TALK, FINDS, PEOPLE, PROMPT, type Line } from '../src/story/lang';
import { MAIN } from '../src/westTower';
import { Person, Watch, Trail, OUTFITS } from '../src/people';
import { SHED_ROUND, MUSEUM_ROUND, inMuseum } from '../src/rounds';
import { shedFrame } from '../src/props';
import * as THREE from 'three';

const outdoors = (v: V3) => Math.abs(v[1] - ground(v[0], v[2])) < 0.4;
/** Search outward on a 2 m grid, really walking every edge, until all targets are met. */
function reach(from: V2, targets: Record<string, V3>) {
  const C = 2, left = new Map(Object.entries(targets)), seen = new Set<string>(), who = new Player(bvh, trees);
  who.place(...from); let q: V3[] = [who.pos.toArray() as V3];
  const key = (p: V3) => `${Math.round(p[0] / C)},${Math.round(p[2] / C)}`; seen.add(key(q[0]));
  const stroll = (p: V3, to: V2, near: number) => { who.pos.set(...p); who.vel.set(0, 0, 0); who.grounded = true; const n = Math.ceil(dist([p[0], p[2]], to) / 4 * 60 * 1.5) + 4;
    for (let i = 0; i < n; i++) { const dx = to[0] - who.pos.x, dz = to[1] - who.pos.z, d = Math.hypot(dx, dz); if (d < near) return true; who.update(1 / 60, dx / d * 4, dz / d * 4, false); } return false; };
  while (q.length && left.size) {
    const next: V3[] = [];
    for (const p of q) {
      for (const [id, t] of left) if (dist([p[0], p[2]], [t[0], t[2]]) < 3 && stroll(p, [t[0], t[2]], 1.2)) left.delete(id);
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = (Math.round(p[0] / C) + i) * C, b = (Math.round(p[2] / C) + j) * C, k = `${a / C},${b / C}`;
        if (seen.has(k) || Math.hypot(a, b) > 175 || !stroll(p, [a, b], 0.5)) continue;
        seen.add(k); next.push(who.pos.toArray() as V3);
      }
    }
    q = next;
  }
  return [...left.keys()];
}
describe('quest', () => {
  it('runs from the first step to the last, and ignores wrong events', () => {
    let s = fresh({ you: 'A', f1: 'B', f2: 'C', best: 'D' });
    for (const st of STEPS) { expect(advance(s, 'nonsense')).toBe(s); const n = advance(s, st.need); expect(n.step).toBe(s.step + 1); s = n; expect(isSave(JSON.parse(JSON.stringify(s)))).toBe(true); }
    expect(s.step).toBe(STEPS.length); expect(advance(s, STEPS[0].need)).toBe(s);
  });
  it('chapters only move forward, and all of them happen', () => {
    STEPS.forEach((s, i) => i && expect(s.ch - STEPS[i - 1].ch === 0 || s.ch - STEPS[i - 1].ch === 1).toBe(true)); expect(new Set(STEPS.map(s => s.ch)).size).toBe(CHAPTERS.length);
  });
  it('every step has words, and every speaker a name', () => {
    for (const s of STEPS) expect(GOALS[s.id], s.id).toBeTruthy(); expect(Object.keys(GOALS).length).toBe(STEPS.length);
    const lines = Object.values(TALK).flatMap(t => [...t.lines, ...(t.choices ?? []).flatMap(c => c.then ?? [])]) as Line[]; for (const [who, text] of lines) { expect(PEOPLE[who], who).toBeDefined(); expect(text).not.toMatch(/\{(?!you|f1|f2|best|left)/); }
    expect(Object.keys(FINDS).sort()).toEqual(Object.keys(FIND_AT).sort()); expect(Object.keys(PROMPT).length).toBeGreaterThan(20);
  });
  it('the ninth stone is nine steps below the hole', () => { expect(SPOT.stones[2].n).toBe(9); expect(MAIN.height(HOLE_ANGLE) - (SPOT.stones[2].at[1] - 0.85)).toBeGreaterThan(1); });
});
describe('places', () => {
  it('you can start at every step without being stuck in something', () => {
    for (const s of STEPS) {
      const who = new Player(bvh, trees); who.place(s.spawn[0], s.spawn[2], s.spawn[1]);
      expect(dist([who.pos.x, who.pos.z], [s.spawn[0], s.spawn[2]]), `${s.id} pushed sideways`).toBeLessThan(0.5); expect(Math.abs(who.pos.y - s.spawn[1]), `${s.id} height ${who.pos.y} vs ${s.spawn[1]}`).toBeLessThan(0.7);
      let best = 0; for (let a = 0; a < 8; a++) { who.place(s.spawn[0], s.spawn[2], s.spawn[1]); for (let i = 0; i < 50; i++) who.update(1 / 60, Math.cos(a * 0.785) * 3, Math.sin(a * 0.785) * 3, false); best = Math.max(best, dist([who.pos.x, who.pos.z], [s.spawn[0], s.spawn[2]])); }
      expect(best, `${s.id} cannot move`).toBeGreaterThan(1.2);
    }
  });
  it('friends stand clear of walls', () => { for (const s of STEPS) for (const p of Object.values(s.post ?? {})) { const who = new Player(bvh, trees); who.place(p[0], p[2], p[1]); expect(dist([who.pos.x, who.pos.z], [p[0], p[2]]), s.id).toBeLessThan(0.45); } });
  it('every outdoor goal, start and find can be walked to from the east gate', () => {
    const t: Record<string, V3> = {}; for (const s of STEPS) { if (outdoors(s.at)) t[`${s.id} goal`] = s.at; if (outdoors(s.spawn)) t[`${s.id} start`] = s.spawn; }
    for (const [k, v] of Object.entries(FIND_AT)) if (outdoors(v)) t[k] = v; t.lantern = SPOT.lantern;
    expect(reach(P(772, 978), t)).toEqual([]);
  }, 120000);
  it('indoor finds sit on a floor', () => { for (const [k, v] of Object.entries(FIND_AT)) if (!outdoors(v)) { const who = new Player(bvh, trees); who.place(v[0], v[2], v[1]); expect(dist([who.pos.x, who.pos.z], [v[0], v[2]]), k).toBeLessThan(0.9); expect(Math.abs(who.pos.y - v[1]), k).toBeLessThan(0.5); } });
});

describe('sneaking', () => {
  /** Crouch along a route at a given moment of the round. True if nobody is certain they saw you. */
  const sneak = (path: V3[], range: number, route: V2[], wait: number, stand = false) => {
    const w = new Watch(new Person(OUTFITS.care), path, bvh, range), who = new Player(bvh, trees), far = new THREE.Vector3(500, 0, 500); w.reset();
    for (let t = 0; t < wait; t += 1 / 30) w.step(1 / 30, far, 1.5, false);
    who.crouch = !stand; who.place(...route[0]); let clock = 0;
    for (const to of route.slice(1)) while (dist([who.pos.x, who.pos.z], to) > 0.5) { const dx = to[0] - who.pos.x, dz = to[1] - who.pos.z, d = Math.hypot(dx, dz); who.update(1 / 30, dx / d * 3.3, dz / d * 3.3, false); if (w.step(1 / 30, who.pos, who.h, false)) return false; if ((clock += 1 / 30) > 90) throw new Error(`stuck at ${who.pos.toArray()}`); }
    return true;
  };
  const wins = (path: V3[], range: number, route: V2[], stand = false) => Array.from({ length: 12 }, (_, i) => sneak(path, range, route, i * 5, stand)).filter(Boolean).length;
  const m = (u: number, v: number): V2 => { const p = inMuseum(u, v); return [p[0], p[2]]; }, s = (u: number, v: number) => shedFrame.world(u, v);
  it('the lantern can be taken unseen if you pick your moment, but not at just any moment', () => { const n = wins(SHED_ROUND, 12, [s(-16, 14), s(-1.4, 7), s(-1.4, 0.6), s(2, 0)]); expect(n).toBeGreaterThan(1); expect(wins(SHED_ROUND, 12, [s(12, 14), s(5, 6), s(-1.4, 5), s(-1.4, 0.6), s(2, 0)], true)).toBeLessThan(12); });
  it('the portrait and the study can both be reached unseen', () => { expect(wins(MUSEUM_ROUND, 9, [m(0, -9), m(0, -5), m(-5, -4.6), m(-11, -4), m(-11.4, -0.8)])).toBeGreaterThan(1); expect(wins(MUSEUM_ROUND, 9, [m(-11.4, -0.8), m(-11, -4), m(-5, -4.6), m(0, -4.7), m(5, -4.6), m(9.4, -3.4), m(14, -5.6)])).toBeGreaterThan(1); });
  it('being seen up close means being caught', () => { const w = new Watch(new Person(OUTFITS.care), [], bvh, 12); w.who.put([-9, 0, 96]); w.who.group.rotation.y = 0; let got = false; for (let i = 0; i < 60; i++) got ||= w.step(1 / 30, new THREE.Vector3(-9, 0, 99), 1.5, false); expect(got).toBe(true); });
  it('friends follow your exact path', () => { const t = new Trail(), p = new THREE.Vector3(); t.reset(p); for (let i = 0; i <= 40; i++) { p.set(Math.min(i, 20) * 0.2, 0, Math.max(0, i - 20) * 0.2); t.add(p); } const b = t.behind(p, 5); expect(b.z).toBeCloseTo(0, 1); expect(b.x).toBeCloseTo(3, 0); });
});
