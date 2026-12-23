import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {checkNetwork} from './offline-probe.mjs'

// Simulate a Home Screen icon. Playwright has no native iOS Home Screen.
const wk=!!process.env.WEBKIT_BIN
const browser=wk?await webkit.launch({executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const url=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const capture=process.env.SHOTS
if(capture)mkdirSync(capture,{recursive:true})
const tab=process.env.TAB==='1',short=process.env.SHORT==='1'
assert(!short||!wk&&!tab,'The reduced initial containing block uses Chromium CDP')
const lang=process.env.GAME_LOCALE||'zh-CN'
const width=352,height=765
const insets={top:62,right:0,bottom:34,left:0}
const frames=async page=>page.evaluate(async()=>{
  await document.fonts.ready
  for(let i=0;i<2;i++)await new Promise(requestAnimationFrame)
})
const results=[]
const close=(a,b)=>Math.abs(a-b)<=1
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,locale:lang,reducedMotion:'reduce',
    viewport:{width,height},deviceScaleFactor:Number(process.env.DPR||1)})
  await ctx.addInitScript(({tab,short})=>{
    if(!tab){
      Object.defineProperty(navigator,'standalone',{value:true})
      Object.defineProperty(document,'fullscreenEnabled',{value:false})
      Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined})
    }
    // Give fixed descendants the same containing block as the document.
    // This is a controlled layout test. No production rule is rewritten.
    if(short)document.addEventListener('DOMContentLoaded',()=>{document.body.style.transform='translateZ(0)'})
  },{tab,short})
  const page=await ctx.newPage(),errors=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push([results.at(-1)?.name||'start',String(e)]))
  const cdp=wk?null:await ctx.newCDPSession(page)
  async function safe(pad){
    if(cdp)return cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:pad})
    // Linux WebKit has no notch. Replace just the four env() inputs.
    await page.evaluate(pad=>{
      const adapt=rules=>{
        for(const rule of rules){
          if(rule.cssRules)adapt(rule.cssRules)
          if(rule.style?.cssText.includes('safe-area-inset-')){
            rule.style.cssText=rule.style.cssText.replace(/env\(safe-area-inset-(\w+)\)/g,'var(--test-$1,0px)')
          }
        }
      }
      for(const sheet of document.styleSheets)adapt(sheet.cssRules)
      for(const [key,val] of Object.entries(pad))document.documentElement.style.setProperty('--test-'+key,val+'px')
    },pad)
  }
  const applyShort=async amount=>{
    if(short)await cdp.send('Emulation.setSmallViewportHeightDifferenceOverride',{difference:amount})
  }
  const open=async(reload=false)=>{
    if(cdp)await safe(insets)
    if(reload){
      const home=await page.reload({waitUntil:'domcontentloaded'})
      if(!wk)assert.ok(home.fromServiceWorker(),'Offline navigation must come from the worker')
    }else await page.goto(url,{waitUntil:'domcontentloaded'})
    await applyShort(53)
    await page.waitForSelector('#load',{state:'detached'})
    if(!cdp)await safe(insets)
    await frames(page)
  }
  async function inspect(name,w,h,pad,buttons){
    await frames(page)
    const r=await page.evaluate(({buttons,pad})=>{
      const $=s=>document.querySelector(s),canvas=$('#game')
      const rect=e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height]}
      const elements=[document.documentElement,document.body,$('#app'),canvas,$('#ui')]
      const bad=[]
      for(const e of document.querySelectorAll(buttons)){
        const [x,y,w,h]=rect(e)
        if(!w||!h)continue
        const hit=document.elementFromPoint(x+w/2,y+h/2)
        if(x<pad.left-1||x+w>innerWidth-pad.right+1||y<pad.top-1||y+h>innerHeight-pad.bottom+1||!e.contains(hit)){
          bad.push([e.dataset.do||e.dataset.action||e.className,[x,y,w,h],hit?.className])
        }
      }
      const head=$('#cover .sunEgg'),sound=$('#cover [data-do=sound]')
      const gap=(a,b)=>Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom)
      const eyeGap=head&&head.clientWidth?gap(head.getBoundingClientRect(),sound.getBoundingClientRect()):null
      return {lang:document.documentElement.lang,version:$('.version').innerText,rects:elements.map(rect),
        dev:!!document.querySelector('script[src*="/@vite/client"]'),
        unit:getComputedStyle(document.documentElement).getPropertyValue('--game-height').trim(),
        visible:[visualViewport.width,visualViewport.height],scroll:[scrollX,scrollY],
        buffer:[canvas.width,canvas.height],aspect:window.game?.display?.camera?.aspect,
        bottom:document.elementFromPoint(innerWidth/2,innerHeight-1)?.id,eyeGap,bad}
    },{buttons,pad})
    results.push({name,...r})
    if(capture){
      writeFileSync(join(capture,'viewport.json'),JSON.stringify(results,null,2))
      if(!process.env.METRICS||['launch','turned','village','restricted','offline'].includes(name))await page.screenshot({path:join(capture,name+'.png'),animations:'disabled'})
    }
    console.log(name,r.lang,r.unit,r.rects[2],r.buffer,'camera',r.aspect,'egg gap',r.eyeGap,'misses',r.bad.length)
    const msg=name+' '+JSON.stringify(r)
    assert.equal(r.lang,lang)
    assert.deepEqual(r.scroll,[0,0])
    for(const [x,y,cw,ch] of r.rects.slice(name==='restricted'?2:0))assert.ok(close(x,0)&&close(y,0)&&close(cw,w)&&close(ch,h),msg)
    const [bw,bh]=r.buffer
    assert.ok(Math.abs(bw/bh-w/h)<.007,msg)
    if(r.dev)assert.ok(r.aspect>0,'Expected development camera')
    if(r.aspect)assert.ok(Math.abs(r.aspect-w/h)<.005,msg)
    assert.ok(!r.bad.length&&(r.eyeGap===null||r.eyeGap>0),msg)
  }
  const title='#cover .toolbar button,#cover .begin,#cover .version'
  const play='#hud .toolbar button,#hud #actions button'
  await open()
  await inspect('launch',width,height,insets,title)
  if(short)assert.equal(results[0].unit,'100vh')
  if(!short){
    const landscape={top:0,left:62,right:62,bottom:21}
    const portrait={...insets,top:59}
    const fit=async(w,h,pad)=>{
      await page.setViewportSize({width:w,height:h})
      await safe(pad)
      await frames(page)
    }
    const tap=selector=>page.locator(selector).tap()
    const head='#head button'
    if(tab){
      assert.equal(results[0].unit,'100dvh')
      await fit(width,height-106,{top:0,right:0,bottom:0,left:0})
      await inspect('bars',width,height-106,{top:0,right:0,bottom:0,left:0},title)
      await fit(width,height,insets)
      if(!wk&&await page.evaluate(()=>document.fullscreenEnabled)){
        const expand='#cover [data-do=fullscreen]'
        await tap(expand)
        await page.waitForFunction(()=>document.fullscreenElement===document.documentElement)
        await inspect('full',width,height,insets,title)
        await tap(expand)
        await page.waitForFunction(()=>!document.fullscreenElement)
      }
    }
    await tap('#cover [data-do=settings]')
    await fit(765,352,landscape)
    await inspect('settings',765,352,landscape,head)
    await page.evaluate(()=>{
      const c=document.getElementById('content')
      c.scrollTop=c.scrollHeight
    })
    const menu=await page.evaluate(()=>{
      const c=document.getElementById('content')
      return {scroll:c.scrollTop,overflow:c.scrollWidth>c.clientWidth+1,window:[scrollX,scrollY]}
    })
    assert.ok(menu.scroll>0&&!menu.overflow&&menu.window.every(n=>n===0),JSON.stringify(menu))
    await tap(head)
    await page.locator('#overlay').waitFor({state:'hidden'})
    await inspect('side',765,352,landscape,title)
    await tap('#cover .begin')
    await page.locator('#hud').waitFor({state:'visible'})
    await inspect('village',765,352,landscape,play)
    await fit(390,844,portrait)
    await inspect('turned',390,844,portrait,play)
    // Recreate a window that clips 62px from the large viewport even
    // though vh has already reached full height. Never set the canvas.
    if(!tab){
      await page.evaluate(()=>document.documentElement.style.setProperty('--game-height','874px'))
      await fit(402,812,insets)
      await inspect('restricted',402,812,insets,play)
      await page.evaluate(()=>document.documentElement.style.setProperty('--game-height','100vh'))
      await fit(402,874,insets)
      await inspect('expanded',402,874,insets,play)
    }
    // A PageTransitionEvent preserves the same JS world. Dispatching it
    // exercises the resume handler without pretending to suspend the OS.
    await page.evaluate(()=>{
      window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
      if(window.game?.display)window.game.display.camera.aspect=1
      window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))
    })
    await inspect('resume',tab?390:402,tab?844:874,tab?portrait:insets,play)
    await fit(844,390,landscape)
    await tap('#hud [data-do=menu]')
    await page.locator('#overlay[data-page=menu]').waitFor()
    await inspect('pause',844,390,landscape,head)
    await fit(width,height,insets)
    await tap(head)
    await page.locator('#hud').waitFor({state:'visible'})
    await inspect('returned',width,height,insets,play)
    if(process.env.OFFLINE==='1'){
      await page.evaluate(async()=>{await navigator.serviceWorker.ready})
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
      await checkNetwork(page,true)
      await ctx.setOffline(true)
      await checkNetwork(page,false)
      await open(true)
      await inspect('offline',width,height,insets,title)
      await tap('.begin')
      await page.locator('#hud').waitFor({state:'visible'})
      await inspect('offline-village',width,height,insets,play)
      await checkNetwork(page,false)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
