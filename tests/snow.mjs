import {route,guardian,returnTrip} from './route.mjs'
import {strict as assert} from 'node:assert'

await route(4,async(page,shot)=>{
  await page.evaluate(()=>{
    const g=game,r=g.village
    window.deliver=(id,d=1.94)=>{
      walkTo(id,d)
      confirm(r.active?.id===id,'delivery '+id+' active '+r.active?.id)
      g.command('interact')
    }
    deliver('rabbit',2.12);finish()
    g.camera.reset(1.06)
    confirm(r.has('wind'),'post office')
  })
  await shot('tracks')
  await page.evaluate(()=>{
    const g=game,r=g.village
    deliver('hare1')
    deliver('hare2')
    deliver('hare3')
    confirm(r.has('hare3'),'pickups')
    g.camera.reset(0)
    deliver('rabbit',2.26)
  })
  await shot('rabbit')
  await page.evaluate(()=>{
    finish()
    const r=game.village
    confirm(r.joined('rabbit')&&game.party.fusion.attack==='望月連環','joined')
    walkTo('jump',1.84)
    game.input.z=-1
    frameLogic(16)
    hit('jump',47)
    game.input.z=0
    frameLogic(32)
    confirm(!r.has('fly')&&game.motor.grounded,'single jump stopped')
    confirm(r.active?.id==='jump:retry','retry '+r.active?.id)
    game.command('interact')
    confirm(r.objective.label.includes('原地'),'wind assist')
  })
  await shot('leap')
  const flight=await page.evaluate(()=>{
    const g=game
    const y=g.motor.position.y
    hit('jump',20)
    hit('jump',14)
    return {rise:g.motor.position.y-y,where:where()}
  })
  console.log('Airborne',flight)
  assert.ok(flight.rise>3.14)
  await shot('moon')
  await page.evaluate(()=>{
    const g=game,r=g.village
    frameLogic(63)
    confirm(r.has('fly'),'second jump')
    deliver('cat',2.19)
  })
  await shot('cat')
  const ascent=await page.evaluate(()=>{
    const g=game,m=g.motor,r=g.village,q=g.party
    finish()
    confirm(q.has('cat')&&q.fusion.attack==='千簷踏雪','cat')
    deliver('foot',2.05)
    confirm(q.powers.climb,'started climb')
    const start=m.position.clone()
    hold('jump')
    frameLogic(69);hold('jump',false)
    const rest=m.position.clone()
    g.save()
    confirm(g.saveData.at.z===start.z,'safe save')
    frameLogic(50)
    confirm(m.position.distanceTo(rest)<.02,'hang')
    hit('dodge',46)
    confirm(!q.powers.climb&&m.grounded&&!r.has('climb'),'cancel')
    frameLogic(4)
    g.command('interact')
    hold('jump');frameLogic(93)
    return {start:start.toArray(),pause:rest.toArray(),current:where()}
  })
  console.log('Climbing',ascent)
  assert.ok(ascent.pause[1]>ascent.start[1]+1.93)
  await shot('wall')
  const finish=await page.evaluate(()=>{
    const g=game
    frameLogic(85);hold('jump',false)
    confirm(!g.party.powers.climb&&g.village.has('climb'),'summit')
    return where()
  })
  console.log('At the top',finish)
  assert.ok(finish.location[1]>ascent.start[1]+5.33)
  await shot('summit')
  await page.evaluate(()=>{
    deliver('letter',2.05)
    const d=game.director
    d.next();d.next();d.next()
    confirm(d.current.choices,'postcard')
  })
  await shot('reply')
  await page.evaluate(()=>{
    const g=game
    g.director.next(1);finish()
    confirm(g.village.has('table')&&g.village.has('post'),'saved reply')
    g.party.select('lead','rabbit')
    place('seal',0,2)
    g.party.cooldown=g.fight.skillTime=0
    const a=g.fight.target(11)
    confirm(a,'prey')
    window.prey=a;window.health=a.health
    hit('partner',11)
    confirm(g.party.powers.darting,'dart')
  })
  await shot('dart')
  await page.evaluate(()=>{
    const g=game
    frameLogic(22)
    confirm(prey.health<health,'ambush')
    const p=g.motor.position.clone()
    hit('skill',56)
    confirm(p.distanceTo(g.motor.position)>1.18,'rapid dash')
    fightFrames(1080)
  })
  const s=await guardian(page,shot,4,async()=>{
    await page.evaluate(()=>{
      const f=game.fight
      for(let i=0;i<300&&f.boss?.phase===1;i++)fightFrames(12)
      confirm(f.boss?.phase===2,'yak rage')
      for(let i=0;i<150&&f.boss.state==='rage';i++)frameLogic(1)
      frameLogic(181)
      if(f.lock)f.toggle()
      game.camera.reset(.474)
      game.camera.pitch=.756
      confirm(f.boss.alive&&f.health>0,'snow lane')
    })
    await shot('warning')
    await page.evaluate(()=>{
      const g=game
      g.input.x=Math.cos(g.camera.yaw)*-1
      g.input.z=Math.sin(g.camera.yaw)*-1
      hit('dodge',21)
      g.input.x=g.input.z=0
      frameLogic(72)
    })
    await shot('avalanche')
  })
  assert.ok(s.flags.includes('r4/table'))
  await returnTrip(page,shot,4)
})
