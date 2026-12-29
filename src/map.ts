import { WALLS, BLOCKS, TOWERS, NEW_CASTLE, LINK_BUILDING, BRIDGE, RIEKSTU, type V2 } from './layout';
import { ground, POND } from './terrain';
import { PLACE, UI, type PlaceName } from './story/lang';

export interface Note { x: number; y: number; z: number; zone: string; text: string }

/** Drawn from the same numbers as the 3D castle, so the two cannot disagree. */
export function drawMap(cv: HTMLCanvasElement, x: number, z: number, yaw: number, notes: Note[], goal?: readonly [number, number]) {
  const c = cv.getContext('2d')!, S = cv.width, k = S / 330, X = (v: number) => (v + 165) * k, Z = (v: number) => (v + 155) * k;
  c.clearRect(0, 0, S, S);
  for (let i = 0; i < 110; i++) for (let j = 0; j < 110; j++) {
    const g = ground(i * 3 - 163.5, j * 3 - 153.5);
    if (g < -0.4) { c.fillStyle = `rgba(110,125,105,${Math.min(0.45, -g * 0.045)})`; const x0 = Math.round(X(i * 3 - 165)), z0 = Math.round(Z(j * 3 - 155)); c.fillRect(x0, z0, Math.round(X(i * 3 - 162)) - x0, Math.round(Z(j * 3 - 152)) - z0); }
  }
  const poly = (p: readonly V2[], fill?: string) => { c.beginPath(); p.forEach(q => c.lineTo(X(q[0]), Z(q[1]))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } else c.stroke(); };
  const disc = (q: readonly number[], r: number, fill: string) => { c.beginPath(); c.arc(X(q[0]), Z(q[1]), r * k, 0, 7); c.fillStyle = fill; c.fill(); };
  poly(POND, '#9db4bd'); poly(NEW_CASTLE.p, '#b9bdbc'); poly(LINK_BUILDING.p, '#cfd1ce');
  c.strokeStyle = '#8d9294'; c.lineWidth = BRIDGE.w * k; c.beginPath(); c.moveTo(X(BRIDGE.a[0]), Z(BRIDGE.a[1])); c.lineTo(X(BRIDGE.b[0]), Z(BRIDGE.b[1])); c.stroke();
  c.strokeStyle = '#4a5a5c'; c.lineJoin = 'round';
  for (const w of WALLS) { c.lineWidth = w.t * k; c.beginPath(); w.pts.forEach(q => c.lineTo(X(q[0]), Z(q[1]))); c.stroke(); }
  for (const b of BLOCKS) disc(b.c, b.s / 2, '#4a5a5c');
  poly(TOWERS.west.base, '#4a5a5c');
  for (const t of [TOWERS.south, TOWERS.north, TOWERS.lademacher]) disc(t.c, t.r, '#4a5a5c');
  disc(TOWERS.outer.c, TOWERS.outer.r, '#4a5a5c'); disc(TOWERS.outer.c, TOWERS.outer.r - TOWERS.outer.t, '#f6f3e8');
  c.fillStyle = '#23282b'; c.font = '20px Georgia'; c.textAlign = 'center';
  const label = (s: PlaceName, q: readonly number[], dy = 0) => { c.strokeStyle = '#f6f3e8d0'; c.lineWidth = 5; c.strokeText(PLACE[s], X(q[0]), Z(q[1] + dy)); c.fillText(PLACE[s], X(q[0]), Z(q[1] + dy)); };
  label('West Tower', [TOWERS.west.c[0] - 28, TOWERS.west.c[1]]); label('South Tower', TOWERS.south.c, 13); label('North Tower', [TOWERS.north.c[0] + 26, TOWERS.north.c[1] - 2]);
  label('Ruined tower', TOWERS.outer.c, -11); label('Lademacher Tower', TOWERS.lademacher.c, -12); label('New Castle', NEW_CASTLE.p[3], 12);
  label('South bailey', [-10, 100]); label('Courtyard', [1, 2]); label('Riekstu kalns', RIEKSTU.c);
  c.fillText(UI.north, S - 40, 34); c.fillText('↑', S - 40, 58);
  c.fillRect(X(100), S - 34, 50 * k, 3); c.fillText(`50 ${UI.metres}`, X(125), S - 44);
  notes.forEach(n => disc([n.x, n.z], 1.5, '#b4431f'));
  if (goal) { c.strokeStyle = '#b4431f'; c.lineWidth = 4; c.beginPath(); c.arc(X(goal[0]), Z(goal[1]), 17, 0.2, 6.6); c.stroke(); }
  c.save(); c.translate(X(x), Z(z)); c.rotate(-yaw); c.fillStyle = '#b4431f'; c.beginPath(); c.moveTo(0, -17); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.fill(); c.restore();
}
