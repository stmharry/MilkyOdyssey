import { streamRapier } from './scripts/stream-rapier.ts'
import { defineConfig } from 'vite'
import manifest from './package.json' with { type: 'json' }

export default defineConfig({
  base: '/MilkyOdyssey/',
  plugins:[streamRapier()],
  define: { __VERSION__: JSON.stringify(manifest.version) },
  build: {
    target: ['es2022', 'safari16.4'],
    chunkSizeWarningLimit: 768,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'physics', test: /node_modules\/@dimforge/ },
            { name: 'three', test: /node_modules\/three/ },
          ],
        },
      },
    },
  },
})
