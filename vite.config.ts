import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    // Build cleanup is handled by electron/scripts/clean-build.cjs with retries.
    emptyOutDir: false
  },
  server: {
    port: 5173,
    strictPort: true
  }
});
