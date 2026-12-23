import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium, webkit } from 'playwright'

// Hold the mountain scan until construction is complete. The skyline is
// built with no texture yet, so it must consult the sampler at draw time.
const url=process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/'
const dir=process.env.SHOTS
if(dir)mkdirSync(dir,{recursive:true})
const browser=process.env.WEBKIT_BIN?
  await webkit.launch({executablePath:process.env.WEBKIT_BIN,headless:true}):
  await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  for(const broken of [false,true]){
    const name=broken?'fallback':'late'
    const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:568,height:320},locale:'en'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.setDefaultTimeout(70000)
    let release,count=0
    const gate=new Promise(resolve=>{release=resolve})
    await page.route(/\/rock_face_03_diff_1k\.jpg(\?.*)?$/,async route=>{
      count++
      await gate
      if(broken)await route.fulfill({contentType:'image/jpeg',body:'damaged scan'})
      else await route.continue()
    })
    try{
      await page.goto(url,{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>document.getElementById('progress')?.style.width==='78%')
      assert.equal(count,1)
      assert.equal(await page.evaluate(()=>!!window.game?.display),false)
      await page.touchscreen.tap(284,88)
      assert.ok(await page.locator('#daybreak.hide').count())
      if(broken){await page.mouse.move(284,256);await page.mouse.down()}
      release()
      await page.waitForFunction(()=>window.game?.display&&!document.getElementById('load'))
      if(broken)await page.mouse.up()
      const sample=await page.evaluate(()=>{
        const {world,ui,display}=window.game
        const rock=world.air.root.children.find(o=>o.material?.uniforms?.granite)
        const sampler=rock.material.uniforms.granite.value
        return {mode:ui.mode,size:sampler.image.width,data:!!sampler.isDataTexture,
          gl:display.renderer.getContext().getError(),saved:!!localStorage.getItem('milky-odyssey:journey')}
      })
      assert.deepEqual(sample,{mode:'title',size:broken?1:1024,data:broken,gl:0,saved:false})
      if(dir)await page.screenshot({path:resolve(dir,name+'.png')})
      await page.locator('#cover .begin').tap()
      await page.waitForSelector('#hud')
      assert.equal(count,1)
      assert.deepEqual(errors,[])
      console.log(browser.browserType().name(),name,sample)
    }finally{release();await page.close()}
  }
}finally{await browser.close()}
