import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const tiny=!!process.env.TINY
const folder=process.env.CHECKPOINTS
const key='milky-odyssey:journey'
const save=folder?JSON.parse(readFileSync(join(folder,'after-home.json'),'utf8')):{
  schema:6,region:0,started:true,party:'frog egg dog rooster trickster little mouse powder bean fish veil bottle rabbit cat soy tea sigma'.split(' '),
  partner:'sigma',lead:'frog',flags:['met','well','bellStart','mill','echo','rescued0','r6/five','r6/meal',
    ...Array.from({length:7},(_,i)=>['boss'+i,'chapter'+i]).flat()],
  found:['boss0','monster0/0','monster0/1','monster0/2'],houses:[0,1,0],
}
assert.ok(save.flags.includes('r6/meal')&&save.party.length===17)
if(tiny)save.settings={...save.settings,largeText:true,reduced:true}
const route=[
  ['sigma'],['bottle'],['fish',[10,18]],['egg'],['dog'],['little'],['bean'],['rooster'],
  ['tea',[0,-4]],['cat',[1,-12]],
  ['rabbit',[9,-16],[10,-24],[11,-30]],
  ['mouse',[10,-24],[9,-16],[1,-13]],['veil'],['trickster',[-15,-12],[-16,-8]],
  ['soy',[-22,-11],[-26,-11]],['powder',[-27.3,-12],[-27.22,-17],[-28.2,-22],[-29.3,-25.32]],
]
await withGame(async(page,shot)=>{
  if(tiny){
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:47,right:47,top:0,bottom:21}})
  }
  await page.evaluate(controls)
  await page.locator('.begin').tap()
  await page.evaluate(()=>{
    const g=game,r=g.village
    v.tick(30)
    v.check(!r.watcher.root.visible,'Two brothers on summit')
    v.check(g.world.water.material.uniforms.clearRiver.value===1,'Still milky')
    v.check(!r.homes.some(n=>n.actor),'Instantiated every guest on load')
    v.check(!r.get('egg').root.visible&&!r.get('dog').root.visible,'Unfinished rescue')
    v.check(r.homes.filter(n=>n.point.root.visible).length===16,'Households')
  })
  await shot('home')
  for(const [role,...path] of route){
    const first=role==='sigma',focus=first||role==='powder'||role==='egg'||role==='mouse'
    await page.evaluate(({role,path})=>{
      const id='home/'+role
      v.path(...path)
      v.walk(id)
      v.check(game.village.active?.id===id,'Approach '+id)
      v.check(game.ui.mode==='playing','Arriving '+role)
      const g=game,p=g.motor.position,a=v.point(id)
      g.camera.reset(Math.atan2(p.x-a.x,p.z-a.z))
      g.village.animate(g.elapsed,.1)
      const home=g.village.homes.find(r=>r.home.role===role)
      v.check(!!home.actor?.root.visible===!g.party.has(role),'Duplicate resident '+role)
      window.bond=g.saveData.bonds[role]||0
    },{role,path})
    if(focus)await shot('at-'+role,.57)
    if(first)await page.locator('#interact button').tap()
    else await page.evaluate(()=>v.press('interact'))
    await page.evaluate(role=>{
      v.tick(16)
      const g=game
      g.village.animate(g.elapsed,.1)
      v.check(g.director.current?.actor===role,'Speaker '+role)
      v.check(g.village.homes.find(r=>r.home.role===role).actor?.root.visible,'At lamp '+role)
      if(role==='sigma')v.check(g.director.current.say.includes('五分鐘'),'Missing promise')
    },role)
    if(focus||process.env.PORTRAITS)await shot('talk-'+role)
    if(process.env.PORTRAITS&&process.env.SHOTS){
      const bounds=await page.evaluate(role=>{
        const g=game,c=g.display.camera
        const resident=g.village.homes.find(n=>n.home.role===role)
        const body=resident.actor.root,p=body.position.clone()
        body.updateWorldMatrix(true,true)
        let high=innerHeight,lip=0
        body.traverseVisible(o=>{
          if(!o.isSkinnedMesh)return
          const geo=o.geometry,{start,count}=geo.drawRange
          const jaw=o.skeleton.bones.findIndex(b=>b.name==='mouth')
          const joints=geo.getAttribute('skinIndex'),weight=geo.getAttribute('skinWeight')
          for(const i of new Set(geo.index.array.subarray(start,start+count))){
            o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld).project(c)
            const line=(1-p.y)*.5*innerHeight
            high=Math.min(high,line)
            if(jaw>=0)for(let k=0;k<4;k++){
              if(joints.getComponent(i,k)===jaw&&weight.getComponent(i,k)>.5)lip=Math.max(lip,line)
            }
          }
        })
        const scene=g.director.box
        const rim=scene.querySelector('.cinema').clientTop
        const panel=scene.querySelector('.subtitles').getBoundingClientRect()
        const eyes=resident.point.root.position.clone()
        eyes.y+=resident.point.height;eyes.project(c)
        const y=(1-eyes.y)*innerHeight*.5
        return [role,Math.floor(high-rim),Math.floor(panel.top-y),lip?Math.floor(panel.top-lip):null]
      },role)
      console.log('Headroom, eyes, lower lip',...bounds)
      assert.ok(bounds[1]>-1&&bounds[2]>5&&(bounds[3]===null||bounds[3]>4),bounds.join(' '))
    }
    const text=await page.evaluate(()=>{
      for(let n=0;n<3;n++){game.director.next();v.tick(20)}
      return game.director.current.say
    })
    if(focus)await shot('wish-'+role)
    const count=await page.evaluate(({role,key})=>{
      const g=game
      v.talk()
      v.tick(4)
      v.check(g.saveData.bonds[role]===Math.min(100,bond+3),'Bond '+role)
      const expected=g.saveData.bonds[role]
      v.use('home/'+role)
      v.check(g.saveData.bonds[role]===expected,'Repeat reward '+role)
      const s=JSON.parse(localStorage.getItem(key))
      v.check(s.found.includes('wish/'+role),'Persistent light')
      return s.found.filter(k=>k.startsWith('wish/')).length
    },{role,key})
    console.log(count,role,text)
    if(role==='rooster'){
      await page.evaluate(()=>{v.path([.1,19],[0,10]);game.camera.reset(0);v.tick(57)})
      await shot('jade')
      await page.evaluate(()=>{v.walk([0,5],.35);game.camera.reset(Math.PI*.39);game.camera.pitch=.41})
      await shot('river')
    }
  }
  const result=await page.evaluate(key=>{
    const g=game,r=g.village
    v.check(!r.objective.point?.id.startsWith('home/'),'Objective stuck')
    v.check(r.journal().includes('16/16')&&r.journal().includes('明天，換我去敲你的門。'),'Missing wish in journal')
    g.command('menu')
    return JSON.parse(localStorage.getItem(key))
  },key)
  assert.equal(result.found.filter(k=>k.startsWith('wish/')).length,16)
  if(folder)writeFileSync(join(folder,'after-lamps.json'),JSON.stringify(result))
},{save,viewport:tiny?{width:568,height:320}:undefined})
