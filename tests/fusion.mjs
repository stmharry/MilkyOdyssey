import { strict as assert } from 'node:assert'
import { withGame } from './harness.mjs'

const save={
  schema:3,started:true,party:['frog','egg','dog'],lead:'frog',partner:'egg',
  flags:['met','well','mill','echo','boss0','rescued0'],
  at:{x:-16.1,z:-23.3,yaw:.14},settings:{quality:1,reduced:true,sound:false},
}

await withGame(async(page,shot)=>{
  await page.evaluate(()=>game.command('begin'))
  for(const [i,[lead,partner,name]]of [
    ['frog','egg','雙星破曉'],['frog','dog','風信快遞'],['dog','egg','巡日小隊'],
  ].entries()){
    const result=await page.evaluate(({lead,partner,i})=>{
      const g=game,f=g.fight,p=g.party,m=g.motor
      f.clear(true)
      if(p.leadId!==lead)p.select('lead',lead)
      if(p.buddyId!==partner)p.select('partner',partner)
      if(p.leadId!==lead||p.buddyId!==partner)throw Error('Incorrect pairing')
      m.reset({x:-17,z:-24})
      g.camera.reset()
      p.place()
      const boss=f.spawn('boss','duet'+i,{x:-17,z:-29})
      f.lock=f.boss=boss
      f.health=30
      f.danger=4
      p.fusion.earn(98)
      if(p.fusion.ready)throw Error('An undercharged attack can be cast')
      f.shield=3
      f.hurt(boss,9)
      if(!p.fusion.ready||f.health!==30)throw Error('Guard did not charge meter')
      f.shield=f.immune=0
      p.fusion.render()
      return {name:p.fusion.attack,ready:p.fusion.ready,health:boss.health}
    },{lead,partner,i})
    assert.equal(result.name,name)
    assert.ok(result.ready)
    if(!i)await shot('ready')
    assert.ok(await page.locator('[data-action=fusion]').isVisible())
    if(!i)await page.locator('[data-action=fusion]').tap()
    else if(i===1)await page.keyboard.press('KeyG')
    else await page.evaluate(()=>game.input.tap('fusion'))
    const cast=await page.evaluate(()=>{
      const g=game
      frameLogic(19)
      return {active:g.party.fusion.active,immune:g.fight.immune,charge:g.party.fusion.charge}
    })
    assert.ok(cast.active&&cast.immune>0&&cast.charge===0)
    if(i!==2)await shot('arc-'+i)
    const hit=await page.evaluate(()=>{
      const g=game,f=g.fight
      frameLogic(24)
      return {health:f.foes[0].health,shield:f.shield,player:f.health,hits:f.hits}
    })
    assert.ok(hit.health<result.health&&hit.hits===1)
    if(i===0)assert.ok(hit.shield>3)
    if(i===2)assert.ok(hit.player>30&&hit.shield>0)
    if(i===0)await shot('burst')
    const done=await page.evaluate(()=>{
      const g=game,f=g.fight
      frameLogic(44)
      g.input.tap('fusion');frameLogic(12)
      g.party.fusion.render()
      return {health:f.foes[0].health,active:g.party.fusion.active,charge:g.party.fusion.charge}
    })
    assert.ok(!done.active&&done.health===hit.health&&done.charge===0)
    console.log(name,result,hit,done)
  }
},{viewport:{width:844,height:390},save})
