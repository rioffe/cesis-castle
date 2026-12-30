// @ts-expect-error The game itself has no use for node's types
import { createHash } from 'node:crypto';
// @ts-expect-error The same
import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import HALVES from '../src/lite.json';

test('the smaller copies for phones are made from the pictures as they are now (if not: python3 tools/lite.py)', () => {
  for (const [f, print] of Object.entries(HALVES)) {
    expect(createHash('sha256').update(readFileSync(`public/art/${f}`)).digest('hex').slice(0, 10), f).toBe(print);
    expect(existsSync(`public/art/lite/${f}`), f).toBe(true);
  }
});
