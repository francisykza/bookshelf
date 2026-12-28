import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // Distribuir solo los retratos recortados y las escenas WebP. Mantener los originales para los scripts de arte.
  build: { copyPublicDir: false },
  plugins: [react(), tailwindcss(), {
    name: 'recursos-libotown',
    apply: 'build',
    writeBundle({ dir }) {
      const originals = new Set([
        'avatars/Retratos acogedores de fantasía y lectura.png',
        ...['dia', 'lluvia', 'noche'].map(scene => 'assets/profile/rincon-' + scene + '.png'),
      ].map(file => resolve('public', file)));
      cpSync(resolve('public'), dir, { recursive: true, force: false, filter: file => !originals.has(file) });
    },
  }],
  // 1.157: el inicio es siempre tu piso (ya no hay __PISO_INICIO__); la habitación ilustrada está en archivo/, fuera del build
  // Las pruebas unitarias viven en src/; e2e/ es de Playwright (npm run qa:full)
  test: { include: ['src/**/*.test.js'] },
});
