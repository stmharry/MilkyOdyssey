import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

// Inspect the first load in a new context. A file manifest alone cannot
// detect duplicate network traffic caused by warming the offline cache.
const base=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const expected=JSON.parse(readFileSync('dist/build.json'))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:812,height:375}})
  const page=await ctx.newPage()
  page.setDefaultTimeout(70000)
  const responses=[]
  ctx.on('response',res=>{
    if(!res.url().startsWith(base))return
    const request=res.request()
    const entry={url:res.url().slice(base.length),worker:!!request.serviceWorker(),fromWorker:res.fromServiceWorker(),status:res.status()}
    responses.push(request.sizes().then(s=>({...entry,bytes:s.responseBodySize})).catch(()=>({...entry,bytes:null})))
  })
  await page.goto(base,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
  await page.waitForSelector('#load',{state:'detached'})
  assert.ok((await page.locator('.version').innerText()).includes(expected.version))
  const rows=await Promise.all(responses)
  const key='milky-odyssey@'+expected.id
  const files=await page.evaluate(async key=>(await (await caches.open(key)).keys()).map(k=>k.url),key)
  assert.ok(expected.assets.every(file=>files.includes(new URL(file,base).href)))
  const docStats=await page.evaluate(()=>performance.getEntriesByType('navigation')
    .concat(performance.getEntriesByType('resource')).filter(r=>r.name.startsWith(location.origin))
    .map(r=>({path:new URL(r.name).pathname.split('/').at(-1),encoded:r.encodedBodySize,transfer:r.transferSize})))
  const physics=expected.assets.find(f=>f.endsWith('.wasm'))
  if(physics){
    const wasm=docStats.filter(r=>physics.endsWith('/'+r.path))
    assert.equal(wasm.length,1,'WebAssembly should load once')
    assert.equal(rows.filter(r=>!r.worker&&r.url===physics).length,1,'duplicate browser WebAssembly request')
    const cached=await page.evaluate(async({key,physics})=>{
      const res=await (await caches.open(key)).match(new URL(physics,location.href))
      return [res.headers.get('content-type'),(await res.arrayBuffer()).byteLength]
    },{key,physics})
    assert.match(cached[0],/^application\/wasm(?:$|;)/i)
    assert.equal(cached[1],readFileSync('dist/'+physics).length)
    console.log('Streamed once, stored offline',wasm[0],cached)
  }
  const total=rs=>rs.reduce((n,r)=>n+(r.bytes??0),0)
  const worker=rows.filter(r=>r.worker)
  const unknown=rows.filter(r=>r.bytes===null).length
  const report={id:expected.id,base,observedResponses:rows.length,
    workerResponses:worker.length,observedBodyBytes:total(rows),workerBytes:total(worker),unknown,
    cachedFiles:files.length,pageTransfer:docStats.reduce((n,r)=>n+r.transfer,0)}
  console.log('First launch with offline install, fresh Chromium context',report)
  const dir=resolve(process.env.SHOTS||'test-results/transfer')
  mkdirSync(dir,{recursive:true})
  writeFileSync(resolve(dir,'transfer.json'),JSON.stringify({report,rows,docStats},null,2))
  assert.ok(rows.every(r=>r.status<400))
}finally{await browser.close()}
