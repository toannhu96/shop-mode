import { defineConfig } from 'vitest/config'

export default defineConfig({
  // `npm run dev` compiles into dist; only the sources hold tests worth running.
  test: { include: ['src/**/*.test.ts'] },
})
