import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

// Exercise a whole save in one session, using game controls and authored paths.
// No resets, warps, stat boosts, injected flags, or scripted boss damage.
// A developer can opt into resuming an earlier local attempt while editing a chapter.
const files=process.env.CHECKPOINTS
const from=Number(process.env.FROM||0)
const until=Number(process.env.THROUGH||6)
const key='milky-odyssey:journey'
const checkpoint=i=>join(files,'after-'+i+'.json')
if(files)mkdirSync(files,{recursive:true})
if(from)assert.ok(files&&existsSync(checkpoint(from-1)))
const save=from?JSON.parse(readFileSync(checkpoint(from-1),'utf8')):undefined
const totals=[3,6,9,12,14,16,17]
const drivers=[]

function controls(){
  const g=game,h=g.input,f=g.fight
  const loc=()=>g.motor.position
  const show=p=>[p.x,p.y,p.z].map(k=>k?.toFixed(2))
  const check=(v,why)=>{
    if(v)return
    const m=g.motor,q=m.position,r=g.village
    const walls=g.world.walls.filter(w=>Math.hypot(w.x-q.x,w.z-q.z)<4+Math.max(w.width,w.depth)*.5)
    throw Error(why+' '+JSON.stringify({
      mode:g.ui.mode,point:show(q),region:g.here,task:r.objective.label,near:r.active?.id,
      floor:m.grounded,hp:f.health,attack:f.active,foes:f.foes.filter(c=>c.alive&&c.aggro).map(o=>[o.name,show(o.position),o.health]),
      obstacles:walls.slice(0,4).map(w=>[...show(w),w.width.toFixed(1),w.depth.toFixed(1)]),
    }))
  }
  const point=(id,x=0,z=0)=>{
    if(Array.isArray(id))return {x:id[0]+x,z:id[1]+z}
    const p=typeof id==='string'?g.village.get(id)?.root.position:id
    check(p,'Missing '+id)
    return {x:p.x+x,z:p.z+z}
  }
  const dist=p=>Math.hypot(p.x-loc().x,p.z-loc().z)
  const stop=()=>{h.x=h.z=0}
  const aim=(p,speed=1)=>{
    const a=Math.atan2(p.x-loc().x,p.z-loc().z)-g.camera.yaw
    h.x=Math.sin(a)*speed;h.z=Math.cos(a)*speed
  }
  const tick=frames=>frameLogic(frames)
  const press=(id,n=1)=>{h.tap(id);tick(n)}
  const hold=(id,on=true)=>h.button(id,'touch',on)
  const talk=(choice=0)=>{
    for(let i=0;i<50&&g.ui.mode==='scene';i++)g.director.next(choice)
    check(g.ui.mode==='playing','Did not leave scene')
  }
  const skirmish=(all=false)=>{
    let i=0,phase=0
    while(i++<3800&&g.ui.mode==='playing'){
      const o=f.boss||f.target(all?13:7)
      if(!o?.alive)break
      const d=dist(o.position)
      if(d>o.radius+1.24)aim(o.position)
      else stop()
      if(d<o.radius+2.4&&i%15===1)h.tap('attack')
      if(d<4.2&&f.skillTime<=0&&i%22===3)h.tap('skill')
      if(d<4.2&&g.party.cooldown<=0&&i%17===7)h.tap('partner')
      if(d<5&&g.party.fusion.ready)h.tap('fusion')
      if(o.state==='wind'&&o.delay<.172&&o.delay>.108&&!g.motor.dodgeCooldown)h.tap('dodge')
      tick(1)
      phase=Math.max(o.phase,phase)
    }
    stop()
    check(i<3800&&g.ui.mode!=='paused','Combat stalled')
    return phase
  }
  const walk=(id,range=1.65,clear=true)=>{
    const p=point(id)
    let n=0,closest=Infinity,stall=0
    while(dist(p)>range&&n++<1350){
      check(g.ui.mode==='playing','While walking to '+JSON.stringify(id))
      if(clear&&f.foes.some(o=>o.alive&&o.aggro&&dist(o.position)<6)){
        skirmish()
        stall=0;closest=Infinity
        continue
      }
      if(dist(p)<closest-.08){closest=dist(p);stall=0}
      if(++stall>80)break
      aim(p,Math.min(1,.4+dist(p)*.37))
      tick(1)
    }
    stop()
    tick(12)
    check(dist(p)<=range+.56,'Blocked towards '+JSON.stringify(id)+' '+show(p))
  }
  const path=(...nodes)=>{for(const n of nodes)walk(n,Array.isArray(n)?.65:1.57)}
  const use=(id,choice=0)=>{
    check(g.village.active?.id===id,'Cannot interact with '+id)
    press('interact')
    if(choice!==null)talk(choice)
  }
  const meet=(id,choice=0)=>{
    walk(id)
    if(!g.village.active&&f.activeFight){skirmish();walk(id)}
    use(id,choice)
  }
  const boss=()=>{
    const id=g.here?'seal':'echo'
    walk(id)
    skirmish(true)
    check(f.canBegin(),'Guards remain')
    meet(id)
    check(f.boss,'No boss summoned')
    const phase=skirmish()
    tick(180)
    check(phase===2,'Boss skipped second phase')
    talk()
    check(g.book.has('boss'+g.here),'Guardian has not fallen')
    if(g.here)check(g.book.has('chapter'+g.here),'Missing chapter')
  }
  const rest=()=>{tick(360);check(!f.activeFight,'Still in battle')}
  const menu=(...buttons)=>{
    g.command('menu')
    for(const id of buttons){
      const btn=document.querySelector('#content [data-do="'+id+'"]')
      check(btn&&!btn.disabled,'Disabled menu item '+id)
      btn.click()
    }
    if(g.ui.mode==='paused')g.command('close')
    check(g.ui.mode==='playing','Return to field')
  }
  window.v={walk,path,dist,point,aim,stop,skirmish,talk,tick,press,hold,check,use,meet,boss,rest,menu}
}

drivers.push(()=>{
  const {tick,path,meet,check,boss,menu,rest}=v
  const g=game
  tick(68)
  meet('egg',1)
  check(g.book.has('faucet'),'Missing choice')
  path([.4,8],[0,-4])
  meet('well')
  for(const id of ['river','leaf','wind'])meet(id)
  check(g.book.has('well'),'Bells')
  path([0,-4],[.2,-10],[5,-10])
  meet('mill',1)
  check(g.book.has('tracks'),'Compass')
  path([2,-10],[-3,-12])
  meet('echo')
  boss()
  meet('dog')
  check(g.party.buddyId==='dog','Rescue')
  path([-7,-15],[0,-9],[0,8],[6,17])
  meet('table')
  rest()
  menu('town','town:1','build:1')
  menu('gear','gear:ladle','wear:ladle','rack:2','wear:scarf')
  menu('learn','learn:0','study:0','study:0','path:0:1','learn:1','study:1')
  check(g.saveData.skills[0]===2&&g.saveData.talents[0]===1&&g.saveData.gear[2]==='scarf','Training and equipment')
  path([7,16],[0,8],[0,-10],[5,-13],[9.5,-16],[10,-23],[11,-29])
})

drivers.push(()=>{
  const {tick,path,meet,check,boss,walk,press,hold,point,aim,stop,use}=v,r=game.village
  const slam=()=>{press('jump',14);press('attack',45)}
  meet('rooster')
  walk('hollow')
  hold('attack');tick(54);hold('attack',false);tick(50)
  check(r.has('hollow'),'Heavy')
  path([-25,19],[-22,12],'brook');tick(137)
  check(r.has('brook'),'Stillness')
  path([-9,11],[-10,16],[-7,21],[0,24],[6,23],'crown')
  slam()
  check(r.has('crown'),'Landing')
  path([6,23],[0,24])
  meet('rooster',1)
  check(r.has('forhim')&&game.party.buddyId==='rooster','Trust')
  path([6,23],[13,18],[12,13])
  walk(point('brink',0,1),.42)
  use('brink')
  aim(point('drift'))
  hold('jump')
  tick(121)
  stop();hold('jump',false);tick(60)
  check(r.has('soar'),'Glide')
  meet('trickster')
  path([22,-9],'snare')
  if(!r.has('sprung'))slam()
  path([22,-9])
  meet('trickster')
  path([10,-4],[8,-10])
  meet('little')
  path([15,-24])
  walk(point('mimic',0,1),.51)
  aim(point('mimic'));tick(2);stop()
  press('attack',26);press('dodge',43)
  walk('mimic')
  slam()
  check(r.has('lesson'),'Copy class')
  meet('little')
  path([13,-23],[11,-19],[4,-21],[-2,-16],[-9,-13])
  boss()
})

drivers.push(()=>{
  const {tick,path,meet,check,boss,walk,point,aim,stop,use}=v,r=game.village
  meet('powder')
  for(const id of ['west','east']){
    const side=id==='west'?-1:1
    path([10*side,22],id)
    const glass=r.get(id).root
    for(let i=0;i<650&&!r.has(id);i++){
      tick(1)
      r.story.animate(game.elapsed,1/60)
      if(glass.children[3].visible)use(id)
    }
    check(r.has(id),id+' sunlight')
    path([10*side,22],[-2,24])
  }
  meet('powder')
  check(game.party.buddyId==='powder','Grapple partner')
  walk(point('hook',0,.82),.36)
  use('hook')
  tick(108)
  check(r.has('rope')&&r.range('landing')<1.13,'Grapple')
  path([-7,-6])
  meet('mouse')
  path([-7,-6],[-18,-6],[-28,-12])
  meet('ledger')
  path([-28,-12],[-33,-22],[-25,-30])
  meet('purse')
  path([-25,-30],[-33,-22],[-28,-12],[-18,-6],[-7,-6])
  meet('mouse')
  check(r.has('shared'),'Trade')
  meet('bean')
  for(let i=0;i<551&&game.party.powers.rolling;i++){
    aim(r.objective.point.root.position)
    tick(1)
  }
  stop()
  check(r.has('race')&&game.saveData.times.race,'Finish race')
  path([-28,-12],[-18,-6],[-7,-6],[2,-10])
  boss()
  path([17,-30])
})

drivers.push(()=>{
  const {tick,path,meet,check,boss,walk,press,hold,point,aim,stop,use}=v,r=game.village
  path([0,28],[-6,25])
  meet('fish')
  meet('line')
  walk('net',2.32)
  use('net')
  check(r.has('net'),'Tow line')
  meet('fish')
  walk(point('deep1:dive',0,1.4),.39)
  press('partner',96)
  check(game.motor.diving&&r.has('deep1'),'First pearl')
  for(const id of ['deep2','deep3']){
    if(id==='deep3')press('dodge',8)
    for(let i=0;i<300&&!r.has(id);i++){aim(r.get(id).root.position);tick(1)}
    stop()
    check(r.has(id)&&game.motor.diving,'Swim to '+id)
  }
  hold('jump');tick(90);hold('jump',false)
  check(!game.motor.diving,'Resurface')
  path([-15,-2],[-26,-2])
  meet('veil')
  meet('breach')
  for(let i=1;i<=3;i++){
    tick(i===1?120:178)
    use('breach')
    check(r.has('wall'+i),'Tide '+i)
  }
  meet('veil')
  path([-26,-2],[-15,-2],[5,5])
  meet('bottle')
  path([5,5])
  meet('lamp')
  check(r.joined('bottle'),'Fire')
  path([5,5],[23,-8],[25,-10])
  boss()
  path([12,-29],[6,-32],[2,-31])
})

drivers.push(()=>{
  const {tick,path,meet,check,boss,press,hold}=v,r=game.village
  path([0,31],[-2,27])
  meet('rabbit')
  for(const id of ['hare1','hare2','hare3'])meet(id)
  path([-21,17],[-14,22])
  meet('rabbit')
  check(r.joined('rabbit'),'Windrunner')
  path([-14,22],[-21,17],[-23,10])
  meet('jump')
  press('jump',20)
  press('jump',78)
  check(r.has('fly'),'Wind assist')
  meet('cat')
  path([-20,-7])
  meet('foot')
  check(game.party.powers.climb,'Grip')
  hold('jump');tick(176);hold('jump',false)
  check(r.has('climb'),'Ledge')
  path([-22,-17]);meet('letter',1)
  check(r.has('table')&&r.has('post'),'Return postcard')
  path([-22,-17],[-16,-17],[-13,-21],[-7,-19],[0,-21],[7,-17],[15,-13])
  boss()
  path([7,-27],[9,-32])
})

drivers.push(()=>{
  const {tick,path,meet,check,boss,press,walk,aim,stop,rest,menu,talk,point}=v,r=game.village
  path([-2,27],[-7,23],[-13,24])
  meet('soy')
  path([-19,19])
  meet('sprig')
  path([-30,20]);meet('root')
  path([-33,4]);meet('dewfall')
  path([-21,5],[-17,11],[-10,14],[-7,17])
  for(const choice of [2,0,0])meet('vat',choice)
  check(r.has('gold'),'Brew')
  meet('soy')
  path([-7,23],[-1,22],[6,24],[12,23])
  meet('tea')
  meet('real')
  path([27,12],[30,9])
  meet('fake')
  path([30,9],[27,12],[22,16])
  meet('tea',1)
  check(r.joined('tea'),'True reflection')
  path([22,16],[27,12],[30,9],[29,4],[27,-3])
  walk('lure',1.28)
  rest()
  press('partner',6)
  check(game.fight.lure,'Decoy')
  aim(point([18,-9]));tick(54);stop()
  tick(144)
  check(r.has('pollen'),'Pollen')
  path([24,-15],[18,-16],[11,-12],[6,-6],[1,0],[-5,-6],[-12,-3],[-18,-4],[-26,1],[-24,-5])
  rest()
  menu('party','party:soy','pick:partner:soy')
  walk('heart',2.18)
  press('partner',156)
  check(game.ui.mode==='scene','Elixir')
  talk()
  check(r.has('purified'),'Cure')
  path([-24,-5],[-26,1],[-18,-4],[-12,-3],[-5,-6])
  boss()
  path([-15,-26],[-19,-27],[-23,-25])
})

drivers.push(()=>{
  const {tick,path,meet,check,boss,press,walk,rest,talk}=v,r=game.village
  path([2,25])
  meet('sigma')
  path([-9,23]);meet('before')
  path([-26,18]);meet('now')
  path([-29,-2],[-22,-4]);meet('after',1)
  check(r.has('five'),'Morning promise')
  path([-10,13],[0,18],[7,14])
  meet('first')
  walk('second',.87,false)
  tick(258)
  check(r.has('both'),'Twin disks')
  path([28,2])
  meet('sigma')
  for(const [text,button] of [['跳躍','jump'],['閃避','dodge'],['出拳','attack']]){
    for(let n=0;n<132&&!r.objective.label.includes('現在'+text);n++)tick(1)
    check(r.objective.label.includes('現在'+text),'Missing cue '+text)
    press(button,13)
  }
  check(game.ui.mode==='scene','Duet')
  talk()
  check(r.joined('sigma'),'Joining the party')
  path([29,-14],[19,-19],[12,-16],[5,-10],[-4,-12])
  boss()
  path([-6,-34],[0,-37],[7,-36])
  meet('feast')
  check(r.has('meal')&&game.book.canBegin,'No breakfast')
  path([7,-36])
  rest()
})

await withGame(async page=>{
  await page.evaluate(controls)
  if(!from)assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null)
  await page.evaluate(()=>game.command('begin'))
  await page.waitForFunction(()=>!game.travel.busy&&game.ui.mode==='playing')
  for(let i=from;i<=until;i++){
    if(i){
      await page.evaluate(id=>v.meet(id,null),i===1?'gate':'next')
      await page.waitForFunction(()=>!game.travel.busy)
      assert.deepEqual(await page.evaluate(()=>[game.here,game.ui.mode]),[i,'scene'])
      await page.evaluate(()=>{v.talk();v.tick(10)})
    }
    await page.evaluate(drivers[i])
    const s=await page.evaluate(k=>{
      game.command('menu')
      const data=JSON.parse(localStorage.getItem(k))
      game.command('close')
      return data
    },key)
    assert.ok(s.flags.includes('chapter'+i))
    assert.equal(s.party.length,totals[i])
    assert.deepEqual(s.visits,Array.from({length:i+1},(_,i)=>i))
    console.log('Chapter',i+1,s.party.length,'in party',s.coins,'coins',s.seconds,'simulation seconds')
    if(files)writeFileSync(checkpoint(i),JSON.stringify(s))
  }
  if(until===6){
    await page.evaluate(()=>v.meet('next',null))
    await page.waitForFunction(()=>!game.travel.busy)
    const returned=await page.evaluate(k=>{
      v.tick(24)
      game.command('menu')
      return [game.here,game.ui.mode,JSON.parse(localStorage.getItem(k)),!!document.querySelector('[data-do="morning"]')]
    },key)
    const [home,mode,s,book]=returned
    assert.equal(home,0)
    assert.equal(mode,'paused')
    assert.equal(book,true)
    assert.equal(s.party.length,17)
    assert.equal(s.gear[0],'ladle')
    assert.ok(s.flags.includes('r6/meal')&&s.flags.includes('r4/table'))
    assert.equal(s.flags.filter(k=>/^boss\d$/.test(k)).length,7)
    assert.equal(s.flags.filter(k=>/^chapter\d$/.test(k)).length,7)
    if(files)writeFileSync(checkpoint('home'),JSON.stringify(s))
    console.log('Back home with seventeen, seven guardians and the Book of Tomorrow.')
  }
},{save})
