import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Chemins relatifs : le site fonctionne aussi dans un sous-dossier (ex. pseudo.github.io/projet)
  base: './',
  server: { port: 5173, host: true },
});
