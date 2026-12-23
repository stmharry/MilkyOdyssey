import {route,guardian,returnTrip} from './route.mjs'
import {strict as assert} from 'node:assert'
await route(3,async(page,shot)=>{
  await page.evaluate(()=>{
    use('fish');finish()
    use('line');confirm(game.village.objective.point.id==='net','tow')
    place('lamp');frameLogic(6)
    confirm(game.village.objective.point.id==='line','slipped line')
    use('line')
    game.camera.reset(-.84)
    walkTo('net',2.32)
    confirm(game.village.active?.id==='net','reached net')
  })
  await shot('rope')
  await page.evaluate(()=>{
    game.command('interact')
    confirm(game.village.has('net'),'net')
    const effects=game.effects
    confirm(effects.slots.slice(0,effects.count).some(fx=>fx.kind==='splash'),'mooring splash')
    use('fish')
    confirm(!effects.count,'mooring spray in front of the speaker')
  })
  await shot('fish')
  await page.evaluate(()=>{
    finish()
    confirm(game.party.has('fish'),'rescued fish')
    place('deep1:dive',0,1.55)
    confirm(game.motor.depth>=3,'depth')
    hit('partner',32)
    confirm(game.motor.diving,'dive')
  })
  await shot('descent')
  const water=await page.evaluate(()=>{
    const g=game,m=g.motor,r=g.village
    frameLogic(65)
    g.party.updateCompanion(.2,true)
    const shoulder=g.party.buddy.root.position.x-m.position.x
    confirm(Math.abs(shoulder)>1.3,'underwater sightline '+shoulder)
    confirm(r.has('deep1'),'collect 1')
    const y=m.position.y
    const p=r.get('deep2').root.position
    g.camera.reset(Math.atan2(m.position.x-p.x,m.position.z-p.z))
    window.swim=(id,n)=>{
      const target=r.get(id).root.position
      for(let i=0;i<n;i++){
        const yaw=Math.atan2(target.x-m.position.x,target.z-m.position.z)-g.camera.yaw
        g.input.x=Math.sin(yaw);g.input.z=Math.cos(yaw)
        frameLogic(1)
        if(r.has(id))break
      }
      g.input.x=g.input.z=0
    }
    swim('deep2',44)
    return {y,depth:m.depth,where:where()}
  })
  console.log('Below the surface',water)
  assert.ok(water.y< -3.1)
  await shot('reef')
  await page.evaluate(()=>{
    swim('deep2',175)
    confirm(game.village.has('deep2')&&game.motor.diving,'collect 2')
    hit('dodge',8)
    confirm(game.motor.roll>0,'swimming kick')
    swim('deep3',236)
    confirm(game.village.has('deep3')&&game.motor.diving,'collect 3')
  })
  await shot('bells')
  await page.evaluate(()=>{
    hold('jump');frameLogic(85);hold('jump',false)
    confirm(!game.motor.diving,'surface')
    use('veil')
  })
  await shot('tailor',.33)
  await page.evaluate(()=>{
    finish()
    use('breach',0,1.9)
    frameLogic(188)
    confirm(!game.village.has('wall1'),'missed tide')
    frameLogic(111)
  })
  await shot('wave')
  await page.evaluate(()=>{
    game.command('interact')
    confirm(game.village.has('wall1')&&game.party.powers.shielding,'first wall')
    frameLogic(14)
  })
  await shot('wall')
  await page.evaluate(()=>{
    const g=game,r=g.village
    for(let i=2;i<=3;i++){
      frameLogic(i===2?165:179)
      g.command('interact')
      confirm(r.has('wall'+i),'wall '+i)
    }
    use('veil')
    g.director.next();g.director.next()
    confirm(g.director.current?.actor==='veil'&&g.director.current?.shot==='far','collar')
  })
  await shot('collar',.6)
  await page.evaluate(()=>{
    const g=game,r=g.village
    finish()
    confirm(g.saveData.party.includes('veil'),'recruited tailor')
    use('bottle');finish()
    confirm(r.objective.point.id==='lamp','request')
    frameLogic(2710)
    confirm(r.objective.point.id==='bottle','cold')
    use('bottle');finish()
    g.camera.reset(1.74)
    walkTo({x:5,z:5},.93)
    walkTo('lamp',2.36)
    confirm(r.active?.id==='lamp','walked to lamp')
  })
  await shot('light')
  await page.evaluate(()=>{
    const g=game,r=g.village
    g.command('interact');finish()
    confirm(r.joined('bottle'),'healer')
    g.fight.health=21;g.party.cooldown=0;hit('partner',9)
    confirm(g.fight.health>58&&g.fight.immune>0,'healing')
    g.party.select('lead','fish')
    confirm(g.party.fusion.attack==='萬家燈火','beacon')
  })
  const s=await guardian(page,shot,3)
  assert.ok(s.flags.includes('r3/deep3'))
  await returnTrip(page,shot,3)
})
