import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

const folder=process.env.CHECKPOINTS
const save=JSON.parse(readFileSync(join(folder,'after-home.json'),'utf8'))
const first=Number(process.env.FIRST||0),last=Number(process.env.LAST||6)
const width=Number(process.env.WIDTH||844),height=Number(process.env.HEIGHT||390)
const out=process.env.SHOTS
const routes=[[],[[-6,24],[-9,11],[-6,4]],[[0,22]],[],[],[],[]]
assert.ok(save.flags.includes('r6/meal')&&save.visits.length===7)
if(out)mkdirSync(out,{recursive:true})
save.settings.quality=Number(process.env.QUALITY??1)
await withGame(async(page,shot,ctx)=>{
  const click=id=>page.locator('[data-do="'+id+'"]:visible').first().tap()
  const screen=async name=>{
    if(!out)return
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(document.querySelector('#overlay').getAnimations().map(a=>a.finished));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
    await page.screenshot({path:join(out,name+'.png'),animations:'disabled'})
  }
  await page.evaluate(controls)
  await page.locator('.begin').tap()
  const pointer=await ctx.newCDPSession(page)
  const touch=(type,x,y)=>pointer.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]})
  const markCount=()=>page.evaluate(()=>game.saveData.found.filter(id=>/^photo\/[0-6]$/.test(id)).length)
  const state=()=>page.evaluate(()=>[game.played,game.elapsed,...game.motor.position.toArray(),game.camera.yaw,game.camera.pitch,game.camera.zoom,
    ...game.display.camera.position.toArray(),...game.display.camera.quaternion.toArray(),game.display.camera.fov,game.hero.root.visible,game.party.buddy?.root.visible])
  for(let i=first;i<=last;i++){
    if(i){
      await page.evaluate(()=>v.tick(23))
      await click('menu')
      await click('routes')
      await click('ride:'+i)
      await page.waitForFunction(i=>game.ui.mode==='playing'&&game.here===i,i)
    }
    if(i===0&&out){
      await page.evaluate(()=>{
        v.tick(12)
        const p=game.motor.position,a=v.point('tripod')
        game.camera.reset(Math.atan2(p.x-a.x,p.z-a.z)-.16)
      })
      await shot('courier',.26)
    }
    await page.evaluate(route=>{
      const g=game
      v.tick(37)
      g.village.animate(g.elapsed,.1)
      v.path(...route)
      v.walk('tripod',1.44)
      if(!g.village.active&&g.fight.activeFight){v.skirmish();v.walk('tripod',1.44)}
      v.check(g.village.active?.id==='tripod','Approach')
      const p=g.motor.position,a=v.point('tripod')
      g.camera.reset(Math.atan2(p.x-a.x,p.z-a.z)+.78)
      g.village.animate(g.elapsed,.1)
    },routes[i])
    console.log('Approached tripod on foot',i,await page.evaluate(()=>game.motor.position.toArray()))
    await shot('stand'+i,.51)
    const prior=await state(),funds=await page.evaluate(()=>game.saveData.coins)
    await click('interact')
    await page.waitForSelector('#glass')
    assert.equal(await page.locator('#snap').getAttribute('aria-disabled'),'true')
    if(i===first){
      await screen('finder')
      await page.evaluate(()=>game.command('snap'))
      assert.equal(await markCount(),0)
    }
    const k=Math.max(256,Math.min(width,height))*1.16/1.17/save.settings.sensitivity
    await touch('touchStart',width*.5,height*.5)
    await touch('touchMove',width*.5+(i%2?-.34:.34)*k,height*.5-.125*k)
    await touch('touchEnd')
    await page.waitForSelector('#glass.framed',{timeout:12000})
    await screen('aim'+i)
    if(out)console.log('Rendered',i,await page.evaluate(()=>{
      const {calls,triangles}=game.display.renderer.info.render
      return {calls,triangles}
    }))
    await click('snap')
    try{await page.waitForSelector('#printSide img',{timeout:8000})}catch(error){
      console.log(await page.evaluate(()=>[game.ui.page,game.photo.busy,document.querySelector('#content').innerText]))
      await screen('problem')
      throw error
    }
    await page.waitForFunction(()=>document.querySelector('#filing').textContent.includes('已收進'),null,{timeout:10000})
    await screen('letter'+i)
    if(out){
      const image=await page.evaluate(async()=>{
        const src=await (await fetch(document.querySelector('#printSide img').src)).blob()
        return new Promise((resolve,reject)=>{
          const reader=new FileReader()
          reader.onerror=reject
          reader.onload=()=>resolve(reader.result.split(',')[1])
          reader.readAsDataURL(src)
        })
      })
      assert.ok(image.length>8000)
      writeFileSync(join(out,'print'+i+'.jpg'),Buffer.from(image,'base64'))
    }
    assert.equal(await markCount(),i-first+1)
    const coins=await page.evaluate(()=>game.saveData.coins)
    assert.equal(coins-funds,i-first===6?63:9)
    await click('leaveLens')
    assert.deepEqual(await state(),prior)
    assert.equal(await page.evaluate(()=>game.ui.mode),'playing')
    console.log('Saved photo',i,coins-funds)
  }
  await click('menu');await click('postbox')
  await page.waitForFunction(n=>document.querySelectorAll('.proof img').length===n,last-first+1)
  await screen('album')
  if(first>0||last<6)return
  await page.locator('[data-do="letter:6"]').tap()
  await page.waitForSelector('#printSide img')
  await screen('final')
  const journey=await page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  assert.ok(journey.found.includes('photo/set'))
  assert.ok(JSON.stringify(journey).length<10000)
  writeFileSync(join(folder,'after-photos.json'),JSON.stringify(journey))
  await page.reload()
  await page.waitForSelector('#load',{state:'detached'})
  await page.locator('.begin').tap()
  await page.waitForSelector('#hud:visible')
  await click('menu');await click('postbox')
  await page.waitForFunction(()=>document.querySelectorAll('.proof img').length===7)
  assert.equal(await markCount(),7)
  console.log('Seven scenic shots, seven stamps, persistent local album after reload')
},{save,viewport:{width,height}})
