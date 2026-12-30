import { ground } from '../terrain';
import { P, SOUTH_IN, MUSEUM, PASSAGE, WEST_IN, TRENCH, DIG, SHED, westLocal, type V2 } from '../layout';
import { southFrame, museumFrame, SOUTH_STAIR } from '../interiors';
import { MAIN } from '../westTower';
import { STEP_ANGLE, TAU, type Stair } from '../solid';

export type Light = 'afternoon' | 'evening' | 'night' | 'dusk' | 'overcast' | 'rain' | 'dawn' | 'sunrise' | 'autumn';
export type V3 = [x: number, y: number, z: number];
export interface Step {
  id: string; ch: number; light: Light;
  /** The event that completes it. */
  need: string;
  /** Where the goal is, for the map. */
  at: V3;
  /** Where you wake if you load here, and which way you face. */
  spawn: V3; look: V2;
  /** Friends who walk with you; the rest stand at their posts. */
  with?: ('f1' | 'f2')[];
  post?: { f1?: V3; f2?: V3 };
}

/** On the ground, unless a height is given. */
const up = ([x, z]: V2, y = ground(x, z)): V3 => [x, y, z];
/** A point on a stair's wall or tread at a turning angle. */
const onStair = (f: { world(u: number, v: number): V2 }, s: Stair, a: number, r: number, y: number): V3 => up(f.world(s.u + Math.cos(s.face + a) * r, s.v + Math.sin(s.face + a) * r), y);
const W = { world: westLocal }, ws = WEST_IN.mainStair, S = SOUTH_IN, polar = (a: number, r: number) => southFrame.world(Math.cos(a) * r, Math.sin(a) * r), M = (u: number, v: number) => museumFrame.world(u, v);

/** Turning angle where the listening hole meets the stair, from the channel in the layout. */
const ct = WEST_IN.channel.to, holeFace = Math.atan2(ct[1] - ws.v, ct[0] - ws.u) - ws.face;
export const HOLE_ANGLE = (() => { // the turn whose tread lies a child's chest height below the hole
  let best = 0, err = 99;
  for (let n = 0; n < 11; n++) { const a = ((holeFace % TAU) + TAU) % TAU + n * TAU, e = Math.abs(MAIN.height(a) + 1.1 - ct[2]); if (e < err) { err = e; best = a; } }
  return best;
})();
const stone = (steps: number): V3 => { const a = HOLE_ANGLE - steps * STEP_ANGLE; return onStair(W, ws, a, 1.02, MAIN.height(a) + 0.85); };
const carving = TAU * 3.35;

/** Named spots the story uses. Everything here is checked by a test that walks to it. */
export const SPOT = {
  pitch: up(P(500, 1078)), dig: up(DIG.meet), token: up([TRENCH.c[0] - 2.6, TRENCH.c[1] - 2.9]),
  hill: up([-85, -32]), window: up(westLocal(-8.7, 0.5), 8),
  bridge: up(P(424, 930)), lantern: (() => { const c = Math.cos(SHED.turn), s = Math.sin(SHED.turn); return up([SHED.c[0] + 2.6 * c + 1.2 * s, SHED.c[1] + 2.6 * s - 1.2 * c], 1.35); })(),
  shield: up(P(468, 636), 2.4), star: up(P(468, 636), 0.25), master: up(westLocal(0, 0), 5), missing: up(westLocal(WEST_IN.master.a * 0.5, -WEST_IN.master.b * 0.5), 11), channel: up(westLocal(3.2, -3.8), 10.4),
  listen: up(westLocal(ct[0], ct[1]), ct[2]), stones: [4, 6, 9, 12].map(n => ({ n, at: stone(n) })), stairFoot: up(westLocal(ws.u - 1.6, ws.v), 0.1), dogEyes: onStair(W, ws, TAU * 2 - 1.9, 0.62, MAIN.height(TAU * 2 - 1.9) + 0.62),
  gate: up(P(410, 730)), towerDoor: up(polar(S.entrance.dir, 10)), hatch: up(southFrame.world(0, 0), S.room.floor), prison: up(southFrame.world(0.4, 0.2), S.prison.floor), tally: up(polar(2.5, S.prison.r - 0.1), S.prison.floor + 0.8),
  crawl: up(polar(S.crawl.from, 2.6), S.room.floor), rubble: up(polar(S.rubble, S.crawl.r), S.crawl.floor + 0.4), knocks: [[2.92, 4.45], [3.08, 4.9], [2.92, 5.35]].map(([a, r]) => up(polar(a, r), S.crawl.floor + 0.6)),
  carving: onStair(southFrame, S.stair, carving, 0.98, SOUTH_STAIR.height(carving) + 0.95), letter: up(southFrame.world(2, 0.9), S.upper.floor + 0.05), top: up(southFrame.world(0, 0), S.upper.floor),
  yard: up(M(3, -17)), museumDoor: up(M(0, -7), 0.1), spoon: up(M(7.2, 1), 1.1), portrait: up(M(-12.7, -0.5), 1.7), desk: up(M(MUSEUM.tower.u - 1.9, MUSEUM.tower.v - 1.5), MUSEUM.tower.study + 0.9), study: up(M(MUSEUM.tower.u, MUSEUM.tower.v), MUSEUM.tower.study),
  courtyard: up(P(452, 575)), stove: up(P(440.8, 495), -1), arch: up(P(431.7, 506.7), -1.6), cellar: up(P(444, 512)),
  inside: [-19.5, -8.3, -11.4] as V3, candle: [PASSAGE.rooms[0].c[0], PASSAGE.rooms[0].floor + 1, PASSAGE.rooms[0].c[1] + 1.8] as V3, serpent: [PASSAGE.rooms[1].c[0], PASSAGE.rooms[1].floor + 0.9, PASSAGE.rooms[1].c[1] - 1.9] as V3,
  den: [PASSAGE.rooms[2].c[0], PASSAGE.rooms[2].floor, PASSAGE.rooms[2].c[1]] as V3, chest: [PASSAGE.rooms[2].c[0] - 1.6, PASSAGE.rooms[2].floor + 0.5, PASSAGE.rooms[2].c[1] + 2.1] as V3, gold: [PASSAGE.rooms[2].c[0] + 2.1, PASSAGE.rooms[2].floor + 0.1, PASSAGE.rooms[2].c[1] + 1.5] as V3,
  exit: [-96, -10.2, -40.6] as V3, mouth: [PASSAGE.mouth.at[0], ground(...PASSAGE.mouth.at, true), PASSAGE.mouth.at[1]] as V3, out: up(PASSAGE.mouth.out as V2), foot: up([-54, -30]), shed: up(P(700, 738)),
  lastDog: up(P(565, 905)),
} as const;
const D = SPOT, gate: V3 = up(P(772, 978)), at2 = (v: V3): V2 => [v[0], v[2]], near = (v: V3, dx: number, dz: number): V3 => Math.abs(v[1] - ground(v[0], v[2])) < 0.4 ? up([v[0] + dx, v[2] + dz]) : [v[0] + dx, v[1], v[2] + dz];
const both: ('f1' | 'f2')[] = ['f1', 'f2'];

export const STEPS: Step[] = [
  { id: 'meet', ch: 0, light: 'afternoon', need: 'talk:friends', at: D.pitch, spawn: gate, look: at2(D.pitch), post: { f1: near(D.pitch, 1.4, 0.6), f2: near(D.pitch, -1.2, 0) } },
  { id: 'duel', ch: 0, light: 'afternoon', need: 'duel', at: D.pitch, spawn: near(D.pitch, 0, 4), look: at2(D.pitch), post: { f1: near(D.pitch, 1.4, 0.6), f2: near(D.pitch, -1.2, 0) } },
  { id: 'dig', ch: 0, light: 'afternoon', need: 'talk:arch', at: D.dig, spawn: near(D.pitch, 0, 0), look: at2(D.dig), with: both },
  { id: 'token', ch: 0, light: 'afternoon', need: 'take:token', at: D.token, spawn: near(D.dig, 1, 3), look: at2(D.token), with: both },
  { id: 'window', ch: 0, light: 'evening', need: 'see:window', at: D.hill, spawn: near(D.dig, 1, 3), look: at2(D.hill), with: both },
  { id: 'plan', ch: 1, light: 'dusk', need: 'talk:friends', at: D.bridge, spawn: up(P(560, 985)), look: at2(D.bridge), post: { f1: near(D.bridge, 1.8, 1), f2: near(D.bridge, 2.6, -0.6) } },
  { id: 'lantern', ch: 1, light: 'dusk', need: 'take:lantern', at: D.lantern, spawn: near(D.bridge, 2, 3), look: at2(D.lantern), post: { f1: near(D.bridge, 1.8, 1), f2: near(D.bridge, 2.6, -0.6) } },
  { id: 'shield', ch: 1, light: 'dusk', need: 'eyes:shield', at: D.shield, spawn: near(D.bridge, 0, 2), look: at2(D.gate), with: both },
  { id: 'star', ch: 1, light: 'dusk', need: 'take:star', at: D.star, spawn: D.courtyard, look: at2(D.star), with: both },
  { id: 'climb', ch: 1, light: 'dusk', need: 'reach:master', at: D.master, spawn: D.courtyard, look: at2(D.gate), with: both },
  { id: 'sky', ch: 1, light: 'dusk', need: 'eyes:sky', at: D.missing, spawn: D.master, look: at2(D.missing), with: both },
  { id: 'pin', ch: 1, light: 'dusk', need: 'use:pin', at: D.missing, spawn: D.master, look: at2(D.missing), with: both },
  { id: 'channel', ch: 1, light: 'dusk', need: 'use:channel', at: D.channel, spawn: D.master, look: at2(D.channel), with: both },
  { id: 'listen', ch: 1, light: 'dusk', need: 'listen', at: D.listen, spawn: D.master, look: at2(D.listen), post: { f1: up(westLocal(1.6, -2.4), 5), f2: up(westLocal(0.4, -2.9), 5) } },
  { id: 'stone', ch: 1, light: 'dusk', need: 'take:drawing', at: D.stones[2].at, spawn: D.master, look: at2(D.listen), post: { f1: up(westLocal(1.6, -2.4), 5), f2: up(westLocal(0.4, -2.9), 5) } },
  { id: 'eyes', ch: 1, light: 'dusk', need: 'see:eyes', at: D.stairFoot, spawn: D.master, look: at2(D.listen), with: both },
  { id: 'run', ch: 1, light: 'night', need: 'reach:gate', at: D.gate, spawn: D.stairFoot, look: at2(D.gate), with: both },
  { id: 'south', ch: 2, light: 'overcast', need: 'talk:friends', at: D.towerDoor, spawn: up(P(740, 790)), look: at2(D.towerDoor), post: { f1: near(D.towerDoor, 0.6, 0.6), f2: near(D.towerDoor, 1.2, -1) } },
  { id: 'tally', ch: 2, light: 'overcast', need: 'use:tally', at: D.hatch, spawn: near(D.towerDoor, 1.5, 0.5), look: at2(D.hatch), with: ['f1'], post: { f2: near(D.towerDoor, 1.2, -1) } },
  { id: 'rubble', ch: 2, light: 'overcast', need: 'use:rubble', at: D.rubble, spawn: D.hatch, look: at2(D.crawl), post: { f1: up(southFrame.world(1.2, -1.2), 0.1), f2: near(D.towerDoor, 1.2, -1) } },
  { id: 'hollow', ch: 2, light: 'overcast', need: 'use:hollow', at: D.knocks[1], spawn: D.hatch, look: at2(D.crawl), post: { f1: up(southFrame.world(1.2, -1.2), 0.1), f2: near(D.towerDoor, 1.2, -1) } },
  { id: 'shieldstone', ch: 2, light: 'overcast', need: 'use:shieldstone', at: D.carving, spawn: D.hatch, look: at2(D.crawl), post: { f1: up(southFrame.world(1.2, -1.2), 0.1), f2: near(D.towerDoor, 1.2, -1) } },
  { id: 'letter', ch: 2, light: 'overcast', need: 'take:letter', at: D.letter, spawn: D.hatch, look: at2(D.crawl), post: { f1: up(southFrame.world(1.2, -1.2), 0.1), f2: near(D.towerDoor, 1.2, -1) } },
  { id: 'yard', ch: 3, light: 'rain', need: 'talk:friends', at: D.yard, spawn: up(P(975, 520)), look: at2(D.yard), post: { f1: D.yard, f2: near(D.yard, 1.5, 1) } },
  { id: 'portrait', ch: 3, light: 'rain', need: 'use:portrait', at: D.portrait, spawn: near(D.yard, 1, -2), look: at2(D.museumDoor), post: { f1: D.yard, f2: near(D.yard, 1.5, 1) } },
  { id: 'desk', ch: 3, light: 'rain', need: 'desk:open', at: D.desk, spawn: near(D.yard, 1, -2), look: at2(D.museumDoor), post: { f1: D.yard, f2: near(D.yard, 1.5, 1) } },
  { id: 'match', ch: 3, light: 'rain', need: 'plan:match', at: D.desk, spawn: D.study, look: at2(D.desk), post: { f1: D.yard, f2: near(D.yard, 1.5, 1) } },
  { id: 'away', ch: 3, light: 'rain', need: 'reach:yard', at: D.yard, spawn: D.study, look: at2(D.yard), post: { f1: D.yard, f2: near(D.yard, 1.5, 1) } },
  { id: 'night', ch: 4, light: 'night', need: 'talk:friends', at: D.courtyard, spawn: near(D.bridge, 0, 2), look: at2(D.gate), post: { f1: D.courtyard, f2: near(D.courtyard, 1.4, 0.8) } },
  { id: 'stove', ch: 4, light: 'night', need: 'eyes:stove', at: D.stove, spawn: near(D.courtyard, 1, 1), look: at2(D.stove), with: both },
  { id: 'stones', ch: 4, light: 'night', need: 'use:stones', at: D.arch, spawn: D.cellar, look: at2(D.arch), with: both },
  { id: 'hound', ch: 4, light: 'night', need: 'see:hound', at: D.den, spawn: D.cellar, look: at2(D.arch), post: { f1: near(D.cellar, 1, -1), f2: near(D.cellar, 1.8, 0.4) } },
  { id: 'calm', ch: 4, light: 'night', need: 'calm', at: D.chest, spawn: near(D.den, 3.4, -4.6), look: at2(D.chest), post: { f1: near(D.cellar, 1, -1), f2: near(D.cellar, 1.8, 0.4) } },
  { id: 'chest', ch: 4, light: 'night', need: 'chest', at: D.chest, spawn: D.den, look: at2(D.chest), post: { f1: near(D.cellar, 1, -1), f2: near(D.cellar, 1.8, 0.4) } },
  { id: 'out', ch: 4, light: 'night', need: 'use:exit', at: D.exit, spawn: D.den, look: [-62.5, -26.2], post: { f1: near(D.cellar, 1, -1), f2: near(D.cellar, 1.8, 0.4) } },
  { id: 'hill', ch: 5, light: 'dawn', need: 'see:gone', at: D.hill, spawn: D.out, look: at2(D.hill), post: { f1: D.foot, f2: near(D.foot, 1.4, 1) } },
  { id: 'friends', ch: 5, light: 'sunrise', need: 'talk:friends', at: D.foot, spawn: near(D.hill, 0, 1), look: at2(D.foot), post: { f1: D.foot, f2: near(D.foot, 1.4, 1) } },
  { id: 'back', ch: 5, light: 'sunrise', need: 'talk:care', at: D.shed, spawn: near(D.foot, -2, 0), look: at2(D.shed), with: both },
  { id: 'tell', ch: 5, light: 'sunrise', need: 'talk:arch', at: D.dig, spawn: near(D.shed, 0, 3), look: at2(D.dig), with: both },
  { id: 'news', ch: 6, light: 'autumn', need: 'talk:rest', at: D.towerDoor, spawn: gate, look: at2(D.towerDoor) },
  { id: 'again', ch: 6, light: 'autumn', need: 'use:again', at: D.carving, spawn: near(D.towerDoor, 2, 0.5), look: at2(D.hatch) },
  { id: 'last', ch: 6, light: 'autumn', need: 'use:dog', at: D.lastDog, spawn: near(D.towerDoor, 2, 0.5), look: at2(D.lastDog) },
];

export interface Save { v: 1; step: number; names: { you: string; f1: string; f2: string; best: string }; finds: string[]; left?: string; told?: string; late: number; gold?: boolean; spoon?: boolean }
export const fresh = (names: Save['names']): Save => ({ v: 1, step: 0, names, finds: [], late: 0 });
/** Pure rule: the right event moves the story on by one, anything else changes nothing. */
export const advance = (s: Save, event: string): Save => STEPS[s.step]?.need === event ? { ...s, step: s.step + 1 } : s;
export const isSave = (x: unknown): x is Save => { const s = x as Save; return !!s && s.v === 1 && Number.isInteger(s.step) && s.step >= 0 && s.step <= STEPS.length && !!s.names && Array.isArray(s.finds); };
export const stepIndex = (id: string) => STEPS.findIndex(s => s.id === id);

/** Small finds, all reachable on foot. The first twelve belong to chapters one and two. */
export const FIND_AT: Record<string, V3> = {
  schilling: up(P(455, 895)), ferding: up(P(620, 818)), kopek: up(P(330, 1060)), button: up(P(640, 1160)), shard: up(P(560, 625)), ore: up(P(495, 520)), bead: up(P(610, 555)), ball: up(P(470, 690)),
  nail: up(westLocal(-3.2, 3), WEST_IN.third.floor), key: up(westLocal(-5, -3.2), 5), marble: up(P(160, 806)), solidus: up(westLocal(-4, -4), WEST_IN.attic.floor),
  bone: up(southFrame.world(-1.6, 1.6), S.upper.floor), thimble: up(southFrame.world(1.4, -1.4), S.middle.floor), pfennig: up(M(-11.8, 5.6), 0.1), horseshoe: up(P(985, 470)),
  buckle: up(P(440, 480)), whistle: [-51, -13, -30.5], tile: up(P(530, 440)), seal: up(M(MUSEUM.tower.u + 1.5, MUSEUM.tower.v + 2), MUSEUM.tower.study),
};
