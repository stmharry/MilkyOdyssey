import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
export const villageClear=['met','bellStart','well','mill','echo','boss0','rescued0','chapter0']
const parties=[['frog','egg','dog'],['rooster','trickster','little'],['powder','mouse','bean'],
  ['fish','veil','bottle'],['rabbit','cat'],['soy','tea'],['sigma']]
export async function route(region,visit,options={}){
  const flags=[...villageClear,...(options.previous??[])]
  for(let i=1;i<region;i++)flags.push('chapter'+i,'boss'+i)
  const save={schema:region>1?5:4,started:true,flags,coins:292,party:parties.slice(0,region).flat(),
    visits:Array.from({length:region},(_,i)=>i),partner:'dog',found:['monster0/0','monster0/1','monster0/2','boss0'],
    skills:[2,1,0],talents:[1,0,0],gear:['ladle','','scarf'],inventory:['ladle','scarf'],houses:[1,0,0],...options.save}
  await withGame(async(page,shot,ctx)=>{
    const ready=await page.evaluate(async region=>{
      const g=game,f=g.fight
      g.command('begin')
      window.fightFrames=(frames,peace=false)=>{
        let phase=1,perfect=0,hits=0
        for(let i=0;i<frames;i++){
          const o=f.boss||f.target(13)
          if(!o?.alive||g.ui.mode!=='playing')break
          const x=o.position.x-g.motor.position.x,z=o.position.z-g.motor.position.z,d=Math.hypot(x,z)
          const a=Math.atan2(x,z)-g.camera.yaw
          g.input.x=d>o.radius+1.18?Math.sin(a):0
          g.input.z=d>o.radius+1.18?Math.cos(a):0
          if(!peace){
            if(d<o.radius+2.46&&i%15===0)g.input.tap('attack')
            if(d<4.2&&f.skillTime<=0&&i%22===0)g.input.tap('skill')
            if(d<4.2&&g.party.cooldown<=0&&i%17===0)g.input.tap('partner')
            if(d<5&&g.party.fusion.ready)g.input.tap('fusion')
            if(o.state==='wind'&&o.delay<.175&&o.delay>.105&&!g.motor.dodgeCooldown){g.input.tap('dodge');perfect++}
          }
          frameLogic(1)
          phase=Math.max(phase,o.phase)
          hits=Math.max(hits,f.hits)
        }
        g.input.x=g.input.z=0
        return {phase,perfect,hits,hp:f.health,state:g.ui.mode,boss:f.boss?.health}
      }
      window.where=()=>({id:g.here,task:g.village.objective.label,state:g.ui.mode,party:g.saveData.party,location:g.motor.position.toArray()})
      window.finish=()=>{for(let i=0;g.ui.mode==='scene'&&i<30;i++)g.director.next()}
      window.place=(id,dx=0,dz=1.31,yaw=0)=>{
        const p=g.village.get(id).root.position
        g.motor.reset({x:p.x+dx,z:p.z+dz})
        g.camera.reset(yaw)
        frameLogic(2)
      }
      window.walkTo=(at,stop=1.63,max=840)=>{
        const p=g.motor.position,t=typeof at==='string'?g.village.get(at).root.position:at
        let frame=0
        while(frame<max&&Math.hypot(t.x-p.x,t.z-p.z)>stop&&g.ui.mode==='playing'){
          const a=Math.atan2(t.x-p.x,t.z-p.z)-g.camera.yaw
          g.input.x=Math.sin(a);g.input.z=Math.cos(a)
          frameLogic(1)
          frame++
        }
        g.input.x=g.input.z=0
        frameLogic(5)
        if(frame===max)throw Error('Walk blocked '+JSON.stringify(at)+' '+JSON.stringify(where()))
        return frame
      }
      window.use=(id,dx=0,dz=1.31,yaw=0)=>{
        place(id,dx,dz,yaw)
        if(g.village.active?.id!==id)throw Error('Expected '+id+', got '+g.village.active?.id+' '+JSON.stringify(where()))
        g.command('interact')
      }
      window.confirm=(flag,tag='')=>{
        if(!flag)throw Error('At '+tag+' '+JSON.stringify(where())+' '+g.saveData.flags.join(','))
      }
      window.hold=(key,on=true)=>g.input.button(key,'touch',on)
      window.hit=(key,n=1)=>{g.input.tap(key);frameLogic(n)}
      window.slam=()=>{hit('jump',14);hit('attack',40)}
      if(region===1){
        use('gate')
        for(let n=0;n<180&&g.travel.busy;n++)await new Promise(resolve=>requestAnimationFrame(resolve))
      }else await g.travel.go(region)
      return where()
    },region)
    console.log('Arrival',ready)
    assert.equal(ready.id,region)
    assert.equal(ready.state,'scene')
    await shot('arrival')
    await page.evaluate(()=>{finish();frameLogic(10)})
    await shot('path')
    await visit(page,shot,ctx)
  },{...options,save})
}
export async function guardian(page,shot,region,secondPhase){
  const battle=await page.evaluate(()=>{
    const g=game,f=g.fight
    place('seal')
    const result=fightFrames(2400)
    confirm(f.canBegin(),'arena '+JSON.stringify(result))
    use('seal')
    confirm(f.boss,'summon')
    confirm(f.foes.every(e=>e.alive||!e.root.visible),'guards visible during challenge')
    return {name:f.boss.name,guards:result}
  })
  console.log('Guardians',battle)
  await shot('boss')
  await page.evaluate(()=>{
    finish()
    for(let i=0;i<240&&game.fight.boss&&!(game.fight.boss.state==='wind'&&game.fight.boss.part>.49);i++)fightFrames(1,true)
  })
  await shot('threat',.09)
  if(secondPhase)await secondPhase()
  const result=await page.evaluate(()=>{
    const state=fightFrames(4200)
    // A fusion or finishing blow can put the defeat animation in slow
    // motion. Wait for the victory transition, with a real-time bound.
    for(let n=0;n<300&&game.ui.mode==='playing'&&game.fight.boss;n++)frameLogic(1)
    return {...state,after:where()}
  })
  console.log('Duel',result)
  assert.equal(result.phase,2)
  assert.equal(result.after.state,'scene')
  await shot('victory')
  const journey=await page.evaluate(()=>{
    finish();frameLogic(10)
    return game.saveData
  })
  assert.ok(journey.flags.includes('chapter'+region))
  for(const role of parties[region])assert.ok(journey.party.includes(role),role)
  return journey
}
export async function returnTrip(page,shot,region){
  await page.evaluate(()=>game.command('map'))
  await shot('atlas')
  await page.evaluate(()=>game.command('routes'))
  await shot('stops')
  const back=await page.evaluate(async i=>{
    const g=game,previous=g.saveData.coins
    await g.travel.go(0)
    const farm=g.here===0&&g.village.get('gate').enabled()
    await g.travel.go(i)
    return {farm,...where(),coins:g.saveData.coins-previous,visits:g.saveData.visits,scarf:g.saveData.gear[2]}
  },region)
  assert.equal(back.id,region)
  assert.equal(back.farm,true)
  assert.equal(back.state,'playing')
  assert.equal(back.coins,0)
  assert.ok(back.visits.includes(region))
  assert.equal(back.scarf,'scarf')
  console.log('Round trip',back)
}
