import { PLATEAU, PARK_Y, PARK_FALL, MOAT, CASTLE_FLOOR, ZWINGER, CELLARS, RIEKSTU, TOWERS, TRENCH, DIG, PASSAGE, edgeDist, segDist, type V2 } from './layout';
import town from './town.json';

/** Is a point in this outline? Made once for each, with a quick look at its box first: this is asked hundreds of thousands of times while the game loads. */
const area = (p: readonly V2[]) => {
  const n = p.length, X = Float64Array.from(p, q => q[0]), Z = Float64Array.from(p, q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z);
  return (x: number, z: number) => { if (x < x0 || x > x1 || z < z0 || z > z1) return false; let c = false; for (let i = 0, j = n - 1; i < n; j = i++) if ((Z[i] > z) !== (Z[j] > z) && x < (X[j] - X[i]) * (z - Z[i]) / (Z[j] - Z[i]) + X[i]) c = !c; return c; };
};

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const POND = town.pond as V2[];
export const WATER_Y = PARK_Y - 0.5;

/** Where a place is as seen from the old cave mouth: metres out of it, and to the side. */
export const fromMouth = (x: number, z: number): V2 => { const [m, o] = [PASSAGE.mouth.at, PASSAGE.mouth.out], l = Math.hypot(o[0] - m[0], o[1] - m[1]), n = [(o[0] - m[0]) / l, (o[1] - m[1]) / l], a = x - m[0], b = z - m[1]; return [a * n[0] + b * n[1], b * n[0] - a * n[1]]; };
let foot: number | null = null;
/** The hill comes out over the cave mouth, so that its stones stand in a bank of earth. */
const bank = (x: number, z: number, y: number) => {
  if (Math.abs(x - PASSAGE.mouth.at[0]) > 9 || Math.abs(z - PASSAGE.mouth.at[1]) > 9) return y;
  const [n, s] = fromMouth(x, z), deep = Math.min(7, Math.max(0, -n)); if (n > 0.1) return y;
  foot ??= ground(...PASSAGE.mouth.at, true); return y + Math.max(0, foot + 2.3 + 0.08 * deep - y) * (1 - smooth(0.6 + 0.12 * deep, 1.9 + 0.4 * deep, Math.abs(s))) * (1 - smooth(-0.25, 0.1, n));
};
/** How far digging, and the bank over the cave, have changed the height of a place. */
export const cut = (x: number, z: number) => ground(x, z) - ground(x, z, true);
/** The dig: a stepped trench, and the heap of earth out of it. */
const dug = (x: number, z: number, y: number) => {
  const t = Math.max(Math.abs(x - TRENCH.c[0]) - TRENCH.a, Math.abs(z - TRENCH.c[1]) - TRENCH.b), [low, high] = TRENCH.floors;
  if (t < 0.3) y += (Math.min(y, low + (high - low) * smooth(-0.15, 0.15, z - TRENCH.c[1])) - y) * (1 - smooth(0, 0.3, t));
  const h = Math.hypot(x - DIG.heap.c[0], z - DIG.heap.c[1]); return h < DIG.heap.r ? y + DIG.heap.h * (1 - smooth(0.1, DIG.heap.r, h)) : y;
};
const inFloor = area(CASTLE_FLOOR), inWest = area(TOWERS.west.base), inZwinger = area(ZWINGER.p), inPlateau = area(PLATEAU), inPond = area(POND), inCellar = CELLARS.map(c => area(c.p));
/** Beyond this box there is only the level park and the pond. */
const NEAR = (() => { const far = Math.max(PARK_FALL, MOAT.reach) + 1, r = RIEKSTU.topR + RIEKSTU.reach, [tx, tz] = TRENCH.c, all: V2[] = [...PLATEAU, ...CASTLE_FLOOR, ...ZWINGER.p, ...MOAT.line, [RIEKSTU.c[0] - r, RIEKSTU.c[1] - r], [RIEKSTU.c[0] + r, RIEKSTU.c[1] + r], [tx - TRENCH.a, tz - TRENCH.b], [tx + TRENCH.a, tz + TRENCH.b], TOWERS.south.c as V2]; const xs = all.map(q => q[0]), zs = all.map(q => q[1]); return [Math.min(...xs) - far, Math.max(...xs) + far, Math.min(...zs) - far, Math.max(...zs) + far]; })();
/** Ground height in metres at any point. Analytic, so physics and mesh agree. `whole`: as if nobody had dug there. */
export function ground(x: number, z: number, whole = false): number {
  if (x < NEAR[0] || x > NEAR[1] || z < NEAR[2] || z > NEAR[3]) return inPond(x, z) ? PARK_Y - 1.6 * smooth(0, 5, edgeDist(x, z, POND)) : PARK_Y;
  if (Math.hypot(x - TOWERS.south.c[0], z - TOWERS.south.c[1]) < 5.4) return -6;
  if (inFloor(x, z)) {
    // Hollow under the West Tower, which brings its own floors.
    if (inWest(x, z) && edgeDist(x, z, TOWERS.west.base) > 1.2) return -6;
    for (let k = 0; k < CELLARS.length; k++) if (inCellar[k](x, z)) { const c = CELLARS[k]; return c.y * smooth(0, 4, Math.min(...c.p.slice(1).map((q, i) => segDist(x, z, c.p[i], q)))); }
    return 0;
  }
  if (inZwinger(x, z)) return ZWINGER.y;
  let y = 0;
  if (!inPlateau(x, z)) y = PARK_Y * smooth(0, PARK_FALL, edgeDist(x, z, PLATEAU));
  let m = Infinity;
  for (let i = 0; i + 1 < MOAT.line.length; i++) m = Math.min(m, segDist(x, z, MOAT.line[i], MOAT.line[i + 1]));
  y = Math.min(y, y * 0.3 - MOAT.depth * (1 - smooth(MOAT.flat, MOAT.reach, m)));
  const d = Math.hypot(x - RIEKSTU.c[0], z - RIEKSTU.c[1]);
  y += RIEKSTU.h * (1 - smooth(RIEKSTU.topR, RIEKSTU.topR + RIEKSTU.reach, d));
  if (inPond(x, z)) y -= 1.6 * smooth(0, 5, edgeDist(x, z, POND));
  return whole ? y : dug(x, z, bank(x, z, y));
}
/** What holds you up: nothing but its own floor, once you are down in the passage. */
export function footing(x: number, y: number, z: number): number {
  const g = ground(x, z);
  if (y < -5.5 && y < g - 1) {
    for (let i = 0; i + 1 < PASSAGE.path.length; i++) { const [a, b] = [PASSAGE.path[i], PASSAGE.path[i + 1]]; if (segDist(x, z, [a[0], a[1]], [b[0], b[1]]) < 16) return -60; }
  }
  return g;
}
