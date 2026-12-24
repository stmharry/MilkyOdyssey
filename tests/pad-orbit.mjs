import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {chromium,webkit} from 'playwright'

// Exercise a production build through the paired controller API. The game
// itself records camera yaw and the player's position when opening the journal.
const url=process.argv[2]||'http://127.0.0.1:4182/MilkyOdyssey/'
const version=JSON.parse(readFileSync('dist/build.json')).version
const wk=process.env.WEBKIT_BIN
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
const browser=wk?await webkit.launch({executablePath:wk}):
  await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({viewport:{width:800,height:450},locale:'zh-TW'})
  const errors=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const key='milky-odyssey:journey'
  const start={x:1.25,z:26,yaw:0}
  await page.addInitScript(({key,start})=>{
    localStorage.setItem(key,JSON.stringify({schema:6,started:true,at:start,settings:{sound:false,quality:0,reduced:true}}))
    // Hold left X just outside the dead zone from the very first poll.
    const pad=window.pair={index:1,id:'Joy-Con (L/R) Extended Gamepad',connected:true,mapping:'standard',
      axes:[.16,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0}))}
    window.polls=0
    Object.defineProperty(navigator,'getGamepads',{value:()=>{
      window.polls++
      return [null,pad]
    }})
  },{key,start})
  const samples=async(axes,button,n=3)=>{
    const target=await page.evaluate(({axes,button,n})=>{
      pair.axes=axes
      pair.buttons.forEach((b,i)=>{b.pressed=b.touched=i===button;b.value=Number(b.pressed)})
      return polls+n
    },{axes,button,n})
    await page.waitForFunction(target=>polls>=target,target)
  }
  const shot=async label=>{if(shots)await page.screenshot({path:join(shots,label+'.png')})}
  const still=[0,0,0,0],left=[.16,0,0,0]
  const resume=async(axes,button)=>{
    await samples(axes,button)
    await page.waitForSelector('#hud:visible')
    await samples(axes)
  }
  const journal=async()=>{
    await samples(still,9)
    await page.waitForSelector('#overlay[data-page=menu]:visible')
    await samples(still)
    return page.evaluate(k=>JSON.parse(localStorage.getItem(k)).at,key)
  }
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'detached'})
  const title=await page.locator('.version').innerText()
  assert.ok(title.includes(version),title)
  assert.equal(await page.evaluate(()=>!!window.game?.simulate),false)
  console.log(browser.browserType().name(),browser.version(),url,version)
  await resume(left,0)
  await shot('village')
  await samples([.16,0,-.5,0],undefined,5)
  await samples(left)
  await shot('look')
  const look=await journal()
  await resume(still,1)
  await samples([0,-.8,.5,0],undefined,6)
  await samples(still)
  await shot('walk')
  const walk=await journal()
  console.log('Start, fresh look with left held, simultaneous walk and opposite look',start,look,walk)
  assert.deepEqual(errors,[])
  assert.ok(Math.hypot(walk.x-look.x,walk.z-look.z)>.01,'Walking must change position')
  assert.ok(walk.yaw<look.yaw-.01,'The right stick must turn the view while walking')
  assert.deepEqual([look.x,look.z],[start.x,start.z],'The held left stick must not walk on startup')
  assert.ok(look.yaw>start.yaw+.01,'A fresh right stick must work before the left stick centres')
}finally{await browser.close()}
