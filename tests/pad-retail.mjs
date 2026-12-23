import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'

// Treat the game as a production page. Only the platform Gamepad API
// and an old, playable save are supplied by the test profile.
const version=JSON.parse(readFileSync('dist/build.json')).version
const url=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const label='Joy-Con (L/R) Extended Gamepad'
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({viewport:{width:568,height:320},locale:'zh-TW'})
  page.setDefaultTimeout(105000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.addInitScript(id=>{
    const pad=window.pair={index:1,connected:true,id,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,pad.connected?pad:null]})
    localStorage.setItem('milky-odyssey:journey',JSON.stringify({schema:6,started:true,coins:207,
      at:{x:-17,z:-26.74,yaw:0},found:['boss0','monster0/0','monster0/1','monster0/2'],
      flags:['met','well','bellStart','mill','echo','boss0'],settings:{sound:false,quality:0,reduced:true}}))
  },label)
  const wait=(selector,part)=>page.waitForFunction(([s,v])=>document.querySelector(s)?.textContent.includes(v),[selector,part])
  const shot=async name=>{
    if(shots)await page.screenshot({path:resolve(shots,name+'.png'),animations:'disabled'})
  }
  const action=id=>page.locator('[data-do="'+id+'"]:visible').first().click()
  async function press(i,until){
    await page.evaluate(i=>Object.assign(pair.buttons[i],{pressed:true,value:1,touched:true}),i)
    await until()
    await page.evaluate(i=>{
      Object.assign(pair.buttons[i],{pressed:false,value:0,touched:false})
      return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))
    },i)
  }
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'detached'})
  assert.match(await page.locator('.version').innerText(),new RegExp(version.replaceAll('.','[.]')))
  assert.equal(await page.evaluate(()=>!!window.game?.simulate),false)
  await wait('#startKey','A')
  assert.ok(await page.locator('#startKey').evaluate(node=>{
    const {width,height}=node.getBoundingClientRect()
    return width>=17&&Math.abs(width-height)<1.1
  }),'The button mark stays round at compact landscape sizes')
  await shot('ready')
  await press(0,()=>page.waitForSelector('#hud:visible'))
  await wait('#interact .keycap','R')
  await wait('#mate b','L')
  assert.equal(await page.locator('#hud [data-do=menu]').getAttribute('data-pad-key'),'+')
  assert.equal(await page.locator('#hud [data-do=map]').getAttribute('data-pad-key'),'−')
  await shot('buttons')
  console.log('Printed A started, R interacts, L calls the companion',url,version)
  await press(9,()=>wait('#head','Joy-Con · A 確認　B 返回'))
  await shot('journal')
  await action('controls')
  await wait('#padGuide','X 或 ZR')
  assert.ok(await page.locator('#content').evaluate(n=>n.scrollWidth<=n.clientWidth))
  await shot('guide')
  await page.evaluate(()=>{pair.id='Nintendo Switch Joy-Con (L/R)'})
  await wait('#padGuide','B 跳躍')
  await page.evaluate(()=>{pair.id='Xbox Wireless Controller'})
  await wait('#padGuide','RB 互動')
  await page.evaluate(id=>{pair.id=id},label)
  await wait('#padGuide','A 跳躍')
  await press(1,()=>page.waitForSelector('[data-page=menu]:visible'))
  await action('postbox')
  await action('freelens')
  await wait('#expose','L / R 變焦　A 拍照')
  await shot('camera')
  await press(4,()=>page.waitForFunction(()=>parseFloat(document.getElementById('focal').textContent)<1))
  await press(5,()=>page.waitForFunction(()=>parseFloat(document.getElementById('focal').textContent)>=1))
  await page.evaluate(()=>{pair.connected=false})
  await wait('#expose','空白拍照')
  await wait('#mate b','R')
  assert.equal(await page.locator('[data-pad-key]').count(),0)
  await page.evaluate(()=>{pair.connected=true})
  await wait('#expose','L / R 變焦　A 拍照')
  await press(0,()=>page.waitForSelector('#printSide img'))
  await shot('picture')
  const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  assert.equal(save.coins,207)
  assert.deepEqual(save.party,['frog','egg'])
  assert.deepEqual(errors,[])
  console.log('Joy-Con swap, disconnect, + journal, B back, L/R zoom and A shutter passed',url,version)
}finally{await browser.close()}
