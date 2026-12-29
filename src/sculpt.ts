import * as THREE from 'three';

/** Shapes given as a distance to their surface. They melt together softly, which is what bodies need and boxes lack. */
type P3 = readonly [number, number, number];
export interface Lump { d: (x: number, y: number, z: number) => number; /** How softly it joins what came before. */ k: number; cut?: boolean; c: THREE.Color; m: number; lo: P3; hi: P3 }
/** Surface kinds for the shader. */
export const SKIN = 0, CLOTH = 1, HAIR = 2, HARD = 3;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export class Clay {
  private lumps: Lump[] = []; private c = new THREE.Color(); private m = 0;
  in(color: string, m = this.m) { this.c = new THREE.Color(color); this.m = m; return this; }
  private add(d: Lump['d'], k: number, lo: P3, hi: P3, cut = false) { this.lumps.push({ d, k, c: this.c, m: this.m, lo, hi, cut }); return this; }
  egg(c: P3, r: P3, k = 0.02, cut = false) { return this.add((x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], e = (z - c[2]) / r[2], l = Math.hypot(a, b, e), g = Math.hypot(a / r[0], b / r[1], e / r[2]); return g < 1e-6 ? -Math.min(...r) : l * (l - 1) / g; }, k, [c[0] - r[0], c[1] - r[1], c[2] - r[2]], [c[0] + r[0], c[1] + r[1], c[2] + r[2]], cut); }
  /** A limb: thick at a, thin at b. wide squashes it sideways to front. */
  limb(a: P3, b: P3, r0: number, r1: number, k = 0.02, wide = 1) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz, r = Math.max(r0, r1) * Math.max(1, wide);
    return this.add((x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / l2)); return Math.hypot((px - dx * t) / wide, py - dy * t, pz - dz * t) - mix(r0, r1, t); }, k, [Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.min(a[2], b[2]) - r], [Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r, Math.max(a[2], b[2]) + r]);
  }
  box(c: P3, h: P3, round: number, k = 0.01, cut = false) { return this.add((x, y, z) => { const a = Math.abs(x - c[0]) - h[0] + round, b = Math.abs(y - c[1]) - h[1] + round, e = Math.abs(z - c[2]) - h[2] + round; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(e, 0)) + Math.min(Math.max(a, b, e), 0) - round; }, k, [c[0] - h[0], c[1] - h[1], c[2] - h[2]], [c[0] + h[0], c[1] + h[1], c[2] + h[2]], cut); }
  /** Cloth hanging in folds between two heights. */
  drape(y0: number, y1: number, r0: number, r1: number, deep: number, folds: number, fold: number, k = 0.012) { const r = Math.max(r0, r1) + fold; return this.add((x, y, z) => { const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))), a = Math.atan2(x, z), R = mix(r0, r1, t) + Math.cos(a * folds + Math.sin(a * 3) * 0.6) * fold * (1 - t); return Math.max((Math.hypot(x, z / deep) - R) * 0.8, y0 - y, y - y1); }, k, [-r, y0, -r], [r, y1, r]); }
  /** Turn the lumps into a skin of small faces, one point per cell. */
  geometry(cell: number): THREE.BufferGeometry {
    const L = this.lumps, solid = L.filter(l => !l.cut), pad = cell * 2 + Math.max(...solid.map(l => l.k)) * 0.6 /* where lumps melt together they swell */, lo = [0, 1, 2].map(i => Math.min(...solid.map(l => l.lo[i])) - pad), hi = [0, 1, 2].map(i => Math.max(...solid.map(l => l.hi[i])) + pad), [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1);
    const f = (x: number, y: number, z: number) => { let d = 1e3; for (const l of L) { let e = l.d(x, y, z); if (l.cut) { e = -e; const h = Math.max(0, 1 - Math.abs(d - e) / l.k); d = Math.max(d, e) + h * h * l.k / 4; } else { const h = Math.max(0, 1 - Math.abs(d - e) / l.k); d = Math.min(d, e) - h * h * l.k / 4; } } return d; };
    const V = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => (k * ny + j) * nx + i; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
    const id = new Int32Array(V.length).fill(-1), pos: number[] = [], nor: number[] = [], col: number[] = [], kind: number[] = [], idx: number[] = [], e = cell * 0.5;
    for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
      const v = [0, 1, 2, 3, 4, 5, 6, 7].map(q => V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]), s = v.filter(a => a < 0).length; if (!s || s === 8) continue; let n = 0; const p = [0, 0, 0];
      for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && v[a] < 0 !== v[a | b] < 0) { const t = v[a] / (v[a] - v[a | b]); n++; for (let c = 0; c < 3; c++) p[c] += (a >> c & 1) + (b === 1 << c ? t : 0); }
      const x = lo[0] + (i + p[0] / n) * cell, y = lo[1] + (j + p[1] / n) * cell, z = lo[2] + (k + p[2] / n) * cell; id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z);
      const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), g = Math.hypot(gx, gy, gz) || 1; nor.push(gx / g, gy / g, gz / g);
      let best = solid[0], bd = 1e9; const c = new THREE.Color(0, 0, 0); let w = 0; for (const l of solid) { const d = l.d(x, y, z); if (d < bd) { bd = d; best = l; } } for (const l of solid) { const q = Math.exp(-(l.d(x, y, z) - bd) / 0.0022); c.add(l.c.clone().multiplyScalar(q)); w += q; } col.push(c.r / w, c.g / w, c.b / w); kind.push(best.m);
    }
    for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) {
      const a = V[at(i, j, k)] < 0, quad = (p: number, q: number, r: number, s: number) => { if (p < 0 || q < 0 || r < 0 || s < 0) return; if (a) idx.push(p, q, r, p, r, s); else idx.push(p, r, q, p, s, r); };
      if (a !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]);
      if (a !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)]);
      if (a !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('high', new THREE.Float32BufferAttribute(kind, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(kind.length * 2), 2)); g.setIndex(idx); return g;
  }
}
