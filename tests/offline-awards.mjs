import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium,webkit} from 'playwright'

// Exercise a real release, on the normal Pages URL or local production
// preview. Only public controls and the standard Gamepad API are used.
const root=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const build=JSON.parse(readFileSync('dist/build.json'))
const key='milky-odyssey:journey'
const first={schema:6,started:true,region:0,coins:372,seconds:101,at:{x:1.25,z:26,yaw:.13},
  party:['frog','egg','dog'],lead:'dog',partner:'egg',
  flags:['met','well','bellStart','mill','echo','boss0','rescued0','chapter0','post'],
  found:['boss0','nose0/0','nose0/1','nose0/2'],bonds:{dog:14,egg:3},settings:{sound:false,quality:0}}
const folder=process.env.SHOTS
if(folder)mkdirSync(folder,{recursive:true})
const browser=process.env.WEBKIT_BIN?
  await webkit.launch({executablePath:process.env.WEBKIT_BIN,headless:true}):
  await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'zh-TW',
    viewport:process.env.WIDE?{width:844,height:390}:{width:568,height:320}})
  const page=await ctx.newPage(),errors=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(root))errors.push(r.url())})
  page.on('requestfailed',r=>{if(r.url().startsWith(root))errors.push([r.url(),r.failure()?.errorText])})
  await page.addInitScript(({key,first})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(first))
    const pad=window.pair={index:1,id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,pad]})
  },{first,key})
  const shot=async name=>{
    if(folder)await page.screenshot({path:resolve(folder,name+'.png'),animations:'disabled'})
  }
  const tap=id=>page.locator('[data-do="'+id+'"]:visible').first().tap()
  const view=id=>page.waitForSelector(id+':visible')
  const data=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const push=async(i,wait)=>{
    await page.evaluate(i=>{pair.buttons[i].pressed=true},i)
    await wait()
    await page.evaluate(i=>{pair.buttons[i].pressed=false},i)
    await frames(4)
  }
  const frames=n=>page.evaluate(async n=>{while(n--)await new Promise(requestAnimationFrame)},n)
  async function loaded(){
    await page.waitForSelector('#load',{state:'detached'})
    await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
    assert.ok((await page.locator('.version').innerText()).includes(build.version))
    assert.ok(await page.evaluate(()=>!window.game?.simulate))
    await page.waitForFunction(()=>document.getElementById('playHint')?.textContent.includes('X 揮拳'))
    assert.equal(await page.locator('#startKey').textContent(),'A')
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
  }
  await page.goto(root,{waitUntil:'domcontentloaded'})
  await loaded()
  assert.deepEqual(await data(),first)
  await shot('ready')
  // Shuffle with the stick, send a punch and keep the stick held on
  // confirmation. Neither movement may reach the saved coordinates.
  await page.evaluate(()=>{pair.axes[0]=-.94})
  await frames(28)
  await push(2,()=>page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).found.includes('award/play-before'),key))
  await page.waitForFunction(()=>document.getElementById('toast').textContent.includes('還沒開始就玩起來了'))
  await shot('air')
  const shown=await data()
  for(const k of ['at','lead','partner','flags','coins','seconds','bonds'])assert.deepEqual(shown[k],first[k],k)
  const stamps=[...first.found,'award/play-before','award/home-scent']
  assert.deepEqual(shown.found,stamps.slice(0,-1))
  await push(0,()=>view('#hud'))
  await frames(11)
  await page.evaluate(()=>{pair.axes[0]=0})
  await frames(3)
  for(let i=0;i<3;i++){
    await push(8,()=>view('#overlay[data-page=map]'))
    if(i===2)stamps.push('award/play-map')
    const s=await data()
    assert.deepEqual(s.found,stamps)
    assert.ok(Math.hypot(s.at.x-first.at.x,s.at.z-first.at.z)<.045)
    await tap('close')
  }
  const open=async()=>{
    await tap('menu');await tap('awards');await view('.awardList')
    assert.match(await page.locator('#head').innerText(),/3\s*\/\s*54/)
    await tap('awards:recent')
    assert.deepEqual(await page.locator('.awardList h3').allTextContents(),['我再確認一下','信收到了','還沒開始就玩起來了'])
    const s=await data()
    for(const k of ['coins','party','lead','partner','flags','bonds'])assert.deepEqual(s[k],first[k])
    assert.deepEqual(s.found,stamps)
  }
  await open()
  await shot('recent')
  await tap('awards:family')
  assert.equal(await page.locator('.awardList li').count(),17)
  await shot('family')
  const worker=await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL)
  assert.equal(new URL(worker).searchParams.get('release'),build.version)
  await ctx.setOffline(true)
  await page.reload({waitUntil:'domcontentloaded'})
  await loaded()
  await tap('begin');await view('#hud')
  await open()
  await shot('offline')
  assert.deepEqual(errors,[])
  console.log('Title and map input, three stamps including legacy credit, worker, offline reload and album passed',build.id,worker)
}finally{await browser.close()}
