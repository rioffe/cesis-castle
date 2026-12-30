import { expect, test } from 'vitest';
import * as THREE from 'three';
import data from '../src/town.json';
import { buildTown, wings } from '../src/town';
import type { V2 } from '../src/layout';

test('no window, frame, shutter or door of a house is buried in another of its wings', () => {
  const plans = data.buildings.flatMap((b, i) => wings(b.p as V2[]).map(q => ({ i, q }))), deep = (p: V2, q: readonly V2[]) => { const s = Math.sign(q.reduce((a, c, k) => { const d = q[(k + 1) % 4]; return a + c[0] * d[1] - d[0] * c[1]; }, 0)); return Math.min(...q.map((c, k) => { const d = q[(k + 1) % 4], l = Math.hypot(d[0] - c[0], d[1] - c[1]); return (-(d[1] - c[1]) * (p[0] - c[0]) + (d[0] - c[0]) * (p[1] - c[1])) / l * s; })); };
  const t = buildTown(), bad: string[] = [], x = new THREE.Vector3(), z = new THREE.Vector3(), o = new THREE.Vector3(), roofs = 12;
  for (const k of ['window', 'casing', 'shutter', 'door'] as const) for (const m of t.things[k].at) {
    m.extractBasis(x, new THREE.Vector3(), z); o.setFromMatrixPosition(m); if (o.y > roofs) continue; z.normalize();
    for (const s of [-0.6, 0, 0.6]) { const p: V2 = [o.x + x.x * s + z.x * 0.02, o.z + x.z * s + z.z * 0.02]; for (const { i, q } of plans) { const n = deep(p, q); if (n > 0.005 && !(k === 'window' && Math.abs(n - 0.73) < 0.02) /* a dormer */) bad.push(`${k} of house ${i} at ${p.map(v => v.toFixed(1))}`); } }
  }
  expect([...new Set(bad)]).toEqual([]);
});
