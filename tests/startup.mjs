import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Run against the matching built preview. SLOW_MBPS=10 adds a fresh, capped download.
const base=new URL(process.argv[2]||'http://localhost:4182/MilkyOdyssey/')
assert.ok(['http:','https:'].includes(base.protocol)&&['localhost','127.0.0.1','[::1]'].includes(base.hostname),'Loopback preview only')
const {id,version,assets}=JSON.parse(readFileSync('dist/build.json'))
const files=assets.filter(f=>/\.(jpg|wasm)$/.test(f))
assert.equal(files.filter(f=>f.endsWith('.jpg')).length,5)
assert.equal(files.length,6,'Expected five surfaces and Rapier')
const slow=Number(process.env.SLOW_MBPS??0)
assert.ok(Number.isFinite(slow)&&slow>=0)
const dir=resolve(process.env.SHOTS||'test-results/startup')
const args=['--disable-dev-shm-usage']
const backend=process.env.ODYSSEY_GPU||'simulation'
if(backend==='simulation')args.push('--use-angle=swiftshader','--enable-unsafe-swiftshader')
else if(backend==='vulkan')args.push('--enable-gpu','--use-gl=angle','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--ignore-gpu-blocklist','--disable-software-rasterizer')
else assert.equal(backend,'native')

// Use the document clock. Waiting on a Playwright selector includes driver and frame delays.
function observe(){
  const sample=window.startupSample={longTasks:[]}
  if(PerformanceObserver.supportedEntryTypes.includes('longtask'))
    new PerformanceObserver(list=>{
      for(const {startTime,duration} of list.getEntries())if(startTime<(sample.loadMs??Infinity))
        sample.longTasks.push([Math.round(startTime),Math.round(duration)])
    }).observe({type:'longtask',buffered:true})
  let loader
  new MutationObserver((_,observer)=>{
    loader??=document.getElementById('load')
    if(!loader)return
    // 81% is the join before the final assembly, warmup and first draw.
    if(document.getElementById('progress')?.style.width==='81%')sample.readyMs??=performance.now()
    if(loader.style.opacity==='0')sample.fadeStartMs??=performance.now()
    if(!document.getElementById('ui')?.inert&&loader.style.pointerEvents==='none')sample.titleMs??=performance.now()
    if(!loader.isConnected){
      sample.loadMs=performance.now()
      sample.titleMs??=sample.loadMs
      observer.disconnect()
    }
  }).observe(document,{subtree:true,childList:true,attributeFilter:['style']})
}

const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args})
const viewport={width:812,height:375},locale=process.env.GAME_LOCALE||'zh-TW'
const launches=[]
try{
  for(const mbps of slow?[0,slow]:[0]){
    const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport,locale})
    const errors=[]
    ctx.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    ctx.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    ctx.on('requestfailed',r=>errors.push(r.failure()?.errorText+' '+r.url()))
    for(const name of mbps?['throttled']:['fresh','installed']){
      const page=await ctx.newPage()
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(90000)
      await page.addInitScript(observe)
      if(mbps){
        const cdp=await ctx.newCDPSession(page)
        await cdp.send('Network.emulateNetworkConditionsByRule',{offline:false,matchedNetworkConditions:[
          {urlPattern:'',latency:0,downloadThroughput:mbps*125000,uploadThroughput:-1},
        ]})
      }
      const response=await page.goto(base.href,{waitUntil:'domcontentloaded'})
      assert.equal(response.fromServiceWorker(),name==='installed',name+' navigation')
      await page.waitForFunction(()=>window.startupSample.loadMs||document.querySelector('#retry')?.hidden===false)
      assert.equal(await page.locator('#load').count(),0,JSON.stringify(errors))
      const sample=await page.evaluate(files=>{
        const prerequisites=files.map(file=>{
          const entries=performance.getEntriesByName(new URL(file,document.baseURI).href,'resource')
          const entry=entries[0]
          if(!entry?.responseEnd)throw Error('Missing resource timing for '+file)
          if(entries.length!==1)throw Error('Repeated request for '+file)
          return {file,startTime:entry.startTime,responseEnd:entry.responseEnd,initiator:entry.initiatorType}
        })
        const last=Math.max(...prerequisites.map(r=>r.responseEnd))
        const {loadMs,titleMs,readyMs,fadeStartMs,longTasks}=window.startupSample
        const gl=document.getElementById('game').getContext('webgl2')
        const info=gl.getExtension('WEBGL_debug_renderer_info')
        const renderer=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
        return {loadMs,titleMs,fadeStartMs,readyMs,afterResponsesMs:titleMs-last,afterReadyMs:titleMs-readyMs,fadeMs:loadMs-fadeStartMs,longTasks,prerequisites,renderer}
      },files)
      if(backend!=='simulation')assert.doesNotMatch(sample.renderer,/SwiftShader|llvmpipe|software|softpipe|lavapipe/i)
      if(backend==='vulkan'){
        assert.match(sample.renderer,/Vulkan/i)
        assert.match(sample.renderer,/NVIDIA/i)
      }
      assert.ok(Number.isFinite(sample.afterReadyMs)&&sample.afterResponsesMs>=0&&sample.fadeMs>=0)
      assert.ok((await page.locator('#cover .version').textContent()).endsWith('v'+version))
      await page.locator('#cover [data-do=settings]').tap()
      await page.locator('#overlay[data-page=settings] select[data-pref=quality]').waitFor()
      await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
      assert.ok(await page.evaluate(id=>caches.has('milky-odyssey@'+id),id))
      assert.deepEqual(errors,[])
      launches.push({name,mbps,...sample})
      console.log(name,sample)
      await page.close()
    }
    await ctx.close()
  }
  mkdirSync(dir,{recursive:true})
  writeFileSync(resolve(dir,'startup.json'),JSON.stringify({id,base:base.href,chromium:browser.version(),backend,viewport,locale,launches},null,2))
}finally{await browser.close()}
