import { expect, it } from 'vitest';
import * as THREE from 'three';
import { bvh, dist, go, trees } from './helpers';
import { Player } from '../src/player';
import { Crowd } from '../src/crowd';
import { Person, OUTFITS } from '../src/people';
import { Digger, ROUND, TABLE, route } from '../src/digger';
import { DIG, TRENCH, type V2 } from '../src/layout';
import { ground } from '../src/terrain';
import { SPOT } from '../src/story/quest';

const make = () => { const you = new Player(bvh, trees), crowd = new Crowd(you), who = new Person(OUTFITS.arch); crowd.join(who, 0.26); who.group.visible = true; const d = new Digger(who, new THREE.Group(), () => true); crowd.things.push(...d.things); you.others.push(...d.things); return { you, who, d }; };

it('the archaeologist goes round all her work, on the ground and past the table', () => {
  const { you, who, d } = make(), done: string[] = []; you.pos.set(60, 0, 60); let was = '', still = 0; const last = new THREE.Vector3();
  for (let i = 0; i < 60 * 330; i++) {
    d.step(1 / 60, you.pos, false); const p = who.pos; expect(Math.abs(p.y - ground(p.x, p.z))).toBeLessThan(0.02);
    for (const t of TABLE) expect(Math.hypot(p.x - t.x, p.z - t.z)).toBeGreaterThan(t.r + 0.2);
    if (d.state === 'work') { expect(dist([p.x, p.z], DIG[d.task.at])).toBeLessThan(0.3); if (d.task.job !== was) done.push(was = d.task.job); }
    still = d.state === 'walk' && last.distanceTo(p) < 0.001 ? still + 1 : 0; expect(still, `stuck on the way to ${d.task.at}`).toBeLessThan(120); last.copy(p);
  }
  expect(done.slice(0, 7)).toEqual([...ROUND.map(r => r.job), ROUND[0].job]);
});

it('she leaves her work for whoever the story sends to her, wherever she was, and goes back to it', () => {
  for (let n = 0; n < ROUND.length; n++) for (const wait of [2, 21]) {
    const { you, who, d } = make(); d.reset(n); you.pos.set(60, 0, 60); for (let i = 0; i < 60 * wait; i++) d.step(1 / 60, you.pos, false);
    you.pos.set(SPOT.dig[0] + 0.6, SPOT.dig[1], SPOT.dig[2] + 1.6); let t = 0; while (t < 25 && Math.hypot(who.pos.x - you.pos.x, who.pos.z - you.pos.z) > 2.7) { d.step(1 / 60, you.pos, true); t += 1 / 60; }
    expect(t, `${ROUND[n].job} after ${wait} s`).toBeLessThan(20); you.pos.set(60, 0, 60); let back = 0; while (back < 40 && d.state !== 'work') { d.step(1 / 60, you.pos, false); back += 1 / 60; } expect(back).toBeLessThan(40);
  }
});

it('one can walk into the trench by the gap, down to the lower step and out again', () => {
  const lower: V2 = [TRENCH.c[0] + 1, TRENCH.c[1] - 1], you = go(new Player(bvh, trees), []); you.place(...DIG.meet); go(you, [DIG.top, DIG.slope, DIG.step, DIG.inside, DIG.brush], 0.4); expect(you.pos.y).toBeCloseTo(TRENCH.floors[1], 1);
  go(you, [lower], 0.4); for (let i = 0; i < 60; i++) you.update(1 / 60, 0, 0, false); expect(you.pos.y).toBeCloseTo(TRENCH.floors[0], 1); go(you, [[SPOT.token[0], SPOT.token[2]]]);
  expect(route(['trowel'], 'sieve')).toEqual(['trowel', 'inside', 'step', 'slope', 'top', 'bench', 'sieve']);
});
