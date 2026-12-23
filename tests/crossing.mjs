import { chromium,webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFileSync,mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

// Only ordinary page taps and service-worker inspection, no game hooks.
const root=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const dir=resolve(process.env.SHOTS||'test-results/crossing')
const manifest=JSON.parse(readFileSync('dist/build.json'))
const key='milky-odyssey:journey'
const zone=+(process.env.ZONE||1)
const badges=['','迷霧森林','奶粉荒漠','沉沒奶城','凝乳雪山','腐化之地','西格瑪神域']
const cast=[['frog','egg','dog'],['rooster','trickster','little'],['powder','mouse','bean'],['fish','veil','bottle'],['rabbit','cat'],['soy','tea']]
const pair=manifest.streamed.filter(p=>p.includes('/region-'+zone+'-'))
assert.ok(pair.length>=2,pair.join(','))
const flags=['met','well','bellStart','mill','echo','boss0','rescued0','chapter0','post']
for(let i=1;i<zone;i++)flags.push('boss'+i,'chapter'+i)
const legacy={schema:zone===1?4:5,started:true,flags,at:{x:-3.6,z:10.26,yaw:-.86},coins:315,gear:['reed','','scarf'],inventory:['scarf','reed'],houses:[1,3,0],
  skills:[2,2,1],talents:[1,2,0],lead:'dog',partner:'egg',party:cast.slice(0,zone).flat(),found:['boss0','dew0/0'],bonds:{egg:5,dog:15},
  visits:Array.from({length:zone},(_,i)=>i),settings:{quality:0,reduced:true,sound:false}}
mkdirSync(dir,{recursive:true})
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:844,height:390},locale:'zh-TW'})
  const page=await ctx.newPage()
  page.setDefaultTimeout(80000)
  const errors=[],responses=[]
  let closed=false
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  page.on('response',r=>{
    if(!closed&&r.status()>=400)errors.push(r.url()+' '+r.status())
    if(/\/region-\d+-/.test(r.url()))responses.push(r.url())
  })
  await page.addInitScript(({key,legacy})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(legacy))
  },{key,legacy})
  const tap=selector=>page.locator(selector).tap()
  const pick=id=>tap('#content [data-do="'+id+'"]')
  const image=name=>page.screenshot({path:resolve(dir,name+'.png'),animations:'disabled'})
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const cached=()=>page.evaluate(async id=>(await (await caches.open('milky-odyssey@'+id)).keys()).map(r=>r.url),manifest.id)
  const launch=async()=>{
    await page.waitForSelector('#load',{state:'detached'})
    assert.ok((await page.locator('.version').innerText()).includes(manifest.version))
    await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
    assert.equal(await page.evaluate(()=>typeof window.game?.simulate),'undefined')
    await tap('.begin')
    await page.waitForSelector('#hud:visible')
  }
  const roads=async()=>{
    await tap('#hud [data-do=menu]')
    await pick('routes')
  }
  const check=async zone=>{
    await page.waitForFunction(name=>document.querySelector('#status .place')?.textContent.includes(name),badges[zone]||'奶蛙村')
    const s=await save()
    assert.equal(s.region,zone)
    assert.equal(s.lead,'dog')
    assert.equal(s.partner,'egg')
    assert.deepEqual(s.houses,legacy.houses)
    assert.deepEqual(s.gear,legacy.gear)
    assert.deepEqual(s.talents,legacy.talents)
    assert.ok(s.coins>=legacy.coins)
    assert.ok(legacy.flags.every(k=>s.flags.includes(k)))
    assert.ok(s.visits.includes(zone))
    return s
  }
  await page.goto(root,{waitUntil:'domcontentloaded'})
  await launch()
  assert.equal(responses.length,0)
  assert.ok((await cached()).every(p=>!/\/region-\d+-/.test(p)))
  console.log('Opening transfer contains zero streamed regions',manifest.id)
  await roads()
  await page.locator('#provision[data-count="1"]').waitFor()
  if(!process.env.WEBKIT_BIN&&!process.env.FAST){
    const start=await save()
    closed=true
    await ctx.setOffline(true)
    await pick('ride:'+zone)
    await page.waitForSelector('#overlay[data-page=roadsClosed]:visible')
    await image('unavailable')
    const interrupted=await check(0)
    assert.deepEqual(interrupted.at,start.at)
    assert.deepEqual(interrupted.visits,start.visits)
    await pick('close')
    await page.waitForSelector('#hud:visible')
    await ctx.setOffline(false)
    closed=false
    await page.reload({waitUntil:'domcontentloaded'})
    await launch()
    await roads()
    console.log('An interrupted first trip preserves the village and position',interrupted.at)
  }
  await pick('ride:'+zone)
  await page.waitForSelector('#scene:visible')
  await image('intro')
  await tap('.skip')
  await page.waitForSelector('#hud:visible')
  await check(zone)
  const files=await cached()
  for(const path of pair)assert.ok(files.includes(root+path),path)
  for(const path of manifest.streamed)if(!pair.includes(path))assert.ok(!files.includes(root+path),path)
  await image('trail')
  console.log('Loaded and cached just the requested chapter',pair)
  await roads()
  const prior=await save()
  await ctx.setOffline(true)
  await page.reload({waitUntil:'domcontentloaded'})
  await launch()
  const reloaded=await check(zone)
  assert.deepEqual(reloaded.at,prior.at)
  await roads()
  await image('itinerary')
  await pick('ride:0')
  await page.waitForSelector('#hud:visible')
  await check(0)
  await roads()
  await pick('ride:'+zone)
  await page.waitForSelector('#hud:visible')
  await check(zone)
  await ctx.setOffline(false)
  await roads()
  await page.locator('#provision[data-count="2"]').waitFor()
  assert.ok((await page.locator('#provision output').textContent()).includes(badges[zone]))
  await pick('provision')
  await page.waitForFunction(()=>document.getElementById('provision').innerText.includes('已備妥'))
  await page.locator('#provision[data-count="7"]').waitFor()
  const complete=await cached()
  for(const path of manifest.streamed)assert.ok(complete.includes(root+path),path)
  console.log('Offline resume, return trip, manual cache passed',root,badges[zone],reloaded.at,complete.length)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
