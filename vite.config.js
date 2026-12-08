import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base './' : l'application fonctionne aussi sur GitHub Pages (sous-dossier)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/three/')) return 'vendor-three';
          if (id.includes('/maplibre-gl/')) return 'vendor-maplibre';
          if (id.includes('/leaflet/') || id.includes('/react-leaflet/')) return 'vendor-leaflet';
          if (id.includes('/recharts/') || id.includes('/d3-')) return 'vendor-charts';
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-router')) return 'vendor-react';
          if (id.includes('/radix-ui/') || id.includes('/@radix-ui/') || id.includes('/@tanstack/') || id.includes('/sonner/')) return 'vendor-ui';
          return undefined;
        },
      },
    },
  },
  server: {
    watch: {
      awaitWriteFinish: {
        stabilityThreshold: 100,
        pollInterval: 25,
      },
    },
  },
});
