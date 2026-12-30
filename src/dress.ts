import * as THREE from 'three';
import { TOWERS, CASTLE_TURN, WEST_IN, SOUTH_IN, westLocal, type V2 } from './layout';
import { Frame } from './solid';
import { ground } from './terrain';

/**
 * Turns plain collision geometry into something worth looking at: cut into small
 * pieces, knocked out of true, softly shaded round curves, and given texture
 * coordinates in metres. Collision keeps the plain version.
 */
export interface Dress {
  /** Longest edge allowed, in metres. */ edge?: number;
  /** How far stones stand out of line, in metres. */ rough?: number;
  /** Leave out what is under the turf. */ buried?: boolean;
  /** Turn the picture along slender pieces, so that the grain runs up a post. */ grain?: boolean;
  /** Extra raggedness where the surface faces the sky. */ crumble?: number;
}
const h3 = (x: number, y: number, z: number) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
const noise = (x: number, y: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), m = (a: number, b: number, t: number) => a + (b - a) * t;
  return m(m(m(h3(i, j, k), h3(i + 1, j, k), u), m(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), m(m(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), m(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w);
};
const DRUMS = [{ c: TOWERS.west.c, r: TOWERS.west.r, y: 10.9 }, { c: TOWERS.south.c, r: TOWERS.south.r, y: -99 }, { c: TOWERS.north.c, r: TOWERS.north.r, y: -99 }, { c: TOWERS.outer.c, r: TOWERS.outer.r, y: -99 }, { c: TOWERS.lademacher.c, r: TOWERS.lademacher.r, y: -99 }];
const STAIRS: V2[] = [westLocal(WEST_IN.mainStair.u, WEST_IN.mainStair.v), westLocal(WEST_IN.smallStair.u, WEST_IN.smallStair.v), new Frame(TOWERS.south.c, CASTLE_TURN).world(SOUTH_IN.stair.u, SOUTH_IN.stair.v) as V2];
const ct = Math.cos(CASTLE_TURN), st = Math.sin(CASTLE_TURN);
/** Rooms and stairs stay true, so doors, drawings and treads still fit. */
const indoors = (x: number, z: number, y: number) => (Math.hypot(x - TOWERS.west.c[0], z - TOWERS.west.c[1]) < 7.7 && y < 20) || (Math.hypot(x - TOWERS.south.c[0], z - TOWERS.south.c[1]) < 6.5 && y < 19);

export function dress(src: THREE.BufferGeometry, o: Dress = {}): THREE.BufferGeometry {
  const s = (src.index ? src.toNonIndexed() : src), P = s.getAttribute('position').array as ArrayLike<number>, C = s.getAttribute('color')?.array as ArrayLike<number> | undefined, max2 = (o.edge ?? 1e6) ** 2, rough = o.rough ?? 0;
  const pos: number[] = [], uv: number[] = [], face: number[] = [], col: number[] = [];
  for (let t = 0; t < P.length; t += 9) {
    const ax = P[t], ay = P[t + 1], az = P[t + 2], bx = P[t + 3], by = P[t + 4], bz = P[t + 5], cx = P[t + 6], cy = P[t + 7], cz = P[t + 8];
    let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const l = Math.hypot(nx, ny, nz); if (l < 1e-9) continue; nx /= l; ny /= l; nz /= l;
    const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3;
    if (o.buried && Math.max(ay, by, cy) < Math.min(ground(ax, az), ground(bx, bz), ground(cx, cz)) - 0.4 && !indoors(mx, mz, my)) continue;
    // Where the picture goes: laid flat on floors, wrapped round towers, hung along walls.
    let map: (x: number, y: number, z: number) => [number, number]; const flat = Math.abs(ny) > 0.8;
    if (flat) map = (x, _, z) => [x * ct + z * st, -x * st + z * ct];
    else {
      const h = Math.hypot(nx, nz), d = DRUMS.find(d => { const dx = mx - d.c[0], dz = mz - d.c[1], r = Math.hypot(dx, dz); return my > d.y && r > 1.5 && r < d.r + 1.6 && Math.abs(dx * nx + dz * nz) / (r * h) > 0.985; });
      const s = STAIRS.find(c => { const dx = mx - c[0], dz = mz - c[1], r = Math.hypot(dx, dz); return r < 1.35 && Math.abs(dx * nx + dz * nz) / (r * h) > 0.93; }), c = s ?? d?.c;
      if (c) { const far = Math.hypot(mx - c[0], mz - c[1]), R = s ? (far < 0.5 ? 0.25 : 1.05) : far < d!.r * 0.72 ? Math.max(1, Math.round(far)) : d!.r, a0 = Math.atan2(mz - c[1], mx - c[0]); map = (x, y, z) => { let a = Math.atan2(z - c[1], x - c[0]) - a0; a = Math.atan2(Math.sin(a), Math.cos(a)); return [(a0 + a) * R, y]; }; }
      else { let a = Math.round(Math.atan2(nz, nx) * 180 / Math.PI) * Math.PI / 180; if (a < 0) a += Math.PI; if (a > 3.13) a = 0; const tx = -Math.sin(a), tz = Math.cos(a), up = Math.min(1.5, 1 / Math.max(h, 0.6)); map = (x, y, z) => [x * tx + z * tz, y * up]; }
    }
    // Slender timber: the grain runs along it
    if (o.grain) { const V = [[ax, ay, az], [bx, by, bz], [cx, cy, cz]], e = [0, 1, 2].map(i => { const p = V[i], q = V[(i + 1) % 3]; return [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; }).map(d => [...d, Math.hypot(...d)]).sort((p, q) => p[3] - q[3]); if (e[1][3] > e[0][3] * 2.2) { let [dx, dy, dz] = e[1].map(v => v / e[1][3]); if (dx + dy * 1.7 + dz * 0.6 < 0) { dx = -dx; dy = -dy; dz = -dz; } const wx = ny * dz - nz * dy, wy = nz * dx - nx * dz, wz = nx * dy - ny * dx; map = (x, y, z) => [x * dx + y * dy + z * dz, x * wx + y * wy + z * wz]; } }
    // Halve the longest edge until every edge is short. Neighbours halve a shared edge at the same place, so no gaps open.
    const put = (a: number[], b: number[], c: number[]) => {
      const e = (p: number[], q: number[]) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2, ab = e(a, b), bc = e(b, c), ca = e(c, a), m = Math.max(ab, bc, ca), mid = (p: number[], q: number[]) => p.map((v, i) => (v + q[i]) / 2);
      if (m > max2) { if (m === ab) { const q = mid(a, b); put(a, q, c); put(q, b, c); } else if (m === bc) { const q = mid(b, c); put(a, b, q); put(a, q, c); } else { const q = mid(c, a); put(a, b, q); put(q, b, c); } return; }
      for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); uv.push(...map(v[0], v[1], v[2])); if (C) col.push(v[3], v[4], v[5]); } face.push(nx, ny, nz);
    };
    const cc = (i: number) => C ? [C[t + i], C[t + i + 1], C[t + i + 2]] : [];
    put([ax, ay, az, ...cc(0)], [bx, by, bz, ...cc(3)], [cx, cy, cz, ...cc(6)]);
  }
  // Which corners are the same point?
  const n = pos.length / 3, size = 1 << Math.ceil(Math.log2(n * 1.5 + 2)), table = new Int32Array(size).fill(-1), root = new Int32Array(n), next = new Int32Array(n).fill(-1), last = new Int32Array(n), q = (v: number) => Math.round(v * 500);
  for (let i = 0; i < n; i++) {
    const x = q(pos[i * 3]), y = q(pos[i * 3 + 1]), z = q(pos[i * 3 + 2]); let k = ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0) & (size - 1);
    for (; ;) { const r = table[k]; if (r < 0) { table[k] = root[i] = last[i] = i; break; } if (q(pos[r * 3]) === x && q(pos[r * 3 + 1]) === y && q(pos[r * 3 + 2]) === z) { root[i] = r; next[last[r]] = i; last[r] = i; break; } k = (k + 1) & (size - 1); }
  }
  const out = new Float32Array(pos), high = new Float32Array(n);
  for (let i = 0; i < n; i++) if (root[i] === i) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let dx = 0, dy = 0, dz = 0;
    if (rough) {
      let up = 0; for (let j = i; j >= 0; j = next[j]) up = Math.max(up, face[Math.floor(j / 3) * 3 + 1]);
      const a = indoors(x, z, y) ? Math.min(rough, 0.012) : rough + (up > 0.7 ? o.crumble ?? 0 : 0), f = (s: number, k: number) => noise(x * s + k, y * s * 1.3 + k * 2, z * s - k) - 0.5;
      dx = (f(0.9, 3) * 1.1 + f(2.9, 11)) * a * 1.6; dy = (f(0.9, 23) + f(2.9, 31)) * a; dz = (f(0.9, 47) * 1.1 + f(2.9, 59)) * a * 1.6;
    }
    const g = y - ground(x, z); for (let j = i; j >= 0; j = next[j]) { out[j * 3] = x + dx; out[j * 3 + 1] = y + dy; out[j * 3 + 2] = z + dz; high[j] = g; }
  }
  // Smooth across gentle bends, sharp at corners.
  const nor = new Float32Array(n * 3), fn = new Float32Array(n);
  for (let i = 0; i < n; i += 3) { const a = i * 3, ux = out[a + 3] - out[a], uy = out[a + 4] - out[a + 1], uz = out[a + 5] - out[a + 2], vx = out[a + 6] - out[a], vy = out[a + 7] - out[a + 1], vz = out[a + 8] - out[a + 2]; fn[i] = uy * vz - uz * vy; fn[i + 1] = uz * vx - ux * vz; fn[i + 2] = ux * vy - uy * vx; }
  for (let i = 0; i < n; i++) {
    const f = Math.floor(i / 3) * 3; let x = 0, y = 0, z = 0;
    for (let j = root[i]; j >= 0; j = next[j]) { const g = Math.floor(j / 3) * 3; if (face[f] * face[g] + face[f + 1] * face[g + 1] + face[f + 2] * face[g + 2] > 0.82) { x += fn[g]; y += fn[g + 1]; z += fn[g + 2]; } }
    let l = Math.hypot(x, y, z); if (l < 1e-9) { x = face[f]; y = face[f + 1]; z = face[f + 2]; l = 1; } nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('high', new THREE.BufferAttribute(high, 1)); if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere(); return g;
}
