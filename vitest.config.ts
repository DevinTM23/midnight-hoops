import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { testTimeout: 20000, include: ['packages/*/test/**/*.test.ts', 'apps/*/test/**/*.test.ts'] } });
