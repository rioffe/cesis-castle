import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { ground, footing } from './terrain';
import type { Tree } from './build';

export const makeCollider = (solids: THREE.BufferGeometry[]) => new MeshBVH(mergeGeometries(solids.map(s => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', (s.index ? s.toNonIndexed() : s).getAttribute('position')); return g;
}))!);
/** Something that can be cleared away: an upright cylinder. */
export interface Block { x: number; z: number; r: number; y0: number; y1: number; on: boolean }

/** Somebody standing or walking about. */
export interface Soft { pos: THREE.Vector3; r: number; on(): boolean }

const R = 0.32, CROUCH = 0.82, GRAVITY = 18, STEP = 1 / 120;

/** Feet position and movement. No rendering, so tests can walk around too. */
export class Player {
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); grounded = false; fly = false;
  /** Standing height: 1.5 m at twelve, taller in the epilogue. */
  tall = 1.5; h = 1.5; crouch = false; blocks: Block[] = []; /** People: solid, but walls win. */ others: Soft[] = []; /** Where you are trying to go, m/s. */ readonly wish = new THREE.Vector3();
  private seg = new THREE.Line3(); private box = new THREE.Box3(); private t = new THREE.Vector3(); private c = new THREE.Vector3(); private acc = 0;
  constructor(readonly bvh: MeshBVH, readonly trees: Tree[] = []) {}
  get eye() { return this.h - 0.12; }

  place(x: number, z: number, y = ground(x, z)) { this.pos.set(x, y + 0.05, z); this.vel.set(0, 0, 0); this.h = this.crouch ? CROUCH : this.tall; for (let i = 0; i < 40; i++) this.step(STEP, 0, 0, false); }

  /** wx, wz: wanted horizontal velocity in m/s. */
  update(dt: number, wx: number, wz: number, jump: boolean, wy = 0) {
    this.wish.set(wx, 0, wz);
    if (this.fly) { this.pos.x += wx * dt; this.pos.z += wz * dt; this.pos.y = Math.max(ground(this.pos.x, this.pos.z), this.pos.y + wy * dt); this.vel.set(0, 0, 0); return; }
    if (this.crouch) this.h = CROUCH; else if (this.h < this.tall && this.clear(this.tall)) this.h = this.tall;
    const slow = this.h < 1 ? 0.5 : 1;
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= STEP) { this.step(STEP, wx * slow, wz * slow, jump && this.h > 1); this.acc -= STEP; }
  }
  /** Is there room to stand this tall here? */
  private clear(h: number) {
    const p = this.pos; let ok = true;
    this.seg.start.set(p.x, p.y + R + 0.3, p.z); this.seg.end.set(p.x, p.y + h - R + 0.02, p.z);
    this.box.setFromPoints([this.seg.start, this.seg.end]).expandByScalar(R);
    this.bvh.shapecast({ intersectsBounds: b => b.intersectsBox(this.box), intersectsTriangle: t => { if (t.closestPointToSegment(this.seg, this.t, this.c) < R * 0.8) ok = false; return !ok; } });
    return ok;
  }

  private step(dt: number, wx: number, wz: number, jump: boolean) {
    const p = this.pos, v = this.vel, grip = this.grounded ? 14 : 3;
    v.x += (wx - v.x) * Math.min(1, grip * dt); v.z += (wz - v.z) * Math.min(1, grip * dt);
    if (jump && this.grounded) { v.y = 5.2; this.grounded = false; }
    v.y -= GRAVITY * dt; const px = p.x, pz = p.z;
    p.addScaledVector(v, dt);
    const was = this.grounded; this.grounded = false;
    // Follow stairs and ramps down; the contact below lifts us back exactly.
    if (was && v.y <= 0) p.y -= Math.hypot(v.x, v.z) * dt;

    // People block the way. If one is already too close, drift apart instead of jumping.
    for (const o of this.others) if (o.on() && p.y < o.pos.y + 1.6 && p.y + this.h > o.pos.y) {
      const ex = p.x - o.pos.x, ez = p.z - o.pos.z, d = Math.hypot(ex, ez), m = R + o.r; if (d >= m || d < 1e-6) continue;
      const nx = ex / d, nz = ez / d, into = Math.min(0, v.x * nx + v.z * nz), k = Math.min(m - d, dt * 1.5 - into * dt); p.x += nx * k; p.z += nz * k; v.x -= into * nx; v.z -= into * nz;
    }

    // Push the capsule out of any solid it touches.
    const s = this.seg; s.start.set(p.x, p.y + R, p.z); s.end.set(p.x, p.y + Math.max(this.h - R, R + 0.01), p.z);
    const x0 = s.start.x, y0 = s.start.y, z0 = s.start.z;
    this.box.setFromPoints([s.start, s.end]).expandByScalar(R);
    this.bvh.shapecast({
      intersectsBounds: b => b.intersectsBox(this.box),
      intersectsTriangle: tri => {
        const d = tri.closestPointToSegment(s, this.t, this.c);
        if (d >= R || d < 1e-7) return;
        const n = this.c.sub(this.t).divideScalar(d), push = R - d;
        // Floors lift straight up, so nobody slides down a stair while standing.
        if (n.y > 0.6) { n.set(0, push / n.y, 0); this.grounded = true; } else n.multiplyScalar(push);
        s.start.add(n); s.end.add(n);
      },
    });
    const dx = s.start.x - x0, dy = s.start.y - y0, dz = s.start.z - z0, l = Math.hypot(dx, dy, dz);
    if (l > 1e-6) {
      p.set(s.start.x, s.start.y - R, s.start.z);
      if (this.grounded) v.y = Math.max(v.y, 0);
      const h = Math.hypot(dx, dz);
      if (h > 1e-6) { const k = Math.min(0, (v.x * dx + v.z * dz) / h); v.x -= k * dx / h; v.z -= k * dz / h; }
      if (dy < -1e-6) v.y = Math.min(v.y, 0);
    }
    const round = (x: number, z: number, r: number) => {
      const ex = p.x - x, ez = p.z - z, d = Math.hypot(ex, ez), m = R + r;
      if (d < m && d > 1e-6) { p.x = x + ex / d * m; p.z = z + ez / d * m; }
    };
    for (const t of this.trees) if (p.y < t.y + 5 && p.y > t.y - 2) round(t.x, t.z, 0.3);
    for (const b of this.blocks) if (b.on && p.y < b.y1 && p.y + this.h > b.y0) round(b.x, b.z, b.r);
    // Nor may a wall squeeze you into somebody: then you simply stay where you were.
    for (const o of this.others) if (o.on() && p.y < o.pos.y + 1.6 && p.y + this.h > o.pos.y) { const d = Math.hypot(p.x - o.pos.x, p.z - o.pos.z); if (d < R + o.r - 1e-4 && d < Math.hypot(px - o.pos.x, pz - o.pos.z)) { p.x = px; p.z = pz; v.x = v.z = 0; break; } }
    // Stay on the ground when walking downhill instead of hopping.
    const g = footing(p.x, p.y, p.z);
    if (p.y <= g || (was && !this.grounded && v.y <= 0 && p.y - g < 0.12)) { p.y = g; v.y = 0; this.grounded = true; }
  }
}
