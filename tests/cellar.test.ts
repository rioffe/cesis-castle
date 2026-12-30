import { expect, it } from 'vitest';
import { bvh, trees } from './helpers';
import { Player } from '../src/player';
import { CASTLE_TURN } from '../src/layout';
import { Frame } from '../src/solid';
import { SPOT } from '../src/story/quest';
import { leaf } from '../src/door';
import { DOORWAY } from '../src/props';

it('nobody walks into the stones of the old doorway in the west cellar', () => {
  const f = new Frame([SPOT.arch[0], SPOT.arch[2]], CASTLE_TURN), you = new Player(bvh, trees);
  for (const tall of [1.5, 1.74]) for (let v = -2; v <= 2; v += 0.125) {
    you.tall = tall; const s = f.world(2.2, v), d = f.world(-3, v); you.place(...s); for (let i = 0; i < 180; i++) you.update(1 / 60, (d[0] - s[0]) * 0.6, (d[1] - s[1]) * 0.6, false);
    const [u] = f.local([you.pos.x, you.pos.z]); expect(u, `at ${v}`).toBeGreaterThan(Math.abs(v) < 0.8 ? 0.45 : 0.1);
  }
});

it('the oak door fits its arch and has room to turn in it', () => {
  const p = leaf().getAttribute('position'), wide = DOORWAY.half * 2; for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; expect(y).toBeGreaterThan(0); if (z > 0.0055 || x < 0) continue; // the ironwork stands on the face of it
    const v = Math.abs(x + 0.015 - DOORWAY.half) / DOORWAY.half; expect(x).toBeLessThan(wide - 0.02); if (y > DOORWAY.spring) expect(y).toBeLessThan(DOORWAY.spring + DOORWAY.rise * Math.sqrt(Math.max(0, 1 - v * v)));
  }
});

it('the cave mouth in the park lets nobody in from outside, standing or crouching', () => {
  const m = SPOT.mouth, o = SPOT.out, l = Math.hypot(o[0] - m[0], o[2] - m[2]), n = [(o[0] - m[0]) / l, (o[2] - m[2]) / l];
  for (const tall of [1.5, 1.74, 0.82]) for (let s = -1; s <= 1; s += 0.1) {
    const you = new Player(bvh, trees); you.tall = tall; if (tall < 1) you.crouch = true; you.place(m[0] + n[0] * 3 - n[1] * s, m[2] + n[1] * 3 + n[0] * s); for (let i = 0; i < 240; i++) you.update(1 / 60, -n[0] * 3, -n[1] * 3, i % 50 === 0);
    expect((you.pos.x - m[0]) * n[0] + (you.pos.z - m[2]) * n[1], `${tall} m at ${s}`).toBeGreaterThan(0.6);
  }
});
