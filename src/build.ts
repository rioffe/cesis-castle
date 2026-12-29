import * as THREE from 'three';
import { WALLS, BLOCKS, TOWERS, NEW_CASTLE, LINK_BUILDING, BRIDGE, CASTLE_TURN, inside, edgeDist, segDist, type V2, type Wall } from './layout';
import { ground, POND } from './terrain';
import town from './town.json';

/** Repeatable 0-1 noise, so the ruins are ragged in the same way every time. */
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const idSeed = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

/** Collects triangles, flat shaded. */
export class Tris {
  pos: number[] = [];
  tri(a: number[], b: number[], c: number[]) { this.pos.push(...a, ...b, ...c); }
  quad(a: number[], b: number[], c: number[], d: number[]) { this.tri(a, b, c); this.tri(a, c, d); }
  /** Solid between a bottom and a top ring. Rings run the same way round. */
  loft(lo: number[][], hi: number[][], capTop = true) {
    const n = lo.length;
    // Signed area seen from above decides which way the faces must wind.
    let area = 0;
    for (let i = 0; i < n; i++) { const a = lo[i], b = lo[(i + 1) % n]; area += a[0] * b[2] - b[0] * a[2]; }
    const flip = area > 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (flip) this.quad(lo[j], lo[i], hi[i], hi[j]); else this.quad(lo[i], lo[j], hi[j], hi[i]);
    }
    if (!capTop) return;
    const faces = THREE.ShapeUtils.triangulateShape(hi.map(p => new THREE.Vector2(p[0], p[2])), []);
    for (const [a, b, c] of faces) {
      const A = hi[a], B = hi[b], C = hi[c];
      const up = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) > 0;
      if (up) this.tri(A, B, C); else this.tri(A, C, B);
    }
  }
  prism(p: readonly V2[], y0: number, y1: number) { this.loft(p.map(q => [q[0], y0, q[1]]), p.map(q => [q[0], y1, q[1]])); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.computeVertexNormals();
    return g;
  }
}
export const ring = (c: V2, r: number, n = 40): V2[] => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
export const at = (p: readonly V2[], y: number) => p.map(q => [q[0], y, q[1]]);
export const inset = (p: readonly V2[], k: number): V2[] => {
  const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length;
  return p.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); const f = Math.max(0.02, (d - k) / d); return [cx + (x - cx) * f, cz + (z - cz) * f]; });
};

export function wall(out: Tris, w: Wall) {
  const tops = Array.isArray(w.top) ? w.top : w.pts.map(() => w.top as number);
  const seed = idSeed(w.id), jag = w.jag ?? 0;
  for (let k = 0; k + 1 < w.pts.length; k++) {
    const a = w.pts[k], b = w.pts[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz * w.t / 2, nz = ux * w.t / 2;
    // Run inner corners past each other so there is no notch at the bend.
    const s0 = k > 0 ? -w.t / 2 : 0, s1 = k + 2 < w.pts.length ? L + w.t / 2 : L;
    const open = (w.open ?? []).filter(o => (o.seg ?? 0) === k).map(o => ({ ...o, from: o.at * L - o.w / 2, to: o.at * L + o.w / 2 }));
    const n = Math.ceil((s1 - s0) / 1.4);
    // Doorways have a shallow arch, windows a straight lintel.
    const headAt = (o: { from: number; w: number; sill: number; head: number }, s: number) => { if (o.sill > 0) return o.head; const x = 2 * (s - o.from) / o.w - 1; return o.head - Math.min(0.7, o.w * 0.26) * (1 - Math.sqrt(Math.max(0, 1 - x * x * 0.96))) / 0.8; };
    const cuts = [...Array.from({ length: n + 1 }, (_, i) => s0 + (s1 - s0) * i / n), ...open.flatMap(o => o.sill > 0 ? [o.from, o.to] : Array.from({ length: 11 }, (_, i) => o.from + o.w * i / 10))].sort((p, q) => p - q);
    const topAt = (s: number) => {
      const t = Math.max(0, Math.min(1, s / L)), i = s / 1.4;
      const f = i - Math.floor(i), h = (j: number) => hash(seed + k * 57 + j);
      return tops[k] + (tops[k + 1] - tops[k]) * t - jag * (h(Math.floor(i)) * (1 - f) + h(Math.floor(i) + 1) * f);
    };
    // Every piece shares its foot and the heights of all sills and heads with its neighbours, so roughened edges still meet.
    const base = Math.min(...cuts.flatMap(s => [-1, 1].map(e => ground(a[0] + ux * s + nx * e, a[1] + uz * s + nz * e)))) - 1.2, levels = [...new Set(open.flatMap(o => [...(o.sill > 0 ? [o.sill] : []), headAt(o, o.from)]))].sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const p = cuts[i], q = cuts[i + 1];
      if (q - p < 0.02) continue;
      const A: V2 = [a[0] + ux * p, a[1] + uz * p], B: V2 = [a[0] + ux * q, a[1] + uz * q];
      const foot: V2[] = [[A[0] + nx, A[1] + nz], [B[0] + nx, B[1] + nz], [B[0] - nx, B[1] - nz], [A[0] - nx, A[1] - nz]];
      const tp = topAt(p), tq = topAt(q), mid = (p + q) / 2;
      /** From p-end and q-end heights below to the same above. Anything that starts in the air needs an underside. */
      const span = (y0: number, z0: number, y1: number, y2: number) => {
        if (Math.max(y1 - y0, y2 - z0) <= 0.05) return; const row = (p: number, q: number) => foot.map((f, i) => [f[0], i === 0 || i === 3 ? p : q, f[1]]), lo = row(y0, z0), [l0, l1, l2, l3] = lo;
        const rows = [lo, ...levels.filter(l => l > Math.max(y0, z0) + 0.02 && l < Math.min(y1, y2) - 0.02).map(l => row(l, l)), row(y1, y2)]; for (let i = 0; i + 1 < rows.length; i++) out.loft(rows[i], rows[i + 1], i + 2 === rows.length);
        if (y0 > base) if ((l1[2] - l0[2]) * (l2[0] - l0[0]) - (l1[0] - l0[0]) * (l2[2] - l0[2]) > 0) out.quad(l3, l2, l1, l0); else out.quad(l0, l1, l2, l3);
      };
      let y = base, z = base;
      for (const o of open.filter(o => mid > o.from && mid < o.to).sort((m, r) => m.sill - r.sill)) {
        const sill = Math.min(o.sill, tp, tq);
        if (o.sill > 0) span(y, z, sill, sill);
        y = headAt(o, p); z = headAt(o, q);
      }
      if (y < tp && z < tq) span(y, z, tp, tq);
    }
  }
}

export interface Parts { stone: THREE.BufferGeometry; roof: THREE.BufferGeometry; plaster: THREE.BufferGeometry; wood: THREE.BufferGeometry; town: THREE.BufferGeometry; townRoof: THREE.BufferGeometry }

/** All solid geometry, grouped by material. Every group is also collision. */
export function buildCastle(): Parts {
  const stone = new Tris(), roof = new Tris(), plaster = new Tris(), wood = new Tris(), houses = new Tris(), townRoof = new Tris();
  for (const w of WALLS) wall(stone, w);
  for (const b of BLOCKS) {
    const c = Math.cos(CASTLE_TURN) * b.s / 2, s = Math.sin(CASTLE_TURN) * b.s / 2;
    const p: V2[] = [[b.c[0] - c + s, b.c[1] - s - c], [b.c[0] + c + s, b.c[1] + s - c], [b.c[0] + c - s, b.c[1] + s + c], [b.c[0] - c - s, b.c[1] - s + c]];
    stone.prism(p, Math.min(...p.map(q => ground(...q))) - 1.5, b.top);
  }

  // West Tower roof and turret. The tower itself is carved in westTower.ts.
  const W = TOWERS.west, N = 48;
  const [q0, q1, q2, q3] = W.base, per = N / 4;
  const square: V2[] = [[q0, q1], [q1, q2], [q2, q3], [q3, q0]].flatMap(([a, b]) =>
    Array.from({ length: per }, (_, i): V2 => [a[0] + (b[0] - a[0]) * i / per, a[1] + (b[1] - a[1]) * i / per]));
  const drum: V2[] = square.map(([x, z]) => { const d = Math.hypot(x - W.c[0], z - W.c[1]); return [W.c[0] + (x - W.c[0]) / d * W.r, W.c[1] + (z - W.c[1]) / d * W.r]; });
  const eave = drum.map(([x, z]): V2 => [W.c[0] + (x - W.c[0]) * W.roofR / W.r, W.c[1] + (z - W.c[1]) * W.roofR / W.r]);
  roof.loft(at(drum, W.eaves), at(eave, W.eaves - 0.4), false);
  roof.loft(at(eave, W.eaves - 0.4), at(inset(eave, 99), W.tip));
  stone.prism(ring(W.turret.c, W.turret.r, 16), -1, W.turret.top);
  roof.loft(at(ring(W.turret.c, W.turret.r + 0.4, 16), W.turret.top), at(ring(W.turret.c, 0.1, 16), W.turret.top + 1.6));

  const T = TOWERS.north;
  stone.loft(at(ring(T.c, T.r + 0.5), -10), at(ring(T.c, T.r), 2), false);
  stone.loft(at(ring(T.c, T.r), 2), at(ring(T.c, T.r), T.top));

  // Ruined tower: a hollow shell, split open on the bailey side.
  const O = TOWERS.outer, M = 44;
  for (let i = 0; i < M; i++) {
    const a0 = i / M * Math.PI * 2, a1 = (i + 1) / M * Math.PI * 2, mid = (a0 + a1) / 2;
    let off = Math.abs(mid - O.breachAngle); off = Math.min(off, Math.PI * 2 - off);
    if (off < O.breachWidth / 2) continue;
    const h = (j: number) => O.top - 1.6 - 1.5 * Math.sin(j / M * Math.PI * 6) - 1.4 * hash(400 + (j % M)) - 5 * Math.max(0, 1 - (off - O.breachWidth / 2) / 0.5);
    const pt = (a: number, r: number): V2 => [O.c[0] + Math.cos(a) * r, O.c[1] + Math.sin(a) * r];
    const f = [pt(a0, O.r), pt(a1, O.r), pt(a1, O.r - O.t), pt(a0, O.r - O.t)];
    stone.loft(at(f, Math.min(...f.map(q => ground(...q))) - 1.5), [[f[0][0], h(i), f[0][1]], [f[1][0], h(i + 1), f[1][1]], [f[2][0], h(i + 1), f[2][1]], [f[3][0], h(i), f[3][1]]]);
  }

  // New Castle and its tower
  const C = NEW_CASTLE;
  roof.loft(at(inset(C.p, -0.6), C.eaves), at(inset(C.p, 1.6), C.mansard), false);
  roof.loft(at(inset(C.p, 1.6), C.mansard), at(inset(C.p, 10), C.ridge));
  plaster.prism(LINK_BUILDING.p, -2, LINK_BUILDING.eaves);

  // Footbridge
  const { a, b, w, y } = BRIDGE, L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
  const strip = (s0: number, s1: number, o0: number, o1: number, y0: number, y1: number) => { const p = [[s0, o0], [s1, o0], [s1, o1], [s0, o1]].map(([s, o]): V2 => [a[0] + ux * s - uz * o, a[1] + uz * s + ux * o]), [q0, q1, q2, q3] = at(p, y0); wood.prism(p, y0, y1); wood.quad(q0, q1, q2, q3); };
  strip(-1, L + 1, -w / 2, w / 2, y - 0.3, y);
  for (const e of [-1, 1]) {
    const o = e * (w / 2 - 0.08);
    strip(0, L, o - 0.06, o + 0.06, y + 0.95, y + 1.08); strip(0, L, o - 0.05, o + 0.05, y + 0.45, y + 0.55);
    for (let s = 0; s <= L; s += 2) strip(s - 0.07, s + 0.07, o - 0.07, o + 0.07, y, y + 1.1);
  }
  for (let s = 6; s < L - 3; s += 6) for (const o of [-1.1, 1.1]) strip(s - 0.15, s + 0.15, o - 0.15, o + 0.15, -7, y - 0.3);

  // Town, for orientation only
  for (const h of town.buildings) { const p = h.p as V2[]; const g = Math.min(...p.map(q => ground(...q))); houses.prism(p, g - 1, g + h.h); townRoof.loft(at(inset(p, -0.3), g + h.h), at(inset(p, 6), g + h.h + 3.2)); }
  const ch = town.church as V2[], cx = ch.map(q => q[0]), minX = Math.min(...cx), west = ch.filter(q => q[0] < minX + 14);
  houses.prism(ch, -1, 14);
  const sc: V2 = [west.reduce((s, q) => s + q[0], 0) / west.length + 3, west.reduce((s, q) => s + q[1], 0) / west.length];
  houses.prism(ring(sc, 6, 4), 14, 34); townRoof.loft(at(ring(sc, 6, 4), 34), at(ring(sc, 0.1, 4), 62));

  return { stone: stone.geometry(), roof: roof.geometry(), plaster: plaster.geometry(), wood: wood.geometry(), town: houses.geometry(), townRoof: townRoof.geometry() };
}

export interface Tree { x: number; y: number; z: number; h: number }
/** Scattered trees: thick in the park, sparse in the bailey. Invented positions. */
export function plantTrees(): Tree[] {
  const trees: Tree[] = [], polys = [NEW_CASTLE.p, LINK_BUILDING.p, town.church as V2[], ...town.buildings.map(b => b.p as V2[])];
  for (let i = 0; i < 2600; i++) {
    const x = -230 + 460 * hash(i * 3 + 1), z = -230 + 420 * hash(i * 3 + 2), y = ground(x, z);
    if (hash(i * 3 + 3) > (y < -3 ? 0.55 : 0.06)) continue;
    if (inside(x, z, POND) || edgeDist(x, z, POND) < 3 || polys.some(p => inside(x, z, p) || edgeDist(x, z, p) < 5)) continue;
    if (WALLS.some(w => w.pts.some((p, k) => k + 1 < w.pts.length && segDist(x, z, p, w.pts[k + 1]) < 6))) continue;
    if (Object.values(TOWERS).some(t => Math.hypot(x - t.c[0], z - t.c[1]) < 15) || segDist(x, z, BRIDGE.a, BRIDGE.b) < 14) continue;
    if (segDist(x, z, [-85, -32], TOWERS.west.c) < 9 || Math.hypot(x, z) < 26 || trees.some(t => Math.hypot(t.x - x, t.z - z) < 5)) continue;
    trees.push({ x, y, z, h: 10 + 9 * hash(i + 77) });
  }
  return trees;
}
