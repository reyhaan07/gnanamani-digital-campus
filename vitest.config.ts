import { defineConfig } from 'vitest/config';
import path from 'node:path';
export default defineConfig({
  test: { include: ['tests/unit/**/*.test.ts', 'tests/db/**/*.test.ts'], environment: 'node', testTimeout: 30000, hookTimeout: 90000, fileParallelism: false },
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
});
