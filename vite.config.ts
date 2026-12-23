import { localizePage } from './scripts/languages.ts'
import { streamRapier } from './scripts/stream-rapier.ts'
import { defineConfig, type Plugin } from 'vite'
import manifest from './package.json' with { type: 'json' }

// Download a region’s shared map and dialogue catalog with its story and
// scenery. Keep common language helpers in the initial request.
const regional=['forest|artforest','desert','city','snow','blight','sigma|second']
const groups=[
  ...regional.map((names,i)=>({name:'region-'+(i+1)+'-text',priority:4,includeDependenciesRecursively:false,test:new RegExp('/src/i18n/('+names+')\\.ts$')})),
  {name:'language',priority:3,test:/\/src\/(?:i18n\/|game\/roster\.ts)/},
  {name:'cast',priority:2,includeDependenciesRecursively:false,test:/\/src\/art\/(?:companions\/|detail\.ts|contact\.ts|gear\/impact\.ts)/},
]

const base='/MilkyOdyssey/'
// These five surface scans are the only JPGs admitted by scripts/offline.mjs.
// Request them after the JS preloads with the same mode as Three's ImageLoader.
const surfaces:Plugin={
  name:'odyssey-surface-preloads',
  apply:'build',
  transformIndexHtml:{order:'post',handler(_html,{bundle}){
    return Object.keys(bundle??{}).filter(path=>path.endsWith('.jpg')).sort().map(path=>({
      tag:'link',injectTo:'head' as const,
      attrs:{rel:'preload',as:'image',crossorigin:'anonymous',href:base+path},
    }))
  }},
}

export default defineConfig({
  base,
  plugins:[streamRapier(),localizePage(),surfaces],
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
