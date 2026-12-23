import {route,guardian,returnTrip} from './route.mjs'
import {strict as assert} from 'node:assert'

await route(5,async(page,shot)=>{
  await page.evaluate(()=>{
    window.stroll=(...nodes)=>{
      for(const [x,z] of nodes)walkTo({x,z},.51)
    }
    window.gather=(id,stop=1.83)=>{
      walkTo(id,stop)
      confirm(game.village.active?.id===id,'reach '+id+' from '+game.village.active?.id)
      game.command('interact')
    }
    stroll([-2,27],[-7,23],[-13,24])
    gather('soy',2.1)
  })
  await shot('doctor')
  await page.evaluate(()=>{
    finish()
    confirm(game.village.has('doctor'),'recipe')
    stroll([-19,19])
    gather('sprig')
    stroll([-30,20])
    fightFrames(720)
    walkTo('root',3.65)
    game.camera.reset(.83)
    game.camera.pitch=.51
  })
  await shot('root')
  await page.evaluate(()=>{
    gather('root')
    stroll([-33,4])
    gather('dewfall')
    const r=game.village
    confirm(r.objective.point.id==='vat','kettle ready')
    stroll([-21,5],[-17,11],[-10,14],[-7,17])
    gather('vat',1.91)
  })
  await shot('recipe')
  await page.evaluate(()=>{
    const g=game,r=g.village
    g.director.next(0);finish()
    confirm(!r.has('copper')&&r.has('sprig'),'rejected ingredient')
    window.taste=index=>{
      use('vat',.21,1.97)
      g.director.next(index);finish()
    }
    taste(2);taste(0);taste(0)
    confirm(r.has('gold'),'three additions')
    use('soy');finish()
    confirm(r.joined('soy'),'herbalist')
    stroll([-7,23],[-1,22],[6,24],[12,23])
    gather('tea',2.45);finish()
    gather('real',2.56)
  })
  await shot('real')
  await page.evaluate(()=>{
    finish()
    stroll([27,12],[30,9])
    gather('fake',2.61)
  })
  await shot('fake')
  await page.evaluate(()=>{
    finish()
    const g=game,r=g.village
    use('tea',0,2.4)
    g.director.next(0);finish()
    confirm(!r.joined('tea')&&r.has('fake'),'wrong answer is recoverable')
    use('tea',0,2.41)
    g.director.next(1);finish()
    confirm(g.party.has('tea'),'mirror solved')
    stroll([22,16],[28,11],[29,4],[27,-3])
    walkTo('lure',1.36)
    g.camera.reset(-1.01)
    g.party.cooldown=0
    hit('partner',4)
    confirm(g.fight.lure&&r.range('lure')<3.62,'double')
    g.input.x=-Math.cos(g.camera.yaw)
    g.input.z=-Math.sin(g.camera.yaw)
    frameLogic(38)
    g.input.x=g.input.z=0
    frameLogic(27)
    g.camera.reset(-2.25)
    g.camera.pitch=.45
  })
  await shot('shadows')
  const bait=await page.evaluate(()=>{
    const g=game,r=g.village,f=g.fight
    const l=g.fight.lure
    const nearest=f.foes.find(e=>e.alive&&e.home.x===34)
    const start=nearest.position.distanceTo(l)
    const hp=f.health
    let sawEcho=false
    frameLogic(95,()=>{
      if(['wind','strike'].includes(nearest.state)&&nearest.target.distanceTo(l)<.5)sawEcho=true
    })
    confirm(r.has('pollen')&&f.lure,'trapped pollen')
    const end=nearest.position.distanceTo(l)
    confirm(sawEcho&&nearest.aggro&&end<=start+.21&&hp<=f.health,'redirected attack '+JSON.stringify({sawEcho,start,end,hp,after:f.health,aggro:nearest.aggro}))
    frameLogic(150)
    confirm(!f.lure,'echo fades')
    fightFrames(1440)
    frameLogic(355)
    confirm(!f.activeFight,'clear for change')
    g.party.select('partner','soy')
    place('heart',.27,2.19)
    f.health=47;g.party.cooldown=0
    hit('partner',51)
    confirm(g.party.powers.elixir&&f.health>58,'tonic')
    return {start,end,hp:f.health}
  })
  console.log('Lure distance and tonic',bait)
  await shot('medicine')
  await page.evaluate(()=>{
    frameLogic(83)
    confirm(game.ui.mode==='scene','cure')
  })
  await shot('bloom')
  await page.evaluate(()=>{
    game.director.next()
    confirm(game.director.current.say.includes('畫的桌子'),'the reply survived')
  })
  await shot('postcard')
  await page.evaluate(()=>{
    const g=game
    finish()
    confirm(g.village.has('purified'),'healthy')
    fightFrames(980)
    frameLogic(359)
    g.party.select('lead','tea')
    confirm(g.party.leadId==='tea'&&g.party.fusion.attack==='海市蜃樓','mirage')
  })
  const s=await guardian(page,shot,5,async()=>{
    const phase=await page.evaluate(()=>{
      const g=game,f=g.fight,p=g.motor.position
      for(let i=0;i<300&&f.boss?.phase===1;i++)fightFrames(12)
      confirm(f.boss?.phase===2,'orchid rage')
      for(let i=0;i<150&&f.boss.state==='rage';i++)frameLogic(1)
      frameLogic(226)
      if(f.lock)f.toggle()
      g.camera.reset(Math.atan2(p.x-f.boss.position.x,p.z-f.boss.position.z))
      g.camera.pitch=.792
      return [f.health,f.boss.health,f.boss.state]
    })
    console.log('Blossom',phase)
    await shot('blossom')
    await page.evaluate(()=>{
      const g=game
      g.party.cooldown=0
      hit('partner',20)
      frameLogic(78)
      confirm(g.party.powers.elixir,'antidote')
    })
    await shot('antidote')
  })
  assert.ok(s.flags.includes('r5/purified'))
  await returnTrip(page,shot,5)
},{previous:['r4/table','r4/post']})
