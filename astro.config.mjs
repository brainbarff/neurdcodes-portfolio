import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://neurdcodes.vercel.app',
  output: 'static',
  compressHTML: true,
  build: {
    inlineStylesheets: 'auto',
  },
});
