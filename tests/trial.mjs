import { withGame } from './harness.mjs'
import { strict as assert } from 'node:assert'
const flags=['met','bellStart','well','mill','echo','boss0','rescued0','chapter0']
const found=['monster0/0','monster0/1','monster0/2','boss0']
await withGame(async(page,shot)=>{
  await page.evaluate(()=>{
    const g=game
    g.command('begin')
    window.ask=()=>{
      g.motor.reset({x:-14.55,z:-19.07})
      frameLogic(2);g.command('interact')
      if(!g.director.current?.choices)throw Error('Missing trial offer')
    }
    ask()
    g.director.next(0)
    if(g.ui.mode!=='playing'||g.fight.boss)throw Error('Unexpected trial entry')
    ask()
  })
  await shot('invite')
  await page.evaluate(()=>{
    const g=game
    g.director.next(1)
    while(g.ui.mode==='scene')g.director.next()
    if(!g.fight.trial||!g.fight.boss||g.fight.boss.max!==446)throw Error('Missing rematch')
    frameLogic(65)
  })
  await shot('trial')
  const result=await page.evaluate(()=>{
    const g=game,f=g.fight,foe=f.boss,trial=f.trial
    const n=trial.ticks
    g.pause()
    frameLogic(90)
    if(n!==trial.ticks)throw Error('Pause changed time')
    g.command('close')
    let phase=1
    frameLogic(3000,i=>{
      if(!foe.alive||g.ui.mode!=='playing')return
      phase=Math.max(phase,foe.phase)
      const vx=foe.position.x-g.motor.position.x,vz=foe.position.z-g.motor.position.z
      const d=Math.hypot(vx,vz)
      const angle=Math.atan2(vx,vz)-g.camera.yaw
      g.input.x=d>3.01?Math.sin(angle):0
      g.input.z=d>3.01?Math.cos(angle):0
      if(d<4.45&&i%15===0)g.input.tap('attack')
      if(d<4&&f.skillTime<=0&&i%22===0)g.input.tap('skill')
      if(d<6&&g.party.cooldown<=0&&i%27===0)g.input.tap('partner')
      if(d<4&&g.party.fusion.ready)g.input.tap('fusion')
      if(foe.state==='wind'&&foe.delay<.17&&foe.delay>.11&&!g.motor.dodgeCooldown)g.input.tap('dodge')
    })
    g.input.x=g.input.z=0
    return {phase,result:trial.result,time:trial.ms,hurt:trial.hurt,coins:g.saveData.coins,record:g.saveData.fastest,
      crates:g.saveData.found.filter(id=>id.startsWith('crate')),flags:g.saveData.flags,removed:!f.foes.includes(foe)&&!f.boss,credit:g.saveData.found.filter(k=>k==='boss0').length}
  })
  console.log('Bell replay',result)
  assert.equal(result.phase,2)
  assert.equal(result.record,result.time)
  // A lunge near the southern edge can also break the single box by
  // the bell. Count its one-time pickup separately from the trial purse.
  if(result.crates.length)assert.deepEqual(result.crates,['crate0/4'])
  assert.equal(result.coins-9*result.crates.length,result.hurt?260:290)
  assert.equal(result.credit,1)
  assert.ok(result.flags.includes('rematch')&&result.removed)
  const second=await page.evaluate(()=>{
    const g=game
    ask();g.director.next(1)
    while(g.ui.mode==='scene')g.director.next()
    frameLogic(42)
    g.command('return')
    return {abandoned:!g.fight.trial&&!g.fight.boss,coins:g.saveData.coins,wins:g.saveData.trials}
  })
  assert.deepEqual(second,{abandoned:true,coins:result.coins,wins:1})
},{viewport:{width:844,height:390},save:{schema:4,started:true,flags,found,coins:200,skills:[2,2,2],talents:[2,1,2],
  inventory:['ladle','shell','straw'],gear:['ladle','shell','straw'],party:['frog','egg','dog'],partner:'egg'}})
