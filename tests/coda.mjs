import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const save=JSON.parse(readFileSync(resolve(process.env.CHECKPOINTS,'after-home.json'),'utf8'))
const compact=!!process.env.SMALL
const {env}=process
const start=Number(env.FROM)||1,last=Number(env.THROUGH)||6
save.flags=save.flags.filter(key=>!/^chapter[1-6]$/.test(key)&&key!=='r6/meal')
if(env.EARLY)save.flags=save.flags.filter(key=>key!=='r4/table'&&key!=='r6/five').concat('r4/awake')
if(env.AFTER)save.flags.push('r6/meal')
save.settings.quality=Number(env.QUALITY??(compact?0:1))
save.settings.largeText=compact
save.settings.reduced=!!env.REDUCED
save.settings.sound=false
const hero=env.HERO||'frog'
const replay=!!env.REPLAY
save.lead=hero
save.partner=hero==='dog'?'egg':'dog'
const book=[]
const viewport=compact?{width:568,height:320}:{width:844,height:390}
await withGame(async(page,shot)=>{
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.ui.mode==='playing')
  await page.evaluate(()=>{
    const audio=game.audio
    window.cues=[]
    const play=audio.play.bind(audio)
    audio.play=(...args)=>{cues.push([args[0],game.director.shotTime]);return play(...args)}
  })
  for(let i=start;i<=last;i++){
    await page.evaluate(async i=>{
      const g=game
      await g.travel.go(i)
      if(g.ui.mode!=='playing'||g.here!==i)throw Error('Arrival failed at '+i)
      const p=g.village.get('sealAfter').root.position
      g.motor.reset(g.physics.resume({x:p.x+.34,z:p.z+1.89}))
      g.camera.reset(.053)
      g.party.reset()
      frameLogic(21)
      if(g.village.active?.id!=='sealAfter')throw Error('Missing relic '+i+' got '+g.village.active?.id)
    },i)
    if(!env.BRIEF)await shot(i+'-approach')
    await page.evaluate(()=>game.command('interact'))
    assert.equal(await page.evaluate(()=>game.ui.mode),'scene')
    let k=0
    while(await page.evaluate(()=>game.ui.mode==='scene')){
      assert.ok(++k<9)
      const seconds=Number(env.WAIT||2.16)
      await page.evaluate(()=>{cues.length=0})
      if(env.STEPS&&(k===1||k===3||k===5)){
        let count=0
        for(const f of [3,18,29,39,51,76]){
          await page.evaluate(n=>frameLogic(n),f-count)
          count=f
          await shot(i+'-'+k+'-step-'+f,.045)
        }
      }
      const info=await page.evaluate(t=>{
        const g=game
        while(g.director.shotTime<t)frameLogic(1)
        // Supply a large later delta for the legacy easing camera.
        g.director.frame(.41)
        return [g.director.current.who,g.director.current.say,g.director.current.shot,g.director.current.actor]
      },seconds)
      if(env.SHOTS&&(!env.BRIEF||k===1||k===3||k===4))await shot(i+'-'+k,.076)
      else await page.evaluate(()=>renderFrame(.076))
      const scene=await page.evaluate(()=>{
        const g=game,c=g.display.camera
        const panel=document.querySelector('.subtitles')
        return {eye:c.position.toArray(),look:c.getWorldDirection(c.position.clone()).toArray(),fov:c.fov,
          caption:panel.getBoundingClientRect().top/innerHeight,lines:panel.scrollHeight>panel.clientHeight+1,mode:g.ui.mode}
      })
      const sounds=await page.evaluate(()=>cues)
      book.push({i,k,info,scene,sounds})
      if(i===3&&k===3)assert.equal(sounds.filter(([a])=>a==='boards').length,4)
      if(i===6&&k===1)assert.equal(sounds.filter(([a])=>a==='midnight').length,1)
      if(i===2&&k===5)assert.equal(sounds.filter(([a])=>a==='ferry').length,1)
      await page.evaluate(()=>game.director.next())
    }
    const lang=await page.evaluate(()=>[game.village.complete,game.saveData.lead,game.director.stage===undefined,game.ui.mode])
    assert.deepEqual(lang,[true,hero,true,'playing'])
    if(!env.BRIEF)await shot(i+'-exit')
    if(replay){
      if(i===6&&!env.AFTER){
        // A victory opens the garden. Only the first breakfast opens
        // the challenge and memory choices, both on the same seal.
        await page.evaluate(()=>{
          const g=game,r=g.village
          if(r.canReplay)throw Error('The seal unlocked before breakfast')
          const p=r.get('feast').root.position
          g.motor.reset(g.physics.resume({x:p.x+.21,z:p.z+3.387}))
          g.party.reset()
          frameLogic(23)
          if(r.active?.id!=='feast')throw Error('No feast invitation')
          g.command('interact')
          frameLogic(21)
          g.input.tap('menu');frameLogic(20)
          if(!r.has('meal')||!r.canReplay)throw Error('The seal is still locked')
        })
      }
      const actions=await page.evaluate(()=>{
        const g=game,r=g.village
        const reflect=()=>JSON.stringify((({found,party,bonds,coins,gear,lead,partner,flags,trials,times})=>
          ({found,party,bonds,coins,gear,lead,partner,flags,trials,times}))(g.saveData))
        window.snapshot=reflect
        const p=r.get('seal').root.position
        g.motor.reset(g.physics.resume({x:p.x+.19,z:p.z+1.614}))
        g.camera.reset(.054);g.party.reset()
        frameLogic(24)
        if(r.active?.id!=='seal')throw Error('A different seal came forward')
        const before=reflect()
        g.command('interact')
        frameLogic(22)
        return {before,choices:g.director.current.choices?.map(c=>c.label)}
      })
      assert.match(actions.choices[1],/挑戰回聲/)
      assert.match(actions.choices[2],/重看/)
      await shot(i+'-offer')
      await page.locator('[data-line="2"]').tap()
      await page.evaluate(()=>frameLogic(104))
      await shot(i+'-revisit')
      const state=await page.evaluate(()=>{
        const g=game
        if(!g.director.stage)throw Error('No memory')
        g.input.tap('menu');frameLogic(18)
        return [g.ui.mode,!!g.fight.boss,!!g.director.stage,snapshot()]
      })
      assert.deepEqual(state,['playing',false,false,actions.before])
    }
    console.log('Coda',i,k,'for',hero)
    if(process.env.SHOTS)writeFileSync(resolve(env.SHOTS,'scenes.json'),JSON.stringify(book,null,1))
  }
},{save,viewport})
