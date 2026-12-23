// CHECKPOINTS from voyage.mjs. FOR_HOME=1 exercises the other wake-up call.
import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS||'.','after-1.json'),'utf8'))
if(process.env.FOR_HOME==='1')save.flags=save.flags.map(k=>k==='r1/forhim'?'r1/forhome':k)
const home=save.flags.includes('r1/forhome')
save.settings.quality=1
save.settings.largeText=true
save.settings.reduced=home
const viewport=home?{width:844,height:390}:{width:568,height:320}

await withGame(async(page,shot)=>{
  const portrait=async name=>{
    await page.evaluate(()=>{
      const g=game,r=g.village,bird=r.get('rooster').root,a=bird.position
      v.check(bird.visible&&g.director.focus===bird,'Lost the speaker')
      v.check(!g.world.walls.some(w=>Math.hypot(a.x-w.x,a.z-w.z)<w.width*.5+.6),'Inside a tree')
      v.check(!r.points.some(k=>k.root!==bird&&k.id!=='brink'&&k.root.visible&&k.root.position.distanceTo(a)<1.38),'Inside a prop')
      g.director.frame(0)
      r.animate(g.elapsed,0)
      const head=bird.getObjectByName('head')
      const y=(dy,z)=>innerHeight*.5*(1-head.localToWorld(a.clone().set(0,dy,z)).project(g.display.camera).y)
      const box=g.director.box
      v.check(y(1.28,.19)>box.querySelector('.cinema').clientTop+3,'Comb in the matte')
      v.check(y(.29,.64)<box.querySelector('.subtitles').getBoundingClientRect().top-4,'Bill in the subtitles')
    })
    await shot(name,0)
  }
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.here===1&&game.ui.mode==='playing')
  await page.evaluate(controls)
  await page.evaluate(()=>{
    const {path,walk,check,tick}=v,r=game.village
    check(r.complete&&!r.has('dawn')&&r.objective.point?.id==='next','Expected the original forest exit')
    path([-14,-17],[-9,-13],[-5,-7],[-6,-3],[-6,6],[-1,7],[5,8])
    walk('brink')
    tick(45)
    check(r.objective.invite==='rooster','No invite at brink')
    v.use('brink')
    check(!r.travelling('rooster'),'Skipped the invite')
  })
  await shot('invite')
  await page.locator('#objective [data-do=invite]').tap()
  await page.evaluate(()=>{v.tick(2);v.use('brink',null);v.tick(45)})
  await portrait('talk')
  await page.evaluate(()=>{for(let i=0;i<3;i++)game.director.next();v.tick(60)})
  await portrait('eight')
  await page.evaluate(()=>{
    const {use,talk,tick,check}=v,g=game
    talk(1);tick(3)
    check(g.village.active?.id==='brink','Declining should leave the brink usable')
    use('brink',null)
    while(g.director.current&&!g.director.current.choices)g.director.next()
    tick(45)
  })
  await portrait('instructions')
  await page.evaluate(()=>{
    v.talk();v.tick(600)
    v.check(game.motor.grounded&&game.village.range('brink')<.01,'Launch must wait for jump')
  })
  await shot('launch')
  await page.evaluate(()=>{
    v.press('jump',90)
    v.check(game.director.current?.choices,'No retry after a short hop')
  })
  await portrait('hop')
  // Aim for the giant's root and the brook bell. A fixed offset from
  // the landing used to put the speaker inside each of these props.
  for(const [name,x,z] of [['trunk',-12.65,-3.22],['bank',-12.07,8.33]]){
    await page.evaluate(target=>{
      v.talk()
      v.hold('jump')
      for(let i=0;i<330&&game.ui.mode==='playing'&&v.dist(target)>.47;i++){v.aim(target);v.tick(1)}
      v.stop();v.hold('jump',false);v.tick(100)
      v.check(v.dist(target)<.6&&game.director.current?.choices,'Did not reach the intended landing')
    },{x,z})
    await portrait(name)
  }
  const before=await page.evaluate(()=>{
    const {tick,hold,talk,check}=v,g=game
    talk()
    hold('jump');g.input.x=1;tick(98);hold('jump',false);v.stop();tick(70)
    check(g.director.current?.choices&&!g.village.has('dawn'),'Missed the route without a retry')
    return {coins:g.saveData.coins,bond:g.saveData.bonds.rooster}
  })
  await portrait('retry')
  await page.evaluate(()=>{
    const g=game,m=g.motor,h=g.input
    window.fly=(frames,diagonal=false,speed=1)=>{
      // Full forward, one left diagonal along the bend, then forward.
      // No camera or motor writes. Keep the follow view moving between shots.
      h.x=diagonal?-Math.SQRT1_2*speed:0
      h.z=diagonal?h.x:-speed
      for(let i=0;i<frames;i++){
        v.tick(1)
        if(g.ui.mode!=='playing')break
        g.camera.follow(1/60,m,g.physics)
        g.party.animate(1/60)
      }
    }
    v.talk()
    v.hold('jump')
    fly(74)
    v.check(m.gliding,'No glide')
  })
  await shot('glide',1/60)
  await page.evaluate(()=>{fly(36);fly(95,true)})
  await shot('bend',1/60)
  await page.evaluate(()=>{fly(66,true);fly(126)})
  await shot('last-clock',1/60)
  await page.evaluate(()=>{
    fly(44)
    const g=game
    v.check(g.village.has('dawn')&&g.motor.gliding,'Delivery should register at the eighth clock')
    v.stop();v.hold('jump',false);v.tick(58)
    v.check(g.director.current?.actor==='rooster','Expected a reply on landing')
  })
  await portrait('arrive')
  await page.evaluate(()=>{game.director.next();v.tick(42)})
  await shot('question')
  const first=await page.evaluate(()=>{
    const g=game,s=g.saveData
    g.director.next();v.tick(60)
    return {coins:s.coins,bond:s.bonds.rooster,ms:s.times.dawn,reply:g.director.current?.say}
  })
  assert.equal(first.coins,before.coins+48)
  assert.equal(first.bond,before.bond+1)
  assert.ok(first.ms>6400&&first.ms<7800)
  assert.match(first.reply,home?/早餐/:/睡/)
  await portrait('reply')
  await page.evaluate(()=>v.tick(36))
  await portrait('awake')
  const again=await page.evaluate(()=>{
    v.talk()
    v.hold('jump')
    fly(141,false,.8);fly(193,true,.8);fly(230,false,.8)
    v.stop();v.hold('jump',false);v.tick(60)
    v.check(game.director.current?.choices,'No result on slower replay')
    const result=game.director.current.say
    v.talk(1);v.tick(2)
    const r=game.village
    v.check(r.range('brink')>32&&r.objective.point?.id==='next','Cannot stay downstream')
    const s=JSON.parse(localStorage.getItem('milky-odyssey:journey'))
    return {result,coins:s.coins,bond:s.bonds.rooster,ms:s.times.dawn,journal:r.story.record()}
  })
  assert.match(again.result,/\d+\.\d+ 秒/)
  assert.equal(again.coins,first.coins)
  assert.equal(again.bond,first.bond)
  assert.equal(again.ms,first.ms)
  assert.ok(again.journal.includes((first.ms/1000).toFixed(2)))
  // Re-open through the normal migration path.
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game?.display)
  assert.equal(await page.evaluate(()=>game.saveData.times.dawn),first.ms)
  console.log({home,first,replay:again.result})
},{save,viewport})
