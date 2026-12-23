import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdirSync,readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Verify the public workshop with actual taps, save and reload.
const base=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const dir=resolve(process.env.SHOTS||'test-results/storefront')
const version=process.env.EXPECTED||JSON.parse(readFileSync('package.json')).version
const key='milky-odyssey:journey'
mkdirSync(dir,{recursive:true})
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const save={schema:3,started:true,at:{x:1.25,z:26,yaw:0},coins:474,lead:'frog',partner:'dog',party:['frog','egg','dog'],
  found:['boss0','monster0/0','monster0/1','monster0/2'],bonds:{egg:7,dog:14},
  flags:['met','well','bellStart','mill','echo','boss0','rescued0','chapter0'],settings:{sound:false,quality:0,reduced:true}}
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
  const play=async()=>{
    await page.waitForSelector('#load',{state:'detached'})
    assert.ok((await page.locator('.version').innerText()).includes(version))
    await tap('.begin')
    await page.waitForSelector('#hud:visible')
    assert.equal(await page.evaluate(()=>typeof window.game?.simulate),'undefined')
  }
  await page.goto(base,{waitUntil:'domcontentloaded'})
  await play()
  const pick=k=>tap('#content [data-do="'+k+'"]')
  const back=()=>tap('#head [data-do="menu"]')
  await tap('#hud [data-do="menu"]')
  await pick('town')
  await pick('town:1')
  await pick('build:1')
  await photo('kitchen')
  await back()
  await pick('gear')
  await pick('gear:ladle')
  await pick('wear:ladle')
  await pick('rack:2')
  await pick('wear:scarf')
  await photo('fitting')
  await back()
  await pick('learn')
  await pick('learn:1')
  await pick('study:1')
  await pick('study:1')
  await pick('path:1:2')
  await photo('path')
  const order=await read()
  assert.equal(order.coins,474-40-68-24-18-32)
  assert.deepEqual(order.talents,[0,2,0])
  assert.deepEqual(order.gear,['ladle','','scarf'])
  assert.deepEqual(order.houses,[0,1,0])
  console.log('Public workshop selections',order.coins,order.gear,order.houses,order.talents)
  await page.reload({waitUntil:'domcontentloaded'})
  await play()
  const restored=await read()
  for(const key of ['coins','lead','partner','bonds','gear','skills','houses','talents'])assert.deepEqual(restored[key],order[key])
  await photo('return')
  assert.deepEqual(errors,[])
  console.log('Workshop touch and resume passed',version,base)
}finally{await browser.close()}
