import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'

// Drive fixed-step game logic independently of SwiftShader's wall-clock speed.
// This harness is for development builds. browser.mjs exercises unmodified live builds.
export async function withGame(check,options={}){
  const browser=process.env.WEBKIT_BIN?
    await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
    await chromium.launch({
    executablePath:process.env.CHROMIUM_BIN||undefined,
    headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],
  })
  // Keep review captures attributable, especially when both engines share
  // a development server and identical phone viewports.
  if(process.env.SHOTS)console.log('Renderer',browser.browserType().name(),browser.version())
  const errors=[]
  try{
    const ctx=await browser.newContext({locale:options.locale??process.env.GAME_LOCALE??'zh-TW',deviceScaleFactor:options.scale??1,viewport:options.viewport??{width:884,height:415},hasTouch:options.touch??true,isMobile:options.touch??true})
    if(options.standalone)await ctx.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}))
    const page=await ctx.newPage()
    page.setDefaultTimeout(65000)
    page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,900))}})
    if(options.save)await page.addInitScript(save=>localStorage.getItem('milky-odyssey:journey')||localStorage.setItem('milky-odyssey:journey',JSON.stringify(save)),options.save)
    if(process.env.LOGIC_ONLY==='1'){
      assert.equal(process.env.SHOTS,undefined,'Screenshots require the real renderer')
      // Keep WebGL initialization, resource setup, rigs, UI, Rapier and
      // simulation intact. Opt-in only for tests without visual assertions.
      for(const [file,patch] of [
        ['engine/display','Display.prototype.draw=function(){this.dirty=false};Display.prototype.prepare=()=>{}; window.__simulationOnly=true'],
        ['world/reflection','BankReflection.prototype.render=()=>{}'],
        ['art/studio','Studio.prototype.draw=()=>{}'],
        ['art/sites','Sites.prototype.draw=()=>{}'],
      ]){
        await page.route('**/src/'+file+'.ts*',async route=>{
          const response=await route.fetch()
          await route.fulfill({response,body:await response.text()+'\n;'+patch+'\n'})
        })
      }
    }
    await page.goto(process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/',{waitUntil:'domcontentloaded'})
    await attachClock(page)
    const shot=async(name,dt=.17)=>{
      if(!process.env.SHOTS)return
      await page.evaluate(dt=>window.renderFrame(dt),dt)
      await page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),animations:'disabled'})
    }
    await check(page,shot,ctx)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}

// Reloaded pages have a new global. Reconnect after the modules finish.
export async function attachClock(page){
  await page.waitForFunction(()=>window.game?.display)
  if(process.env.LOGIC_ONLY==='1')assert.equal(await page.evaluate(()=>window.__simulationOnly),true)
  await page.evaluate(capture=>{
    const g=window.game
    g.display.sample=()=>false
    window.renderFrame=dt=>g.draw(dt)
    window.frameLogic=(frames,cb)=>{
      for(let i=0;i<frames;i++){
        cb?.(i)
        if(g.ui.mode==='playing')g.simulate(1/60)
        else if(g.ui.mode==='scene')g.director.tick(1/60)
        if(capture)g.effects.update(g.fight.stopped>0?0:(g.fight.slowTime>0?.56:1)/60,g.display.camera)
        g.elapsed+=1/60
        g.input.end()
      }
    }
  },!!process.env.SHOTS)
  await page.waitForSelector('#load',{state:'detached'})
}
