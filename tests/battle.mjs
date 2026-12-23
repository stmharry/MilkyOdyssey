import { withGame } from './harness.mjs'
import assert from 'node:assert/strict'
await withGame(async(page,shot)=>{
  const start=await page.evaluate(()=>{
    const g=game, f=g.fight
    g.command('begin')
    window.fightFrames=(frames,opts={})=>{
      let maxHits=0,finish=false,phase=1,dodges=0
      for(let i=0;i<frames;i++){
        if(g.ui.mode!=='playing')break
        const target=f.boss||f.target(14)
        if(!target||!target.alive)break
        const vx=target.position.x-g.motor.position.x,vz=target.position.z-g.motor.position.z
        const d=Math.hypot(vx,vz)
        const angle=Math.atan2(vx,vz)-g.camera.yaw
        g.input.x=d>target.radius+1.26?Math.sin(angle):0
        g.input.z=d>target.radius+1.26?Math.cos(angle):0
        if(d<target.radius+2.61&&i%15===0&&!opts.peace)g.input.tap('attack')
        if(d<4&&!opts.peace&&f.skillTime<=0&&i%22===0)g.input.tap('skill')
        if(!opts.still&&target.state==='wind'&&target.delay<.17&&target.delay>.11&&!g.motor.dodgeCooldown){
          g.input.tap('dodge');dodges++
        }
        frameLogic(1)
        if(f.active==='finish')finish=true
        maxHits=Math.max(maxHits,f.hits)
        phase=Math.max(phase,target.phase)
      }
      g.input.x=g.input.z=0
      return {maxHits,finish,phase,dodges,hp:f.health,boss:f.boss?.health,state:g.ui.mode}
    }
    const scout=f.foes[f.foes.length-1]
    g.motor.reset({x:scout.position.x,z:scout.position.z+1.6})
    for(let i=0;i<200&&!(scout.state==='wind'&&scout.delay<.17);i++)frameLogic(1)
    g.input.tap('dodge');frameLogic(1)
    if(!f.slowTime||!f.counter)throw Error('Perfect dodge did not trigger')
    frameLogic(40)
    if(f.health!==f.maxHP)throw Error('Damage on perfect dodge')
    f.clear()
    const barrel=f.crates[0].model
    g.motor.reset({x:barrel.position.x,z:barrel.position.z+2.02})
    g.input.tap('attack');frameLogic(20)
    if(barrel.visible)throw Error('Prop not broken')
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ'}))
    frameLogic(54)
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyJ'}))
    frameLogic(1)
    if(f.active!=='heavy')throw Error('Charge failed '+f.active)
    frameLogic(50)
    g.input.tap('jump');frameLogic(12)
    g.input.tap('attack');frameLogic(1)
    if(f.active!=='air')throw Error('Aerial failed')
    frameLogic(50)
    g.motor.reset({x:-14.8,z:-18.9})
    g.input.tap('lock');frameLogic(1)
    const lock=f.lock?.name
    return {lock,canBegin:f.canBegin(),coins:g.saveData.coins}
  })
  console.log(start)
  assert.ok(start.lock&&!start.canBegin)
  await shot('battle')
  const patrol=await page.evaluate(()=>{
    const g=game,f=g.fight
    const result=fightFrames(2200)
    return {...result,foes:f.foes.map(e=>[e.name,e.health,e.state]),canBegin:f.canBegin()}
  })
  console.log(patrol)
  assert.equal(patrol.state,'playing')
  assert.ok(patrol.canBegin)
  await page.evaluate(()=>{
    const g=game,f=g.fight
    g.motor.reset({x:-14.8,z:-19})
    frameLogic(2);g.command('interact')
    if(!f.boss)throw Error('Missing boss')
  })
  await shot('bell-boss')
  await page.evaluate(()=>{
    const f=game.fight
    while(game.ui.mode==='scene')game.director.next()
    fightFrames(116,{peace:true,still:true})
    for(let i=0;i<180&&!(f.boss.state==='wind'&&f.boss.part>.44);i++)fightFrames(1,{peace:true,still:true})
  })
  await shot('bell-warning',.09)
  const boss=await page.evaluate(()=>{
    const g=game,f=g.fight
    const result=fightFrames(3000)
    const death=f.boss?.state
    frameLogic(110)
    return {...result,death,flags:g.saveData.flags,coins:g.saveData.coins}
  })
  console.log(boss)
  assert.equal(boss.phase,2)
  assert.ok(boss.flags.includes('boss0'))
  assert.ok(boss.coins>=176)
  assert.equal(boss.state,'playing')
  await shot('bell-down')
  const fall=await page.evaluate(()=>{
    const g=game,f=g.fight
    const attacker=f.foes.find(e=>e.alive)
    f.health=2;f.immune=0;g.motor.roll=0
    f.hurt(attacker,20)
    if(!g.party.spent||f.health<=0||g.ui.mode!=='playing')throw Error('Companion rescue did not trigger')
    f.immune=f.shield=0
    f.hurt(attacker,150)
    const page=g.ui.page
    g.command('return')
    return {page,hp:f.health,flags:g.saveData.flags}
  })
  assert.equal(fall.page,'defeat')
  assert.ok(fall.flags.includes('boss0')&&fall.hp>=100)
},{save:{schema:2,started:true,flags:['met','well','bellStart','mill','echo'],coins:66}})
