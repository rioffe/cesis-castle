import type { PlaceName } from './story/en';
/**
 * The whole castle as numbers. Correct a value here and the building, the
 * collision, the map and the tests all follow.
 *
 * Horizontal positions are written as pixels on the published site plan
 * (Wikimedia Commons, CesuPils_PLANS_2009-11-02.jpg at 1280 px wide), so any
 * figure can be checked against the drawing. P() turns them into metres.
 * World axes: +X east, +Z south, +Y up. Origin: centre of the upper courtyard.
 *
 * Heights are metres above the courtyard. The plan has none, so they are
 * ESTIMATES read from photos, using the West Tower's 16.7 m width as a ruler.
 */
export type V2 = [number, number];
export const PX_PER_M = 234 / 50; // the plan's 0-50 m scale bar
export const ORIGIN: V2 = [480, 590];
export const P = (x: number, y: number): V2 => [(x - ORIGIN[0]) / PX_PER_M, (y - ORIGIN[1]) / PX_PER_M];
const PP = (...p: V2[]): V2[] => p.map(([x, y]) => P(x, y));

/** An opening: centre as a 0-1 fraction of the segment, width, bottom and top (m). */
export interface Opening { at: number; w: number; sill: number; head: number; seg?: number }
export interface Wall {
  id: string; pts: V2[]; t: number;
  /** Top height: one value, or one per point. */
  top: number | number[];
  /** How ragged the broken top is, in metres. */
  jag?: number; open?: Opening[];
}

const upperWindows = (n: number, w: number, sill: number, head: number): Opening[] =>
  Array.from({ length: n }, (_, i) => ({ at: (i + 0.5) / n, w, sill, head }));

export const WALLS: Wall[] = [
  // --- South wing
  { id: 'south wing, outer', pts: PP([424, 691], [530, 733]), t: 2.5, top: [15, 16], jag: 1.6,
    open: [...upperWindows(4, 1.5, 6, 10), { at: 0.3, w: 1, sill: 1.6, head: 3 }, { at: 0.7, w: 1, sill: 1.6, head: 3 }] },
  { id: 'south wing, courtyard side', pts: PP([437, 650], [488, 675]), t: 2, top: [8, 12], jag: 1.5,
    open: [{ at: 0.45, w: 1.4, sill: 0, head: 2.4 }, { at: 0.2, w: 1.1, sill: 6, head: 8 }] },
  { id: 'south wing, gate side', pts: PP([433, 676], [425, 693]), t: 1.6, top: [6, 12], jag: 1 },
  { id: 'south/east wing divider', pts: PP([495, 680], [481, 712]), t: 2.2, top: 13, jag: 1.4,
    open: [{ at: 0.4, w: 1.5, sill: 0, head: 2.5 }] },
  // --- East wing
  { id: 'east wing, outer', pts: PP([608, 592], [555, 726]), t: 2.6, top: [14, 15.5], jag: 1.6,
    open: [...upperWindows(5, 2, 6, 10.5), ...upperWindows(5, 0.9, 1.5, 2.8)] },
  { id: 'east wing, courtyard side', pts: PP([545, 562], [497, 678]), t: 2.2, top: [11, 15], jag: 1.5,
    open: [{ at: 0.27, w: 1.8, sill: 0, head: 2.6 }, { at: 0.56, w: 1.8, sill: 0, head: 2.6 }, { at: 0.8, w: 1.8, sill: 0, head: 2.8 },
      ...[0.4, 0.5, 0.64, 0.73, 0.88].map(at => ({ at, w: 1.1, sill: 6.2, head: 8.6 }))] },
  { id: 'east wing, cross wall', pts: PP([532, 613], [586, 636]), t: 1.6, top: 10, jag: 1.8,
    open: [{ at: 0.5, w: 1.4, sill: 0, head: 2.4 }] },
  // --- Chapel
  { id: 'chapel, north', pts: PP([564, 507], [665, 543]), t: 2.2, top: [5, 6.5], jag: 1.2 },
  { id: 'chapel, east', pts: PP([662, 545], [646, 602]), t: 2.2, top: [8, 6], jag: 1.2 },
  { id: 'chapel, south', pts: PP([581, 574], [612, 588]), t: 1.6, top: [8, 12], jag: 1.2 },
  { id: 'chapel, west', pts: PP([566, 512], [543, 545]), t: 1.5, top: 4, jag: 0.8 },
  // --- North wing
  { id: 'north wing, outer', pts: PP([470, 418], [564, 507]), t: 2.2, top: [4.5, 3.5], jag: 1 },
  { id: 'north wing, courtyard side', pts: PP([440, 445], [497, 497]), t: 1.6, top: 1.8, jag: 0.5 },
  { id: 'north wing, courtyard side east', pts: PP([519, 522], [543, 546]), t: 1.8, top: 3, jag: 0.6 },
  { id: 'north wing, cross wall', pts: PP([535, 482], [508, 515]), t: 1.5, top: 2.2, jag: 0.6 },
  // --- West wing: the part destroyed in 1577
  { id: 'west wing, outer', pts: PP([444, 425], [405, 545], [379, 618]), t: 2, top: [4, 2.8, 4], jag: 1.1 },
  { id: 'west wing, courtyard side', pts: PP([443, 532], [430, 560], [412, 628]), t: 1.4, top: [1.2, 1.4, 2], jag: 0.4 },
  { id: 'west wing, cross wall', pts: PP([398, 547], [432, 560]), t: 1.5, top: 1.4, jag: 0.4 },
  { id: 'west cellar, dug face', pts: PP([418, 541], [444, 462]), t: 0.7, top: 0.05, jag: 0.1 },
  // --- Gate zwinger and moat works
  { id: 'gate passage, east', pts: PP([427, 703], [417, 756], [455, 764], [518, 764]), t: 1.7, top: [2.5, 1, 0.7, 0.7], jag: 0.3 },
  { id: 'moat retaining wall', pts: PP([441, 796], [490, 797], [560, 786], [579, 776]), t: 2.1, top: -1.1, jag: 0.2 },
  { id: 'gate passage, west', pts: PP([398, 716], [393, 772]), t: 1.6, top: [2, 1.2], jag: 0.4 },
  { id: 'gate block, west', pts: PP([387, 776], [383, 842]), t: 1.9, top: -1.4, jag: 0.4 },
  { id: 'gate block, east', pts: PP([412, 780], [406, 844]), t: 1.5, top: -1.4, jag: 0.4 },
  { id: 'gate block, cross 1', pts: PP([387, 778], [412, 781]), t: 1.8, top: -1.4, jag: 0.3 },
  { id: 'gate block, cross 2', pts: PP([385, 812], [409, 816]), t: 1.6, top: -1.6, jag: 0.3 },
  { id: 'gate block, cross 3', pts: PP([383, 840], [406, 844]), t: 1.9, top: -1.6, jag: 0.3 },
  { id: 'bridge pier', pts: PP([377, 864], [405, 869]), t: 1.6, top: -2.2, jag: 0.4 },
  { id: 'bridge abutment', pts: PP([373, 895], [411, 896]), t: 2.8, top: 0.3, jag: 0.3 },
  // --- Walls west of the gate, running to the ruined tower
  { id: 'west curtain', pts: PP([395, 742], [350, 720], [268, 668], [192, 788]), t: 2.3, top: [0.9, 0.7, 1.4, 2.6], jag: 0.5 },
  { id: 'forecourt building, north', pts: PP([260, 692], [334, 765]), t: 1.3, top: 0.7, jag: 0.4 },
  { id: 'forecourt building, south', pts: PP([234, 732], [300, 801]), t: 1.3, top: 0.7, jag: 0.4 },
  // --- Enclosure at the foot of the North Tower
  { id: 'north enclosure', pts: PP([445, 352], [436, 300], [388, 405], [422, 434]), t: 1.3, top: 1.8, jag: 0.4 },
  // --- Outer walls of the south bailey
  { id: 'bailey wall, west', pts: PP([141, 842], [34, 1053], [36, 1115], [43, 1150]), t: 2, top: [4, 3, 3, 2], jag: 0.6 },
  { id: 'bailey wall, south-west', pts: PP([36, 1115], [190, 1170], [205, 1173], [196, 1220]), t: 1.4, top: 2.4, jag: 0.6 },
  { id: 'bailey wall, south', pts: PP([196, 1220], [500, 1264], [570, 1268], [615, 1264], [655, 1250], [698, 1187]), t: 1.4, top: 3, jag: 0.5 },
  { id: 'bailey wall, east', pts: PP([696, 1187], [871, 777]), t: 1.8, top: 3.8, jag: 0.3,
    open: [{ at: 0.498, w: 3, sill: 0, head: 3 }] },
  { id: 'north-east wall', pts: PP([917, 682], [1016, 572]), t: 1.4, top: 3.2, jag: 0.4 },
  { id: 'north-east gate wall', pts: PP([926, 386], [972, 392]), t: 1.4, top: 2.6, jag: 0.4 },
];

/** Solid buttresses and stubs: centre, side length, top. */
export const BLOCKS: { id: string; c: V2; s: number; top: number }[] = [
  { id: 'west wing buttress 1', c: P(426, 441), s: 4.8, top: 6 },
  { id: 'west wing buttress 2', c: P(418, 463), s: 2.8, top: 3 },
  { id: 'west wing buttress 3', c: P(405, 501), s: 3, top: 3.4 },
  { id: 'west wing buttress 4', c: P(393, 541), s: 4.4, top: 5.5 },
  { id: 'chapel buttress', c: P(672, 546), s: 4, top: 6.5 },
  { id: 'north-east gate, west', c: P(980, 378), s: 2.6, top: 3.5 },
  { id: 'north-east gate, east', c: P(1007, 380), s: 2.6, top: 3.5 },
];
/** The main castle is turned this far clockwise from the compass axes. */
export const CASTLE_TURN = 20 * Math.PI / 180;

export const TOWERS = {
  west: { name: 'West Tower', c: P(368, 658), r: 8.35,
    base: PP([341, 604], [427, 638], [397, 712], [315, 680]), squareTop: 6, roundFrom: 11, eaves: 21, tip: 29, roofR: 9.5,
    turret: { c: P(402, 640), r: 2.2, top: 19 } },
  south: { name: 'South Tower', c: P(549, 754), r: 7.05, top: 22, bands: [13.5, 17.5] },
  north: { name: 'North Tower', c: P(445, 387), r: 7.5, top: 19 },
  outer: { name: 'Ruined west tower', c: P(154, 805), r: 7.9, t: 3.4, top: 13, breachAngle: 0.55, breachWidth: 0.75 },
  lademacher: { name: 'Lademacher Tower', c: P(903, 707), r: 6.4, lowerTop: 9, upperR: 4.7, top: 21 },
} as const;

/**
 * Inside the West Tower. Local axes: u runs along the tower's east side of the
 * compass (turned with the castle), v runs south, both from the tower's centre.
 * Room sizes and stair positions: published sources and the plan.
 * Floor levels, doors on the ground floor and the stair above the Master's
 * Chamber are ESTIMATES.
 */
export const WEST_IN = {
  cellar: { floor: -4.4, top: -1.5, a: 4.0, b: 3.35 },
  ground: { floor: 0.1, top: 4.1, a: 4.05, b: 3.85 },
  master: { floor: 5, spring: 8.8, top: 12.4, a: 4.05, b: 3.85 },
  third: { floor: 14.6, top: 18.8, a: 4.05, b: 3.85 },
  attic: { floor: 19.4, r: 7.5 },
  /** Main spiral, cellar to attic, opening west into every room. */
  mainStair: { u: 5.4, v: -1.2, r: 1.1, face: Math.PI },
  /** Small spiral from the Master's Chamber down to the room below. */
  smallStair: { u: 2.66, v: -5.2, r: 1.0, face: Math.PI / 2 },
  entrance: { v: 2.3, w: 1.3, h: 2.2 },
  /** Direction outward, sideways offset, opening width, sill and head heights. */
  windows: [
    { id: 'master south', dir: Math.PI / 2, off: -0.35, w: 1.2, sill: 6.5, head: 9.6, seat: true },
    { id: 'master west', dir: Math.PI, off: 0.5, w: 1.2, sill: 6.5, head: 9.6, seat: true },
    { id: 'master north', dir: -Math.PI / 2, off: -0.5, w: 0.7, sill: 6.5, head: 9.2, seat: true },
    { id: 'third south', dir: Math.PI / 2, off: 0, w: 1, sill: 15.6, head: 18.2, seat: false },
    { id: 'third west', dir: Math.PI, off: 0, w: 1, sill: 15.6, head: 18.2, seat: false },
    { id: 'third north', dir: -Math.PI / 2, off: -1, w: 1, sill: 15.6, head: 18.2, seat: false },
    { id: 'ground south', dir: Math.PI / 2, off: -0.35, w: 0.45, sill: 1.5, head: 2.8, seat: false },
    { id: 'ground west', dir: Math.PI, off: 0.5, w: 0.45, sill: 1.5, head: 2.8, seat: false },
  ],
  /** Slanting shaft of unknown purpose, from the chamber's north wall to the stair above. */
  channel: { from: [3.2, -3.7, 10.4], to: [5.0, -1.9, 13], r: 0.17 },
} as const;
/**
 * Inside the South Tower, axes turned with the castle. The prison's size and the
 * position of the spiral stair are from published sources and the plan. Floor
 * levels, the entrance and the crawl's route are ESTIMATES or invented.
 */
export const SOUTH_IN = {
  prison: { floor: -4.6, top: -2, r: 2.05 },
  room: { floor: 0.1, top: 3.9, r: 3 },
  middle: { floor: 4.9, top: 8.7, r: 3 },
  upper: { floor: 14.5, top: 18.7, r: 3.2 },
  entrance: { dir: -0.8, w: 1.2, h: 2 },
  stair: { u: -4.44, v: -1.58, r: 1, face: 0.342 },
  /** Low passage in the wall thickness: radius, floor, height, start and end angles. */
  crawl: { r: 4.9, floor: 0.5, h: 1, from: 1.05, to: 3.3 },
  chambers: [1.57, 2.36],
  rubble: 1.95, thinWall: 3.02,
} as const;
/** The museum on the New Castle's ground floor. Room plan is invented. */
export const MUSEUM = {
  c: P(820, 700), turn: Math.atan2(60, 112), floor: 0.1, top: 3.75,
  v0: -7.7, v1: 6.8, a: [-12.8, -3.4] as V2, hall: [-3, 3] as V2, b: [3.4, 11] as V2, doors: [-4.6, 4], hallWindows: [-1.75, 1.75], /** Lamps hang in pairs, at these v. */ lamps: [-4, 3.2],
  tower: { u: 16.3, v: -7, r: 3, study: 4.95, studyTop: 8.4, studyR: 3.4, dir: 2.63, stair: { a: -0.52, d: 4.75, r: 1 } },
} as const;
/** The passage under the hill. Pure legend: x, z, floor height. */
export const PASSAGE = {
  path: [[-18, -11, -8], [-30, -14, -12.6], [-44, -16, -13], [-58, -24, -13], [-70, -30, -12.6], [-84, -36, -11.6], [-97, -41, -10.8]] as [number, number, number][],
  w: 1.5, h: 2.1,
  rooms: [
    { id: 'candle', c: [-38, -7] as V2, r: 2.4, floor: -12.9, from: [-37.5, -15] as V2 },
    { id: 'serpent', c: [-50, -29] as V2, r: 2.6, floor: -13, from: [-51, -20] as V2 },
    { id: 'chest', c: [-68, -17] as V2, r: 4.6, floor: -13.3, from: [-62.5, -26.2] as V2 },
  ],
  mouth: { at: [-111, -42] as V2, out: [-117, -44.5] as V2 },
} as const;
/** The 1984 trench on the moat slope. */
/** Cut into the slope in two level steps: how high the floor of the lower and of the upper one lies. */
export const TRENCH = { c: P(508, 872), a: 3, b: 2, floors: [-4, -2.85] };
/** The archaeologist's places round the trench. Up on the level: the table for the finds, and the heap where the earth is sieved. */
export const DIG = (() => { const p = (x: number, z: number): V2 => [TRENCH.c[0] + x, TRENCH.c[1] + z]; return {
  trowel: p(-1.2, 1), brush: p(0.7, 0.95), inside: p(2.3, 0.9), step: p(4.1, 0.3), slope: p(6, 2.6), top: p(6.9, 4.6), bench: p(5.2, 5.05), meet: p(7.2, 5.7), rim: p(2.6, 4.6), sieve: p(0.6, 5.3),
  table: p(5.2, 5.8), heap: { c: p(0.6, 6.6), r: 1.35, h: 0.5 }, /** Where the string is left open to go in: from and to, along the east side. */ gap: [-0.4, 1.2] }; })();
/** Caretaker's shed: the plan shows a narrow building here. */
export const SHED = { c: P(662, 721), turn: -0.39, a: 4, b: 1.9, h: 2.5 };
export const PITCH = { c: P(500, 1090), turn: 0.12, a: 22, b: 13 };

/** Tower-local (u, v) to world (x, z). */
export const westLocal = (u: number, v: number): V2 => {
  const c = Math.cos(CASTLE_TURN), s = Math.sin(CASTLE_TURN), o = TOWERS.west.c;
  return [o[0] + u * c - v * s, o[1] + u * s + v * c];
};

/** The windows of the New Castle's ground floor, on the yard side (-1) and the garden side (1), and those above them. Every one below has one above; the yard side has three more, over the door and beside it. */
const inRooms = [MUSEUM.a, MUSEUM.b].flatMap(([a, b]) => [0.22, 0.5, 0.78].map(k => a + (b - a) * k));
export const CASTLE_WINDOWS = [-1, 1].map(side => { const below = side < 0 ? inRooms.filter(u => u < 9) : [...inRooms, ...MUSEUM.hallWindows]; return { side, below, above: side < 0 ? [...below, -2.735, 0, 2.535] : below }; });
export const NEW_CASTLE = { name: 'New Castle', p: PP([778, 630], [890, 690], [873, 775], [745, 702]), eaves: 7.5, mansard: 11.5, ridge: 15 };
export const LINK_BUILDING = { p: PP([664, 571], [778, 631], [746, 700], [722, 690], [745, 641], [692, 613], [688, 617], [655, 600]), eaves: 3.6 };

/** Footbridge deck. What stood here in 1984 is unknown; this follows today's line. */
export const BRIDGE = { a: P(407, 768), b: P(419, 914), w: 3, y: 0.1 };

// ---- Ground ---------------------------------------------------------------
/** Trodden paths: to the bridge, over it into the courtyard, and south. */
export const PATHS: [V2, V2][] = [[P(772, 978), P(424, 930)], [[...BRIDGE.a], P(431, 645)], [P(424, 930), P(500, 1050)]];
/** The high ground. Outside this outline the land falls to the park. */
export const PLATEAU: V2[] = PP(
  [436, 292], [378, 405], [386, 440], [362, 540], [328, 600], [303, 680], [262, 658], [222, 725], [165, 758], [108, 790], [108, 850], [20, 1048],
  [22, 1120], [30, 1165], [185, 1235], [120, 1420], [200, 1900], [1700, 1900], [1700, -300], [700, -500], [530, 20], [520, 150], [620, 215], [740, 272], [806, 318],
  [815, 390], [832, 480], [800, 545], [740, 592], [690, 585], [668, 528], [562, 494], [482, 408], [484, 360], [448, 298]);
export const PARK_Y = -9;
export const PARK_FALL = 20;
export const MOAT = { line: PP([362, 800], [400, 826], [480, 830], [580, 826], [650, 812], [684, 796]), depth: 5.2, flat: 3.5, reach: 16 };
/** Ground north of these walls is held level, whatever the moat does. */
export const CASTLE_FLOOR: V2[] = PP([436, 300], [388, 405], [315, 680], [350, 716], [393, 742], [390, 776], [428, 778], [428, 762], [455, 764], [518, 764], [549, 754], [612, 590], [646, 602], [668, 545], [564, 503], [482, 415], [480, 380], [445, 350]);
export const ZWINGER = { p: PP([428, 762], [518, 764], [549, 754], [579, 776], [560, 786], [490, 797], [441, 796]), y: -1.6 };
/** Cellar rooms of the west wing, opened from 1974 on. */
/** Each slopes in from its edges, except the last edge, which is a sheer face. */
export const CELLARS: { p: V2[]; y: number }[] = [
  { p: PP([437, 455], [464, 478], [436, 552], [408, 541]), y: -2.6 },
];
export const RIEKSTU = { c: [-85, -32] as V2, topR: 11, reach: 21, h: 7.5 };

// ---- Places ---------------------------------------------------------------
export interface Place { name: PlaceName; at: V2; look: V2; pitch?: number; y?: number }
export const PLACES: Place[] = [
  { name: 'East gate', at: P(772, 978), look: P(420, 700) },
  { name: 'Bridge', at: P(421, 935), look: P(405, 690) },
  { name: 'Courtyard', at: P(470, 560), look: P(505, 690), pitch: 0.2 },
  { name: 'Great hall', at: P(560, 640), look: P(525, 700), pitch: 0.25 },
  { name: 'Under the North Tower', at: P(560, 300), look: P(445, 387), pitch: 0.3 },
  { name: 'Riekstu kalns', at: [-85, -32], look: P(368, 658) },
  { name: 'Ruined west tower', at: P(255, 870), look: P(154, 805) },
  { name: 'New Castle yard', at: P(960, 520), look: P(860, 700) },
  { name: 'Moat', at: P(620, 818), look: P(400, 760) },
  { name: 'Master’s Chamber', at: westLocal(2.6, 2.4), look: westLocal(-3, -2.5), pitch: 0.35, y: WEST_IN.master.floor },
];
/** Zone names shown on screen; the first match wins. */
export const ZONES: { name: PlaceName; p: V2[] }[] = [
  { name: 'Great hall, east wing', p: PP([530, 616], [590, 640], [552, 726], [497, 690]) },
  { name: 'Chapel', p: PP([562, 512], [660, 548], [644, 602], [548, 560]) },
  { name: 'South wing', p: PP([435, 655], [492, 678], [482, 712], [424, 690]) },
  { name: 'West wing cellars', p: PP([440, 450], [466, 478], [412, 628], [378, 618]) },
  { name: 'Courtyard', p: PP([478, 495], [545, 560], [495, 660], [420, 630], [440, 540]) },
  { name: 'Gate passage', p: PP([400, 690], [430, 640], [425, 775], [395, 775]) },
  { name: 'Moat', p: PP([345, 775], [440, 797], [580, 780], [710, 780], [700, 880], [440, 900], [345, 870]) },
  { name: 'South bailey', p: PP([141, 842], [200, 800], [345, 872], [440, 902], [700, 890], [800, 770], [871, 777], [698, 1187], [600, 1268], [196, 1220], [36, 1115], [34, 1053]) },
  { name: 'New Castle yard', p: PP([780, 625], [905, 680], [1016, 572], [990, 400], [870, 380], [840, 480]) },
];

const boxes = new WeakMap<readonly V2[], number[]>();
export const inside = (x: number, z: number, p: readonly V2[]): boolean => {
  let b = boxes.get(p); if (!b) { b = [Infinity, Infinity, -Infinity, -Infinity]; for (const q of p) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); } boxes.set(p, b); }
  if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) return false; // most questions are about somewhere else
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
};
export const segDist = (x: number, z: number, a: V2, b: V2): number => {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
};
export const edgeDist = (x: number, z: number, p: readonly V2[]): number => {
  let d = Infinity;
  for (let i = 0; i < p.length; i++) d = Math.min(d, segDist(x, z, p[i], p[(i + 1) % p.length]));
  return d;
};
