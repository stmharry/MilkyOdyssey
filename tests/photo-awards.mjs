import assert from 'node:assert/strict'
import {webkit} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

// Development build. Freeze the simulation to stage each pose, then drive
// only the real finder gestures, zoom buttons and shutter.
const out=process.env.SHOTS
if(out)mkdirSync(out,{recursive:true})
const browser=await webkit.launch({executablePath:process.env.WEBKIT_BIN||undefined})
try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,locale:'zh-TW'})
  page.setDefaultTimeout(40000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  const tap=id=>page.locator('[data-do="'+id+'"]:visible').first().tap()
  await page.addInitScript(()=>localStorage.setItem('milky-odyssey:journey',JSON.stringify({
    schema:6,started:true,flags:['met'],at:{x:1.25,z:26,yaw:0},party:['frog','egg','dog','veil'],
    lead:'egg',partner:'frog',settings:{sound:false,quality:1,reduced:true,sensitivity:1},
  })))
  await page.goto(process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/',{timeout:150000})
  await page.waitForSelector('#load',{state:'detached',timeout:150000})
  await page.evaluate(()=>{
    game.display.sample=()=>false
    window.earned=[]
    const earn=game.awards.earn.bind(game.awards)
    game.awards.earn=id=>{
      if(id.startsWith('photo-'))earned.push(id)
      return earn(id)
    }
  })
  await page.locator('.begin').tap()
  async function pose(role){
    console.log('Staging',role)
    await page.evaluate(role=>{
      const g=game
      g.motor.reset({x:1.25,z:26})
      g.camera.reset(0)
      g.party.select('lead',role)
      if(role==='frog')g.party.select('partner','dog')
      if(role==='frog')g.input.tap('jump')
      for(let i=0;i<12;i++){g.simulate(1/60);g.input.end()}
      g.draw(.1)
    },role)
    await tap('menu');await tap('postbox');await tap('freelens')
  }
  async function drag(x,y){
    const n=Math.max(1,Math.ceil(Math.abs(x)/390),Math.ceil(Math.abs(y)/180))
    for(let i=0;i<n;i++){
      const dx=x/n/2,dy=y/n/2
      await page.mouse.move(422-dx,195-dy)
      await page.mouse.down()
      await page.mouse.move(422+dx,195+dy)
      await page.mouse.up()
    }
  }
  async function aim(front,pitch,zoom=0){
    const [x,y]=await page.evaluate(({front,pitch})=>{
      const r=game.photo.rig
      const a=(front?0:Math.PI)-game.motor.facing-r.yaw
      const k=innerHeight*r.zoom/1.17
      return [Math.atan2(Math.sin(a),Math.cos(a))*k,(pitch-r.pitch)*k]
    },{front,pitch})
    await drag(x,y)
    for(let i=0;i<zoom;i++)await tap('near')
  }
  const snap=async(name,expected)=>{
    const start=Date.now()
    console.log('Shutter',name,await page.evaluate(()=>[game.photo.rig.yaw,game.photo.rig.pitch,game.photo.rig.zoom]))
    if(name==='back')await tap('snap')
    else await page.keyboard.press('Space')
    await page.waitForFunction(()=>document.querySelector('#printSide img')?.naturalWidth>0)
    const got=await page.evaluate(()=>earned.splice(0))
    console.log(name,got,Date.now()-start+' ms')
    if(out){
      const bytes=await page.evaluate(async()=>{
        const img=document.querySelector('#printSide img')
        await img.decode()
        await document.fonts.ready
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        return Array.from(new Uint8Array(await (await fetch(img.src)).arrayBuffer()))
      })
      writeFileSync(join(out,name+'.jpg'),Buffer.from(bytes))
      await page.screenshot({path:join(out,name+'.png'),animations:'disabled'})
    }
    assert.deepEqual(got,expected?['photo-'+expected]:[])
  }
  const exit=async()=>{
    await tap('leaveLens')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await page.waitForSelector('#hud')
  }
  await pose('egg')
  await aim(true,.06)
  await snap('front')
  await tap('againLens')
  await aim(false,.12)
  await page.evaluate(()=>{
    const original=HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob=function(cb){
      HTMLCanvasElement.prototype.toBlob=original
      window.failed=true
      cb(null)
    }
  })
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>window.failed&&!game.photo.busy)
  console.log('Failed JPEG stayed in finder')
  assert.equal(await page.evaluate(()=>game.ui.page),'finder')
  assert.deepEqual(await page.evaluate(()=>earned),[])
  await snap('back','back')
  await exit()
  await pose('dog')
  await aim(true,.25,4)
  await snap('teeth','teeth')
  await exit()
  await pose('veil')
  await aim(true,0,1)
  await snap('neck','neck')
  await exit()
  await pose('frog')
  await aim(false,-.34)
  await snap('jump','fall')
  await exit()
  assert.deepEqual(await page.evaluate(()=>game.saveData.found.filter(k=>k.startsWith('photo/'))),[])
  await page.evaluate(()=>{
    const g=game
    g.motor.reset({x:7.96,z:22.54})
    g.party.place()
    g.village.near(g.motor.position)
    g.draw(.06)
  })
  await tap('interact')
  await page.waitForSelector('#glass')
  await page.keyboard.press('Space')
  assert.deepEqual(await page.evaluate(()=>earned),[])
  await drag(132,-48)
  await page.waitForSelector('#glass.framed')
  for(let i=0;i<5;i++)await tap('near')
  await page.waitForFunction(()=>document.querySelector('#focal')?.textContent==='3.0×')
  await snap('fan','fan')
  await page.waitForFunction(()=>document.querySelector('#filing')?.textContent.includes('已收進'))
  assert.ok(await page.evaluate(()=>game.saveData.found.includes('photo/0')))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
