import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** A fingerprint for each file of public/art, so that a browser keeps what has not changed and never mixes old files with new ones. */
const prints = () => Object.fromEntries((readdirSync('public/art', { recursive: true, withFileTypes: true })).filter(f => f.isFile() && !/\.txt$|^\./.test(f.name)).map(f => { const p = `${f.parentPath}/${f.name}`; return [p.replaceAll('\\', '/').split('public/art/')[1], createHash('sha256').update(readFileSync(p)).digest('hex').slice(0, 10)]; }));
// Relative paths, so the built site works from any folder. Manifold ships its own loader.
export default defineConfig(({ command }) => ({ base: './', define: { __ART__: JSON.stringify(command === 'build' ? prints() : {}) }, build: { target: 'es2022' }, optimizeDeps: { exclude: ['manifold-3d'] } }));
