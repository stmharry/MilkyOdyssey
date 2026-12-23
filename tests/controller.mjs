import { withGame } from './harness.mjs'
import { strict as assert } from 'node:assert'

// Emulate the standard browser Gamepad mapping. Dispatch the same frame
// handler as a real controller, without waiting for physical display refresh.
await withGame(async page=>{
  const result=await page.evaluate(()=>{
    const g=game
    const pad={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    const shakes=[]
    pad.vibrationActuator={playEffect:(type,args)=>{shakes.push([type,args.duration]);return Promise.resolve('complete')},
      reset:()=>{shakes.push('reset');return Promise.resolve('complete')}}
    const raf=window.requestAnimationFrame
    const oldSample=g.display.sample,draw=g.display.draw,mirror=g.world.mirror.render
    const original=navigator.getGamepads
    let time=300
    const tick=()=>{
      time+=1000/60+.0001
      g.tick(time)
    }
    const tap=i=>{pad.buttons[i].pressed=true;tick();pad.buttons[i].pressed=false;tick()}
    const copy=()=>({...g.motor.position,yaw:g.camera.yaw,screen:g.ui.mode,panel:g.ui.page})
    const result={}
    try{
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pad.connected?[pad]:[]})
      window.requestAnimationFrame=()=>0
      g.display.sample=()=>true
      g.display.draw=()=>{}
      g.world.mirror.render=()=>{}
      g.last=0
      tap(0)
      result.start=copy()
      pad.axes=[-.03,.13,-.015,.053]
      for(let i=0;i<6;i++)tick()
      result.neutral=copy()
      pad.axes=[0,-.96,.44,.16]
      for(let i=0;i<44;i++)tick()
      pad.axes=[0,0,0,0]
      result.walk=copy()
      tap(0)
      result.air=!g.motor.grounded
      tap(8)
      result.map=copy()
      tap(1)
      result.back=copy()
      tap(9)
      result.menu=copy()
      tap(1)
      for(let i=0;i<66;i++)tick()
      g.input.haptics.enabled=true
      pad.buttons[2].pressed=true
      for(let i=0;i<85;i++)tick()
      result.attack=g.input.held('attack')
      result.charge=g.fight.charge
      result.gauge=document.querySelector('#windup').classList.contains('full')
      pad.connected=false;tick();tick()
      result.shakes=shakes
      result.interrupted=!g.fight.active&&!g.fight.charge
      result.released=!g.input.held('attack')&&!g.input.gamepad
      return result
    }finally{
      window.requestAnimationFrame=raf
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:original})
      g.display.sample=oldSample;g.display.draw=draw;g.world.mirror.render=mirror
    }
  })
  console.log('Synthetic standard controller',result)
  assert.equal(result.start.screen,'playing')
  assert.deepEqual(result.neutral,result.start)
  assert.ok(result.walk.z<result.start.z-2)
  assert.ok(Math.abs(result.walk.yaw)>.1)
  assert.ok(result.air&&result.attack&&result.released)
  assert.ok(result.charge>=1.02&&result.gauge&&result.interrupted)
  assert.deepEqual(result.shakes,[['dual-rumble',13],['dual-rumble',22],'reset'])
  assert.equal(result.map.panel,'map')
  assert.equal(result.back.screen,'playing')
  assert.equal(result.menu.panel,'menu')
},{touch:false,viewport:{width:960,height:540}})
