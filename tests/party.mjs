import {withGame} from './harness.mjs'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
const flags=['met','well','bellStart','mill','echo','boss0']
const found=['monster0/0','monster0/1','monster0/2','boss0','monster0/3','monster0/4']
await withGame(async(page,shot)=>{
  const state=await page.evaluate(()=>{
    const g=game
    window.site=id=>{
      const where=g.village.get(id)
      if(!where||!where.root.visible)throw Error('Missing or hidden site '+id)
      const p=where.root.position
      g.motor.reset({x:p.x,z:p.z+2})
      g.input.tap('interact');frameLogic(1)
      if(g.ui.mode!=='scene')throw Error('Did not enter '+id+' using '+g.village.active?.id)
    }
    window.endTalk=()=>{
      let n=0
      while(game.ui.mode==='scene'&&++n<42)game.director.next()
      if(game.ui.mode!=='playing')throw Error('Cannot exit dialogue')
    }
    g.display.select(1)
    g.command('begin')
    g.input.tap('partner');frameLogic(2)
    return {party:g.saveData.party,ready:g.party.buddyId,shield:g.fight.shield}
  })
  console.log(state)
  assert.equal(state.ready,'egg')
  assert.ok(state.shield>4)
  await shot('shield')
  await page.evaluate(()=>{
    site('dog');game.director.next()
  })
  await shot('rescue')
  await page.evaluate(()=>game.director.next())
  await shot('response')
  const result=await page.evaluate(()=>{
    endTalk()
    const g=game
    frameLogic(600)
    if(g.party.buddyId!=='dog')throw Error('Missing dog')
    g.motor.reset({x:1.25,z:26})
    g.party.place()
    g.input.tap('partner');frameLogic(2)
    return {trace:g.party.trace?.id,party:g.saveData.party,coins:g.saveData.coins}
  })
  console.log(result)
  assert.match(result.trace,/^nose0/)
  assert.equal(result.coins,242)
  await shot('scent')
  await page.evaluate(()=>{
    for(let i=0;i<3;i++){
      const g=game,id=g.party.trace?.id
      if(!id?.startsWith('nose'))throw Error('Letter '+i)
      site(id);endTalk()
      frameLogic(165)
      if(i<2){g.input.tap('partner');frameLogic(2)}
    }
    if(!game.book.has('post'))throw Error('Quest not completed')
    site('table')
  })
  await shot('table')
  const start=await page.evaluate(()=>game.motor.position.toArray())
  for(const frame of ['egg','frog','confide','watcher','letter','rooster','dog','promise','ending']){
    const camera=await page.evaluate(frame=>{
      game.director.next()
      game.director.tick(frame==='letter'?.813:.13)
      return {at:game.motor.position.toArray(),speaker:game.director.current?.who}
    },frame)
    assert.deepEqual(camera.at,start)
    assert.ok(camera.speaker)
    await shot('table-'+frame)
  }
  const transfer=await page.evaluate(()=>{
    endTalk()
    const g=game
    if(g.director.stage)throw Error('Stage cleanup')
    g.command('menu')
    g.command('party:dog')
    g.party.album.draw(.71)
    return {party:g.saveData.party,flags:g.saveData.flags,coins:g.saveData.coins}
  })
  console.log(transfer)
  assert.ok(transfer.flags.includes('chapter0'))
  if(process.env.SHOTS)await page.screenshot({path:resolve(process.env.SHOTS,'album.png'),animations:'disabled'})
  await page.locator('[data-do="pick:lead:dog"]').tap()
  await page.locator('.albumTools [data-do="party:egg"]').tap()
  await page.locator('[data-do="pick:partner:egg"]').tap()
  await page.evaluate(()=>game.party.album.draw(.63))
  if(process.env.SHOTS)await page.screenshot({path:resolve(process.env.SHOTS,'album-egg.png'),animations:'disabled'})
  const final=await page.evaluate(()=>{
    const g=game
    g.command('menu');g.command('close')
    g.motor.reset({x:2.16,z:20});g.party.place()
    frameLogic(84)
    if(g.hero.root.name!=='奶狗'||!g.hero.root.visible||g.party.base.root.visible)throw Error('Leader render')
    g.input.tap('skill');frameLogic(46)
    if(!g.party.trace?.id.startsWith('dew')&&!g.party.trace?.id.startsWith('memory'))throw Error('Dog lead tracking')
    g.save()
    return {lead:g.saveData.lead,partner:g.saveData.partner,coins:g.saveData.coins,party:g.saveData.party}
  })
  await shot('pair')
  assert.equal(final.lead,'dog')
  assert.equal(final.partner,'egg')
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game?.saveData)
  const reloaded=await page.evaluate(()=>{
    game.command('begin')
    if(!game.book.has('post')||!game.book.has('chapter0'))throw Error('Lost homecoming')
    const {lead,partner,coins,party}=game.saveData
    return {lead,partner,coins,party}
  })
  assert.deepEqual(reloaded,final)
},{viewport:{width:844,height:390},save:{schema:2,flags,found,coins:200,started:true}})
