import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'

// Advance the game's normal poll, simulation and chase-camera frame at 60 Hz.
// The paired sticks can return to rest at different times.
await withGame(async page=>{
  const r=await page.evaluate(async()=>{
    const g=game,c=g.camera,h=g.input
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=()=>0
    await new Promise(raf)
    g.display.sample=()=>true
    g.display.draw=()=>{}
    g.world.mirror.render=()=>{}
    let time=300
    g.last=0
    const pad={id:'Joy-Con (L/R) Extended Gamepad',index:1,mapping:'standard',connected:true,
      axes:[.16,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[null,pad.connected?pad:null]})
    function tick(n=1){while(n-->0)g.tick(time+=1000/60+.00001)}
    function press(i){
      pad.buttons[i].pressed=true;tick()
      pad.buttons[i].pressed=false;tick()
    }
    function sample(axes,n=12){
      pad.axes=axes
      const yaw=c.yaw,pitch=c.pitch,q=c.view.quaternion.clone(),pos=g.motor.position.clone()
      tick(n)
      return {yaw:c.yaw-yaw,pitch:c.pitch-pitch,view:q.angleTo(c.view.quaternion),
        walk:pos.distanceTo(g.motor.position),x:h.x,z:h.z}
    }
    const rest=[0,0,0,0]
    const left=[0,-1,0,0],right=[0,0,1,0],both=[0,-1,1,0]
    const result={}
    g.revealTitle()
    tick(2);press(0)
    result.start=g.ui.mode
    result.first=sample([.16,0,1,0])
    sample(rest,2)
    result.horizontal=sample([0,0,-1,0])
    result.vertical=sample([0,0,0,1])
    result.return=sample([0,0,0,-1])
    result.walk=sample(both)
    sample(left,2)
    press(9)
    result.paused=g.ui.mode
    press(1)
    result.resumed=g.ui.mode
    result.menu=sample(both)
    // Both were held at this interruption. Release the left, then the right,
    // without a single frame where both started at the centre.
    const blur=()=>{
      window.dispatchEvent(new Event('blur'))
      window.dispatchEvent(new Event('focus'))
    }
    blur()
    result.held=sample(both)
    sample(right,1)
    result.freshLeft=sample(both)
    sample(left,1)
    result.staggered=sample(both)
    sample(right,2);blur()
    result.freshWalk=sample(both)
    result.reversed=sample([0,0,-1,0])
    sample([0,0,.09,.1],1)
    result.afterRest=sample(right)
    sample(left,1)
    g.suspend()
    press(1)
    result.afterSuspend=sample([0,-1,0,.7])
    blur()
    pad.connected=false;tick()
    pad.connected=true
    result.reconnected=sample(both)
    sample(rest,8)
    press(10)
    result.centerError=Math.abs(Math.sin((c.yaw-g.motor.facing+Math.PI)/2))
    result.afterCenter=sample(right)
    sample(rest,2)
    const foe=g.fight.foes.at(-1)
    g.motor.reset({x:foe.position.x,z:foe.position.z+8})
    c.reset()
    press(11)
    result.locked=!!g.fight.lock
    const targetError=()=>{
      const p=g.motor.position,t=g.fight.lock.position
      return Math.abs(Math.sin((c.yaw-Math.atan2(p.x-t.x,p.z-t.z))/2))
    }
    sample(right,10)
    result.heldError=targetError()
    sample(rest,16)
    result.settledError=targetError()
    press(11)
    result.unlocked=!g.fight.lock
    result.free=sample(right)
    return result
  })
  console.log('Paired controller at 60 Hz',JSON.stringify(r))
  assert.deepEqual([r.start,r.paused,r.resumed],['playing','paused','playing'])
  assert.ok(r.horizontal.yaw>.3&&r.horizontal.view>.25)
  assert.ok(r.vertical.pitch>.2&&r.vertical.view>.15&&r.return.pitch<-.2)
  assert.ok(r.walk.walk>.25&&r.walk.yaw<-.3&&r.walk.view>.25)
  assert.ok(r.centerError<.001&&r.afterCenter.yaw<-.3&&r.afterCenter.view>.25)
  assert.ok(r.locked&&r.settledError<r.heldError,'A locked view returns to the target')
  assert.ok(r.unlocked&&r.free.yaw<-.3&&r.free.view>.25)
  assert.ok(r.reconnected.yaw<-.3&&r.reconnected.z===-1)
  assert.equal(r.first.walk,0)
  assert.ok(r.first.yaw<-.3&&r.first.view>.25,'New camera input at launch')
  assert.ok(r.menu.yaw<-.3&&r.menu.z===0,'New camera input after the journal')
  assert.ok(r.held.z===0&&r.held.yaw===0,'Both sticks must wait after blur if both were held')
  for(const move of [r.freshLeft,r.freshWalk])assert.ok(move.z===-1&&move.yaw===0)
  assert.equal(r.reversed.yaw,0,'Direction reversal alone is not a release')
  assert.ok(r.staggered.z===-1&&r.staggered.yaw<-.3)
  assert.ok(r.afterRest.yaw<-.3&&r.afterSuspend.pitch>.1&&r.afterSuspend.z===0)
},{touch:false,viewport:{width:960,height:540}})
