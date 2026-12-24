import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const site=new URL(process.argv[2] || 'https://www.stmharry.io/MilkyOdyssey/')
const manifest=JSON.parse(readFileSync('dist/build.json'))
const stamp=new URLSearchParams({release:manifest.id})
async function get(path,stamped=true){
  const url=new URL(path,site)
  if(stamped)url.search=String(stamp)
  const res=await fetch(url,{signal:AbortSignal.timeout(20000)})
  if(!res.ok)throw new Error(res.status+' '+res.url)
  if(new URL(res.url).pathname!==url.pathname)throw new Error('Unexpected redirect '+res.url)
  return res
}
const live=await (await get('build.json')).json()
assert.deepEqual(live,manifest)
const home=await get('',false)
const html=await home.text()
assert.equal(html,readFileSync('dist/index.html','utf8'))
// Test the exact worker URL used on first load. A unique cache-busting query
// here could hide a stale response that every returning player would get.
assert.equal(live.worker,'sw-'+encodeURIComponent(live.version)+'.js')
const files=[...live.assets,...live.streamed,'sw.js',live.worker]
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
let completed=0
for (let i=0;i<files.length;i+=3)await Promise.all(files.slice(i,i+3).map(async path=>{
  const res=await get(path,path!==live.worker)
  const bytes=Buffer.from(await res.arrayBuffer())
  assert.equal(hash(bytes),hash(readFileSync('dist/'+path)),path)
  if(path.endsWith('.js'))assert.match(res.headers.get('content-type'),/javascript/)
  if(path.endsWith('.wasm'))assert.match(res.headers.get('content-type'),/^application\/wasm(?:$|;)/i)
  completed++
}))
console.log(live.id,home.url,completed,'deployed assets match the build and executable MIME types')
