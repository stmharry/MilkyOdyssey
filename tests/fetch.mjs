import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'

const tiny=process.env.TINY==='1'
const settings=tiny?{rightStick:true,largeActions:true,largeText:true,reduced:true,quality:0}:{quality:2}
const save={schema:6,started:true,region:0,at:{x:-15.68,z:36.25,yaw:.18},settings,
  lead:'frog',partner:'dog',party:['frog','egg','dog'],bonds:{dog:9},
  flags:['met','well','bellStart','mill','echo','boss0','rescued0','chapter0','post'],
  found:['nose0/2','nose0/1','nose0/0','boss0'],coins:123}
const viewport=tiny?{width:568,height:320}:{width:844,height:390}
await withGame(async(page,shot,context)=>{
  const cdp=await context.newCDPSession(page)
  const send=async(type,...touchPoints)=>{
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    if(type==='touchMove')await page.evaluate(()=>new Promise(requestAnimationFrame))
  }
  await page.locator('.begin').tap()
  await page.evaluate(()=>{
    const g=game
    const raf=window.requestAnimationFrame,draw=g.draw.bind(g)
    let t=5000
    g.last=0
    window.advance=(n,until)=>{
      const before=g.display.sample
      try{
        g.draw=dt=>{
          const d=g.display.draw,m=g.world.mirror.render
          g.display.draw=()=>{};g.world.mirror.render=()=>{}
          try{draw(dt)}finally{g.display.draw=d;g.world.mirror.render=m}
        }
        window.requestAnimationFrame=()=>0
        g.display.sample=()=>true
        for(let i=0;i<n;i++){
          g.tick(t+=1000/60+.00001)
          if(until&&(g.village.fetch.phase===until||g.ui.mode===until))break
        }
        const f=g.village.fetch,p=g.motor.position
        return {x:p.x,z:p.z,yaw:g.camera.yaw,phase:f.phase,who:g.village.active?.id,
          trace:g.party.trace?.id,bed:f.bed?.id,charge:f.power,age:f.age,
          mode:g.ui.mode,active:g.fight.active,coins:g.saveData.coins,bond:g.saveData.bonds.dog,flags:g.saveData.flags,found:g.saveData.found}
      }finally{g.display.sample=before;window.requestAnimationFrame=raf;g.draw=draw}
    }
  })
  const tick=(n,until)=>page.evaluate(([n,u])=>window.advance(n,u),[n,until])
  const view=async(name,n=0)=>{
    const r=await tick(n)
    console.log(name,r.phase,r.mode,+r.age.toFixed(2),r.bed,r.coins,r.x.toFixed(2),r.z.toFixed(2))
    await shot(name,0)
    return r
  }
  const next=async(index=-1)=>{
    await page.locator('[data-line="'+index+'"]').tap()
    return tick(7)
  }
  const state=await tick(8)
  assert.equal(state.who,'twig',JSON.stringify(state))
  await page.keyboard.press('r')
  assert.equal((await tick(4)).trace,'twig')
  await view('stump',18)
  await page.locator('[data-do=interact]').tap()
  await view('letter',49)
  await next()
  await view('branch',56)
  await next()
  await view('face',31)
  await next()
  await view('offer',24)
  await next(0)
  const play=await next()
  assert.equal(play.phase,'wind')
  assert.equal(play.trace,undefined)
  await view('wind',18)
  await view('launch',56)
  await page.keyboard.down('w')
  await view('out',33)
  const caught=await tick(72,'carry')
  await page.keyboard.up('w')
  assert.equal(caught.phase,'carry',JSON.stringify(caught))
  await view('found',6)
  await page.keyboard.down('s')
  await view('carry',29)
  const ready=await tick(78,'ready')
  await page.keyboard.up('s')
  assert.equal(ready.phase,'ready',JSON.stringify(ready))
  assert.ok(ready.flags.includes('twigBack'))
  await view('ready',28)
  const a=await page.locator('[data-action=attack]').boundingBox()
  const finger={id:31,x:a.x+a.width/2,y:a.y+a.height/2,force:.7}
  await send('touchStart',finger)
  const interrupted=await tick(26)
  assert.ok(interrupted.charge>.37&&!interrupted.active)
  await send('touchCancel')
  assert.equal((await tick(3)).phase,'ready')
  assert.equal((await tick(3)).charge,0)
  await send('touchStart',finger)
  await tick(3)
  await send('touchEnd')
  assert.equal((await tick(1)).phase,'throw')
  await view('release',8)
  await view('chase',27)
  const flying=await view('leap',23)
  assert.equal(flying.bed,'petal/0')
  await view('retrieve',27)
  const ending=await tick(180,'scene')
  assert.equal(ending.mode,'scene',JSON.stringify(ending))
  await view('reply',84)
  await next()
  await view('stay',27)
  await next()
  await view('laugh',36)
  await next()
  await view('postmark',43)
  await next()
  await next()
  const cleared=await next(0)
  assert.ok(cleared.flags.includes('fetch'))
  assert.equal(cleared.coins,168)
  assert.equal(cleared.bond,13)
  assert.equal(cleared.phase,'ready')
  await page.keyboard.press('j')
  const repeated=await tick(179,'ready')
  assert.equal(repeated.coins,cleared.coins)
  assert.equal(repeated.phase,'ready')
  const medium=await page.evaluate(()=>{game.camera.yaw-=.647;return window.advance(1)})
  assert.ok(!medium.bed)
  await page.keyboard.down('j')
  assert.equal((await view('aim',37)).bed,'petal/1')
  await page.keyboard.up('j')
  assert.equal((await tick(1)).phase,'throw')
  const red=await tick(225,'ready')
  assert.equal(red.coins,177,JSON.stringify(red))
  assert.equal(red.phase,'ready')
  await send('touchStart',finger)
  const target={...finger,x:finger.x-(.812*Math.max(380,viewport.height)/2.7+8)}
  if(tiny){
    const look={...finger,id:32,x:276,y:111}
    await send('touchStart',finger,look)
    await send('touchMove',finger,{...look,x:look.x-.812*380/2.7})
  }else await send('touchMove',target)
  const full=await view('far',72)
  assert.ok(full.bed==='petal/2'&&full.charge===1&&!full.active,JSON.stringify(full))
  await send('touchEnd')
  assert.equal((await tick(1)).phase,'throw')
  await view('sprint',34)
  await view('gold',27)
  assert.equal((await tick(234,'scene')).mode,'scene')
  await view('flowers',80)
  await next()
  await view('bouquet',49)
  await page.locator('[data-line=skip]').tap()
  await tick(9)
  const last=await next(1)
  assert.equal(last.phase,'rest')
  assert.equal(last.coins,186)
  assert.equal(last.found.filter(k=>k.startsWith('petal/')).length,3)
  assert.ok(last.bond>=15)
  await view('home',36)
  await page.keyboard.press('e')
  assert.equal((await tick(5)).phase,'ready')
  await page.keyboard.down('w')
  const gone=await tick(164,'rest')
  await page.keyboard.up('w')
  assert.equal(gone.phase,'rest',JSON.stringify(gone))
  await page.keyboard.down('j')
  const normal=await tick(4)
  await page.keyboard.up('j')
  assert.equal(normal.active,'jab')
  await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide')))
  await page.reload()
  await page.waitForFunction(()=>window.game?.display)
  await page.evaluate(()=>{game.display.sample=()=>false;window.renderFrame=dt=>game.draw(dt)})
  await page.waitForSelector('#load',{state:'detached'})
  await page.locator('.begin').tap()
  const posted=await page.evaluate(()=>{
    const g=game,site=g.village.get('twig').root
    const flowers=site.getObjectByName('三種花')
    g.motor.reset({x:-15.68,z:36.25})
    g.camera.reset(.026);g.camera.pitch=.414;g.camera.zoom=4.82
    g.party.place()
    return {held:flowers?.visible,coins:g.saveData.coins,phase:g.village.fetch.phase}
  })
  assert.deepEqual(posted,{held:true,coins:186,phase:'rest'})
  await shot('kept',.22)
  console.log('Control, aiming, return, all three flower rewards, repeat, departure and keepsake reload passed')
},{save,viewport})
