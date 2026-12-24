import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {chromium,webkit} from 'playwright'
import {checkNetwork} from './offline-probe.mjs'

// A real WEBGL_lose_context round trip, leaving the tab active. A synthetic
// event wouldn't exercise Three's buffers, shaders, depth or shadow maps.
const wk=!!process.env.WEBKIT_BIN
const browser=wk?await webkit.launch({executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const url=process.argv[2]||'http://127.0.0.1:4182/MilkyOdyssey/'
const lang=process.env.GAME_LOCALE||'en',shots=process.env.SHOTS
const offline=process.env.OFFLINE==='1',quota=process.env.QUOTA==='1'
if(shots)mkdirSync(shots,{recursive:true})
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,locale:lang,reducedMotion:'reduce',
    viewport:{width:667,height:375}})
  await ctx.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}))
  const page=await ctx.newPage(),errors=[]
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  const shot=async name=>{if(shots)await page.screenshot({path:join(shots,name+'.png')})}
  const frames=async(n=3)=>page.evaluate(async n=>{while(n--)await new Promise(requestAnimationFrame)},n)
  page.setDefaultTimeout(70000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'&&/WebGL|GL_INVALID|Shader|THREE/.test(m.text()))errors.push(m.text().slice(0,140))
  })
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'detached'})
  console.log(browser.browserType().name(),browser.version(),lang,await page.locator('.version').innerText())
  if(offline){
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    await checkNetwork(page,true)
    await ctx.setOffline(true)
    await checkNetwork(page,false)
  }
  const begin=page.locator('.begin')
  const frozen=page.locator('#recovery')
  const lose=async()=>{
    await page.evaluate(()=>{
      const gl=document.querySelector('#game').getContext('webgl2')
      window.breakView=gl.getExtension('WEBGL_lose_context')
      if(!window.breakView)throw Error('Context loss extension not available')
      window.breakView.loseContext()
    })
    await frozen.waitFor()
    assert.equal(await page.locator('#ui').evaluate(node=>node.inert),true)
    assert.ok(await page.evaluate(()=>document.querySelector('#game').getContext('webgl2').isContextLost()))
  }
  const restore=async()=>{
    await page.evaluate(()=>window.breakView.restoreContext())
    await frozen.waitFor({state:'detached'})
    await frames()
    assert.ok(await page.evaluate(()=>!!window.breakView&&!document.querySelector('#ui').inert&&
      !document.querySelector('#game').getContext('webgl2').isContextLost()))
  }
  assert.equal(await save(),null)
  await lose()
  await page.keyboard.press('Enter')
  await page.touchscreen.tap(122,212)
  await frames()
  await restore()
  assert.equal(await save(),null,'A title interruption must leave the save alone')
  await begin.tap()
  await page.waitForSelector('#hud')
  await frames()
  await shot('village')
  if(quota){
    await page.evaluate(()=>{
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(key.startsWith('milky-odyssey:journey'))throw new DOMException('No space','QuotaExceededError')
        return write.call(this,key,value)
      }
      window.writable=()=>{Storage.prototype.setItem=write}
    })
  }
  const spawn=await save()
  await page.keyboard.down('w')
  await frames(3)
  await lose()
  const before=await save()
  assert.ok(before.started)
  if(!quota)assert.ok(before.at.z<spawn.at.z,'Interruption should checkpoint a moving player')
  await page.waitForTimeout(1350)
  await page.keyboard.press('Escape')
  await page.keyboard.up('w')
  await page.setViewportSize({width:375,height:667})
  await frames()
  await shot('interruption')
  if(quota){
    const retry=frozen.locator('button')
    await retry.waitFor()
    const warning=await page.locator('#alert').textContent()
    assert.ok(warning&&(await frozen.textContent()).includes(warning),'Expose the save failure before offering a reload')
    assert.ok(await retry.evaluate(button=>{
      const r=button.getBoundingClientRect()
      return r.top>0&&r.bottom<=innerHeight&&button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }))
    await shot('retry')
    await page.evaluate(()=>window.writable())
  }
  assert.deepEqual(await save(),before,'No travel, items or autosave while the picture is missing')
  await restore()
  assert.deepEqual(await save(),before,'The same pause snapshot must survive recovery')
  const actual=await page.evaluate(()=>{
    const canvas=document.querySelector('#game')
    return [document.documentElement.lang,document.querySelector('#ui').dataset.mode,
      document.querySelector('#overlay').dataset.page,canvas.clientWidth,canvas.clientHeight,
      Math.abs(canvas.width/canvas.height-375/667)<.005,scrollX,scrollY]
  })
  assert.deepEqual(actual,[lang,'paused','menu',375,667,true,0,0])
  if(quota)assert.ok(await page.locator('#alert').evaluate(el=>{
    const menu=document.querySelector('#overlay .panel').getBoundingClientRect()
    const warning=el.getBoundingClientRect()
    return warning.height>0&&menu.bottom<=warning.top&&warning.bottom<=innerHeight
  }),'Storage warning must remain readable below the pause menu')
  await shot('paused')
  await page.locator('#content [data-do=close]').tap()
  await page.waitForSelector('#hud')
  await frames(5)
  await shot('continued')
  await page.keyboard.down('s')
  await frames(10)
  await page.keyboard.up('s')
  await page.locator('#hud [data-do=menu]').tap()
  await page.waitForSelector('#overlay')
  const after=await save()
  assert.ok(after.at.z>before.at.z+.12,'Fresh input should move the hero')
  if(quota){
    assert.ok(after.updatedAt>before.updatedAt,'Saving should work again when space is available')
    assert.ok(await page.locator('#alert').isHidden(),'Clear the warning after the next successful save')
  }
  if(offline)await checkNetwork(page,false)
  assert.deepEqual(errors,[])
  console.log('Title, loss in motion, rotation, pause and fresh input passed',before.at,after.at)
}finally{await browser.close()}
