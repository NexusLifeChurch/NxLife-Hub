import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Base path matches GitHub Pages project URL: https://<user>.github.io/NxLife-Hub/
export default defineConfig({
  plugins: [react()],
  base: '/NxLife-Hub/',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
