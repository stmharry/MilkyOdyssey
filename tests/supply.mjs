import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'

const manifest=JSON.parse(readFileSync('dist/build.json'))
const cache='milky-odyssey@'+manifest.id
const root=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const dir=resolve(process.env.SHOTS||'test-results/supply')
mkdirSync(dir,{recursive:true})
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:812,height:375},locale:'zh-TW'})
  const page=await ctx.newPage()
  page.setDefaultTimeout(80000)
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',response=>{
    if(response.url().endsWith('.wasm'))requests.push([response.status(),response.headers()['content-type'],response.fromServiceWorker()])
  })
  const state=n=>page.locator('#provision[data-count="'+n+'"]').waitFor()
  const read=()=>page.locator('#provision output').innerText()
  const tap=selector=>page.locator(selector).tap()
  const open=()=>tap('#cover [data-do=settings]')
  const close=()=>tap('#head [data-do=close]')
  const image=async name=>{
    await page.locator('#provision').scrollIntoViewIfNeeded()
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all(document.querySelector('#overlay').getAnimations().map(a=>a.finished))
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    })
    await page.screenshot({path:resolve(dir,name+'.png'),animations:'disabled'})
  }
  const ready=async()=>{
    await page.waitForSelector('#load',{state:'detached'})
    await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
    assert.ok((await page.locator('.version').innerText()).includes(manifest.version))
  }
  await page.goto(root,{waitUntil:'domcontentloaded'})
  await ready()
  await open();await state(1)
  assert.match(await read(),/奶蛙村可離線/)
  await image('starter')
  assert.equal(requests.length,1,'the startup module ran more than once')
  assert.match(requests[0][1],/^application\/wasm(?:$|;)/i)
  await tap('[data-do=provision]')
  await state(7);await image('all')
  assert.match(await read(),/全境可離線/)
  assert.equal(await page.locator('[data-do=provision]').isVisible(),false)
  assert.equal(await page.evaluate(()=>localStorage.getItem('milky-odyssey:journey')),null,'preparing offline must not start a journey')
  // A destination needs both the terrain and chapter. Remove only one
  // cached response in this isolated profile and confirm repair is offered.
  const region=manifest.streamed.find(p=>p.includes('/region-4-'))
  const discard=await page.evaluate(async({cache,region})=>(await caches.open(cache)).delete(new URL(region,location.href)),{cache,region})
  assert.equal(discard,true)
  await close();await open();await state(6)
  assert.doesNotMatch(await read(),/凝乳雪山/)
  await image('partial')
  await tap('[data-do=provision]');await state(7)
  const physics=manifest.assets.find(f=>f.endsWith('.wasm'))
  const missing=await page.evaluate(async({cache,physics})=>(await caches.open(cache)).delete(new URL(physics,location.href)),{cache,physics})
  assert.equal(missing,true)
  await close();await open();await state(0)
  assert.match(await read(),/缺少啟程檔案/)
  await image('core')
  await tap('[data-do=provision]');await state(7)
  console.log('Repaired both region and startup assets from settings')
  await ctx.setOffline(true)
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  await open();await state(7)
  await close()
  await tap('.begin')
  await page.waitForSelector('#hud:visible')
  assert.equal(requests.length,2)
  assert.equal(requests.at(-1)[2],true)
  assert.deepEqual(errors,[])
  console.log('Title preparation and partial repair passed. All seven available offline. Physics responses',requests)
}finally{await browser.close()}
