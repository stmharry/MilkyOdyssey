import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {withGame} from './harness.mjs'

// Set EARLY=1 for the wake-up postcard and the assisted version.
const {CHECKPOINTS,EARLY,SHOTS}=process.env
const save=JSON.parse(readFileSync(resolve(CHECKPOINTS,'after-4.json')))
const awake=!!EARLY
save.at={x:0,z:32,yaw:0}
save.settings.quality=awake?1:0
save.settings.sound=false
if(awake){
  save.run=2
  save.settings.reduced=true
  save.flags=save.flags.filter(k=>k!=='r4/table').concat('r4/awake')
}
const viewport=awake?{width:844,height:390}:{width:568,height:320}

await withGame(async(page,shot)=>{
  await page.evaluate(()=>game.command('begin'))
  await page.waitForFunction(()=>game.here===4&&!game.travel.busy)
  assert.equal(await page.evaluate(()=>document.documentElement.lang),process.env.GAME_LOCALE??'zh-TW')
  const expected=await page.evaluate(async awake=>{
    const {t}=await import('./src/i18n/snow.ts')
    const g=game
    window.check=(ok,s)=>{
      if(!ok)throw Error(s+' at '+g.motor.position.toArray()+' '+g.village.objective.label+' '+g.ui.mode)
    }
    window.walk=(x,z)=>{
      const p=g.motor.position
      for(let i=0;i<240&&Math.hypot(x-p.x,z-p.z)>.38;i++){
        const a=Math.atan2(x-p.x,z-p.z)-g.camera.yaw
        g.input.x=Math.sin(a);g.input.z=Math.cos(a)
        frameLogic(1)
      }
      g.input.x=g.input.z=0
      frameLogic(8)
      check(Math.hypot(x-p.x,z-p.z)<.65,'walk')
    }
    window.openMail=()=>{
      walk(-1.91,20.2)
      check(g.village.active?.id==='back:mail','discovery')
      g.input.tap('interact');frameLogic(12)
      check(g.ui.mode==='scene','intro')
    }
    window.skip=()=>{g.input.tap('menu');frameLogic(11)}
    window.stampGoal=(key,n)=>t('stampProgress',{prompt:t(key),n})
    window.until=(key,n,max=240)=>{
      const s=stampGoal(key,n)
      for(let i=0;i<max;i++){
        if(g.village.objective.label===s)return
        frameLogic(1)
      }
      check(false,'expected '+s)
    }
    check(g.village.objective.point?.id==='next'&&!g.village.has('delivered'),'old save')
    frameLogic(9)
    return {
      choices:[t('timeIt'),t('waitForMe'),t('declineChange')],
      record:t(awake?'clockRecord':'tinyTableRecord'),
    }
  },awake)
  async function cost(label){
    if(!SHOTS)return
    console.log(label,await page.evaluate(()=>{
      const tree=game.village.get('back:mail').root
      let meshes=0,triangles=0
      tree.traverseVisible(o=>{
        if(o.geometry){meshes++;triangles+=o.geometry.index.count/3}
      })
      return {meshes,triangles}
    }))
  }
  await shot('01-arrival')
  await cost('idle')
  await page.evaluate(()=>openMail())
  await shot('02-courier')
  await page.evaluate(()=>{
    skip()
    check(game.director.current.choices.length===3,'choice')
  })
  assert.deepEqual(await page.locator('.replies button span').allTextContents(),expected.choices)
  await shot('03-choice')
  await page.evaluate(()=>{
    game.director.next(2);frameLogic(5)
    check(game.village.objective.point?.id==='next','decline')
    openMail();skip();game.director.next(0);frameLogic(8)
  })
  await shot('04-stamps')
  await page.evaluate(()=>{walk(-5.01,21.35);until('ringNow',0)})
  await shot('05-bell')
  await page.evaluate(()=>frameLogic(38))
  await shot('06-miss')
  await cost('lick')
  await page.evaluate(()=>{
    check(!game.village.has('delivered'),'miss')
    until('waitForBell',0);walk(-1.91,27)
    check(game.village.objective.point?.id==='next','walk away')
    openMail();skip()
  })
  await page.evaluate(i=>game.director.next(i),Number(awake))
  for(const [i,x] of [-5.01,-1.91,1.19].entries()){
    await page.evaluate(({i,x,awake})=>{
      walk(x,21.35);until('ringNow',i)
      frameLogic(awake?105:12)
      check(game.village.objective.label===stampGoal('ringNow',i),'bell window')
      game.input.tap('jump');frameLogic(awake?18:22)
    },{i,x,awake})
    await shot('07-lick-'+i)
    await page.evaluate(i=>{
      check(game.village.objective.label===stampGoal('stuck',i+1),'catch '+i)
      frameLogic(88)
    },i)
  }
  await page.evaluate(()=>{
    const r=game.village
    for(let i=0;i<66&&!game.director.current;i++)frameLogic(1)
    check(r.has('delivered')&&game.director.current,'reveal')
    frameLogic(41)
  })
  await shot('08-parcel')
  await page.evaluate(()=>{frameLogic(69);game.director.next();frameLogic(16)})
  await shot('09-answer')
  await page.evaluate(()=>{
    game.director.next();frameLogic(14)
    game.director.next();frameLogic(20)
  })
  await shot('10-look')
  if(!awake){
    await page.evaluate(()=>{game.director.next();frameLogic(16)})
    await shot('11-door')
  }
  const result=await page.evaluate(()=>{
    skip()
    frameLogic(6)
    const g=game,r=g.village
    check(r.objective.point?.id==='next'&&r.get('seal').enabled(),'exit and replay')
    const written=JSON.parse(localStorage.getItem('milky-odyssey:journey'))
    check(written.flags.includes('r4/delivered'),'written')
    return {reply:r.has('table'),journal:r.journal(),coins:written.coins}
  })
  assert.equal(result.reply,!awake)
  assert.ok(result.journal.includes(expected.record),expected.record)
  assert.equal(result.coins,save.coins)
  // Remount through the real save/continue path. Leaving mid-replay
  // should tear down every mesh, including hidden props in the other shots.
  const disposed=await page.evaluate(()=>{
    openMail()
    game.director.next(0)
    frameLogic(3)
    const mesh=new Set(),dropped=new Set()
    game.village.get('back:mail').root.traverse(o=>{
      if(!o.geometry)return
      mesh.add(o.geometry)
      o.geometry.addEventListener('dispose',()=>dropped.add(o.geometry))
    })
    game.command('menu');game.command('title')
    check(game.here===0,'unload')
    game.command('begin')
    return [mesh.size,dropped.size]
  })
  assert.equal(disposed[0],disposed[1])
  if(SHOTS)assert.ok(disposed[0]>0)
  await page.waitForFunction(()=>game.here===4&&!game.travel.busy)
  const replay=await page.evaluate(()=>{
    const g=game,r=g.village
    check(r.has('delivered')&&r.objective.point?.id==='next','resume')
    check(!r.story.coda()&&r.canReplay,'no interrupted run')
    openMail()
    g.director.next(0)
    const start=g.played
    for(const [i,x] of [-5.01,-1.91,1.19].entries()){
      walk(x,21.35)
      until('ringNow',i)
      frameLogic(10);g.input.tap('jump');frameLogic(118)
    }
    check(g.ui.mode==='scene','replay')
    skip()
    check(g.saveData.flags.filter(f=>f==='r4/delivered').length===1,'single mark')
    check(r.objective.point?.id==='next'&&r.get('seal').enabled(),'replay exit')
    return {coins:g.saveData.coins,seconds:g.played-start}
  })
  assert.equal(replay.coins,result.coins)
  console.log('Delivered',awake?'awake':'table',replay,{disposed})
},{save,viewport})
