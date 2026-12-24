import {readdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {Resvg} from '@resvg/resvg-js'

const {version}=JSON.parse(readFileSync('package.json'))
for(const size of [180,192,512]){
  const icon=new Resvg(readFileSync('public/icon.svg'),{fitTo:{mode:'width',value:size}})
  writeFileSync('dist/'+(size===180?'apple-touch-icon':'icon-'+size)+'.png',icon.render().asPng())
}
const template=readFileSync('dist/sw-template.js','utf8')
unlinkSync('dist/sw-template.js')
const all=readdirSync('dist',{recursive:true,withFileTypes:true})
  .filter(f=>f.isFile()).map(f=>(f.parentPath+'/'+f.name).replaceAll('\\','/').replace(/^dist\//,'')).sort()
const hash=createHash('sha256').update(template)
const materials=new Set(JSON.parse(readFileSync('scripts/materials.json')).map(it=>it.sha256))
const assets=[], integrity=[], streamed=[], routes={}
let total=0, gzip=0
for(const path of all){
  const file=readFileSync('dist/'+path)
  const vetted=!/\.jpe?g$/i.test(path)||materials.delete(createHash('sha256').update(file).digest('hex'))
  if(path.endsWith('.map')||!vetted||path.includes('..'))throw new Error('Unexpected artifact '+path)
  hash.update(path).update(file)
  const chunk=path.match(/^assets\/region-(\d+)-.+\.js$/)
  if(chunk){
    streamed.push(path)
    const row=routes[chunk[1]]??=[]
    row.push([path,'sha256-'+createHash('sha256').update(file).digest('base64')])
    continue
  }
  assets.push(path)
  integrity.push('sha256-'+createHash('sha256').update(file).digest('base64'))
  total+=file.length
  gzip+=Math.min(file.length,gzipSync(file).length)
}
// Each visit must fetch all the text it needs offline. A shared catalog
// accidentally pulled into the initial entry would silently break that rule.
const html=readFileSync('dist/index.html','utf8')
for(let i=1;i<=6;i++){
  if(!routes[i]?.some(([file])=>file.startsWith('assets/region-'+i+'-text-')))throw new Error('Missing chapter catalog '+i)
}
if(/\b(?:src|href)="[^"]*\/assets\/region-\d+-/.test(html))throw new Error('A later region was preloaded')
for(const language of ['zh-TW','en','zh-CN']){
  const file=language==='zh-TW'?'manifest.webmanifest':'manifest-'+language+'.webmanifest'
  const info=JSON.parse(readFileSync('dist/'+file,'utf8'))
  if(!assets.includes(file)||info.lang!==language||info.id!=='./'||info.start_url!=='./'||info.scope!=='./')throw new Error('Invalid app manifest '+file)
}
const binaries=assets.filter(p=>p.endsWith('.wasm'))
if(binaries.length!==1||!binaries[0].includes('rapier_wasm3d_bg-'))throw new Error('Expected a single Rapier WebAssembly module')
if(!readFileSync('dist/'+binaries[0]).equals(readFileSync('node_modules/@dimforge/rapier3d-compat/dist/rapier_wasm3d_bg.wasm')))throw new Error('Rapier binary differs from the installed package')
if(html.includes(binaries[0]))throw new Error('WebKit can download a preloaded WASM file twice')
const physics=assets.find(p=>/^assets\/physics-[^/]+\.js$/.test(p))
if(!physics||!readFileSync('dist/'+physics,'utf8').includes(binaries[0]))throw new Error('Missing physics URL in the packaged initializer')
if(materials.size)throw new Error('Scene texture missing from build')
const scans=assets.filter(file=>file.endsWith('.jpg'))
const preloads=[...html.matchAll(/<link rel="preload" as="image" crossorigin="anonymous" href="\/MilkyOdyssey\/([^"]+)"/g)]
if(preloads.length!==scans.length||scans.some(file=>!preloads.some(match=>match[1]===file)))
  throw new Error('Surface preloads must match the approved scans and ImageLoader request mode')
if(total>=20_000_000)throw new Error('Initial download exceeds 20 MB')
if(!html.includes('"/MilkyOdyssey/assets/'))throw new Error('Unexpected base path')
const id=version+'-'+hash.digest('hex').slice(0,12)
const worker='sw-'+encodeURIComponent(version)+'.js'
const script=template.replace('__CACHE__','milky-odyssey@'+id)
  .replace('__ROUTES__',JSON.stringify(routes))
  .replace('__ASSETS__',JSON.stringify(assets)).replace('__INTEGRITY__',JSON.stringify(integrity))
writeFileSync('dist/'+worker,script)
// Keep the upgrade endpoint for browsers still registered under the old URL.
writeFileSync('dist/sw.js',script)
writeFileSync('dist/build.json',JSON.stringify({version,id,worker,assets,streamed,total,gzip}))
writeFileSync('dist/.nojekyll','')
console.log('Build',id,'·',assets.length,'initial files ·',total,'raw bytes ·',gzip,'bytes estimated gzip ·',streamed.length,'streamed modules')
