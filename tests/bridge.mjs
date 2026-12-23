import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'

// Test the public touch layout with a v0.7.0 family journal.
const base=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const version=JSON.parse(readFileSync('dist/build.json')).version
const key='milky-odyssey:journey'
const party='frog egg dog rooster little trickster mouse powder bean fish veil bottle cat rabbit soy tea sigma'.split(' ')
const first={
  schema:6,run:1,started:true,region:0,at:{x:.012,z:3.06,yaw:-1.3},
  party,lead:'powder',partner:'egg',visits:[0,1,2,3,4,5,6],coins:1103,
  flags:['met','well','bellStart','mill','echo','rescued0','post','r6/meal',
    ...Array.from({length:7},(_,i)=>['chapter'+i,'boss'+i]).flat()],
  found:['boss0','dew0/1',...party.slice(1).map(i=>'wish/'+i)],
  inventory:['bell','reed'],gear:['reed','bell',''],
  settings:{quality:1,reduced:true,sound:false},
}
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,locale:'zh-TW'})
  const page=await ctx.newPage()
  const errors=[]
  // The host can add a same-origin Cloudflare page-view beacon. It tries to
  // report a navigation when the connection goes away. Keep it visible in
  // the log and check every game request independently of console logging.
  let offline=false
  const report=url=>offline&&new URL(base).hostname==='www.stmharry.io'&&
    /^https:\/\/www\.stmharry\.io\/cdn-cgi\/rum\??$/.test(url)
  page.on('requestfailed',r=>{
    if(report(r.url())&&r.method()==='POST'){
      console.log('Offline hosting beacon',r.url(),r.failure()?.errorText)
      return
    }
    errors.push([r.url(),r.failure()?.errorText])
  })
  page.on('console',m=>{
    if(m.type()!=='error')return
    if(report(m.location().url)&&m.text().startsWith('Failed to load resource:'))return
    console.warn('Browser error',m.location(),m.text().slice(0,260))
    errors.push(m.text().slice(0,260))
  })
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

  const step=async(selector)=>{
    // The scene dialogue has a short input guard after each cut.
    await page.evaluate(()=>new Promise(done=>{
      const start=performance.now()
      function frame(t){if(t-start>=195)done(true);else requestAnimationFrame(frame)}
      requestAnimationFrame(frame)
    }))
    await tap(selector)
  }
  await page.goto(base,{waitUntil:'domcontentloaded'})
  assert.match(await enter(),/放河燈/)
  offline=true
  await ctx.setOffline(true)
  await tap('#interact button')
  await page.waitForSelector('.skip')
  await step('.skip')
  await page.waitForSelector('.replies')
  await shot('choice')
  await step('.replies [data-line="2"]')
  await page.waitForFunction(()=>document.querySelector('.line')?.textContent.includes('洗碗'))
  await step('.skip')
  await page.waitForSelector('#interact button')
  const reward=await save()
  assert.equal(reward.coins,first.coins)
  assert.deepEqual(reward.gear,first.gear)
  for(const key of ['allLights','nightfall','wish2'])assert.ok(reward.flags.includes(key))
  assert.deepEqual(reward.inventory,[...first.inventory,'wick'])
  console.log('Bridge ceremony while offline',version,base,reward.lead,reward.inventory)
  await tap('#hud [data-do=menu]')
  for(const action of ['gear','rack:1','gear:wick','wear:wick'])await tap('#content [data-do="'+action+'"]')
  const gear=await save()
  assert.equal(gear.gear[1],'wick')
  await shot('keepsake')
  console.log('Reloading from service worker')
  await page.reload()
  assert.match(await enter(),/橋上賞燈/)
  assert.ok((await save()).flags.includes('nightfall'))
  await shot('later')
  await tap('#interact button')
  await page.waitForSelector('.replies')
  assert.match(await page.locator('.replies').innerText(),/等到天亮/)
  await step('.replies [data-line="1"]')
  await page.waitForSelector('#interact button')
  const morning=await save()
  assert.ok(!morning.flags.includes('nightfall'))
  assert.ok(morning.flags.includes('wish2'))
  assert.deepEqual(morning.gear,gear.gear)
  assert.deepEqual(morning.inventory,gear.inventory)
  assert.deepEqual(morning.found,first.found)
  await shot('light')
  await tap('#hud [data-do=menu]')
  await tap('#content [data-do=journal]')
  assert.match(await page.locator('#questNotes').innerText(),/有人替我洗碗/)
  assert.deepEqual(errors,[])
  console.log('Offline reload, gift, morning and choice in journal passed',version,base)
}finally{await browser.close()}
