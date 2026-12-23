import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'

const {env}=process
const compact=!!env.SMALL
const viewport=compact?{width:568,height:320}:{width:844,height:390}
const save=JSON.parse(readFileSync(resolve(env.CHECKPOINTS,env.EARNED?'after-concert.json':'after-home.json'),'utf8'))
save.settings.quality=compact?0:1
save.settings.largeText=compact
save.settings.reduced=compact
save.settings.sound=false
save.lead=env.HERO||'frog'
save.partner='egg'
await withGame(async(page,shot)=>{
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.ui.mode==='playing')
  await page.evaluate(()=>{
    const audio=game.audio
    window.notes=[]
    const play=audio.ring.bind(audio)
    audio.ring=key=>{notes.push(key);play(key)}
  })
  for(let i=1;i<=6;i++){
    const state=await page.evaluate(async i=>{
      const g=game
      await g.travel.go(i)
      const r=g.village
      const p=r.get('seal').root.position
      g.motor.reset(g.physics.resume({x:p.x-.41,z:p.z+1.61}))
      g.camera.reset();g.party.reset()
      frameLogic(31)
      if(!r.canReplay||r.active?.id!=='seal')throw Error('Could not return to '+i)
      notes.length=0
      g.command('interact')
      frameLogic(82);renderFrame(.069)
      const buttons=[...document.querySelectorAll('#scene .replies button')]
      const sizes=buttons.map(b=>{
        const rect=b.getBoundingClientRect()
        return [rect.top,rect.bottom,rect.left,rect.right]
      })
      return {sizes,labels:buttons.map(b=>b.textContent),notes,shown:r.chime?.root.visible,
        visible:g.hero.root.visible,bronze:r.chime?.root.children[1].geometry.drawRange.count}
    },i)
    assert.deepEqual(state.labels,['再看看風景','挑戰回聲','重看信物'])
    assert.deepEqual(state.notes,env.EARNED?[i]:[])
    assert.ok(state.shown&&!state.visible)
    for(const [y,b,x,r] of state.sizes)assert.ok(y>0&&b<=viewport.height&&x>0&&r<=viewport.width)
    await shot('seal'+i)
    await page.locator('#scene [data-line="0"]').tap()
    assert.deepEqual(await page.evaluate(()=>{
      frameLogic(29);renderFrame(.064)
      const g=game
      return [g.ui.mode,g.village.chime.root.visible,g.village.bell.visible,g.hero.root.visible,!!g.fight.boss]
    }),['playing',false,true,true,false])
    console.log(i,state.bronze,state.notes)
  }
},{save,viewport})
