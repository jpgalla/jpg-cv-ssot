import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://jpgalla.github.io',
  outDir: './dist/web',
  vite: {
    plugins: [tailwindcss()],
  },
});
