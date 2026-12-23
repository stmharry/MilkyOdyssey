import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {withGame} from './harness.mjs'

const locale=process.env.GAME_LOCALE??'zh-TW'
const words={
  'zh-TW':{peaks:/雪山/,start:'聽渡船點名',again:'再答一次',rise:/上浮/,bell:/撞鐘/,leg:'雞腿'},
  en:{peaks:/Curd Peaks/,start:'Hear the roll call',again:'Answer again',rise:/surface/,bell:/ring the bell/,leg:'drumstick'},
  'zh-CN':{peaks:/雪山/,start:'听渡船点名',again:'再答一次',rise:/上浮/,bell:/撞钟/,leg:'鸡腿'},
}[locale]

// Start a returning journey at the submerged stair. No warps, quest
// callbacks or writes to the bubble, player or camera during the run.
const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-3.json')))
assert.ok(save.flags.includes('chapter3')&&!save.flags.includes('r3/answered'))
save.partner='fish'
save.at={x:-1.81,z:13,yaw:0}
const tiny=!!process.env.TINY
save.settings={...save.settings,sound:false,quality:tiny?0:1,reduced:tiny,largeText:tiny}
const viewport=tiny?{width:568,height:320}:{width:844,height:390}
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
let resumed
for(const replay of [false,true])await withGame(async(page,shot)=>{
  assert.equal(await page.evaluate(()=>document.documentElement.lang),locale)
  if(!replay){
    // A detached pocket lets us compare strokes at identical range
    // without overriding any of the live game's simulation.
    const strokes=await page.evaluate(async()=>{
      const {Pocket}=await import(new URL('src/game/chapters/bubble.ts',location.href).href)
      const stroke=(x,z,diving=true)=>{
        const bubble=new Pocket(),start=bubble.p.clone()
        const swimmer={position:start.clone(),velocity:start.clone().set(x,0,z),diving}
        swimmer.position.x+=1.2
        swimmer.position.y-=1
        const event=bubble.step(1/60,swimmer)
        const speed=bubble.v.length(),drift=bubble.v.z
        swimmer.diving=false
        let bank=false
        for(let i=0;i<90;i++)if(bubble.step(1/60,swimmer)==='bank')bank=true
        return {event,speed,drift,bank,settled:bubble.v.x>=0&&bubble.p.y===start.y}
      }
      return [stroke(-8,0),stroke(-2,0),stroke(-3,1.8),stroke(2,0),stroke(-8,0,false)]
    })
    const [kick,nudge,glance,away,dry]=strokes
    assert.equal(kick.event,'tap')
    assert.ok(kick.bank&&kick.settled&&kick.speed>nudge.speed&&!nudge.bank)
    assert.ok(glance.drift>0)
    assert.equal(away.speed+dry.speed,0)
  }
  const state=()=>page.evaluate(()=>{
    const g=game,r=g.village,b=r.root.getObjectByName('有')
    return {mode:g.ui.mode,line:g.director.current?.say,active:r.active?.label,goal:r.objective.label,
      diving:g.motor.diving,p:g.motor.position.toArray(),velocity:g.motor.velocity.y,
      bubble:b?.position.toArray(),visible:b?.visible,done:r.has('answered'),
      bond:g.saveData.bonds.fish,coins:g.saveData.coins}
  })
  const tick=n=>page.evaluate(n=>frameLogic(n,()=>game.input.frame(1/60)),n)
  const keys=async(n,...buttons)=>{
    for(const b of buttons)await page.keyboard.down(b)
    await tick(n)
    for(const b of buttons)await page.keyboard.up(b)
  }
  const take=async name=>{
    if(process.env.SHOTS&&!replay)await shot(name,.135)
    else if(['net','burst','returned','nudge','line-up','rise','surface'].includes(name))await page.evaluate(()=>renderFrame(.135))
    const s=await state()
    console.log(name,s.line||s.goal,s.p.map(n=>n.toFixed(2)),s.bubble?.map(n=>n.toFixed(2)))
    return s
  }
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.here===3&&!game.travel.busy)
  await tick(3)
  if(replay){
    // This is a new browser with the unedited post-bell save. Walk
    // back to the same step and cancel a dive before the replay.
    const loaded=await take('reload')
    assert.equal(loaded.done,true)
    assert.equal(loaded.bond,resumed.bonds.fish)
    assert.match(loaded.goal,words.peaks)
    await keys(52,'a')
    await keys(147,'s')
    await tick(30)
    const buoy=await take('return')
    assert.equal(buoy.active,words.again)
    await keys(1,'e')
    await tick(71)
    assert.ok((await state()).diving)
    await keys(75,'Space')
    await tick(14)
    await keys(1,'e')
    await tick(3)
    assert.match((await take('cancel')).goal,words.peaks)
  }
  const before=await take('buoy')
  assert.equal(before.active,replay?words.again:words.start)
  assert.match(before.goal,words.peaks)
  await keys(replay?1:24,'e')
  if(!replay){
    await take('roll')
    await keys(23,'Enter')
    await take('fish')
    await keys(1,'Escape')
  }
  await tick(100)
  assert.equal((await take('net')).diving,true)

  // The most obvious straight swim bursts it on the red spines.
  await keys(65,'w')
  await keys(12,'s')
  const miss=await take('burst')
  assert.equal(miss.done,replay)
  assert.equal(miss.visible,false)
  if(process.env.SHOTS&&!replay)await page.waitForTimeout(1200) // The toast uses wall time.
  await keys(52,'s')
  await tick(46)
  assert.ok((await take('returned')).visible)
  // Swim round the left, push it across the net and coast. Approach
  // from behind again once its sideways momentum has dissipated.
  await keys(45,'a')
  await keys(48,'w')
  await tick(14)
  await take('side')
  await keys(48,'d')
  assert.ok((await take('nudge')).bubble[0]>-1)
  await tick(28)
  await keys(22,'d','s')
  await keys(18,'s')
  assert.ok((await take('line-up')).bubble[0]>1)
  await keys(74,'w')
  await tick(24)
  assert.match((await take('rise')).goal,words.rise)
  await keys(63,'Space')
  await tick(21)
  const surface=await take('surface')
  assert.ok(surface.bubble[1]>0)
  assert.equal(surface.diving,false)
  assert.match(surface.goal,words.bell)
  await keys(1,'Space')
  await tick(58)
  assert.match((await state()).goal,words.bell,'a jump beside the bubble is not a bounce')
  await keys(34,'w')
  await tick(16)
  await keys(1,'Space')
  await tick(30)
  const leap=await take('leap')
  assert.ok(leap.velocity>10,'bubble returned the impact')
  await tick(8)
  await take('bell')
  await tick(48)
  const done=await take('roll-again')
  assert.equal(done.mode,'scene')
  assert.equal(done.done,true)
  assert.equal(done.bond,before.bond+(replay?0:2))
  assert.equal(done.coins,before.coins)
  if(!replay)for(const name of ['answer','why','net-story','lunch','chopsticks','look','last']){
    await keys(name==='chopsticks'?68:31,'Enter')
    await take(name)
  }
  await keys(1,'Escape')
  await tick(6)
  assert.match((await state()).goal,words.peaks)
  assert.ok(await page.evaluate(leg=>game.village.journal().includes(leg),words.leg))
  const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem(game.book.key)))
  assert.equal(persisted.flags.filter(id=>id==='r3/answered').length,1)
  assert.equal(persisted.bonds.fish,done.bond)
  console.log(replay?'replay saved':'first answer saved',{before:before.bond,after:done.bond})
  if(replay)return
  resumed=persisted
  await page.evaluate(async()=>{
    const run=game.village.root.getObjectByName('有')
    window.freed=false
    run.children[0].geometry.addEventListener('dispose',()=>window.freed=true)
    await game.travel.go(2)
  })
  assert.ok(await page.evaluate(()=>window.freed&&game.here===2))
  await page.evaluate(()=>game.travel.go(3))
  await tick(4)
  assert.ok((await state()).done)
  assert.equal(await page.evaluate(()=>game.village.get('deep1:roll').label),words.again)
  assert.equal((await state()).bond,done.bond)
},{save:replay?resumed:save,viewport})
