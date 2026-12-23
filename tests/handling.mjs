import { withGame } from './harness.mjs'
import { strict as assert } from 'node:assert'
import { alternate,changeHands,checkHands } from './hand-settings.mjs'

// Use actual browser touch identifiers and pointer capture. The fixed-step
// clock strips host compositor delays out of the charge and recovery windows.
await withGame(async(page,shot,context)=>{
  if(alternate)await changeHands(page)
  await page.locator('.begin').tap()
  if(alternate)await checkHands(page)
  const cdp=await context.newCDPSession(page)
  const send=async(type,...touchPoints)=>{
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    // Chromium can coalesce moves until the next refresh.
    if(type==='touchMove')await page.evaluate(()=>new Promise(requestAnimationFrame))
  }
  const touch=(x,y,id)=>({x,y,id,force:.68,radiusX:5,radiusY:5})
  const button=async(name,id)=>{
    const a=await page.locator('[data-action="'+name+'"]').boundingBox()
    return touch(Math.round(a.x+a.width*.5),Math.round(a.y+a.height*.5),id)
  }
  const tick=n=>page.evaluate(n=>window.advance(n),n)
  await page.evaluate(()=>{
    const g=game
    let t=4000
    g.last=0
    const raf=window.requestAnimationFrame
    const draw=g.draw.bind(g)
    window.advance=n=>{
      const before=g.display.sample
      try{
        g.draw=dt=>{const d=g.display.draw,m=g.world.mirror.render
          try{g.display.draw=()=>{};g.world.mirror.render=()=>{};draw(dt)}
          finally{g.display.draw=d;g.world.mirror.render=m}
        }
        window.requestAnimationFrame=()=>0
        g.display.sample=()=>true
        for(let i=0;i<n;i++)g.tick(t+=1000/60+.00001)
        const h=g.input,f=g.fight,p=g.motor.position
        return {x:p.x,z:p.z,yaw:g.camera.yaw,pitch:g.camera.pitch,speed:g.motor.speed,
          facing:g.motor.facing,move:f.active,charge:f.charge,air:!g.motor.grounded,hold:h.held('attack'),
          pressed:document.querySelectorAll('.action.pressed').length,stick:!!document.querySelector('#stick.moving')}
      }finally{g.display.sample=before;window.requestAnimationFrame=raf;g.draw=draw}
    }
  })
  const side=alternate?-1:1
  const thumb=touch(alternate?741:103,281,1),walk={...thumb,y:226},attack=await button('attack',2)
  const jump=await button('jump',2)
  const first=await tick(5)
  await send('touchStart',thumb)
  await send('touchMove',walk)
  await send('touchStart',walk,attack)
  const early=await tick(11)
  assert.equal(early.move,'jab')
  await send('touchMove',walk,{...attack,x:attack.x+2,y:attack.y-2})
  const charged=await tick(21)
  assert.ok(charged.z<first.z-.4&&charged.charge>.396&&charged.hold)
  assert.equal(charged.yaw,first.yaw,'resting finger moved camera')
  const slide={...attack,x:attack.x-116*side,y:attack.y-31}
  await send('touchMove',walk,slide)
  const aiming=await tick(14)
  console.log('Move and aim a charged punch',aiming)
  assert.ok(aiming.yaw*side>.5&&aiming.pitch<first.pitch-.04,'hold a punch and move the same thumb to aim')
  assert.ok(aiming.hold&&aiming.stick&&aiming.pressed===1)
  assert.equal(await page.locator('#windup.ready').isVisible(),true)
  const arc=await page.locator('#windup svg').boundingBox()
  assert.ok(arc.height>58&&arc.x>239&&arc.x+arc.width<605,'charge arc must clear both thumbs')
  assert.ok(alternate?arc.x>422:arc.x+arc.width<422,'charge arc belongs on the stick side')
  await shot('aiming',0)
  await tick(24)
  assert.equal(await page.locator('#windup.full').isVisible(),true)
  await shot('full',0)
  await send('touchEnd')
  const release=await tick(3)
  assert.ok(!release.hold&&!release.stick&&release.pressed===0)
  assert.equal(release.move,'heavy')
  assert.equal(await page.locator('#windup').isVisible(),false)
  assert.ok(Math.cos(release.facing-release.yaw-Math.PI)>.998)
  await tick(40)
  // The OS interrupted the gesture. Losing the finger should cancel a
  // held heavy punch rather than firing it on returning to the page.
  await send('touchStart',attack)
  await tick(39)
  await send('touchCancel')
  const cancel=await tick(2)
  assert.ok(!cancel.hold&&!cancel.pressed&&!cancel.charge&&!cancel.move)
  await send('touchStart',jump)
  await tick(8)
  await send('touchMove',{...jump,x:jump.x-72*side})
  const air=await tick(4)
  assert.ok(air.air&&(air.yaw-release.yaw)*side>.26)
  await send('touchEnd')
  await tick(57)
  await page.keyboard.down('KeyJ')
  await tick(37)
  await page.evaluate(()=>game.pause())
  await page.keyboard.up('KeyJ')
  await page.evaluate(()=>game.command('close'))
  const resumed=await tick(3)
  assert.ok(!resumed.charge&&!resumed.move)
  await page.mouse.move(389,214)
  await page.mouse.down({button:'right'})
  await tick(41)
  await page.mouse.move(444,210)
  const mouse=await tick(4)
  assert.ok(mouse.hold&&mouse.yaw<resumed.yaw-.21)
  await page.mouse.up({button:'right'})
  assert.equal((await tick(3)).move,'heavy')
  await tick(42)
  await page.mouse.down()
  await page.mouse.move(387,225)
  await page.mouse.up()
  assert.equal((await tick(2)).move,undefined,'camera drag attacked')
  await page.mouse.click(386,185)
  assert.equal((await tick(2)).move,'jab')
  await tick(39)
  await send('touchStart',thumb)
  await send('touchMove',walk)
  await send('touchStart',walk,attack)
  const held=await tick(42)
  assert.ok(held.hold&&held.stick&&held.charge>.4)
  await page.setViewportSize({width:390,height:844})
  await page.waitForFunction(()=>!document.querySelector('#stick.moving'))
  await send('touchEnd')
  const rotated=await tick(4)
  assert.ok(!rotated.hold&&!rotated.stick&&!rotated.pressed&&!rotated.charge&&!rotated.move,
    'Releasing a pre-rotation touch must not fire a charged attack')
  console.log('Release, cancellation, jumping orbit, pause and mouse press passed')
},{viewport:{width:844,height:390}})
