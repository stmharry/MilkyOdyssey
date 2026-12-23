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
const locale=process.env.CROSS_LOCALE||'zh-TW'
assert.ok(['zh-TW','en','zh-CN'].includes(locale),'Expected CROSS_LOCALE=en or zh-CN')
// Opening objective from the story and return gate from the map. Some
// region names and even one objective are identical in both Chinese scripts.
const labels={
  'zh-TW':{
    places:['奶蛙村','迷霧森林','奶粉荒漠','沉沒奶城','凝乳雪山','腐化之地','西格瑪神域'],
    objectives:['','看看沒出聲的奶雞','找腳卡住的奶粉','找卡在漁網裡的奶魚','沿山路找奶兔','去藥棚找豆奶','上山找那個跟你打招呼的人'],
    gates:['','回村樹門','霧林之門','回潮門','雪谷山門','落日園門','星河來路'],
    ready:'已備妥',
  },
  en:{
    places:['Milky Village','Mistwood','Powder Desert','Sunken Milk City','Curd Peaks','The Blight','Sigma Realm'],
    objectives:['','Check on Milky Rooster. He’s gone quiet','Find Milk Powder, stuck in the sand','Find Milky Fish in the net',
      'Find Milky Bunny on the trail','Find Soy Milk at the herb stall','Go uphill and find the guy who said hi'],
    gates:['','Village Tree Gate','Mistwood Gate','Returning Tide Gate','Snow Valley · Mountain Gate','Sunset Gate','Starry Way'],
    ready:'Offline play ready',
  },
  'zh-CN':{
    places:['奶蛙村','迷雾森林','奶粉荒漠','沉没奶城','凝乳雪山','腐化之地','西格玛神域'],
    objectives:['','去看看一声不吭的奶鸡','去找脚被卡住的奶粉','找被渔网卡住的奶鱼','沿山路找奶兔','去药棚找豆奶','上山找跟你打招呼的那个人'],
    gates:['','回村树门','雾林之门','回潮门','雪谷山门','落日园门','星河来路'],
    ready:'离线旅程已就绪',
  },
}
const badges=labels[locale].places
const cast=[['frog','egg','dog'],['rooster','trickster','little'],['powder','mouse','bean'],['fish','veil','bottle'],['rabbit','cat'],['soy','tea']]
// The world, story and shared regional text travel together.
const modules=manifest.streamed.filter(p=>p.includes('/region-'+zone+'-'))
assert.equal(new Set(modules).size,3,modules.join(','))
assert.ok(modules.some(path=>path.startsWith('assets/region-'+zone+'-text-')),'Missing regional text for '+zone)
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
  const checkCache=async()=>{
    const files=await cached()
    for(const path of modules)assert.ok(files.includes(root+path),path)
    for(const path of manifest.streamed)if(!modules.includes(path))assert.ok(!files.includes(root+path),path)
    for(const url of responses)assert.ok(url.includes('/region-'+zone+'-'),url)
  }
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
  const check=async(zone,language='zh-TW')=>{
    await page.waitForFunction(name=>document.querySelector('#status .place')?.textContent.includes(name),labels[language].places[zone])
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
  const checkMap=async(language,suffix='')=>{
    const {places,objectives,gates}=labels[language]
    assert.equal(await page.locator('html').getAttribute('lang'),language)
    if(language!=='zh-TW')assert.equal(await page.evaluate(()=>localStorage.getItem('milky-odyssey:language')),language)
    assert.equal(await page.locator('#objective').innerText(),objectives[zone])
    await tap('#hud [data-do=map]')
    assert.equal(await page.locator('#head h2').innerText(),places[zone])
    assert.equal(await page.locator('.cartography').getAttribute('lang'),language)
    assert.equal(await page.locator('.atlasNotes h3').innerText(),objectives[zone])
    assert.equal((await page.locator('.atlasKey span').last().textContent()).trim(),gates[zone])
    await image('map-'+language+suffix)
    await tap('#head [data-do=close]')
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
  await checkCache()
  await image('trail')
  console.log('Loaded and cached just the requested chapter',modules)
  if(locale!=='zh-TW'){
    await ctx.setOffline(true)
    await checkMap('zh-TW')
    await tap('#hud [data-do=menu]')
    await pick('settings')
    const before=await save()
    await pick('language')
    assert.equal(await page.locator('#content [aria-pressed=true]').getAttribute('data-do'),'locale:zh-TW')
    await pick('locale:'+locale)
    assert.deepEqual(await save(),before,'Language selection changed the journey')
    await tap('#head [data-do=menu]')
    await pick('close')
    await check(zone,locale)
    await checkMap(locale)
    await checkCache()
  }
  await roads()
  const prior=await save()
  if(locale==='zh-TW')await ctx.setOffline(true)
  await page.reload({waitUntil:'domcontentloaded'})
  await launch()
  const reloaded=await check(zone,locale)
  assert.deepEqual(reloaded.at,prior.at)
  if(locale!=='zh-TW'){
    assert.deepEqual(reloaded,{...prior,updatedAt:reloaded.updatedAt,seconds:reloaded.seconds})
    await checkMap(locale,'-reloaded')
  }
  await checkCache()
  await roads()
  await image('itinerary')
  await pick('ride:0')
  await page.waitForSelector('#hud:visible')
  await check(0,locale)
  await roads()
  await pick('ride:'+zone)
  await page.waitForSelector('#hud:visible')
  await check(zone,locale)
  await checkCache()
  await ctx.setOffline(false)
  await roads()
  await page.locator('#provision[data-count="2"]').waitFor()
  assert.ok((await page.locator('#provision output').textContent()).includes(badges[zone]))
  await pick('provision')
  await page.waitForFunction(text=>document.getElementById('provision').innerText.includes(text),labels[locale].ready)
  await page.locator('#provision[data-count="7"]').waitFor()
  const complete=await cached()
  for(const path of manifest.streamed)assert.ok(complete.includes(root+path),path)
  console.log('Offline resume, return trip, manual cache passed',root,locale,badges[zone],reloaded.at,complete.length)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
