import {route,guardian,returnTrip} from './route.mjs'
import {strict as assert} from 'node:assert'
const alternate=process.env.SLAM==='1'
await route(1,async(page,shot)=>{
  await page.evaluate(()=>{
    use('rooster',0,2)
    finish();confirm(game.village.has('heard'),'ink')
    place('hollow',.6,2,-.27)
    hold('attack');frameLogic(45)
  })
  await shot('charge')
  await page.evaluate(()=>{
    hold('attack',false);frameLogic(49)
    confirm(game.village.has('hollow'),'first bell')
    place('brook',1.37,1,.73)
    frameLogic(98)
    confirm(!game.village.has('brook'),'silence too short')
  })
  await shot('listening')
  await page.evaluate(()=>{
    frameLogic(30)
    confirm(game.village.has('brook'),'stillness')
    place('crown',0,2);slam()
    confirm(game.village.has('crown'),'drop attack')
    use('rooster');game.director.next();game.director.next()
  })
  await shot('question')
  console.log('Question camera',await page.evaluate(()=>({eye:game.display.camera.position.toArray(),range:game.director.distance,anchor:game.director.focus.position.toArray()})))
  await page.evaluate(()=>{
    game.director.next(1);finish()
    confirm(game.village.has('forhim')&&game.party.has('rooster'),'rooster')
    use('brink')
    game.input.z=-1;hold('jump')
    frameLogic(70)
    confirm(game.motor.gliding,'flight')
  })
  await shot('glide')
  const flight=await page.evaluate(alt=>{
    const g=game,r=g.village
    frameLogic(50)
    const h=g.motor.position.y
    g.input.z=0;hold('jump',false);frameLogic(54)
    confirm(r.has('soar'),'through feather ring')
    use('trickster');finish()
    confirm(r.has('exhibit'),'gallery')
    if(alt){place('snare');slam()}
    else {
      place('snare',-.4,.31)
      for(let i=0;i<240&&!r.has('sprung');i++)frameLogic(1)
    }
    confirm(r.has('sprung'),'trap')
    return {alt,h,...where()}
  },alternate)
  console.log('Flight',flight)
  await shot('trap')
  await page.evaluate(()=>{
    const g=game
    use('trickster');finish()
    confirm(g.party.has('trickster'),'trickster')
    use('little');finish()
    place('mimic',0,1)
    frameLogic(8)
    hit('attack',26);hit('dodge',12)
    confirm(g.village.objective.label.includes('2/3'),'second beat')
  })
  await shot('echo')
  await page.evaluate(()=>{
    frameLogic(31);slam()
    confirm(game.village.has('lesson'),'third beat')
    use('little',1.6,0,1.6);finish()
    confirm(game.party.has('little'),'little')
    frameLogic(300)
    game.party.select('lead','trickster')
    confirm(game.party.leadId==='trickster','select trap')
    hit('partner',30)
    confirm(game.party.powers.trigger>0&&game.party.cooldown>0,'copy partner')
    game.party.select('lead','frog')
    confirm(game.party.fusion.attack==='山谷複誦','echo fusion')
  })
  const s=await guardian(page,shot,1)
  assert.ok(s.flags.includes('r1/lesson'))
  await returnTrip(page,shot,1)
},{save:alternate?{found:['monster1/0']}:undefined})
