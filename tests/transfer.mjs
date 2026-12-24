import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

// Inspect the first load in a new context. A file manifest alone cannot
// detect duplicate network traffic caused by warming the offline cache.
const base=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const expected=JSON.parse(readFileSync('dist/build.json'))
// Run in both execution contexts. Keep the query to distinguish the
// integrity-checked release document from the initial navigation.
const timings=base=>performance.getEntriesByType('navigation')
  .concat(performance.getEntriesByType('resource')).filter(r=>r.name.startsWith(base))
  .map(r=>({url:r.name.slice(base.length),path:new URL(r.name).pathname.split('/').at(-1),
    encoded:r.encodedBodySize,transfer:r.transferSize}))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:812,height:375}})
  const page=await ctx.newPage()
  page.setDefaultTimeout(70000)
  const responses=[],regions=[]
  const watch=req=>{
    if(req.url().startsWith(base)&&/^assets\/region-\d+-/.test(req.url().slice(base.length)))regions.push(req.url())
  }
  const record=res=>{
    if(!res.url().startsWith(base))return
    const request=res.request()
    const entry={url:res.url().slice(base.length),worker:!!request.serviceWorker(),fromWorker:res.fromServiceWorker(),status:res.status()}
    if(entry.url===expected.worker)entry.contentLength=res.headers()['content-length']??null
    responses.push(request.sizes().then(s=>({...entry,bytes:s.responseBodySize})).catch(()=>({...entry,bytes:null})))
  }
  ctx.on('request',watch)
  ctx.on('response',record)
  await page.goto(base,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
  await page.waitForSelector('#load',{state:'detached'})
  assert.ok((await page.locator('.version').innerText()).includes(expected.version))
  // Freeze the fresh title-screen sample before any further inspection.
  const script=await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL)
  assert.equal(script,new URL(expected.worker,base).href)
  const worker=ctx.serviceWorkers().find(w=>w.url()===script)
  assert.ok(worker&&script.startsWith(base),'Missing controlling service worker')
  const [docStats,workerStats]=await Promise.all([page.evaluate(timings,base),worker.evaluate(timings,base)])
  ctx.off('response',record)
  ctx.off('request',watch)
  const rows=await Promise.all(responses)
  const key='milky-odyssey@'+expected.id
  const files=await page.evaluate(async key=>(await (await caches.open(key)).keys()).map(k=>k.url),key)
  assert.ok(expected.assets.every(file=>files.includes(new URL(file,base).href)))
  for(const surface of expected.assets.filter(f=>f.endsWith('.jpg'))){
    assert.equal(rows.filter(r=>!r.worker&&r.url===surface).length,1,'duplicate browser surface request '+surface)
    assert.equal(docStats.filter(r=>r.url===surface).length,1,'missing or repeated image timing '+surface)
  }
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
  // Chromium can report negative Playwright body sizes on a cache hit,
  // and even for sw.js. Retain those raw rows only for diagnostics.
  const gaps=[]
  const registration=script.slice(base.length)
  const scripts=rows.filter(r=>r.url===registration)
  // The worker cannot time its own download. Only use a declared encoded
  // length for a single successful fresh registration, never local file size.
  const length=Number(scripts[0]?.contentLength)
  const registrationBytes=scripts.length===1&&scripts[0].status===200&&Number.isSafeInteger(length)&&length>0?length:null
  if(registrationBytes===null)gaps.push('No reliable Content-Length for '+registration)
  const measure=(stats,isWorker)=>{
    const label=isWorker?'worker':'page'
    const pending=rows.filter(r=>r.worker===isWorker&&r.url!==registration).map(r=>r.url)
    let bytes=0,hits=0
    for(const {url,encoded,transfer} of stats){
      if(url===registration)continue
      const index=pending.indexOf(url)
      if(index<0)gaps.push(label+' timing without response '+url)
      else pending.splice(index,1)
      if(!(encoded>0&&transfer>=0))gaps.push(label+' incomplete timing '+url)
      else if(transfer===0)hits++
      else bytes+=encoded
    }
    for(const url of pending)gaps.push(label+' missing timing '+url)
    return {bytes,hits}
  }
  const doc=measure(docStats,false),install=measure(workerStats,true)
  for(const file of expected.assets){
    if(!workerStats.some(r=>r.url.split('?')[0]===file))gaps.push('Missing installer asset '+file)
  }
  const knownBodyBytes=doc.bytes+install.bytes+(registrationBytes??0)
  const report={id:expected.id,base,observedResponses:rows.length,
    workerResponses:rows.filter(r=>r.worker).length,workerBytes:install.bytes,workerCacheHits:install.hits,
    pageBytes:doc.bytes,pageCacheHits:doc.hits,registrationBytes,knownBodyBytes,
    observedBodyBytes:gaps.length?null:knownBodyBytes,unknown:gaps.length,gaps,
    cachedFiles:files.length,pageTransfer:docStats.reduce((n,r)=>n+r.transfer,0)}
  console.log('First launch with offline install, fresh Chromium context',report)
  const dir=resolve(process.env.SHOTS||'test-results/transfer')
  mkdirSync(dir,{recursive:true})
  writeFileSync(resolve(dir,'transfer.json'),JSON.stringify({report,rows,docStats,workerStats,regions},null,2))
  assert.ok(rows.every(r=>r.status<400))
  assert.deepEqual(regions,[],'Optional regions requested during first install')
  assert.ok(!files.some(url=>expected.streamed.includes(url.slice(base.length))),'Optional regions in initial cache')
}finally{await browser.close()}
