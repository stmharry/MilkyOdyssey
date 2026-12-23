import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'

// Production smoke test. Use the actual save produced on foot by concert.mjs
// and the public DOM. The browser resolves window.game to the named canvas.
const manifest=JSON.parse(readFileSync('dist/build.json'))
const root=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const dir=resolve(process.env.SHOTS||'test-results/carillon')
mkdirSync(dir,{recursive:true})
const key='milky-odyssey:journey'
const seed=JSON.parse(readFileSync(resolve(process.env.CHECKPOINTS,'after-concert.json')))
assert.ok(seed.trials&&seed.times.echo6)
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:812,height:375},locale:'zh-TW'})
  const page=await ctx.newPage(),errors=[]
  page.setDefaultTimeout(65000)
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await page.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed))},{key,seed})
  const click=id=>page.locator('button[data-do="'+id+'"]:visible').first().tap()
  const shot=async name=>{
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all(document.querySelector('#overlay').getAnimations().map(a=>a.finished))
    })
    await page.screenshot({path:resolve(dir,name+'.png'),animations:'disabled'})
  }
  const data=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const begin=async()=>{
    await page.waitForSelector('#load',{state:'detached'})
    await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
    assert.ok((await page.locator('.version').innerText()).includes(manifest.version))
    assert.ok(await page.evaluate(()=>window.game===document.querySelector('canvas#game')))
    await page.locator('.begin').tap()
    await page.waitForSelector('#interact button')
    assert.match(await page.locator('#interact').innerText(),/七音風鈴/)
  }
  await page.goto(root,{waitUntil:'domcontentloaded'})
  await begin()
  await shot('field')
  await click('interact')
  await page.waitForSelector('#concert')
  assert.equal(await page.locator('.chimeKey.struck').count(),7)
  await click('note:1')
  await page.waitForSelector('[data-note="1"][data-pulse]')
  assert.match(await page.locator('#chimeStory').innerText(),/迷霧森林/)
  await page.keyboard.press('Digit6')
  assert.match(await page.locator('#chimeStory').innerText(),/腐化之地/)
  await click('concert')
  await page.waitForFunction(()=>document.querySelector('#concert').textContent.includes('停止'))
  await page.waitForFunction(()=>document.querySelector('#concert').textContent.includes('白河'))
  assert.equal(await page.locator('.chimeKey[data-pulse]').count(),7)
  await shot('collection')
  await click('concert')
  await click('note:0')
  assert.match(await page.locator('#concert').innerText(),/白河/)
  await click('close')
  await click('menu')
  await click('routes')
  assert.equal(await page.locator('.waystop:has-text("秒")').count(),7)
  await shot('routes')
  console.log('Station, seven voices, keyboard, touch, 18-note score, interruption and route records verified',manifest.id)
  await ctx.setOffline(true)
  await page.reload({waitUntil:'domcontentloaded'})
  await begin()
  await click('menu');await click('chimes')
  await click('note:6')
  await page.waitForSelector('[data-note="6"][data-pulse]')
  assert.match(await page.locator('#chimeStory').innerText(),/西格瑪神域/)
  const resumed=await data()
  // Resuming a pre-album journey grants credit for recorded facts once.
  const expected=new Set(seed.found)
  for(const [flag,id] of [['r1/sprung','field-guest'],['r4/post','field-mail'],['r6/meal','home-seat']])
    if(seed.flags.includes(flag))expected.add('award/'+id)
  expected.add('award/home-flute')
  assert.deepEqual(resumed.found.slice(0,seed.found.length),seed.found)
  assert.deepEqual(resumed.found.slice().sort(),[...expected].sort())
  for(const field of ['flags','times','trials','fastest','party','coins'])assert.deepEqual(resumed[field],seed[field],field)
  await shot('offline')
  assert.deepEqual(errors,[])
  console.log('Played the saved bells from the offline journal after reload.')
}finally{await browser.close()}
