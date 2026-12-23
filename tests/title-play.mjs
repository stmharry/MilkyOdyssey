import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {join} from 'node:path'

// No jump to animation state. All requests flow through the browser's
// event handlers and the running game's title branch of tick().
const small=!!process.env.SMALL,reduced=!!process.env.STILL
const [w,h]=small?[568,320]:[844,390]
const key='milky-odyssey:journey'
const resume={schema:6,started:true,seconds:241,coins:73,region:0,
  at:{x:-3.6,z:10.26,yaw:-.86},flags:['met'],party:['frog','egg'],lead:'egg',partner:'frog',
  found:['dew0/1'],settings:{reduced:true,quality:0,sound:false}}
await withGame(async (page,shot,context)=>{
  await page.evaluate(async()=>{
    const g=game,raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=()=>0
    await new Promise(raf)
    g.display.sample=()=>true
    const draw=g.display.draw.bind(g.display),mirror=g.world.mirror.render.bind(g.world.mirror)
    g.display.draw=()=>{}
    g.world.mirror.render=()=>{}
    window.paint=()=>{mirror(g.display.renderer,g.display.camera,g.display.quality,g.elapsed);draw()}
    const act=g.hero.animate.bind(g.hero)
    g.hero.animate=(dt,p)=>{window.pose={...p};act(dt,p)}
    window.pad={id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:false,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad],configurable:true})
    let now=300
    g.last=0
    window.step=(n=1)=>{for(let i=0;i<n;i++)g.tick(now+=1000/60+.00001)}
    window.push=(index,n=1)=>{
      pad.buttons[index].pressed=true;step(n)
      pad.buttons[index].pressed=false;step()
    }
    window.view=()=>{
      const root=g.hero.root.position
      return {x:root.x,z:root.z,shadow:Math.hypot(g.shadow.position.x-root.x,g.shadow.position.z-root.z),
        moved:Math.hypot(root.x-g.motor.position.x,root.z-g.motor.position.z),pose:window.pose,
        mode:g.ui.mode,page:g.ui.page,progress:JSON.stringify({...g.saveData,updatedAt:0,found:[]}),
        egg:document.querySelector('.sunEgg').style.rotate,found:g.saveData.found,
        tip:document.getElementById('playHint').textContent}
    }
    step(2)
  })
  const frame=(n=1)=>page.evaluate(n=>{step(n);return view()},n)
  const capture=async name=>{
    if(!process.env.SHOTS)return
    await page.evaluate(()=>paint())
    await page.screenshot({path:join(process.env.SHOTS,name+'.png'),animations:'disabled'})
  }
  const before=await frame()
  await capture('rest')
  const sx=w*.73,sy=h*.42
  const begin=await page.locator('.begin').boundingBox()
  const hint=await page.locator('#playHint').boundingBox()
  assert.ok(hint&&hint.y+hint.height<=h&&hint.x>begin.x+begin.width)
  assert.match(before.tip,/拖/)
  // Real captured mouse drag on both engines. End directly over Start.
  await page.mouse.move(sx,sy)
  await page.mouse.down()
  await page.mouse.move(begin.x+begin.width/2,begin.y+begin.height/2,{steps:4})
  const moved=await frame(22)
  assert.ok(moved.moved>.16&&moved.shadow<.001,JSON.stringify(moved))
  await capture('left')
  await page.mouse.up()
  assert.equal((await frame()).mode,'title')
  await page.touchscreen.tap(sx,sy)
  const punch=await frame(23)
  assert.ok(punch.pose.punch>.3)
  await capture('punch')
  const copy=await frame(23)
  assert.equal(!!copy.egg,!reduced)
  const inspect=await frame(27)
  assert.ok(inspect.pose.crouch>.9&&inspect.pose.glance>1)
  assert.equal(inspect.progress,before.progress)
  assert.deepEqual(inspect.found,[...before.found,'award/play-before'])
  await capture('inspect')
  assert.ok(await page.locator('#toast').textContent().then(t=>t.includes('還沒開始就玩起來了')))
  const stored=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  assert.equal(stored.started,reduced)
  assert.equal(stored.seconds,reduced?241:0)
  if(reduced)assert.deepEqual(stored.at,resume.at)
  await frame(98)
  await page.keyboard.down('d')
  assert.ok((await frame(26)).moved>.17)
  await page.keyboard.up('d')
  await page.keyboard.press('Shift')
  const roll=await frame(53)
  if(reduced)assert.ok(roll.pose.crouch>.8&&!roll.pose.roll)
  else assert.ok(roll.pose.roll>.47)
  await capture('roll')
  await frame(65)
  await page.keyboard.press('q')
  assert.equal((await frame(39)).pose.stance,'glide')
  await capture('flap')
  await page.locator('#cover [data-do=settings]').tap()
  const frozen=await frame()
  assert.equal(frozen.page,'settings')
  await page.keyboard.press('j')
  await page.keyboard.down('w')
  await frame(22)
  await page.keyboard.up('w')
  assert.equal((await frame()).page,'settings')
  await page.keyboard.press('Escape')
  const back=await frame(2)
  assert.equal(back.page,'')
  assert.ok(!back.egg&&!back.moved&&!back.pose.punch)
  if(!process.env.WEBKIT_BIN){
    const session=await context.newCDPSession(page)
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    const point=(x,y,id=7)=>({x,y,id})
    const drag=async(x,y,ex,ey,cancel=false)=>{
      await send('touchStart',point(x,y))
      await send('touchMove',point(ex,ey))
      await frame(4)
      await send(cancel?'touchCancel':'touchEnd')
    }
    await drag(sx,sy,sx,sy+74,true)
    const abort=await frame(52)
    assert.ok(!abort.pose.roll&&!abort.pose.crouch&&abort.mode==='title')
    await drag(sx,sy,begin.x+20,begin.y+10)
    assert.equal((await frame()).mode,'title')
    await drag(sx,sy+50,sx,sy-25)
    assert.equal((await frame(26)).pose.stance,'glide')
    await frame(100)
    await drag(sx,sy-20,sx,sy+53)
    const tactile=await frame(49)
    assert.ok(reduced?tactile.pose.crouch>.8:tactile.pose.roll>.42)
    await frame(100)
    assert.equal((await frame()).found.filter(id=>id==='award/play-before').length,1)
    // A finger that began in the scene before rotation cannot leave the
    // title actor walking or turn into a release over the Start button.
    await send('touchStart',point(sx,sy))
    await send('touchMove',point(sx-66,sy))
    await frame(8)
    await page.setViewportSize({width:h,height:w})
    await page.waitForFunction(()=>game.input.title.x===0&&game.input.title.z===0,undefined,{polling:20})
    await send('touchEnd')
    await page.setViewportSize({width:w,height:h})
    assert.equal((await frame(130)).mode,'title')
    await session.detach()
  }
  // An upward flick flaps. Escape and D-pad navigation still reach the
  // buttons. A held stick cannot keep walking during the first play frame.
  await page.mouse.move(sx,sy+68);await page.mouse.down()
  await page.mouse.move(sx,sy-21);await page.mouse.up()
  assert.equal((await frame(26)).pose.stance,'glide')
  await frame(110)
  const state=await page.evaluate(()=>{
    pad.connected=true
    pad.axes[0]=-.97;step(23)
    const walk=view()
    pad.axes[0]=0;step()
    push(7,22);const hit=view()
    push(3,32);const skill=view()
    push(1,51);const dodge=view()
    const focus=[]
    document.activeElement.blur()
    for(let i=0;i<3;i++){push(13);focus.push(document.activeElement.dataset.do)}
    push(0);const settings=game.ui.page
    push(1);const returned=game.ui.page
    push(12);push(12)
    const start=document.activeElement.dataset.do
    pad.axes[0]=.96;pad.buttons[2].pressed=true;step(21)
    push(0);step(36)
    const g=game
    const after={mode:g.ui.mode,page:g.ui.page,at:g.motor.position.toArray(),leader:g.party.leadId,
      active:g.fight.active,speed:g.motor.speed,charge:g.fight.charge,egg:view().egg}
    pad.buttons[2].pressed=false
    pad.axes[0]=0;step(2)
    pad.axes[1]=-1;step(16)
    const speed=g.motor.speed
    return {walk,hit,skill,dodge,focus,settings,returned,start,after,speed}
  })
  assert.ok(state.walk.moved>.17)
  assert.match(state.walk.tip,/X 揮拳.*B 翻身.*Y 飛/)
  assert.ok(state.hit.pose.punch>.3)
  assert.equal(state.skill.pose.stance,'glide')
  assert.equal(state.dodge.mode,'title')
  assert.deepEqual(state.focus,['begin','sound','settings'])
  assert.equal(state.settings,'settings')
  assert.equal(state.returned,'')
  assert.equal(state.start,'begin')
  assert.equal(state.after.mode,'playing')
  assert.equal(state.after.leader,reduced?'egg':'frog')
  assert.ok(Math.abs(state.after.at[0]-(reduced?resume.at.x:1.25))<.12)
  assert.ok(!state.after.active&&!state.after.speed&&!state.after.charge&&!state.after.egg)
  assert.ok(state.speed>1)
  console.log(w,'Title → gestures, poses, panel, Joy-Con and clean entry passed',state.after)
},{viewport:{width:w,height:h},save:reduced?resume:undefined})
