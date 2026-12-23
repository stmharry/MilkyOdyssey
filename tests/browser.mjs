import { chromium } from 'playwright'
import { alternate,changeHands,checkHands,capture } from './hand-settings.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const url = process.argv[2] || 'http://localhost:4182/MilkyOdyssey/'
const version=process.env.EXPECTED||JSON.parse(readFileSync('package.json')).version
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_BIN||undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-first-run']})
const errors=[]
const key='milky-odyssey:journey'
const started=performance.now()
const log=(...args)=>console.log(Math.round(performance.now()-started)+'ms',...args)
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:812,height:375},deviceScaleFactor:1,locale:'zh-TW'})
  const page=await ctx.newPage()
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>{console.error('JS',e);errors.push(String(e))})
  page.on('console',m=>{if(m.type()==='error'){console.error('Console',m.text().slice(0,350));errors.push(m.text())}})
  page.on('response',res=>{if(res.status()>=400){console.error('HTTP',res.status(),res.url());errors.push(res.url())}})
  const cdp=await ctx.newCDPSession(page)
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const pos=(x,y,id)=>({x,y,id,radiusX:5,radiusY:5})
  const wait=ms=>page.waitForTimeout(ms)
  const ready=async()=>{
    await page.waitForSelector('#load',{state:'detached'})
    await page.waitForSelector('.begin')
    assert.ok((await page.locator('.version').textContent()).includes(version))
    const out=await page.evaluate(()=>{
      const c=document.getElementById('game')
      const r=c.getBoundingClientRect()
      return {w:r.width,h:r.height,canvas:[c.width,c.height],sw:!!navigator.serviceWorker?.controller,
        touch:navigator.maxTouchPoints,scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],
        example:document.fonts.check('700 22px Song','奶蛙傳說')}
    })
    log('loaded',out)
    assert.equal(out.w,812);assert.equal(out.h,375)
    assert.deepEqual(out.scroll,[812,375]);assert.ok(out.touch>0)
  }
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await ready()
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.evaluate(async()=>{await navigator.serviceWorker.ready})
  const cache=await page.evaluate(async()=>[...(await caches.keys())].filter(k=>k.includes('milky-odyssey')))
  assert.ok(cache.some(k=>k.includes(version)))
  log('cache',cache)
  if(alternate)await changeHands(page)
  await page.locator('.begin').tap()
  await page.waitForSelector('#hud')
  const before=await save()
  if(alternate){
    await checkHands(page)
    await page.waitForFunction(()=>document.querySelector('#guide')?.textContent.includes('右側移動'))
    await capture(page,'hill')
  }
  const stick=pos(alternate?659:153,261,1),look=pos(alternate?295:517,128,2)
  const jumpRect=await page.locator('[data-action=jump]').boundingBox()
  const jump=pos(jumpRect.x+jumpRect.width/2,jumpRect.y+jumpRect.height/2,3)
  await touch('touchStart',[stick])
  await touch('touchMove',[{...stick,y:194}])
  await touch('touchStart',[{...stick,y:194},look])
  await touch('touchMove',[{...stick,y:194},{...look,x:look.x+55,y:116}])
  await touch('touchStart',[{...stick,y:194},{...look,x:look.x+55,y:116},jump])
  await page.waitForFunction(()=>!!document.querySelector('#stick.moving')&&document.querySelector('[data-action=jump]').classList.contains('pressed'))
  await page.evaluate(()=>new Promise(resolve=>{let n=0;function tick(){if(++n===5)resolve(true);else requestAnimationFrame(tick)};tick()}))
  await touch('touchEnd',[])
  await wait(80)
  await page.locator('#hud [data-do=menu]').tap()
  await page.waitForSelector('#overlay')
  const after=await save()
  log('touch',before.at,after.at)
  assert.ok(after.at.z<before.at.z-.15)
  assert.ok(Math.abs(after.at.yaw-before.at.yaw)>.015)
  assert.equal(await page.locator('#stick.moving').count(),0)
  await page.locator('#content [data-do=settings]').tap()
  const recent=await page.locator('.readout').innerText()
  assert.match(recent,/fps/)
  log('Software WebGL submission intervals',recent)
  await page.locator('#head [data-do=menu]').tap()
  await page.locator('#content [data-do=map]').tap()
  await page.waitForSelector('.cartography')
  // Reload while paused so the saved pose is unambiguously the last checkpoint.
  await ctx.setOffline(true)
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  assert.ok((await page.locator('.begin').textContent()).includes('繼續'))
  assert.deepEqual((await save()).at,after.at)
  await page.locator('.begin').tap()
  await page.waitForSelector('#hud')
  if(alternate)await checkHands(page)
  await page.keyboard.down('KeyW')
  await page.keyboard.press('Space')
  await page.keyboard.press('KeyJ')
  await page.keyboard.press('Shift')
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
  await page.keyboard.up('KeyW')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#overlay')
  assert.ok((await save()).at.z<after.at.z)
  log('offline reload and keyboard', (await save()).at)
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
