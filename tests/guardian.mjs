import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'

// Drive the production controls from a completed first-chapter checkpoint.
// Read only the player-facing UI. No access to the simulation or its clock.
const base=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const version=process.env.EXPECTED||JSON.parse(readFileSync('package.json')).version
const dir=resolve(process.env.SHOTS||'test-results/guardian')
const key='milky-odyssey:journey'
const mirror=!!process.env.RIGHT_STICK
const at={x:-14.55,z:-19.07,yaw:0}
const flags=['met','bellStart','well','mill','echo','boss0','rescued0','chapter0']
const found=['monster0/0','monster0/1','monster0/2','boss0']
const save={schema:6,started:true,at,flags,found,coins:200,party:['frog','egg','dog'],partner:'egg',
  settings:{quality:0,sound:false,reduced:true,rightStick:mirror,largeActions:mirror}}
mkdirSync(dir,{recursive:true})
const browser=process.env.WEBKIT_BIN?
  await webkit.launch({executablePath:process.env.WEBKIT_BIN,headless:true}):
  await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({viewport:{width:812,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'zh-TW'})
  const errors=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
  await page.addInitScript(([key,save])=>localStorage.getItem(key)||localStorage.setItem(key,JSON.stringify(save)),[key,save])
  const tap=s=>page.locator(s).tap()
  const shot=name=>page.screenshot({path:resolve(dir,name+'.png'),animations:'disabled'})
  await page.goto(base,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'detached'})
  assert.ok((await page.locator('.version').textContent()).includes(version))
  assert.equal(await page.evaluate(()=>typeof window.game?.simulate),'undefined')
  await tap('.begin')
  await page.waitForSelector('#interact button')
  console.log('On the dais',version,await page.locator('#interact').innerText())
  await tap('#interact button')
  await tap('.replies button:last-child')
  await tap('.skip')
  await page.waitForSelector('#boss')
  const dodge=await page.locator('[data-action=dodge]').boundingBox()
  assert.equal(dodge.x<406,mirror)
  // Dispatch a real touch when the ring appears. A remote browser can
  // miss a short window, in which case try again on the next strike.
  let success=false
  for(let pass=0;pass<3&&!success;pass++){
    const attack=await page.evaluate(()=>new Promise(resolve=>{
      const button=document.querySelector('[data-action=dodge]')
      const observer=new MutationObserver(report)
      function report(){
        if(!button.classList.contains('evade'))return
        observer.disconnect()
        clearTimeout(timeout)
        resolve(document.getElementById('call').innerText)
      }
      const timeout=setTimeout(()=>{observer.disconnect();resolve('')},51000)
      observer.observe(button,{attributes:true,attributeFilter:['class']})
      report()
    }))
    assert.ok(attack,'No windup shown on dodge button')
    await page.touchscreen.tap(dodge.x+dodge.width/2,dodge.y+dodge.height/2)
    success=await page.waitForFunction(()=>{
      const notice=document.getElementById('signal')
      return !notice.hidden&&notice.innerText.includes('瞬隙')
    },null,{timeout:7100}).then(()=>true,()=>false)
    console.log('Roll',attack,success)
  }
  await shot('counter')
  assert.ok(success)
  await tap('[data-action=attack]')
  await page.waitForSelector('#boss .gauge i[style*="scaleX(0."]')
  await shot('hit')
  const vitals=await page.locator('#vitals span').innerText()
  console.log('Live combat and counter',version,base,vitals,await page.locator('#boss strong').innerText())
  assert.deepEqual(errors,[])
}finally{await browser.close()}
