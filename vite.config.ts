import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base ensures seamless hosting on GitHub Pages (/namnmatch/) and local preview
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
