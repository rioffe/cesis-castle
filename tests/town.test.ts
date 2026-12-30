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

test('every house is closed all round: no strip of wall is missing where its wings meet', () => {
  const t = buildTown(), walls = (['house', 'board', 'brick', 'wood'] as const).map(k => t.skin[k].painted().getAttribute('position').array), cell = new Map<string, number[][]>(), key = (x: number, z: number) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
  for (const a of walls) for (let i = 0; i < a.length; i += 9) { const p = [0, 3, 6].map(k => [a[i + k], a[i + k + 1], a[i + k + 2]]), y0 = Math.min(...p.map(q => q[1])), y1 = Math.max(...p.map(q => q[1])); if (y1 - y0 < 0.3) continue; const xs = p.map(q => q[0]), zs = p.map(q => q[2]); for (let x = Math.floor(Math.min(...xs) / 4 - 0.1); x <= Math.floor(Math.max(...xs) / 4 + 0.1); x++) for (let z = Math.floor(Math.min(...zs) / 4 - 0.1); z <= Math.floor(Math.max(...zs) / 4 + 0.1); z++) { const k = `${x},${z}`; if (!cell.has(k)) cell.set(k, []); cell.get(k)!.push([xs[0], zs[0], xs[1], zs[1], xs[2], zs[2]]); } }
  const near = (x: number, z: number) => (cell.get(key(x, z)) ?? []).some(c => [[0, 2], [2, 4], [4, 0]].some(([i, j]) => { const dx = c[j] - c[i], dz = c[j + 1] - c[i + 1], l = dx * dx + dz * dz, s = l ? Math.max(0, Math.min(1, ((x - c[i]) * dx + (z - c[i + 1]) * dz) / l)) : 0; return Math.hypot(x - c[i] - dx * s, z - c[i + 1] - dz * s) < 0.08; }));
  const deep = (x: number, z: number, q: readonly V2[]) => { const s = Math.sign(q.reduce((a, c, k) => { const d = q[(k + 1) % 4]; return a + c[0] * d[1] - d[0] * c[1]; }, 0)); return Math.min(...q.map((c, k) => { const d = q[(k + 1) % 4], l = Math.hypot(d[0] - c[0], d[1] - c[1]); return (-(d[1] - c[1]) * (x - c[0]) + (d[0] - c[0]) * (z - c[1])) / l * s; })); };
  const bad = new Set<number>();
  data.buildings.forEach((b, i) => { if (b.p.length < 4) return; const W = wings(b.p as V2[]); W.forEach((q, w) => q.forEach((c, k) => { const d = q[(k + 1) % 4], l = Math.hypot(d[0] - c[0], d[1] - c[1]); for (let s = 0.15; s < l - 0.1; s += 0.25) { const x = c[0] + (d[0] - c[0]) * s / l, z = c[1] + (d[1] - c[1]) * s / l; if (W.some((r, j) => j !== w && deep(x, z, r) > -0.12)) continue; if (!near(x, z)) bad.add(i); } })); });
  console.log('open houses', bad.size, [...bad].slice(0, 40).join(' ')); expect([...bad]).toEqual([]);
}, 20000);
