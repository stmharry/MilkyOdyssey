import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'

// A finger on the movement stick is the primary pointer. A simultaneous
// second tap on the HUD still needs to reach its button exactly once.
await withGame(async(page,shot,context)=>{
  const cdp=await context.newCDPSession(page)
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const route=async id=>{
    const b=await page.locator('#hud button[data-do="'+id+'"]').boundingBox()
    assert.ok(b?.width&&b.height,id+' must be visible')
    return {id:2,x:b.x+b.width/2,y:b.y+b.height/2}
  }
  await page.locator('.begin').tap()
  await page.evaluate(()=>{
    const g=game,command=g.command.bind(g)
    window.commandLog=[]
    g.command=id=>{commandLog.push(id);return command(id)}
    g.camera.orbit(.82,0)
    frameLogic(1)
  })
  const at=async()=>{
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    return page.evaluate(()=>({commands:commandLog.slice(),mode:game.ui.mode,page:game.ui.page,
      moving:!!document.querySelector('#stick.moving'),pressed:!!document.querySelector('.action.pressed')}))
  }
  const walk={x:93,y:208,id:1}
  const whileWalking=async(id,end='touchEnd')=>{
    const tap=await route(id)
    await send('touchStart',{...walk,y:269})
    await send('touchMove',walk)
    assert.equal((await at()).moving,true)
    await send('touchStart',walk,tap)
    if(end==='miss')await send('touchMove',walk,{...tap,y:tap.y+90})
    await send(end==='miss'?'touchEnd':end)
    const state=await at()
    assert.ok(!state.moving&&!state.pressed)
    return state
  }
  assert.deepEqual((await whileWalking('menu','touchCancel')).commands,[])
  assert.deepEqual((await whileWalking('menu','miss')).commands,[])
  const centered=await whileWalking('center')
  assert.deepEqual(centered.commands,['center'])
  // A browser which also emits a compatibility click must not reset twice.
  await page.locator('#hud [data-do=center]').dispatchEvent('click',{detail:1,bubbles:true})
  assert.deepEqual((await at()).commands,['center'])
  const pause=await whileWalking('menu')
  assert.deepEqual(pause.commands,['center','menu'])
  assert.equal(pause.mode,'paused')
  assert.equal(pause.page,'menu')
  await page.locator('#head button').tap()
  await page.evaluate(()=>{game.motor.reset({x:-9.7,z:-3.22});game.village.near(game.motor.position);game.hints()})
  const read=await whileWalking('interact')
  assert.equal(read.commands.filter(c=>c==='interact').length,1)
  console.log('Tapped center, menu and the river bell while held. Ignored drag-out and cancellation.',read.commands)
},{viewport:{width:812,height:375},save:{schema:6,started:true,flags:['met','well','bellStart']}})
