import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'

// An unmodified release, a returning village and a real local-storage
// round trip. Carry Egg as leader to exercise the letter stand, too.
const base=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const version=JSON.parse(readFileSync('dist/build.json')).version
const key='milky-odyssey:journey'
const first={
  schema:6,run:1,started:true,region:0,at:{x:-.43,z:18.25,yaw:0},
  party:['frog','egg','dog'],bonds:{frog:31,egg:14,dog:7},lead:'egg',partner:'dog',
  visits:[0],coins:151,flags:['met','well','bellStart','mill','echo','rescued0','boss0','chapter0','faucet'],
  found:['boss0','dew0/0'],settings:{quality:1,reduced:true,sound:false},
}
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,locale:'zh-TW'})
  const page=await ctx.newPage()
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  page.on('response',res=>{if(res.status()>=400)errors.push(res.url())})
  page.setDefaultTimeout(100000)
  await page.addInitScript(({key,first})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(first))
  },{key,first})
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const tap=selector=>page.locator(selector).tap()
  const shot=async name=>{
    if(process.env.SHOTS)await page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),animations:'disabled'})
  }
  const enter=async()=>{
    await page.waitForSelector('#load',{state:'detached'})
    assert.ok((await page.locator('.version').innerText()).includes(version))
    assert.equal(await page.evaluate(()=>!!window.game?.simulate),false)
    await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
    await tap('.begin')
    await page.waitForSelector('#interact button')
    return page.locator('#interact button').innerText()
  }
  const visit=async repeat=>{
    await tap('#interact button')
    for(const s of ['水龍頭','只有六個','第七個','被子']){
      await page.waitForFunction(s=>document.querySelector('.line')?.textContent.includes(s),s)
      await page.evaluate(()=>new Promise(done=>{
        const start=performance.now()
        function next(t){if(t-start>=220)done(true);else requestAnimationFrame(next)}
        requestAnimationFrame(next)
      }))
      if(!repeat&&s==='被子')await shot('wish')
      await tap('.transcript')
    }
    await page.waitForSelector('#hud:visible')
    const s=await save()
    assert.ok(s.found.includes('wish/egg'))
    assert.equal(s.bonds.egg,17)
    assert.equal(s.coins,first.coins)
    assert.equal(s.lead,'egg')
    assert.equal(s.partner,'dog')
  }
  await page.goto(base,{waitUntil:'domcontentloaded'})
  assert.match(await enter(),/為奶蛋點燈/)
  await shot('stand')
  await ctx.setOffline(true)
  await visit(false)
  await page.reload()
  assert.match(await enter(),/和奶蛋說話/)
  await visit(true)
  await tap('#hud [data-do=menu]')
  await tap('#content [data-do=journal]')
  const text=await page.locator('#questNotes').innerText()
  assert.ok(text.includes('1/16')&&text.includes('誰先起床')&&!text.includes('山風道場')&&!text.includes('西格瑪奶蛙'))
  const wish=page.locator('#questNotes p').filter({hasText:'誰先起床'})
  await wish.scrollIntoViewIfNeeded()
  const span=await wish.boundingBox()
  assert.ok(span&&span.y>0&&span.y+span.height<=390)
  await shot('ledger')
  assert.deepEqual(errors,[])
  console.log('Two touch visits, offline reload, one bond reward and the chapter-one ledger passed',version,base)
}finally{await browser.close()}
