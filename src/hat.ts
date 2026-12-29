import * as THREE from 'three';
import { HARD } from './sculpt';

/** A straw hat for a summer of digging: plaited rings from the crown out, a dark ribbon, and a brim that has been sat on once or twice. In metres round the middle of a head of size 1, like the other hats. */
export function strawHat() {
  const N = 144, base = 0.053, pos: number[] = [], col: number[] = [], idx: number[] = [], straw = new THREE.Color('#d9bf83'), shade = new THREE.Color('#a98a4f'), ribbon = new THREE.Color('#4d3a2c'), c = new THREE.Color();
  // Down the outside: how far out the crown is (1 at its foot), its height, then metres out along the brim; and back along the underside.
  const out: [number, number, number, boolean][] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; out.push([0.8 * Math.sin(t * Math.PI / 2) ** 0.9 + 0.001, 0.078 + 0.013 * Math.cos(t * Math.PI / 2), 0, false]); } for (let i = 1; i <= 16; i++) { const t = i / 16; out.push([0.8 + 0.2 * t ** 0.8, 0.078 * (1 - t), 0, t > 0.62 && t < 0.99]); } for (let i = 1; i <= 20; i++) out.push([1, 0, i / 20 * 0.078, false]);
  const rows = [...out.map(o => ({ o, under: 0 })), ...out.slice().reverse().map(o => ({ o, under: 1 }))];
  rows.forEach(({ o: [r, h, brim, band], under }, j) => { for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, s = Math.sin(a), f = Math.cos(a), b = brim / 0.078, x0 = 0.105 * r, z0 = 0.125 * r, thin = under ? 0.0028 : 0, dent = h > 0.04 ? 0.012 * Math.exp(-((s * x0) ** 2) / 0.0009) * Math.min(1, (h - 0.04) / 0.04) * (0.7 + 0.3 * f) : 0, plait = under ? 0 : 0.0007 * (j % 2), out_ = band && !under ? 0.0016 : plait;
    const droop = -0.02 * b * b * f * f + 0.008 * b * b * s * s + b * 0.0045 * Math.sin(a * 3 + 0.7) + b * 0.002 * Math.sin(a * 7), side = brim ? 0 : thin;
    pos.push(s * (x0 + brim * (1 - 0.06 * Math.abs(s)) + (r > 0.7 ? out_ - side : 0)), base + h - dent + droop - (brim || r < 0.7 ? thin : 0) + (brim ? out_ : 0), f * (z0 + brim * 1.02 + (r > 0.7 ? out_ - side : 0)) - 0.02);
    const weave = 0.5 + 0.5 * Math.sin(a * 72 + (j % 2 ? Math.PI : 0)); c.copy(straw).lerp(shade, 0.12 + 0.5 * weave * (under ? 0.6 : 1) + 0.12 * Math.sin(j * 2.3)); if (band && !under) c.copy(ribbon).multiplyScalar(0.92 + 0.08 * weave); if (under) c.multiplyScalar(0.8); col.push(c.r, c.g, c.b);
    if (j && i) { const q = j * (N + 1) + i; idx.push(q - N - 2, q - 1, q, q - N - 2, q, q - N - 1); }
  } });
  const g = new THREE.BufferGeometry(), n = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('high', new THREE.Float32BufferAttribute(new Float32Array(n).fill(HARD), 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  const N_ = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let j = 0; j < rows.length; j++) { const a = j * (N + 1), b = a + N; v.fromBufferAttribute(N_, a).add(w.fromBufferAttribute(N_, b)).normalize(); N_.setXYZ(a, v.x, v.y, v.z); N_.setXYZ(b, v.x, v.y, v.z); } return g;
}
