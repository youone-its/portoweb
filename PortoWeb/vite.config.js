import { defineConfig } from 'vite';
import { generate } from './src/site/generate.js';

const root = import.meta.dirname;

// HTML pages are generated from src/site (content + templates); preview/ stays dev-only.
export default defineConfig(async ({ command }) => ({
  build: {
    rollupOptions: {
      input: await generate(root, { prod: command === 'build' }),
      // Name the lazily loaded three.js chunk after what it is.
      output: { manualChunks: (id) => (id.includes('/node_modules/three/') ? 'three' : undefined) },
    },
    // three.js is one lazily loaded chunk; keep the warning meaningful for everything else.
    chunkSizeWarningLimit: 700,
  },
  plugins: [{
    name: 'site-pages',
    // The build writes CSP-carrying pages into the project root (its inputs). Put the dev versions
    // back afterwards, or a running dev server would serve pages whose CSP blocks Vite's client.
    async closeBundle() {
      if (command === 'build') await generate(root);
    },
    async handleHotUpdate({ file, server }) {
      if (file.includes('/src/site/')) {
        await generate(root);
        server.ws.send({ type: 'full-reload' });
      }
    },
  }],
}));
