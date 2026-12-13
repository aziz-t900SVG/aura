import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The Express server serves the built SPA from /dist, so the dev server
// proxies /api to it and the build emits a single static bundle.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } },
  },
  build: { outDir: 'dist', sourcemap: false, chunkSizeWarningLimit: 900 },
});
