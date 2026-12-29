import { MUSEUM, SHED, type V2 } from './layout';
import { ground } from './terrain';
import { museumFrame } from './interiors';
import { Frame } from './solid';
import type { V3 } from './story/quest';

/** The rounds the grown-ups walk. */
export const g3 = (p: V2): V3 => [p[0], ground(...p), p[1]];
const shed = new Frame(SHED.c, SHED.turn);
export const SHED_ROUND: V3[] = [[7, 3.5], [0.5, 5], [-7, 4], [-8, -4], [0, -5], [7, -4]].map(([u, v]) => g3(shed.world(u, v)));
export const inMuseum = (u: number, v: number): V3 => { const p = museumFrame.world(u, v); return [p[0], MUSEUM.floor, p[1]]; };
export const MUSEUM_ROUND: V3[] = [[1.8, 2.5], [0, 4], [-5, 4], [-5, 5.6], [-11.4, 4.2], [-5, 4], [0, 4], [5, 4], [9.8, 4], [5, 4], [0, 4]].map(([u, v]) => inMuseum(u, v));
