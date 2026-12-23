import { withGame } from './harness.mjs'
import { controls } from './overland.mjs'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const locale=process.env.GAME_LOCALE??'zh-TW'
const prompts={
  'zh-TW':{
    allergy:'花粉過敏',card:'明信片',bloomed:'三條毛巾都開花了',towels:'三條毛巾',
    jump:'現在跳',caught:'接到了',missed:'沒接到',assist:'慢慢來',up:'毛巾拉好了',
  },
  en:{
    allergy:'Pollen Allergy',card:'postcard',bloomed:'All three towels bloomed',towels:'three towels',
    jump:'Jump now',caught:'Caught it',missed:'Missed',assist:'Wait for pollen',up:'Towel up',
  },
  'zh-CN':{
    allergy:'花粉过敏',card:'明信片',bloomed:'三条毛巾都开花了',towels:'三条毛巾',
    jump:'现在跳',caught:'接到了',missed:'没接到',assist:'慢慢来',up:'毛巾拉好了',
  },
}[locale]
assert.ok(prompts,'Unsupported locale '+locale)

const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS||'.','after-5.json'),'utf8'))
assert.ok(save.flags.includes('chapter5')&&!save.flags.includes('r5/bless'))
// CHECKPOINTS=/path/to/trip93 [BIG=1] [REDUCED=1] [AFTER_BOSS=1] [NG=1]
// Set SHOTS to a directory for actual rendered phone frames.
const big=!!process.env.BIG,afterBoss=!!process.env.AFTER_BOSS
if(process.env.NG){save.run=2;save.lead='soy';save.partner='tea'}
if(afterBoss)save.flags=save.flags.filter(id=>id!=='chapter5')
const viewport=big?{width:844,height:390}:{width:568,height:320}
save.settings.quality=big?1:0
save.settings.largeText=true
save.settings.reduced=!!process.env.REDUCED
save.at=afterBoss?{x:-7,z:-21,yaw:0}:{x:-24,z:1,yaw:0}
await withGame(async(page,shot)=>{
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.here===5&&game.ui.mode==='playing')
  assert.equal(await page.evaluate(()=>document.documentElement.lang),locale)
  await page.evaluate(controls)
  await page.evaluate(prompts=>{window.pollen=prompts},prompts)
  if(afterBoss)await page.evaluate(()=>{
    const g=game,r=g.village,peg=r.get('heart:sneeze')
    v.check(!peg.enabled()&&!peg.root.visible&&!r.journal().includes(pollen.allergy)&&
      r.objective.point?.id==='sealAfter','Available before the chapter ended')
    v.tick(3);v.use('sealAfter')
    v.check(r.complete&&peg.enabled()&&peg.root.visible,'Did not appear after the final conversation')
    // Resume the same road approach as a previously cleared chapter.
    g.motor.reset({x:-24,z:1})
    g.party.place()
  })
  await page.evaluate(()=>{
    const g=game,r=g.village
    window.id='heart:sneeze'
    window.stored=()=>JSON.parse(localStorage.getItem('milky-odyssey:journey'))
    const soy=r.get('soy').root,home=soy.position.clone()
    window.actorHome=()=>v.check(soy.position.equals(home)&&soy.visible===!g.party.has('soy'),'Actor not restored')
    window.skip=()=>{v.tick(8);v.press('menu')}
    window.cost=()=>{
      let draws=0,triangles=0
      r.story.animate(g.elapsed,1/60)
      r.get(id).root.traverseVisible(o=>{
        if(!o.isMesh&&!o.isSprite)return
        draws++
        triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
      })
      const start=performance.now()
      for(let i=0;i<40;i++)r.story.animate(g.elapsed+i/60,1/60)
      return {draws,triangles,chapterMsPerAnimate:(performance.now()-start)/40}
    }
    window.exit=()=>v.check(r.objective.point?.id==='next'&&r.get('seal').enabled(),'Road or rematch missing')
    window.waitForCue=label=>{
      for(let n=0;n<500&&g.ui.mode==='playing';n++){
        if(r.objective.label.includes(label))return
        v.tick(1)
      }
      v.check(false,'Expected '+label)
    }
    window.walkAcross=lane=>{
      const goal=v.point(id,2.66*lane,2.1)
      v.walk(goal,.21,false)
      v.check(v.dist(goal)<.6,'Under clip')
      g.party.animate(.26)
    }
    exit()
    v.check(r.journal().includes(pollen.allergy),'Missing note')
    v.walk([-24,-2],.3)
    g.camera.reset(0)
    g.party.animate(.26)
  })
  await shot('approach')
  await page.evaluate(()=>{
    v.walk(id,2.3)
    v.use(id,null);v.tick(45)
  })
  await shot('inhale')
  await page.evaluate(()=>{game.director.next();v.tick(60)})
  await shot('soy')
  await page.evaluate(()=>{
    for(let i=0;i<3;i++)game.director.next()
    v.check(game.director.current.say.includes(pollen.card),'Missing earlier letter')
    v.tick(48)
  })
  await shot('card')
  await page.evaluate(()=>{
    while(!game.director.current.choices)game.director.next()
    v.tick(60)
  })
  await shot('choice')
  await page.evaluate(()=>{
    v.talk(1);v.tick(5);exit();actorHome()
    v.use(id,null);skip()
    v.check(game.director.current?.choices,'Skip accepted the job')
    v.talk()
    walkAcross(-1)
    waitForCue(pollen.jump);v.press('jump')
    waitForCue(pollen.caught);waitForCue('1/3')
    v.walk([-24,0],.5,false)
    exit();actorHome()
    v.check(!stored().flags.includes('r5/bless')&&!game.village.has('bless'),'Walking away gave credit')
    v.walk(id,2.3,false);v.use(id);v.tick(25)
    v.check(game.village.objective.label.includes('0/3'),'Stale catches')
    v.check(!game.village.has('bless'),'Early flag')
  })
  await shot('ready')
  await page.evaluate(()=>{waitForCue(pollen.jump);v.tick(24)})
  await shot('gust')
  console.log('incoming',await page.evaluate(()=>cost()))
  // Right time, wrong towel.
  await page.evaluate(()=>v.press('jump'))
  await page.evaluate(()=>{waitForCue(pollen.missed);v.tick(13)})
  await shot('miss')
  await page.evaluate(()=>{
    waitForCue('0/3')
    const ready=game.elapsed
    walkAcross(-1)
    v.check(game.village.objective.label.includes(pollen.assist),'No assist')
    // Jump 0.55s before takeoff. A normal clip would already have closed.
    v.tick(241-Math.round(60*(game.elapsed-ready)))
    v.check(!game.village.objective.label.includes(pollen.jump),'Too late to prove assist')
    v.press('jump',20)
    game.party.animate(.15)
  })
  await shot('jump')
  await page.evaluate(()=>{waitForCue(pollen.up);v.tick(47)})
  await shot('slow')
  await page.evaluate(()=>{waitForCue(pollen.caught);v.tick(9)})
  await shot('catch')
  await page.evaluate(()=>{v.tick(65)})
  await shot('sprout')
  await page.evaluate(()=>{
    const r=game.village
    for(const [lane,count] of [[1,1],[0,2]]){
      waitForCue(count+'/3')
      walkAcross(lane)
      waitForCue(pollen.jump)
      v.tick(10)
      v.press('jump')
      waitForCue(pollen.caught)
      v.check(r.has('bless')===(count===2)&&stored().flags.includes('r5/bless')===(count===2),'Incorrect save point')
    }
    v.tick(85)
  })
  await shot('three')
  console.log('flowering',await page.evaluate(()=>cost()))
  await page.evaluate(()=>{
    v.tick(60)
    v.check(game.village.has('bless')&&game.ui.mode==='scene','No success')
    game.director.next();v.tick(32)
  })
  await shot('reply')
  await page.evaluate(()=>{game.director.next();v.tick(55)})
  await shot('bowl')
  await page.evaluate(()=>{game.director.next();v.tick(80)})
  await shot('bloom')
  await page.evaluate(()=>{game.director.next();v.tick(60)})
  await shot('look')
  const result=await page.evaluate(()=>{
    v.talk();v.tick(2);exit();actorHome()
    const g=game,r=g.village,first=stored()
    v.check(r.journal().includes(pollen.bloomed),'Journal unchanged')
    v.use(id)
    for(const [i,lane] of [-1,1,0].entries()){
      waitForCue(i+'/3')
      walkAcross(lane)
      waitForCue(pollen.jump)
      v.tick(13);v.press('jump')
      waitForCue(pollen.caught)
    }
    v.tick(100);skip();v.tick(3)
    exit();actorHome()
    const replay=stored()
    v.check(first.coins===replay.coins&&first.bonds.soy===replay.bonds.soy&&
      replay.flags.filter(f=>f==='r5/bless').length===1,'Duplicate reward')
    return {run:replay.run,coins:replay.coins,flags:replay.flags,quality:g.display.quality}
  })
  for(const flag of save.flags)assert.ok(result.flags.includes(flag),flag)
  // Reopen a completed save and leave via the regular travel menu route
  // during a fresh attempt. Ensure scene-owned geometry is released.
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game?.display)
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.here===5&&game.ui.mode==='playing')
  const unload=await page.evaluate(async towels=>{
    const g=game,r=g.village,id='heart:sneeze'
    const peg=r.get(id).root
    if(!r.has('bless')||!r.journal().includes(towels)||r.objective.point?.id!=='next')throw Error('Resume failed')
    const meshes=new Set()
    peg.traverse(o=>{if(o.isMesh)meshes.add(o.geometry)})
    const count=meshes.size
    meshes.forEach(geo=>geo.addEventListener('dispose',()=>meshes.delete(geo)))
    g.input.tap('interact')
    g.simulate(1/60);g.input.end()
    for(let i=0;i<5&&g.director.current;i++)g.director.next(0)
    if(!r.objective.label.includes('0/3'))throw Error('No replay from restored position')
    await g.travel.go(4)
    if(g.here!==4||meshes.size||!count)throw Error('Leaked orchard')
    await g.travel.go(5)
    if(!g.village.has('bless')||g.village.objective.point?.id!=='next')throw Error('Stale round')
    return count
  },prompts.towels)
  console.log({viewport,quality:result.quality,run:result.run,afterBoss,reduced:save.settings.reduced,
    releasedGeometries:unload,coins:result.coins})
},{save,viewport})
