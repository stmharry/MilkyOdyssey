import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'

const out=process.env.SHOTS
if(out)mkdirSync(out,{recursive:true})
const width=Number(process.env.WIDTH||812),height=Number(process.env.HEIGHT||375)
const save={schema:6,started:true,flags:[],at:{x:1.25,z:26,yaw:0},settings:{quality:1,reduced:true,sound:false}}
await withGame(async(page,shot,ctx)=>{
  const tap=id=>page.locator('[data-do="'+id+'"]:visible').first().tap()
  const still=async name=>{
    if(!out)return
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all(document.querySelector('#overlay').getAnimations().map(a=>a.finished))
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    })
    await page.screenshot({path:resolve(out,name+'.png'),animations:'disabled'})
  }
  const doc=()=>page.evaluate(()=>[...game.motor.position.toArray(),game.elapsed,game.camera.yaw,game.camera.pitch,
    game.camera.zoom,game.played,game.saveData.coins,game.fight.health,game.hero.root.rotation.y,game.motor.grounded])
  const cdp=await ctx.newCDPSession(page)
  const send=async(type,...touchPoints)=>{
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await page.evaluate(()=>new Promise(requestAnimationFrame))
  }
  const pt=(x,y,id)=>({x,y,id,radiusX:4,radiusY:4,force:.7})
  const mode=()=>page.evaluate(()=>game.ui.page)
  await page.locator('.begin').tap()
  await page.evaluate(()=>{
    frameLogic(45)
    window.renderFrame(.01)
    game.input.tap('jump');frameLogic(9)
    window.renderFrame(.03)
  })
  const original=await doc()
  assert.equal(original.at(-1),false)
  await tap('menu');await tap('postbox')
  assert.equal(await page.locator('.mail:disabled').count(),6)
  await tap('letter:0');await still('where')
  await page.keyboard.press('Escape')
  assert.equal(await mode(),'postbox')
  await tap('freelens')
  await still('default')
  const x=width/2,y=height/2
  await send('touchStart',pt(x-60,y,1))
  await send('touchStart',pt(x-60,y,1),pt(x+60,y,2))
  await send('touchMove',pt(x-80,y,1),pt(x+80,y,2))
  await send('touchEnd')
  await page.waitForFunction(()=>parseFloat(document.getElementById('focal').innerText)>1.13)
  await page.keyboard.press('c')
  await page.waitForFunction(()=>document.getElementById('focal').textContent==='1.0×')
  // Orbit to the opposite side, with the physical jump frozen in place.
  const orbit=await page.evaluate(()=>{
    const r=game.photo.rig
    const aim=-game.motor.facing
    const theta=aim-r.yaw
    const scale=Math.max(256,Math.min(innerWidth,innerHeight))/1.17
    return {x:Math.atan2(Math.sin(theta),Math.cos(theta))*scale,y:(.026-r.pitch)*scale}
  })
  const steps=Math.max(1,Math.ceil(Math.abs(orbit.x)/(width*.49)))
  const dx=orbit.x/steps,dy=orbit.y/steps
  for(let i=0;i<steps;i++){
    const start=pt(x-dx*.5,y-dy*.5,3)
    await send('touchStart',start)
    await send('touchMove',pt(x+dx*.5,y+dy*.5,3))
    await send('touchEnd')
  }
  await page.mouse.move(x,y)
  await page.mouse.wheel(0,-45)
  await page.waitForFunction(()=>parseFloat(document.getElementById('focal').innerText)>1)
  await page.keyboard.press('q')
  await page.waitForSelector('[data-do=softLens][aria-pressed=true]')
  await still('portrait')
  await page.keyboard.press('Space')
  await page.waitForSelector('#printSide img')
  await still('souvenir')
  const [_download]=await Promise.all([page.waitForEvent('download'),tap('savePrint')])
  assert.match(_download.suggestedFilename(),/隨手拍.*jpg/)
  if(out)await _download.saveAs(resolve(out,'leap.jpg'))
  await tap('againLens')
  assert.equal(await mode(),'finder')
  // Real keyboard events and a simulated standard pad take the same path
  // as a controller connected halfway through an existing touch session.
  const orientation=()=>page.evaluate(()=>game.display.camera.quaternion.toArray())
  const before=await orientation()
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(q=>game.display.camera.quaternion.toArray().some((v,i)=>Math.abs(v-q[i])>.018),before)
  await page.keyboard.up('ArrowRight')
  const after=await orientation()
  await page.evaluate(()=>{
    const pad=window.pad={id:'Joy-Con (L/R) Extended Gamepad',connected:true,mapping:'standard',axes:[0,0,.93,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
  })
  await page.waitForFunction(q=>game.display.camera.quaternion.toArray().some((v,i)=>Math.abs(v-q[i])>.02),after)
  const help=pattern=>page.waitForFunction(s=>document.getElementById('expose').textContent.includes(s),pattern)
  await help('L / R 變焦　A 拍照')
  await page.evaluate(()=>{pad.axes.fill(0);pad.id='Nintendo Switch Joy-Con (L/R)'})
  await help('L / R 變焦　B 拍照')
  await page.evaluate(()=>{pad.connected=false})
  await help('雙指縮放')
  await page.evaluate(()=>{pad.connected=true;pad.id='Joy-Con (L/R) Extended Gamepad';pad.buttons[4].pressed=true})
  await help('L / R 變焦　A 拍照')
  await page.waitForFunction(()=>parseFloat(document.getElementById('focal').innerText)<1)
  await page.evaluate(()=>{pad.buttons[4].pressed=false;pad.buttons[1].pressed=true})
  await page.waitForSelector('[data-page=postbox]')
  await page.evaluate(()=>{pad.buttons[1].pressed=false})
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  assert.equal(await mode(),'')
  assert.deepEqual(await doc(),original)
  const final=await page.evaluate(()=>{
    frameLogic(75)
    return [game.motor.grounded,game.ui.mode,game.saveData.found.filter(k=>k.startsWith('photo/'))]
  })
  assert.deepEqual(final,[true,'playing',[]])
  console.log('Jump preserved across pinch, orbit, portrait, download, keyboard and pad. No stamp from a handheld shot.')
},{save,viewport:{width,height}})
