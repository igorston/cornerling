import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [svelte({ configFile: false }), ...(process.env.VITEST ? [] : [viteSingleFile()])],
  build: { target: 'es2022', assetsInlineLimit: 1e8 },
  test: { include: ['tests/*.test.ts'], testTimeout: 240_000 },
});
