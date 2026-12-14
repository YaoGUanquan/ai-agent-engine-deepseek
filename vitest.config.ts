import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // The client build inlines the Host team client from a virtual module;
  // unit tests resolve the same specifier to a mountable double instead.
  resolve: {
    alias: {
      'ae-team-client': fileURLToPath(new URL('./tests/fixtures/ae-team-client.ts', import.meta.url)),
    },
  },
  test: { include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'], maxWorkers: 2 },
})
