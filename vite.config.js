import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // three.js is most of the bundle; one ~340 kB gzipped chunk is fine for a single-page explainer.
  build: { chunkSizeWarningLimit: 1500 },
  test: { environment: 'node' },
});
