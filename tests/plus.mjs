import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'

const base=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const key='milky-odyssey:journey'
const version=JSON.parse(readFileSync('dist/build.json')).version
const party=['frog','egg','dog','rooster','fish','sigma','trickster','veil','mouse','little','bean','powder','cat','rabbit','soy','tea','bottle']
const first={
  schema:6,run:1,started:true,region:0,at:{x:1.6,z:26,yaw:.25},
  party,bonds:{frog:43,dog:39,egg:18,sigma:12,tea:3},lead:'sigma',partner:'tea',
  visits:[0,1,2,3,4,5,6],coins:1580,inventory:['reed','scarf','wick'],gear:['reed','wick','scarf'],
  skills:[2,2,4],talents:[2,1,1],reserve:130000,houses:[2,1,3],trials:4,fastest:19303,times:{race:3323,clock:1802},
  flags:['met','well','bellStart','mill','echo','rescued0','r4/table','r6/meal','r6/five','wish1','festival','allLights','nightfall',...Array.from({length:7},(_,i)=>['boss'+i,'chapter'+i]).flat()],
  found:['boss0','dew0/2','memory5/1',...party.slice(1).map(id=>'wish/'+id)],settings:{quality:0,reduced:true,sound:false},
}
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,locale:'zh-TW'})
  const page=await ctx.newPage()
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  page.setDefaultTimeout(95000)
  await page.addInitScript(({key,first})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(first))
  },{key,first})
  const save=(suffix='')=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key+suffix)
  const tap=id=>page.locator('#content [data-do="'+id+'"]').tap()
  const shot=async name=>{
    if(process.env.SHOTS)await page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),animations:'disabled'})
  }
  const start=async run=>{
    await page.waitForSelector('#load',{state:'detached'})
    assert.ok((await page.locator('.version').innerText()).includes(version))
    assert.equal(await page.evaluate(()=>window.game?.simulate),undefined)
    await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
    await page.locator('.begin').tap()
    await page.waitForSelector('#hud:visible')
    assert.equal((await save()).run,run)
    await page.locator('#hud [data-do=menu]').tap()
    await page.waitForSelector('#content [data-do=morning]')
    return save()
  }
  const change=async(id,n)=>{
    await Promise.all([page.waitForEvent('load'),tap(id)])
    return start(n)
  }
  await page.goto(base,{waitUntil:'domcontentloaded'})
  const before=await start(1)
  await ctx.setOffline(true)
  await tap('morning')
  await tap('morning:new:2')
  await shot('consent')
  await tap('morning')
  assert.deepEqual(await save(),before)
  assert.equal(await save(':run:1'),null)
  await tap('morning:new:2')
  const plus=await change('morning:begin:2',2)
  assert.equal(plus.region,0)
  assert.deepEqual(plus.visits,[0])
  assert.deepEqual(plus.found,['award/home-supper','award/home-seat','award/home-again'])
  assert.deepEqual(plus.flags,[])
  for(const prop of ['party','lead','partner','bonds','gear','inventory','skills','talents','houses','trials','fastest','times','coins','settings']){
    assert.deepEqual(plus[prop],before[prop],prop)
  }
  const archive=await save(':run:1')
  assert.equal(archive.run,1)
  assert.deepEqual(archive.flags,before.flags)
  console.log('New morning offline',plus.run,plus.party.length,'companions',plus.coins,plus.lead,plus.partner)
  await tap('morning')
  await shot('shelf')
  await tap('morning:select:1')
  const restored=await change('morning:visit:1',1)
  for(const prop of ['at','flags','found','gear','visits','party','coins','houses','fastest','times','bonds']){
    assert.deepEqual(restored[prop],before[prop],prop)
  }
  await tap('morning')
  assert.equal(await page.locator('#content [data-do="morning:new:2"]').count(),0)
  await tap('morning:select:2')
  const back=await change('morning:visit:2',2)
  assert.deepEqual(back.flags,plus.flags)
  assert.deepEqual(back.bonds,plus.bonds)
  assert.deepEqual(errors,[])
  console.log('Offline return 2 → 1 → 2 preserved both journeys',version,base)
}finally{await browser.close()}
