import { PLATEAU, PARK_Y, PARK_FALL, MOAT, CASTLE_FLOOR, ZWINGER, CELLARS, RIEKSTU, TOWERS, TRENCH, PASSAGE, inside, edgeDist, segDist, type V2 } from './layout';
import town from './town.json';

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const POND = town.pond as V2[];
export const WATER_Y = PARK_Y - 0.5;

const surface = (x: number, z: number) => {
  const t = Math.max(Math.abs(x - TRENCH.c[0]) - TRENCH.a, Math.abs(z - TRENCH.c[1]) - TRENCH.b);
  return t < 0.5 ? -TRENCH.depth * (1 - smooth(0, 0.5, t)) : 0;
};
/** Ground height in metres at any point. Analytic, so physics and mesh agree. */
export function ground(x: number, z: number): number {
  if (Math.hypot(x - TOWERS.south.c[0], z - TOWERS.south.c[1]) < 5.4) return -6;
  if (inside(x, z, CASTLE_FLOOR)) {
    // Hollow under the West Tower, which brings its own floors.
    if (inside(x, z, TOWERS.west.base) && edgeDist(x, z, TOWERS.west.base) > 1.2) return -6;
    for (const c of CELLARS) if (inside(x, z, c.p)) return c.y * smooth(0, 4, Math.min(...c.p.slice(1).map((q, i) => segDist(x, z, c.p[i], q))));
    return 0;
  }
  if (inside(x, z, ZWINGER.p)) return ZWINGER.y;
  let y = 0;
  if (!inside(x, z, PLATEAU)) y = PARK_Y * smooth(0, PARK_FALL, edgeDist(x, z, PLATEAU));
  let m = Infinity;
  for (let i = 0; i + 1 < MOAT.line.length; i++) m = Math.min(m, segDist(x, z, MOAT.line[i], MOAT.line[i + 1]));
  y = Math.min(y, y * 0.3 - MOAT.depth * (1 - smooth(MOAT.flat, MOAT.reach, m)));
  const d = Math.hypot(x - RIEKSTU.c[0], z - RIEKSTU.c[1]);
  y += RIEKSTU.h * (1 - smooth(RIEKSTU.topR, RIEKSTU.topR + RIEKSTU.reach, d));
  if (inside(x, z, POND)) y -= 1.6 * smooth(0, 5, edgeDist(x, z, POND));
  return y + surface(x, z);
}
/** What holds you up: nothing but its own floor, once you are down in the passage. */
export function footing(x: number, y: number, z: number): number {
  const g = ground(x, z);
  if (y < -5.5 && y < g - 1) {
    for (let i = 0; i + 1 < PASSAGE.path.length; i++) { const [a, b] = [PASSAGE.path[i], PASSAGE.path[i + 1]]; if (segDist(x, z, [a[0], a[1]], [b[0], b[1]]) < 16) return -60; }
  }
  return g;
}
