import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdirSync,readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Drive the shipped dialogue using only taps, in a temporary saved game.
const root=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const version=process.env.EXPECTED||JSON.parse(readFileSync('package.json')).version
const dir=resolve(process.env.SHOTS||'test-results/meeting')
const w=Number(process.env.WIDTH)||844,h=Number(process.env.HEIGHT)||390
const key='milky-odyssey:journey'
mkdirSync(dir,{recursive:true})
const browser=process.env.WEBKIT_BIN?await webkit.launch({executablePath:process.env.WEBKIT_BIN,headless:true}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:w,height:h},deviceScaleFactor:1,locale:'zh-TW'})
  page.setDefaultTimeout(65000)
  const errors=[]
  page.on('pageerror',e=>{console.warn(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.warn(m.text().slice(0,420));errors.push(m.text())}})
  const stream=!!process.env.STREAM
  await page.addInitScript(({key,largeText})=>{
    localStorage.setItem(key,JSON.stringify({schema:2,started:true,at:{x:-1.44,z:18.52,yaw:0},found:['dew0/0'],
      settings:{quality:1,sound:false,reduced:true,largeText}}))
  },{key,largeText:!!process.env.LARGE})
  await page.goto(root,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'detached'})
  assert.ok((await page.locator('.version').textContent()).includes(version))
  const tap=selector=>page.locator(selector).tap()
  await tap('.begin')
  await page.waitForSelector('#interact button')
  await tap('#interact button')
  const lines=[
    ['far','你醒得比平常晚'],['egg','我替你請了假'],['reply','跟誰'],['silence','都不見了'],
    ['choice','所以我把假單'],[stream?'stream':'pillow',stream?'所有的水龍頭':'當成了枕頭'],['rest',stream?'只剩河':'我沒敢'],['ridge','山上那個'],
    ['stranger','你慢了'],['trail','村鐘裡'],
  ]
  for(const [id,sample] of lines){
    await page.waitForFunction(s=>document.querySelector('.line')?.textContent.includes(s),sample)
    await page.evaluate(()=>new Promise(resolve=>{
      const t=performance.now()
      let n=0
      function tick(){
        if(++n>=2&&performance.now()-t>=164)resolve(true)
        else requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }))
    if(!['silence','rest'].includes(id)){
      await page.screenshot({path:resolve(dir,id+'.png'),animations:'disabled'})
      console.log('First meeting',id,w,h)
    }
    const span=await page.locator('.subtitles').boundingBox()
    assert.ok(span.y>0&&span.y+span.height<=h&&span.x>=0&&span.x+span.width<=w)
    await tap(id==='choice'?'.replies button:'+(stream?'last':'first')+'-child':'.transcript')
  }
  await page.waitForSelector('#hud:visible')
  const save=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  assert.equal(save.flags.includes('faucet'),stream)
  assert.ok(save.flags.includes('met')&&save.bonds.egg===1)
  assert.deepEqual(errors,[])
  console.log('Meeting concluded',version,save.at,save.flags,save.bonds.egg)
}finally{await browser.close()}
