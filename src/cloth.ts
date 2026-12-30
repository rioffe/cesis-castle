// Clothes and hands that keep out of each other's way: a skirt that hangs over the legs wherever they are, and hands that go round the clothes and not through them.
// Everything is in the person's own space, in model units, as in humanoit.ts.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
/** A piece of the dressed body: a ball that moves with a bone. */
interface Ball { bone: string; off: THREE.Vector3; r: number; /** Now. */ at: THREE.Vector3 }
/** Where a bone is now, and how it is turned from how it was made. */
export type Frames = Record<string, { at: THREE.Vector3; turn: THREE.Quaternion }>;

/** The clothes on the legs, hips and belly as rows of balls, sized by the clothes themselves. */
export class Body {
  readonly balls: Ball[] = [];
  /** points: of the clothes as made, each with the bone that holds it most. */
  constructor(points: { bone: string; p: THREE.Vector3 }[], joints: Record<string, THREE.Vector3>) {
    const bins = new Map<string, THREE.Vector3[]>(), STEP = 0.032;
    for (const { bone, p } of points) { if (!/^(Hips|Spine1?|(Left|Right)(UpLeg|Leg))$/.test(bone)) continue; const key = `${bone} ${Math.floor(p.y / STEP)} ${/Leg/.test(bone) ? 0 : p.x > 0 ? 1 : -1}`; if (!bins.has(key)) bins.set(key, []); bins.get(key)!.push(p); }
    for (const [key, ps] of bins) {
      if (ps.length < 3) continue; const b = new THREE.Box3().setFromPoints(ps), c = b.getCenter(V()), bone = key.split(' ')[0], far = new Float32Array(8); for (const p of ps) { const x = p.x - c.x, z = p.z - c.z, d = Math.hypot(x, z), k = Math.round((Math.atan2(x, z) / TAU + 1) * 8) % 8; far[k] = Math.max(far[k], d); }
      for (let k = 0; k < 8; k++) if (far[k] > 0.01) { const r = far[k] / 2, a = k / 8 * TAU, q = V(c.x + Math.sin(a) * r, c.y, c.z + Math.cos(a) * r); this.balls.push({ bone, off: q.clone().sub(joints[bone]), r: r + 0.004, at: q }); } // eight that reach from the middle to the cloth, for few of us are round
    }
  }
  move(f: Frames) { for (const b of this.balls) { const j = f[b.bone]; if (j) b.at.copy(b.off).applyQuaternion(j.turn).add(j.at); } }
  /** How far out on side s (1 or -1) a thing of radius r must be at this height and depth, or -9. */
  clear(s: number, y: number, z: number, r: number) {
    let x = -9; for (const b of this.balls) { if (b.at.x * s < -0.03) continue; const R = b.r + r - 0.004, dy = Math.max(0, Math.abs(y - b.at.y) - 0.02), dz = z - b.at.z, q = R * R - dy * dy - dz * dz; if (q > 0) x = Math.max(x, b.at.x * s + Math.sqrt(q)); } return x;
  }
}

const N = 72, ROWS = 20, COS = Float32Array.from({ length: N }, (_, i) => Math.cos(i / N * TAU)), SIN = Float32Array.from({ length: N }, (_, i) => Math.sin(i / N * TAU));
/** A skirt to below the knee. Each ring of it is drawn round both legs as a taut cloth would be, never tighter than it was cut, and below a lifted knee it hangs. */
export class Skirt {
  readonly geometry = new THREE.BufferGeometry(); private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute; private cut: number[] = []; private play: number[] = []; private h = new Float32Array(N); private r = new Float32Array(N); private c = V(); private q = V(); private cy = new Float32Array(ROWS + 1);
  /** hips: the joint as made. y0, y1: waist and hem. */
  constructor(private hips: THREE.Vector3, private y0: number, private y1: number, private body: Body, wearer: THREE.Vector3[]) {
    const home: number[] = [], uv: number[] = [], idx: number[] = [], waist = (y: number) => { // taken round the hips of whoever wears it
      const h = new Float32Array(N).fill(0.04); for (const p of wearer) if (Math.abs(p.y - y) < 0.022) for (let i = 0; i < N; i++) h[i] = Math.max(h[i], p.x * SIN[i] + (p.z - hips.z) * COS[i]); return Array.from({ length: N }, (_, i) => { let R = 9; for (let k = -17; k <= 17; k++) R = Math.min(R, h[(i + k + N) % N] / COS[(k + N) % N]); return R + 0.012; });
    };
    let round: number[] = []; for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= N; i++) {
      const t = j / ROWS, a = i / N * TAU, fold = 0.013 * t * Math.sin(a * 9 + 0.6 * Math.sin(a * 2)) + 0.004 * t * Math.sin(a * 23), rx = 0.125 + 0.065 * Math.min(1, t * 3.2) + 0.05 * t, rz = 0.104 + 0.052 * Math.min(1, t * 3) + 0.095 * t;
      if (!i) { const w = j / ROWS < 0.4 ? waist(y0 + (y1 - y0) * t) : []; round = Array.from({ length: N }, (_, q) => Math.max(w[q] ?? 0, (round[q] ?? 0) + (j ? 0.0015 : 0))); } if (i < N) { this.cut.push(Math.max(j ? rx * rz / Math.hypot(rz * Math.sin(a), rx * Math.cos(a)) : 0, round[i]) * (j ? 1 : 0.84) + fold); /* the waistband lies in to the blouse */ this.play.push(0.007 + 0.4 * (fold + 0.017 * t)); }
      const r = this.cut[j * N + i % N]; home.push(Math.sin(a) * r, y0 + (y1 - y0) * t, Math.cos(a) * r + hips.z); uv.push(i / N * 4, t * 3); if (j && i) { const k = j * (N + 1) + i; idx.push(k - N - 2, k - 1, k, k - N - 2, k, k - N - 1); }
    }
    const g = this.geometry; this.pos = new THREE.Float32BufferAttribute(home, 3); this.pos.setUsage(THREE.DynamicDrawUsage); this.nor = new THREE.Float32BufferAttribute(home, 3); this.nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('home', new THREE.Float32BufferAttribute(home, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(0, 0.85, 0), 1.25); g.boundingBox = new THREE.Box3(V(-1, -0.4, -1), V(1, 2, 1));
  }
  /** After the body has moved. hc: the hips' joint now; turn: how the hips are turned. */
  move(hc: THREE.Vector3, turn: THREE.Quaternion) {
    const { h, r, c, q, pos, cut, play } = this, balls = this.body.balls, half = (this.y0 - this.y1) / ROWS / 2; r.fill(0);
    for (let j = 0; j <= ROWS; j++) {
      const y = this.y0 + (this.y1 - this.y0) * j / ROWS; c.set(0, y - this.hips.y, 0).applyQuaternion(turn).add(hc); this.cy[j] = c.y; h.fill(0.04); const e = Math.min(1, j / ROWS / 0.12), held = e * e * (3 - 2 * e); // the waistband stays at the waist
      for (const b of balls) { if (!/Leg$/.test(b.bone)) continue; const dy = Math.max(0, Math.abs(b.at.y - c.y) - half - 0.024), R = (b.r + 0.012) ** 2 - dy * dy; if (R <= 0) continue; const s = Math.sqrt(R), x = b.at.x - c.x, z = b.at.z - c.z; for (let i = 0; i < N; i++) { const d = x * SIN[i] + z * COS[i] + s; if (d > h[i]) h[i] = d; } }
      for (let i = 0; i < N; i++) {
        let R = 9; for (let k = -17; k <= 17; k++) { const e = h[(i + k + N) % N] / COS[(k + N) % N]; if (e < R) R = e; } // the taut line round the legs
        const n = j * N + i, a = cut[n], b = Math.max((R + play[n]) * held, r[i] - 0.003), m = Math.max(0, 0.02 - Math.abs(a - b)); r[i] = Math.max(a, b) + m * m / 0.08;
        q.set(SIN[i] * r[i], 0, COS[i] * r[i]).applyQuaternion(turn); pos.setXYZ(j * (N + 1) + i, c.x + SIN[i] * r[i], c.y + q.y, c.z + COS[i] * r[i]);
      }
      const k = j * (N + 1); pos.setXYZ(k + N, pos.getX(k), pos.getY(k), pos.getZ(k));
    }
    this.shade(); pos.needsUpdate = this.nor.needsUpdate = true;
  }
  private shade() {
    const P = this.pos.array, w = N + 1, at = (j: number, i: number) => (j * w + (i + N) % N) * 3;
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= N; i++) { const a = at(j, i - 1), b = at(j, i + 1), u = at(Math.max(0, j - 1), i), d = at(Math.min(ROWS, j + 1), i), ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[u] - P[d], by = P[u + 1] - P[d + 1], bz = P[u + 2] - P[d + 2], x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, l = -Math.hypot(x, y, z) || 1; this.nor.setXYZ(j * w + i, x / l, y / l, z / l); }
  }
  /** As Body.clear, for the cloth as it hangs now. */
  clear(s: number, y: number, z: number, r: number) {
    if (y > this.cy[0] + r || y < this.cy[ROWS] - r) return -9; let x = -9; const P = this.pos.array, f = Math.max(0, Math.min(ROWS, (y - this.cy[0]) / (this.cy[ROWS] - this.cy[0]) * ROWS));
    const wide = r / (this.cy[0] - this.cy[ROWS]) * ROWS; for (let j = Math.max(0, Math.floor(f - wide)); j <= Math.min(ROWS, Math.ceil(f + wide)); j++) for (const e of [-1, -0.5, 0, 0.5, 1]) { const zz = z + e * r, out = r * (1 - 0.3 * Math.abs(e)); for (let i = 0; i < N; i++) { const a = (j * (N + 1) + i) * 3, b = a + 3, za = P[a + 2], zb = P[b + 2]; if ((za > zz) === (zb > zz)) continue; const q = (P[a] + (P[b] - P[a]) * (zz - za) / (zb - za)) * s; if (q + out > x) x = q + out; } }
    return x;
  }
}
