import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { observeFrames, collectFrames, pipelineCapture } from './frame-observer.mjs'

// An external observer for the production build. No DevTools throttling,
// renderer patches, simulated clock or frame stepping. The page's own meter
// counts submitted frames. Separate browser callbacks can outnumber them.
const base=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const version=process.env.EXPECTED||JSON.parse(readFileSync('package.json','utf8')).version
const dir=resolve(process.env.SHOTS||'test-results/cadence')
const backend=process.env.ODYSSEY_GPU||'native'
const args=['--enable-gpu','--disable-dev-shm-usage']
if(backend==='vulkan')args.push('--use-gl=angle','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--ignore-gpu-blocklist','--disable-software-rasterizer')
else if(backend==='simulation')args.push('--use-angle=swiftshader','--enable-unsafe-swiftshader')
else assert.equal(backend,'native')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args})
const key='milky-odyssey:journey'
const family='frog egg dog rooster little trickster mouse powder bean fish veil bottle cat rabbit soy tea sigma'.split(' ')
const active={started:true,flags:['met','well','bellStart'],party:family.slice(0,2)}
const home={started:true,party:family,visits:[0,1,2,3,4,5,6],
  flags:['met','well','bellStart','mill','echo','rescued0','post','r6/meal','festival','wish1','nightfall','allLights',
    ...Array.from({length:7},(_,i)=>['chapter'+i,'boss'+i]).flat()],
  found:['boss0','dew0/1',...family.slice(1).map(r=>'wish/'+r)],
  inventory:['reed','wick','scarf'],gear:['reed','wick','scarf'],houses:[3,3,3]}
const cases=[
  ['path',-1,1.25,26,0,{},'walk'],
  ['low',0,0,6.3,0,active,'pan'],
  ['high',2,0,6.3,0,active,'pan'],
  ['brawl',-1,-14.3,-19.9,.23,active,'attack'],
  ['lamps',-1,.02,3.08,-1.12,home,'pan'],
  ['desktop',-1,1.25,26,0,{},'walk'],
]
// One language per case keeps an identical number of fresh contexts and
// input sequences when profiling all three localized menus.
const formats={
  'zh-TW':/最近 (\d+) 幀\s*·\s*(.+?) (\d+) × (\d+)\s+畫面更新 ([.\d]+) fps\s*·\s*95% 幀間隔 ≤ (\d+) ms/,
  en:/Last (\d+) frames?\s*·\s*(.+?) (\d+) × (\d+)\s+([.\d]+) fps\s*·\s*95% of frames ≤ (\d+) ms/,
  'zh-CN':/最近 (\d+) 帧\s*·\s*(.+?) (\d+) × (\d+)\s+帧率 ([.\d]+) fps\s*·\s*95% 的帧间隔 ≤ (\d+) ms/,
}
const languages=(process.env.GAME_LOCALE||'zh-TW').split(',')
assert.ok(languages.every(l=>Object.hasOwn(formats,l)),languages.join(', '))
const rows=[]
const suite=process.env.SCENES?.split(',')
mkdirSync(dir,{recursive:true})
try{
  const system=await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo')
  const context={version,engine:browser.version(),backend,args,devices:system.gpu.devices.map(d=>[d.vendorString,d.deviceString,d.driverVersion]),features:system.gpu.featureStatus}
  writeFileSync(resolve(dir,'platform.json'),JSON.stringify(context,null,2))
  console.log(version,context.engine,backend,context.devices,context.features.webgl2??context.features.webgl)
  for(const [name,quality,x,z,yaw,fields,action] of cases){
    if(suite&&!suite.includes(name))continue
    const touch=name!=='desktop'
    const viewport=touch?{width:844,height:390}:{width:1536,height:864}
    const deviceScaleFactor=touch&&backend!=='simulation'?3:1
    const locale=languages[rows.length%languages.length]
    const ctx=await browser.newContext({viewport,deviceScaleFactor,isMobile:touch,hasTouch:touch,locale})
    try{
      const page=await ctx.newPage(),errors=[]
      page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,290))})
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(40000)
      const save={schema:6,region:0,lead:'frog',partner:'egg',at:{x,z,yaw},...fields,settings:{sound:false,quality}}
      await page.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save))},{key,save})
      if(process.env.FRAME_TRACE==='1')await page.addInitScript(observeFrames)
      const start=performance.now()
      await page.goto(base,{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>!document.querySelector('#load')||!document.querySelector('#retry')?.hidden)
      assert.equal(await page.locator('#load').count(),0,'WebGL boot failed '+JSON.stringify(errors))
      assert.ok((await page.locator('.version').textContent()).includes(version))
      const gl=await page.evaluate(()=>{
        const context=document.getElementById('game').getContext('webgl2')
        const info=context.getExtension('WEBGL_debug_renderer_info')
        return {name:info?context.getParameter(info.UNMASKED_RENDERER_WEBGL):context.getParameter(context.RENDERER),
          samples:context.getParameter(context.SAMPLES),antialias:context.getContextAttributes().antialias,dev:!!window.game?.simulate}
      })
      console.log(name,gl.name)
      assert.equal(gl.dev,false)
      if(backend!=='simulation')assert.doesNotMatch(gl.name,/SwiftShader|llvmpipe|software|softpipe|lavapipe/i)
      if(backend==='vulkan'){
        assert.match(gl.name,/Vulkan/i)
        assert.match(gl.name,/NVIDIA/i)
      }
      assert.equal(await page.locator('html').getAttribute('lang'),locale)
      const loadMs=Math.round(performance.now()-start)
      await page.locator('.begin')[touch?'tap':'click']()
      await page.waitForSelector('#hud')
      await page.waitForTimeout(1400)
      const stopCapture=process.env.PIPELINE_TRACE==='1'?await pipelineCapture(browser):null
      await page.evaluate(capture=>{
        if(capture)performance.mark('odyssey-begin')
        const out=window.intervals={t:[],active:true}
        const next=t=>{if(out.active){out.t.push(t);requestAnimationFrame(next)}}
        requestAnimationFrame(next)
      },!!stopCapture)
      // The same sequence of real input events is sent in all runs.
      if(action==='walk'){
        await page.keyboard.down('KeyW')
        await page.waitForTimeout(940)
        await page.keyboard.press('Space')
        await page.waitForTimeout(1140)
        await page.keyboard.press('Shift')
        await page.waitForTimeout(1280)
        await page.keyboard.up('KeyW')
        await page.waitForTimeout(1520)
      }else if(action==='attack'){
        for(let i=0;i<15;i++){
          await page.keyboard.press(i===4||i===12?'Shift':i===7?'Space':'KeyJ')
          await page.waitForTimeout(300)
        }
      }else{
        const cdp=await ctx.newCDPSession(page)
        const drag=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        await drag('touchStart',[{x:501,y:137,id:1}])
        const steps=backend==='simulation'?14:90
        for(let step=1;step<=steps;step++){
          const a=step*Math.PI*2/steps
          await drag('touchMove',[{x:501+Math.sin(a)*138,y:137+18*(1-Math.cos(a)),id:1}])
          await page.waitForTimeout(31)
        }
        await drag('touchEnd',[])
      }
      const raf=await page.evaluate(()=>{
        const data=window.intervals
        data.active=false
        const d=data.t.slice(1).map((t,i)=>t-data.t[i])
        const sum=d.reduce((a,b)=>a+b,0)
        const times=d.toSorted((a,b)=>a-b)
        return {frames:d.length,ms:Math.round(sum),fps:Math.round(d.length*10000/sum)/10,p95:times[Math.ceil(.95*d.length)-1],
          worst:times.at(-1),over34:times.filter(t=>t>34).length}
      })
      // Open the menu immediately to freeze the game's last 120 presents.
      await page.locator('#hud [data-do=menu]')[touch?'tap':'click']()
      await page.waitForSelector('#overlay')
      if(stopCapture)writeFileSync(resolve(dir,name+'-pipeline.json'),JSON.stringify(await stopCapture()))
      if(process.env.FRAME_TRACE==='1'){
        const trace=await page.evaluate(collectFrames)
        writeFileSync(resolve(dir,name+'-trace.json'),JSON.stringify(trace))
      }
      const last=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
      if(action==='walk')assert.ok(last.at.z<z-6,JSON.stringify(last.at))
      if(name==='lamps')assert.ok(last.flags.includes('nightfall'))
      await page.locator('#content [data-do=settings]').click()
      const text=await page.locator('.readout').innerText()
      const parsed=text.match(formats[locale])
      assert.ok(parsed,text)
      const [,count,level,w,h,fps,p95]=parsed
      const sample={count:+count,level,w:+w,h:+h,fps:+fps,p95:+p95}
      assert.ok(sample.count>=8&&raf.frames>1&&raf.ms>0,JSON.stringify({sample,raf}))
      assert.deepEqual(errors,[])
      rows.push({name,locale,viewport,deviceScaleFactor,quality,gl,loadMs,raf,sample,at:last.at})
      console.log(name,JSON.stringify(sample),JSON.stringify(raf))
      writeFileSync(resolve(dir,'cadence.json'),JSON.stringify(rows,null,2))
      await page.screenshot({path:resolve(dir,name+'-reading.png')})
      await page.locator('#head [data-do=menu]').click()
      await page.locator('#head [data-do=close]').click()
      await page.waitForSelector('#hud')
      await page.screenshot({path:resolve(dir,name+'.png')})
    }finally{await ctx.close()}
  }
  assert.equal(rows.length,suite?.length??cases.length)
}finally{await browser.close()}
