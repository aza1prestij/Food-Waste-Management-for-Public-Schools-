import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts so unit tests don't load the Start plugin.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    testTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*.ts'],
      exclude: ['src/domain/**/*.test.ts'],
      // The 100% gate on src/domain is switched on in MVP-07 (ARCHITECTURE §6.4).
    },
  },
})
