import { defineConfig } from 'vite';

// Relative paths, so the built site works from any folder. Manifold ships its own loader.
export default defineConfig({ base: './', build: { target: 'es2022' }, optimizeDeps: { exclude: ['manifold-3d'] } });
