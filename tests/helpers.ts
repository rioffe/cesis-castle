import { buildCastle, plantTrees } from '../src/build';
import { buildTown } from '../src/town';
import { makeCollider, Player } from '../src/player';
import { buildWestTower, towerSolids } from '../src/westTower';
import { buildInteriors, interiorSolids } from '../src/interiors';
import { solidProps } from '../src/props';
import type { V2 } from '../src/layout';
export const parts = buildCastle(), trees = plantTrees(), tower = await buildWestTower(), rooms = await buildInteriors(), props = solidProps().painted();
export const bvh = makeCollider([...Object.values(parts), buildTown().solid, ...towerSolids(tower), ...interiorSolids(rooms), props]);
export const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Walk straight between points; fail if any leg stops making progress. */
export function walk(route: V2[], who = new Player(bvh, trees)) { who.place(...route[0]); return go(who, route.slice(1)); }
export function go(who: Player, route: V2[], near = 0.8) {
  for (const to of route) {
    let t = 0;
    while (Math.hypot(to[0] - who.pos.x, to[1] - who.pos.z) > near) {
      const dx = to[0] - who.pos.x, dz = to[1] - who.pos.z, d = Math.hypot(dx, dz);
      who.update(1 / 60, dx / d * 4, dz / d * 4, false);
      if ((t += 1 / 60) > 25) throw new Error(`stuck at ${who.pos.toArray().map(n => n.toFixed(1))} heading for ${to.map(n => n.toFixed(1))}`);
    }
  }
  return who;
}
