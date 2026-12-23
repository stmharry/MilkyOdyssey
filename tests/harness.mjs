import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'

// Drive fixed-step game logic independently of SwiftShader's wall-clock speed.
// This harness is for development builds. browser.mjs exercises unmodified live builds.
export async function withGame(check,options={}){
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_BIN||undefined,
    headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],
  })
  const errors=[]
  try{
    const ctx=await browser.newContext({deviceScaleFactor:options.scale??1,viewport:options.viewport??{width:884,height:415},hasTouch:options.touch??true,isMobile:options.touch??true})
    const page=await ctx.newPage()
    page.setDefaultTimeout(65000)
    page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,900))}})
    if(options.save)await page.addInitScript(save=>localStorage.getItem('milky-odyssey:journey')||localStorage.setItem('milky-odyssey:journey',JSON.stringify(save)),options.save)
    if(process.env.LOGIC_ONLY==='1'){
      assert.equal(process.env.SHOTS,undefined,'Screenshots require the real renderer')
      // Keep WebGL initialization, resource setup, rigs, UI, Rapier and
      // simulation intact. Opt-in only for tests without visual assertions.
      await page.route('**/src/main.ts*',async route=>{
        const response=await route.fetch()
        const code=await response.text()
        const base=new URL('.',route.request().url()).pathname
        const patch=`import {Display as TestDisplay} from '${base}engine/display.ts'
          import {BankReflection as TestMirror} from '${base}world/reflection.ts'
          TestDisplay.prototype.draw=function(){this.dirty=false}
          TestMirror.prototype.render=()=>{}
          window.__simulationOnly=true
        `
        await route.fulfill({response,body:patch+code})
      })
    }
    await page.goto(process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/',{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.game?.display)
    await page.evaluate(()=>{
      const g=window.game
      g.display.sample=()=>false
      window.renderFrame=dt=>g.draw(dt)
      window.frameLogic=(frames,cb)=>{
        for(let i=0;i<frames;i++){
          cb?.(i)
          if(g.ui.mode==='playing')g.simulate(1/60)
          else if(g.ui.mode==='scene')g.director.tick(1/60)
          g.elapsed+=1/60
          g.input.end()
        }
      }
    })
    await page.waitForSelector('#load',{state:'detached'})
    const shot=async(name,dt=.17)=>{
      if(!process.env.SHOTS)return
      await page.evaluate(dt=>window.renderFrame(dt),dt)
      await page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),animations:'disabled'})
    }
    await check(page,shot,ctx)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
