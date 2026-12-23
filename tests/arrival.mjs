import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'

// Hold the entry module so the network-independent loading art can be inspected.
const dir=resolve(process.env.SHOTS||'test-results/arrival')
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  for(const [width,height] of [[844,390],[390,844],[1280,720]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true})
    await page.route('**/src/main.ts*',route=>route.fulfill({contentType:'application/javascript',body:''}))
    await page.goto(process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/')
    await page.waitForSelector('#load')
    assert.ok(await page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('14px River','正在渡過白河')}))
    const bounds=await page.locator('#progress').boundingBox()
    assert.ok(bounds.y<height&&bounds.x>=0)
    await page.screenshot({path:resolve(dir,'boot-'+width+'.png'),animations:'disabled'})
    await page.close()
  }
  const interrupted=await browser.newPage({viewport:{width:640,height:320},hasTouch:true,isMobile:true})
  await interrupted.route('**/src/main.ts*',route=>route.abort('failed'))
  await interrupted.goto(process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/')
  await interrupted.waitForSelector('#retry:visible')
  assert.equal(await interrupted.locator('#loadText').innerText(),'連線中斷')
  const bounds=await interrupted.locator('#retry').boundingBox()
  assert.ok(bounds.y+bounds.height<=320)
}finally{await browser.close()}
