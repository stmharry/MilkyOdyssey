import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {stripTypeScriptTypes} from 'node:module'
import {chromium} from 'playwright'

// Run with node tests/stale-edge.mjs. Exercise the real entry and worker
// without a production build, renderer or shared preview.
const base='/MilkyOdyssey/',asset='assets/shared.wasm'
const entry=stripTypeScriptTypes(readFileSync('src/main.ts','utf8').replace(/^import .+$/gm,''))
const template=readFileSync('public/sw-template.js','utf8')
const wasm=Buffer.from('shared bytes')
function fixture(version){
  const id=version+'-fixture'
  const html=`<!doctype html><title>${version}</title><script type="module">
    import.meta.env={PROD:true,BASE_URL:'${base}'}
    const __VERSION__='${version}'
    const el=()=>document.createElement('div')
    const initPhysics=async()=> (await fetch('${asset}')).arrayBuffer()
    const loadSurfaces=async()=>{}, warmLeaves=async()=>{}
    class Display {}
    class Landscape {}
    class Adventure {revealTitle(){}}
    const t=key=>key, GraphicsUnavailable=class extends Error {}
    ${version==='1.0.0'?"navigator.serviceWorker.register('sw.js')":entry}
  </script>`
  const integrity=[html,wasm].map(bytes=>'sha256-'+createHash('sha256').update(bytes).digest('base64'))
  const worker=template.replace('__CACHE__','milky-odyssey@'+id)
    .replace('__ASSETS__',JSON.stringify(['index.html',asset]))
    .replace('__INTEGRITY__',JSON.stringify(integrity)).replace('__ROUTES__','{}')
  return {version,id,html,worker}
}
const old=fixture('1.0.0'),next=fixture('1.0.1')
let live=next,transfers=0,broken=false
const server=createServer((req,res)=>{
  const reply=(type,body,cache='no-store')=>{
    res.writeHead(200,{'Content-Type':type,'Cache-Control':cache})
    res.end(body)
  }
  if(req.url===base)return reply('text/html',live.html)
  if(req.url===base+asset){
    transfers++
    return reply('application/wasm',wasm,'public,max-age=600')
  }
  if(req.url===base+'sw.js')return reply('text/javascript',broken?next.worker:old.worker)
  // An early request can cache yesterday's bytes even at today's query URL.
  if(req.url===base+'sw.js?release='+next.version)return reply('text/javascript',old.worker)
  if(req.url===base+'sw-'+next.version+'.js')return reply('text/javascript',next.worker)
  if(req.url===base+'index.html')return reply('text/html',old.html)
  if(req.url===base+'index.html?release='+live.id)return reply('text/html',broken?old.html:live.html)
  res.writeHead(404).end()
})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--disable-gpu']})
try{
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const root='http://127.0.0.1:'+server.address().port+base
  for(const first of [next,old]){
    live=first
    transfers=0
    const ctx=await browser.newContext()
    const page=await ctx.newPage()
    const errors=[]
    page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)})
    page.setDefaultTimeout(8000)
    const active=url=>page.waitForFunction(url=>{
      const sw=navigator.serviceWorker.controller
      return sw?.state==='activated'&&sw.scriptURL===url
    },root+url)
    await page.goto(root)
    if(first===old){
      await active('sw.js')
      live=next
      await page.reload()
    }
    await active('sw-'+next.version+'.js')
    if(first===next)assert.equal(transfers,1,'duplicate fresh asset transfer')
    const cache='milky-odyssey@'+next.id
    const read=()=>page.evaluate(async key=>(await (await caches.open(key)).match('index.html'))?.text(),cache)
    assert.equal(await read(),next.html)
    const repaired=await page.evaluate(async key=>{
      await (await caches.open(key)).delete('index.html')
      const {port1,port2}=new MessageChannel()
      navigator.serviceWorker.controller.postMessage({type:'restore'},[port2])
      return new Promise(resolve=>{
        port1.onmessage=e=>resolve(e.data)
        setTimeout(()=>resolve(false),5000)
      })
    },cache)
    assert.equal(repaired,true)
    assert.equal(await read(),next.html)
    // The two script URLs now return the same worker. A bad HTML response
    // must fail integrity without deleting the already activated build.
    broken=true
    await page.evaluate(async()=>{
      window.candidate=(await navigator.serviceWorker.register('sw.js')).installing
    })
    await page.waitForFunction(()=>window.candidate?.state==='redundant')
    broken=false
    assert.equal(await read(),next.html)
    await ctx.setOffline(true)
    await page.reload()
    assert.equal(await page.title(),next.version)
    assert.deepEqual(errors,[])
    await ctx.close()
    console.log('Stale worker and index bypassed, offline reload passed from',first.version)
  }
}finally{
  await browser.close()
  server.close()
  server.closeAllConnections()
}
