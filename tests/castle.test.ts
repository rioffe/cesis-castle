import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { P, TOWERS, BRIDGE, WALLS, PLACES, NEW_CASTLE, SOUTH_IN, MUSEUM, PASSAGE, WEST_IN, westLocal, type V2 } from '../src/layout';
import { ground } from '../src/terrain';
import { Player } from '../src/player';
import { bvh, trees, parts, tower, rooms, dist, walk, go } from './helpers';
import { MAIN, SMALL } from '../src/westTower';
import { southFrame, museumFrame, studyStair, SOUTH_STAIR, STUDY_STAIR } from '../src/interiors';

const len = (id: string) => { const w = WALLS.find(w => w.id === id)!; return dist(w.pts[0], w.pts.at(-1)!); };
describe('layout matches published measurements', () => {
  it('tower diameters', () => {
    expect(TOWERS.west.r * 2).toBeCloseTo(16.7, 1);
    expect(Math.abs(TOWERS.south.r * 2 - 14.1)).toBeLessThan(1);
    expect(Math.abs(TOWERS.north.r * 2 - 15)).toBeLessThan(1);
  });
  it('west tower to New Castle spans the same distance as on the map (167 m)', () => {
    expect(Math.abs(TOWERS.lademacher.c[0] + TOWERS.lademacher.r - TOWERS.outer.c[0] - 167)).toBeLessThan(2);
  });
  it('hall and chapel walls are about the published room lengths', () => {
    expect(Math.abs(len('chapel, north') - 25)).toBeLessThan(3.5);
    expect(Math.abs(len('south wing, outer') - 24)).toBeLessThan(3.5);
  });
  it('New Castle is about 29 x 18 m', () => expect(Math.abs(dist(NEW_CASTLE.p[0], NEW_CASTLE.p[1]) - 28)).toBeLessThan(3));
  it('every wall over an opening has an underside', () => {
    for (const w of WALLS) for (const o of w.open ?? []) { const k = o.seg ?? 0, a = w.pts[k], b = w.pts[k + 1], L = dist(a, b), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; for (const s of [-0.4, -0.2, 0.01, 0.2, 0.4]) for (const v of [-0.3, 0, 0.3]) {
      const t = o.at + s * o.w / L, x = a[0] + (b[0] - a[0]) * t + nx * v * w.t, z = a[1] + (b[1] - a[1]) * t + nz * v * w.t, y = o.head - 0.75; const up = new THREE.Ray(new THREE.Vector3(x, y, z), new THREE.Vector3(0, 1, 0)), front = bvh.raycastFirst(up, THREE.FrontSide), any = bvh.raycastFirst(up, THREE.DoubleSide);
      if (any && any.distance < 8) { expect(front?.distance, `${w.id} at ${o.at}`).toBeCloseTo(any.distance, 3); expect(any.distance, `${w.id} at ${o.at}`).toBeLessThan(1); } } }
  });
  it('the footbridge is closed from below', () => { const { a, b, y } = BRIDGE, q = new THREE.Ray(new THREE.Vector3((a[0] + b[0]) / 2, y - 2, (a[1] + b[1]) / 2), new THREE.Vector3(0, 1, 0)); expect(bvh.raycastFirst(q, THREE.FrontSide)?.distance).toBeCloseTo(1.7, 2); });
  it('geometry has no broken numbers', () => { for (const g of [...Object.values(parts), ...Object.values(tower), ...Object.values(rooms)]) expect(Array.from(g.getAttribute('position').array).every(Number.isFinite)).toBe(true); });
});

describe('you can walk it', () => {
  it('east gate -> bridge -> courtyard, staying on the deck', () => {
    const who = walk([P(815, 990), P(772, 978), P(421, 935), BRIDGE.b, [(BRIDGE.a[0] + BRIDGE.b[0]) / 2, (BRIDGE.a[1] + BRIDGE.b[1]) / 2]]);
    expect(who.pos.y).toBeGreaterThan(-0.1);
    walk([BRIDGE.b, BRIDGE.a, P(410, 735), P(416, 690), P(431, 645), P(470, 580)], who);
    expect(Math.abs(who.pos.y)).toBeLessThan(0.3);
  });
  it('courtyard -> great hall through a doorway', () => { walk([P(480, 620), P(500, 622), P(518, 627), P(545, 650)]); });
  it('into the cellars and out again', () => {
    const who = walk([P(455, 540), P(446, 510), P(434, 510)]);
    expect(who.pos.y).toBeLessThan(-1);
    walk([[who.pos.x, who.pos.z], P(446, 510), P(465, 545)], who);
    expect(who.pos.y).toBeGreaterThan(-0.5);
  });
  it('down into the moat and back up', () => { const who = walk([P(560, 930), P(560, 835)]); expect(who.pos.y).toBeLessThan(-4); walk([[who.pos.x, who.pos.z], P(560, 930)], who); });
  it('up Riekstu kalns from the park', () => { const who = walk([[-125, -32], [-85, -32]]); expect(who.pos.y).toBeGreaterThan(-3); });
  it('into the ruined west tower through the breach', () => { const c = TOWERS.outer.c, a = TOWERS.outer.breachAngle; walk([[c[0] + 14 * Math.cos(a), c[1] + 14 * Math.sin(a)], [c[0], c[1]]]); });
  it('walls stop you', () => { expect(() => walk([P(440, 1300), P(440, 1200)])).toThrow(/stuck/); });
  it('every viewpoint is clear and lets you move', () => {
    for (const pl of PLACES) {
      const who = new Player(bvh, trees); who.place(...pl.at, pl.y);
      expect(Math.hypot(who.pos.x - pl.at[0], who.pos.z - pl.at[1]), pl.name).toBeLessThan(0.3);
      expect(who.pos.y - (pl.y ?? ground(...pl.at)), pl.name).toBeLessThan(0.5);
      const d = dist(pl.look, pl.at);
      for (let i = 0; i < 60; i++) who.update(1 / 60, (pl.look[0] - pl.at[0]) / d * 3, (pl.look[1] - pl.at[1]) / d * 3, false);
      expect(dist([who.pos.x, who.pos.z], pl.at), pl.name).toBeGreaterThan(1.5);
    }
  });
});

/** Points round a spiral, just inside the outer wall. */
const round = (f: { world(u: number, v: number): V2 }, s: { u: number; v: number; face: number }, a0: number, a1: number): V2[] => {
  const n = Math.ceil(Math.abs(a1 - a0) / 0.35);
  return Array.from({ length: n + 1 }, (_, i) => { const a = s.face + a0 + (a1 - a0) * i / n; return f.world(s.u + Math.cos(a) * 0.58, s.v + Math.sin(a) * 0.58); });
};
describe('story places', () => {
  const S = southFrame, I = SOUTH_IN, polar = (a: number, r: number) => S.world(Math.cos(a) * r, Math.sin(a) * r);
  it('South Tower: in, through the crawl, up the sealed stair and back', () => {
    const who = walk([P(612, 700), polar(I.entrance.dir, 11), polar(I.entrance.dir, 1)]);
    expect(Math.abs(who.pos.y - I.room.floor)).toBeLessThan(0.2);
    who.crouch = true;
    const arc = Array.from({ length: 12 }, (_, i) => polar(I.crawl.from + (2.95 - I.crawl.from) * i / 11, I.crawl.r));
    go(who, [polar(I.crawl.from, 2), polar(I.crawl.from, 3.8), ...arc], 0.35);
    who.crouch = false; go(who, round(S, I.stair, Math.PI / 2, SOUTH_STAIR.total), 0.35); go(who, [S.world(0, 0)], 0.4);
    expect(Math.abs(who.pos.y - I.upper.floor)).toBeLessThan(0.2);
    go(who, [...round(S, I.stair, SOUTH_STAIR.total, Math.PI / 2)], 0.35); who.crouch = true; go(who, [...arc.reverse(), polar(I.crawl.from, 2)], 0.35);
    expect(who.pos.y).toBeLessThan(0.6);
  });
  it('the crawl is too low to stand in', () => {
    const who = new Player(bvh, trees); who.crouch = true; who.place(...polar(1.3, I.crawl.r), I.crawl.floor); who.crouch = false;
    for (let i = 0; i < 20; i++) who.update(1 / 60, 0, 0, false); expect(who.h).toBeLessThan(1);
  });
  it('museum: every room, and up to the study', () => {
    const M = museumFrame, U = MUSEUM, t = U.tower, w = (u: number, v: number) => M.world(u, v);
    const who = walk([w(0, -14), w(0, -5), w(1.9, -2), w(1.9, 2), w(0, 4), w(-6, 4), w(-6, -4.6), w(0, -4.6), w(6, -4.6), w(6, 4), w(9.9, 2.6), w(9.9, 0), w(9.5, -3.2), w(t.u - 2.2, t.v + 1.2), w(t.u, t.v), w(t.u + 1.8, t.v - 1.03)]);
    go(who, round(M, studyStair, 0, STUDY_STAIR.total), 0.35); go(who, [w(t.u, t.v)], 0.4);
    expect(Math.abs(who.pos.y - t.study)).toBeLessThan(0.2);
  });
  it('passage: end to end, and into each side room', () => {
    const who = new Player(bvh, trees), p = PASSAGE.path; who.place(p[0][0], p[0][1], p[0][2] + 0.1);
    go(who, p.slice(1).map(q => [q[0], q[1]] as V2)); expect(who.pos.y).toBeLessThan(-10);
    for (const r of PASSAGE.rooms) { who.place(...r.from, r.floor + 0.6); go(who, [r.c]); expect(Math.abs(who.pos.y - r.floor), r.id).toBeLessThan(0.3); go(who, [r.from]); }
  });
});

describe('West Tower inside', () => {
  const T = WEST_IN, L = westLocal;
  /** Points up a spiral between two turning angles, just inside the outer wall. */
  const spiral = (s: { u: number; v: number; face: number }, a0: number, a1: number): V2[] => {
    const n = Math.ceil(Math.abs(a1 - a0) / 0.35);
    return Array.from({ length: n + 1 }, (_, i) => { const a = s.face + a0 + (a1 - a0) * i / n; return L(s.u + Math.cos(a) * 0.62, s.v + Math.sin(a) * 0.62); });
  };
  const TAU = Math.PI * 2, m = T.mainStair, room = L(2.8, m.v);
  const climb = (who: Player, from: number, to: number) => { go(who, spiral(m, from * TAU, to * TAU), 0.3); go(who, [room], 0.4); };
  const level = (who: Player, y: number) => expect(Math.abs(who.pos.y - y), `height ${who.pos.y.toFixed(2)}, wanted ${y}`).toBeLessThan(0.15);

  it('the chamber is the published 7.7 x 8.1 m', () => { expect(T.master.a * 2).toBeCloseTo(8.1, 1); expect(T.master.b * 2).toBeCloseTo(7.7, 1); });
  it('stairs reach every floor', () => { expect(MAIN.total / TAU).toBeCloseTo(10); expect(SMALL.total / TAU).toBeCloseTo(2); });
  it('from the courtyard, up to the attic, and back down to the cellar', () => {
    const who = walk([P(431, 645), P(418, 680), L(11.2, T.entrance.v), L(6, T.entrance.v), L(2.8, 1.5), room]);
    level(who, T.ground.floor);
    climb(who, 2, 4); level(who, T.master.floor);
    climb(who, 4, 8); level(who, T.third.floor);
    climb(who, 8, 10); level(who, T.attic.floor);
    climb(who, 10, 8); level(who, T.third.floor);
    climb(who, 8, 4); climb(who, 4, 2); climb(who, 2, 0); level(who, T.cellar.floor);
    climb(who, 0, 2); level(who, T.ground.floor);
  });
  it('down the small stair from the chamber', () => {
    const who = new Player(bvh, trees), s = T.smallStair; who.place(...L(s.u, -2.8), T.master.floor);
    go(who, spiral(s, 2 * TAU, 0), 0.3); go(who, [L(s.u, -2.8)], 0.4); level(who, T.ground.floor);
  });
  it('up the steps into each window recess, without falling out', () => {
    for (const [to, out] of [[L(-0.35, 5.2), L(-0.35, 14)], [L(-5.4, 0.5), L(-14, 0.5)]]) {
      const who = new Player(bvh, trees); who.place(...L(0, 0), T.master.floor); go(who, [to], 0.4);
      expect(who.pos.y).toBeGreaterThan(T.master.floor + 0.7);
      expect(() => go(who, [out], 0.4)).toThrow(/stuck/);
    }
  });
  it('standing still on the stair, you stay put', () => {
    const who = new Player(bvh, trees), a = 5 * TAU + 2.5; who.place(...spiral(m, a, a + 0.01)[0], MAIN.height(a) + 0.1);
    const p = who.pos.clone(); for (let i = 0; i < 120; i++) who.update(1 / 60, 0, 0, false);
    expect(who.pos.distanceTo(p)).toBeLessThan(0.05);
  });
});
