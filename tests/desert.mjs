import {route,guardian,returnTrip} from './route.mjs'
import {strict as assert} from 'node:assert'

await route(2,async(page,shot)=>{
  await page.evaluate(()=>{
    use('powder',0,2);finish()
    const r=game.village
    confirm(r.has('shadow'),'shadow')
    place('west',1.64,1.31,.83)
    game.command('interact')
    confirm(!r.has('west'),'bad timing')
    window.catchSun=id=>{
      const art=r.get(id).root
      for(let i=0;i<650;i++){
        frameLogic(1)
        r.story.animate(game.elapsed,1/60)
        if(art.children[3].visible){game.command('interact');break}
      }
      confirm(r.has(id),id+' mirror')
    }
    catchSun('west')
  })
  await shot('mirror')
  await page.evaluate(()=>{
    place('east',-1.9,-1,-1.53)
    fightFrames(680);frameLogic(300)
    place('east',-1.9,-1,-1.53)
    catchSun('east')
    use('powder',0,2)
  })
  await shot('powder')
  await page.evaluate(()=>{
    finish()
    const g=game
    confirm(g.party.buddyId==='powder','powder')
    place('hook',0,.73)
  })
  await shot('crossing')
  await page.evaluate(()=>{
    hit('partner',33)
    confirm(game.party.powers.swinging&&!game.motor.grounded,'lariat')
  })
  await shot('tether')
  const before=await page.evaluate(()=>{
    frameLogic(68)
    const g=game,r=g.village
    confirm(r.has('rope')&&r.range('landing')<1.1&&g.motor.grounded,'touchdown')
    const height=g.motor.position.y
    use('mouse',0,1.81);finish()
    use('ledger',1.42,.22,1.29);finish()
    use('purse');finish()
    use('mouse',0,1.92)
    for(let i=0;i<3;i++)g.director.next()
    return {height,coins:g.saveData.coins,question:g.director.current.say}
  })
  await shot('bargain')
  const trade=await page.evaluate(()=>{
    game.director.next(0);finish()
    const g=game,r=g.village
    confirm(r.has('shared')&&r.joined('mouse'),'split')
    const sold={coins:g.saveData.coins,bonds:g.saveData.bonds.mouse}
    use('bean',.4,1.8);finish()
    confirm(g.party.powers.rolling,'first race')
    // Deliberately steer into the verge, then retry.
    g.input.x=1;frameLogic(548);g.input.x=0
    confirm(!g.party.powers.rolling&&!r.has('race'),'missed race')
    use('bean');finish()
    window.slalom=(n,pace=1)=>{
      for(let i=0;i<n&&g.party.powers.rolling;i++){
        const p=r.objective.point.root.position
        const yaw=Math.atan2(p.x-g.motor.position.x,p.z-g.motor.position.z)-g.camera.yaw
        g.input.x=Math.sin(yaw)*pace;g.input.z=Math.cos(yaw)*pace
        frameLogic(1)
      }
      g.input.x=g.input.z=0
    }
    slalom(44)
    return sold
  })
  assert.equal(trade.coins,before.coins+68)
  assert.ok(trade.bonds>=8)
  await shot('slalom')
  const race=await page.evaluate(()=>{
    const g=game,r=g.village
    slalom(600)
    confirm(r.has('race')&&r.joined('bean'),'finish')
    const best=r.state.times.race
    const coins=g.saveData.coins
    frameLogic(270)
    use('bean:race');finish();slalom(610,.5)
    confirm(r.state.times.race<=best,'save best')
    return {best,last:r.state.times.race,balance:g.saveData.coins-coins,team:r.state.party}
  })
  console.log('Crossing, trade and race',before,trade,race)
  assert.ok(race.best>1550&&race.best<3800)
  assert.ok(race.balance>=0&&race.balance<40)
  await page.evaluate(()=>{
    const g=game
    frameLogic(340)
    g.party.select('lead','powder')
    g.party.select('partner','mouse')
    confirm(g.party.leadId==='powder'&&g.party.fusion.attack==='落日牽星','fighter')
    place('seal',0,2)
  })
  await shot('duel')
  await guardian(page,shot,2)
  await returnTrip(page,shot,2)
})
