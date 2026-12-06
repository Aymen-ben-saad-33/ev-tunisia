import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' : l'application fonctionne aussi sur GitHub Pages (sous-dossier)
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    watch: {
      awaitWriteFinish: {
        stabilityThreshold: 100,
        pollInterval: 25,
      },
    },
  },
});
