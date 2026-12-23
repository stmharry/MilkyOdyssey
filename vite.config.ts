import { localizePage } from './scripts/languages.ts'
import { streamRapier } from './scripts/stream-rapier.ts'
import { defineConfig } from 'vite'
import manifest from './package.json' with { type: 'json' }

// Download a region’s shared map and dialogue catalog with its story and
// scenery. Keep common language helpers in the initial request.
const regional=['forest|artforest','desert','city','snow','blight','sigma|second']
const groups=[
  ...regional.map((names,i)=>({name:'region-'+(i+1)+'-text',priority:4,includeDependenciesRecursively:false,test:new RegExp('/src/i18n/('+names+')\\.ts$')})),
  {name:'language',priority:3,test:/\/src\/(?:i18n\/|game\/roster\.ts)/},
  {name:'cast',priority:2,includeDependenciesRecursively:false,test:/\/src\/art\/(?:companions\/|detail\.ts|contact\.ts|gear\/impact\.ts)/},
]

export default defineConfig({
  base: '/MilkyOdyssey/',
  plugins:[streamRapier(),localizePage()],
  define: { __VERSION__: JSON.stringify(manifest.version) },
  build: {
    target: ['es2022', 'safari16.4'],
    chunkSizeWarningLimit: 768,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            ...groups,
            { name: 'physics', test: /node_modules\/@dimforge/ },
            { name: 'three', test: /node_modules\/three/ },
          ],
        },
      },
    },
  },
})
