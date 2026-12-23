import {route,guardian,returnTrip} from './route.mjs'
import {strict as assert} from 'node:assert'

await route(6,async(page,shot)=>{
  await page.evaluate(()=>{
    const g=game
    window.read=id=>{
      walkTo(id,2.12)
      confirm(g.village.active?.id===id,'reach '+id+' from '+g.village.active?.id)
      g.command('interact')
    }
    read('sigma')
  })
  await shot('rival')
  await page.evaluate(()=>{
    finish()
    const g=game,r=g.village
    confirm(r.has('promise'),'introduction')
    use('after')
    confirm(!r.has('after')&&g.ui.mode==='playing','no skipping a clock')
    use('before',.1,2.26)
  })
  await shot('hour')
  await page.evaluate(()=>{
    finish()
    const g=game,r=g.village
    walkTo({x:-26,z:18})
    fightFrames(870)
    read('now')
    finish()
    walkTo({x:-29,z:-2})
    fightFrames(870)
    walkTo({x:-22,z:-4})
    read('after')
    g.director.next();g.director.next()
    confirm(g.director.current.choices?.length===2,'tomorrow')
  })
  await shot('promise')
  await page.evaluate(()=>{
    const g=game,r=g.village
    g.director.next(1);finish()
    confirm(r.has('five')&&r.objective.point.id==='first','tomorrow')
    use('first',0,1.2)
    frameLogic(438)
    confirm(r.has('missed')&&!r.has('both'),'deadline')
    use('first',0,1.2)
    g.director.next(0);finish()
    frameLogic(451)
    confirm(r.objective.point.id==='second','borrow fifteen seconds')
    walkTo('second',.81)
    confirm(r.objective.label.includes('等待'),'waiting')
    frameLogic(47)
    g.camera.pitch=.45
  })
  await shot('relay')
  await page.evaluate(()=>{
    frameLogic(350)
    const g=game,r=g.village
    confirm(r.has('both')&&g.saveData.times.clock>7000,'twin disks')
    fightFrames(900)
    use('first',0,.74)
    walkTo('second',.92)
    frameLogic(31)
    g.camera.pitch=.41
  })
  await shot('backwards')
  const crossing=await page.evaluate(()=>{
    frameLogic(237)
    const g=game,r=g.village
    confirm(g.saveData.times.clock<3000&&r.objective.point.id==='sigma','best time')
    walkTo({x:28,z:2})
    fightFrames(900)
    read('sigma')
    finish()
    frameLogic(424)
    confirm(!r.joined('sigma')&&r.has('late'),'timing practice')
    read('sigma')
    finish()
    frameLogic(79)
    confirm(r.objective.label.includes('現在跳躍'),'cue')
    return g.saveData.times.clock
  })
  console.log('Relay record',crossing)
  await shot('tempo')
  await page.evaluate(()=>{
    const g=game,r=g.village
    hit('jump',87)
    confirm(r.objective.label.includes('現在閃避'),'ready to roll')
    hit('dodge',89)
    confirm(r.objective.label.includes('現在出拳'),'ready to punch')
    hit('attack',22)
    confirm(r.has('duel')&&g.ui.mode==='scene','three beats')
    g.director.next()
  })
  await shot('brother')
  await page.evaluate(()=>game.director.next())
  await shot('answer')
  await page.evaluate(()=>{for(let j=0;j<6;j++)game.director.next()})
  await shot('seven')
  await page.evaluate(()=>{
    const g=game
    finish();frameLogic(118)
    confirm(g.party.buddyId==='sigma'&&g.saveData.party.length===17,'all present')
    confirm(g.party.fusion.attack==='借回明天','sunrise')
    place('seal',0,1.3)
    g.party.cooldown=0
    window.guard=g.fight.target(10)
    confirm(guard,'sentinel')
    hit('partner',7)
    confirm(g.fight.timeLock>1,'stillness')
    const p=g.motor.position.clone(),age=guard.age
    g.input.x=1
    frameLogic(40)
    g.input.x=0
    confirm(guard.age===age&&p.distanceTo(g.motor.position)>2,'still enemy, moving player')
  })
  await shot('stop')
  await page.evaluate(()=>{
    const age=guard.age
    frameLogic(140)
    confirm(guard.age>age,'time resumes')
  })
  const save=await guardian(page,shot,6,async()=>{
    await page.evaluate(()=>{
      const g=game,f=g.fight
      for(let i=0;i<300&&f.boss?.phase===1;i++)fightFrames(12)
      confirm(f.boss?.phase===2,'clockwork')
      for(let i=0;i<395&&(f.timeLock>0||f.boss.state==='rage');i++)frameLogic(1)
      frameLogic(153)
      confirm(f.boss?.alive&&f.health>0,'hand')
      if(f.lock)f.toggle()
      g.camera.reset(Math.atan2(g.motor.position.x-f.arena.center.x,g.motor.position.z-f.arena.center.z))
      g.camera.pitch=.912
      g.camera.zoom=9.49
    })
    await shot('sweep')
    await page.evaluate(()=>{
      const g=game
      g.party.cooldown=0
      hit('partner',55)
      confirm(g.fight.timeLock>0,'stop the hand')
    })
    await shot('halt')
  })
  assert.ok(save.flags.includes('r6/five'))
  await page.evaluate(()=>{
    const g=game,r=g.village
    confirm(r.objective.point.id==='feast'&&!g.book.canBegin,'one last appointment')
    place('feast',0,6.04)
    g.camera.zoom=7.88
  })
  await shot('garden')
  await page.evaluate(()=>{
    read('feast')
    confirm(game.director.stage,'banquet')
  })
  await shot('seventeen')
  await page.evaluate(()=>game.director.next())
  await shot('egg')
  await page.evaluate(()=>{for(let i=0;i<4;i++)game.director.next()})
  await shot('bill')
  await page.evaluate(()=>game.director.next())
  await shot('sticks')
  await page.evaluate(()=>game.director.next())
  await shot('grow')
  await page.evaluate(()=>{for(let i=0;i<3;i++)game.director.next();frameLogic(64)})
  await shot('hands')
  await page.evaluate(()=>{for(let i=0;i<3;i++)game.director.next()})
  await shot('tomorrow')
  await page.evaluate(()=>{for(let i=0;i<5;i++)game.director.next()})
  await shot('sunrise')
  const end=await page.evaluate(()=>{
    finish();frameLogic(5)
    const g=game,r=g.village
    confirm(g.book.canBegin&&r.has('meal')&&r.objective.point.id==='next','reunion')
    const before=g.saveData.coins
    read('feast');finish()
    confirm(before===g.saveData.coins,'replay does not pay twice')
    g.command('menu');g.command('morning')
    return {party:g.saveData.party.length,recall:g.saveData.flags.includes('r6/meal'),before}
  })
  console.log('Reunion',end)
  await shot('morning')
  await page.evaluate(()=>{
    game.command('morning:new:2')
    confirm(!!document.querySelector('[data-do="morning:begin:2"]'),'two-step confirmation')
  })
  await shot('again')
  await page.evaluate(()=>game.command('close'))
  await returnTrip(page,shot,6)
},{previous:['r4/table','r4/post','r5/purified','r1/forhim','faucet']})
