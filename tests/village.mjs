import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
await withGame(async(page,shot)=>{
  const values=await page.evaluate(()=>{
    const g=window.game
    g.command('begin')
    const count=g.dew.count
    const initial=g.saveData
    window.atSite=id=>{
      const p=g.village.get(id).root.position
      g.motor.reset({x:p.x,z:p.z+2})
      g.village.near(g.motor.position)
      if(g.village.active?.id!==id)throw Error('Not reachable '+id+' '+g.village.active?.id)
      g.input.tap('interact')
      frameLogic(1)
    }
    window.consume=(choice=0)=>{
      let n=0
      while(g.ui.mode==='scene'&&++n<45){g.director.next(choice)}
      if(n>=45)throw Error('Dialogue did not terminate')
    }
    return {count,coins:initial.coins,z:initial.at.z}
  })
  assert.deepEqual(values,{count:1,coins:8,z:26})
  await shot('village')
  await page.evaluate(()=>{window.atSite('egg');game.director.next()})
  await shot('egg')
  await page.evaluate(()=>{
    while(game.director.current?.shot!=='summit'&&game.ui.mode==='scene')game.director.next(0)
  })
  await shot('summit')
  const result=await page.evaluate(()=>{
    const g=game
    consume()
    if(!g.book.has('met'))throw Error('Egg not recorded')
    atSite('well');consume()
    atSite('wind')
    if(g.village.objective.point.id!=='river')throw Error('Hint reset')
    for(const id of ['river','leaf','wind'])atSite(id)
    consume()
    if(!g.book.has('well'))throw Error('Well not solved')
    atSite('mill');consume(0)
    if(g.book.has('mill'))throw Error('Wrong direction accepted')
    atSite('mill');consume(1)
    atSite('echo');consume()
    for(let i=0;i<3;i++){atSite('memory0/'+i);consume()}
    g.save()
    return {flags:g.saveData.flags,coins:g.saveData.coins,found:g.saveData.found}
  })
  console.log(result)
  assert.ok(result.flags.includes('echo'))
  assert.ok(result.coins>=204)
  assert.ok(result.found.filter(k=>k.startsWith('memory0/')).length===3)
  await shot('chest')
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game?.saveData)
  const reloaded=await page.evaluate(()=>({coins:game.saveData.coins,found:game.saveData.found,flags:game.saveData.flags}))
  assert.deepEqual(reloaded,result)
},{save:{schema:1,started:true,at:{x:1.25,z:26,yaw:0},found:['dew0/7'],coins:8}})
