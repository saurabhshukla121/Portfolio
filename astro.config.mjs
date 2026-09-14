// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  adapter: cloudflare({ imageService: 'compile' }),
  session: false,
  integrations: [react()],

  vite: {
    plugins: [tailwindcss()]
  }
});
