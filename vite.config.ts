/// <reference types="vitest" />
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 600 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    coverage: { provider: 'v8', include: ['src/core/**', 'src/meta/**', 'src/save/**', 'src/data/**', 'src/bot/**', 'src/render/keyboard.ts', 'src/render/pulse.ts', 'src/render/frameWork.ts'], thresholds: { lines: 85, functions: 85, branches: 75 } },
  },
});
