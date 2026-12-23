import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { alternate,changeHands,checkHands } from './hand-settings.mjs'
import { mkdirSync,readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Resume a real pre-companion journey after the bell fight. Everything
// after that save is supplied uses the released touchscreen interface.
const base=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const dir=resolve(process.env.SHOTS||'test-results/homecoming')
const version=process.env.EXPECTED||JSON.parse(readFileSync('package.json')).version
const key='milky-odyssey:journey'
mkdirSync(dir,{recursive:true})
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const save={schema:2,started:true,at:{x:-17,z:-26.74,yaw:0},coins:207,
  found:['boss0','monster0/0','monster0/1','monster0/2'],
  flags:['met','well','bellStart','mill','echo','boss0'],settings:{sound:false,quality:0,reduced:true}}
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:844,height:390},locale:'zh-TW'})
  const page=await ctx.newPage()
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
  page.setDefaultTimeout(85000)
  await page.addInitScript(({key,save})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save))
  },{key,save})
  const tap=sel=>page.locator(sel).tap()
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const photo=name=>page.screenshot({path:resolve(dir,name+'.png'),animations:'disabled'})
  const play=async(setup=false)=>{
    await page.waitForSelector('#load',{state:'detached'})
    assert.ok((await page.locator('.version').innerText()).includes(version))
    if(alternate&&setup)await changeHands(page)
    await tap('.begin')
    await page.waitForSelector('#hud:visible')
    if(alternate)await checkHands(page)
    assert.equal(await page.evaluate(()=>typeof window.game?.simulate),'undefined')
  }
  await page.goto(base,{waitUntil:'domcontentloaded'})
  await play(true)
  const old=await read()
  assert.ok(old.schema>=3)
  assert.deepEqual(old.party,['frog','egg'])
  await page.waitForSelector('#interact button')
  assert.match(await page.locator('#interact').innerText(),/奶狗/)
  console.log('Legacy journey reached the courtyard',version,old.coins,old.party)
  await tap('#interact button')
  await page.waitForSelector('.transcript')
  await photo('bell')
  await tap('.skip')
  await page.waitForSelector('.replies button:first-child')
  assert.equal(await page.locator('.skip').count(),0)
  await page.keyboard.press('Escape')
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  assert.equal(await page.locator('.replies button').count(),2)
  if(alternate){
    const size=await page.locator('.transcript').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))
    assert.ok(size>=20)
  }
  await photo('choice')
  const leash=!!process.env.LEASH
  await tap(leash?'.replies button:last-child':'.replies button:first-child')
  await page.waitForSelector('.replies',{state:'hidden'})
  await page.waitForFunction(text=>document.querySelector('.line')?.textContent.includes(text),leash?'手腕':'掌心')
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await photo(leash?'leash':'hand')
  await tap('.transcript')
  await page.waitForFunction(()=>document.querySelector('.line')?.textContent.includes('七年後'))
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await photo('reverse')
  await tap('.skip')
  await page.waitForSelector('#hud:visible')
  const fresh=await read()
  assert.equal(fresh.coins,249)
  assert.ok(fresh.flags.includes('rescued0')&&fresh.flags.includes('kneel')===!leash)
  assert.deepEqual(fresh.party,['frog','egg','dog'])
  await tap('[data-action=partner]')
  await page.waitForSelector('#waypoint.scent')
  await photo('scent')
  await tap('#hud [data-do=menu]')
  await tap('#content [data-do=party]')
  await tap('.portraits [data-do="party:dog"]')
  await tap('.enlist [data-do="pick:lead:dog"]')
  await photo('leader')
  await tap('.portraits [data-do="party:egg"]')
  await tap('.enlist [data-do="pick:partner:egg"]')
  const pair=await read()
  assert.equal(pair.lead,'dog')
  assert.equal(pair.partner,'egg')
  console.log('Rescued and selected pair',pair.lead,pair.partner,pair.bonds)
  if(alternate){
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    await ctx.setOffline(true)
  }
  await page.reload({waitUntil:'domcontentloaded'})
  await play()
  const restored=await read()
  for(const field of ['flags','coins','lead','partner','party','bonds','found'])assert.deepEqual(restored[field],pair[field])
  await photo('reunion')
  assert.deepEqual(errors,[])
  console.log('Touch rescue and leader swap survived reload',version,base)
}finally{await browser.close()}
