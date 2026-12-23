import { withGame } from './harness.mjs'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
const flags=['met','well','bellStart','mill','echo','boss0','rescued0','post','chapter0']
const found=Array.from({length:5},(_,i)=>'monster0/'+i).concat('boss0')
await withGame(async(page,shot)=>{
  const tap=key=>page.locator('#content [data-do="'+key+'"]').tap()
  const command=id=>page.evaluate(k=>game.command(k),id)
  const get=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  const photo=async name=>{
    if(!process.env.SHOTS)return
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    await page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),animations:'disabled'})
  }
  await command('begin')
  const initial=await page.evaluate(()=>{
    const g=game
    g.motor.reset({x:.19,z:6.4})
    g.camera.reset()
    g.draw(.016)
    g.pause()
    return [g.motor.position.toArray(),g.world.props.length]
  })
  await tap('gear')
  await photo('reed')
  assert.equal((await get()).coins,1900)
  await tap('wear:reed')
  await tap('rack:2')
  await tap('wear:scarf')
  await tap('rack:1')
  await tap('wear:shell')
  const equipped=await get()
  assert.deepEqual(equipped.gear,['reed','shell','scarf'])
  assert.equal(equipped.coins,1812)
  await photo('scarf')
  await command('menu')
  await tap('learn')
  for(let i=0;i<3;i++){
    await tap('learn:'+i)
    await tap('study:'+i)
    await tap('study:'+i)
    await tap('path:'+i+':1')
  }
  assert.deepEqual((await get()).talents,[1,1,1])
  assert.deepEqual((await get()).skills,[2,2,2])
  await photo('talent')
  const safety=await page.evaluate(()=>{
    const f=game.fight
    f.health=54
    f.perfect()
    const recover=f.health
    f.slowTime=0;f.immune=0
    f.hud.message('',0);game.effects.clear()
    f.danger=4
    const coins=game.saveData.coins
    game.command('study:2')
    game.command('wear:shell')
    const locked=game.saveData.coins===coins&&game.saveData.gear[1]==='shell'
    f.danger=0
    f.health=f.maxHP
    return {recover,locked,hp:f.maxHP,hit:f.damageMultiplier,armor:f.armor,cd:f.cooldownScale,reach:f.reach('jab')}
  })
  console.log('Skills and checks',safety)
  assert.ok(safety.locked&&safety.hp===120&&safety.recover===64&&safety.armor>.139&&safety.cd===.88)
  await command('menu')
  await tap('town')
  for(let i=0;i<3;i++){
    await tap('town:'+i)
    await photo('start-'+i)
    for(let j=0;j<3;j++){
      await tap('build:'+i)
      if(j===0)await photo('half-'+i)
    }
    await photo('site-'+i)
  }
  const repaired=await get()
  assert.equal(repaired.coins,924)
  assert.deepEqual(repaired.houses,[3,3,3])
  const after=await page.evaluate(()=>[game.motor.position.toArray(),game.world.props.length])
  assert.deepEqual(after[0],initial[0])
  assert.equal(after[1]-initial[1],3)
  await page.evaluate(()=>{
    game.saveData.lastIncome=Date.now()-600005
    game.workshop.town()
  })
  await tap('collect')
  assert.equal((await get()).coins,966)
  await command('menu')
  await tap('gear')
  for(const [slot,id] of [[0,'ladle'],[1,'bell'],[2,'straw'],[2,'chef']]){
    await tap('rack:'+slot)
    await tap('gear:'+id)
    await tap('wear:'+id)
    await photo(id)
  }
  const final=await get()
  assert.deepEqual(final.gear,['ladle','bell','chef'])
  assert.equal(final.inventory.length,7)
  await command('menu');await command('close')
  await page.evaluate(()=>{
    const g=game
    frameLogic(3)
    g.motor.facing=.44
    if(!g.hero.root.getObjectByName('gear.chef')?.visible)throw Error('Missing field gear')
  })
  await shot('field')
  const gain=await page.evaluate(()=>{
    const g=game,n=g.saveData.coins,it=g.dew.items[0]
    g.motor.reset(it.position)
    frameLogic(1)
    return g.saveData.coins-n
  })
  assert.equal(gain,11)
  await page.evaluate(()=>{
    const g=game
    g.party.select('lead','dog')
    g.motor.facing=.07
    if(!g.hero.root.getObjectByName('gear.ladle'))throw Error('Missing transferred weapon')
    g.save()
  })
  await shot('dog')
  const saved=await get()
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game?.saveData)
  const restored=await page.evaluate(()=>{
    const g=game
    g.display.sample=()=>false
    g.command('begin')
    return {s:g.saveData,loaded:g.village.view.pieces.length,roster:g.hero.root.name}
  })
  for(const key of ['lead','coins','inventory','gear','houses','trials','skills','talents']){
    assert.deepEqual(restored.s[key],saved[key])
  }
  assert.equal(restored.loaded,3)
  console.log('Restored',restored.roster,restored.s.gear,restored.s.houses,restored.s.coins)
},{viewport:{width:844,height:390},save:{schema:3,started:true,flags,found,coins:1900,party:['frog','egg','dog'],settings:{quality:0,reduced:true}}})
