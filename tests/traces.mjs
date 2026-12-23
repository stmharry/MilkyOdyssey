import { withGame } from './harness.mjs'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Use the completed journey for open routes and swap equipment between
// strikes. Only skip rasterization of the intervening animation frames.
const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json')))
save.settings.quality=1
save.settings.guides=false
save.lead='frog';save.partner='egg'
save.gear=['','','']
await withGame(async(page,shot)=>{
  await page.locator('.begin').tap()
  await page.evaluate(()=>{
    const g=game
    window.contacts=[]
    g.audio.footfall=(...args)=>contacts.push(args)
    window.moveTime=(n,z=0,x=0)=>{
      const d=g.display.draw,m=g.world.mirror.render
      g.display.draw=()=>{};g.world.mirror.render=()=>{}
      try{
        for(let i=0;i<n;i++){
          g.input.x=x;g.input.z=z
          g.simulate(1/60)
          g.draw(1/60)
          g.input.end()
        }
      }finally{g.display.draw=d;g.world.mirror.render=m}
    }
    window.place=(x,z,yaw,pitch,zoom)=>{
      g.motor.reset({x,z})
      g.camera.reset(yaw)
      g.camera.pitch=pitch
      g.camera.zoom=zoom
      g.party.place()
      moveTime(30)
    }
  })
  for(const weapon of ['','reed','ladle','blade']){
    if(process.env.PRINTS_ONLY)break
    const shape=await page.evaluate(weapon=>{
      const g=game
      g.saveData.gear[0]=weapon
      g.party.costume()
      place(-.7,21.95,1.85,.19,7.6)
      g.input.button('attack','test',true)
      moveTime(68)
      g.input.button('attack','test',false)
      moveTime(12)
      const mesh=g.trail.root
      return [g.fight.active,mesh.visible,mesh.geometry.index.count,g.fight.pose.punch,g.fight.progress]
    },weapon)
    console.log('Strike',weapon||'fist',shape)
    assert.equal(shape[0],'heavy')
    assert.ok(shape[1]&&shape[2]>0)
    await shot(weapon||'fist',0)
    if(!weapon||weapon==='blade'){
      await page.evaluate(()=>moveTime(4))
      await shot((weapon||'fist')+'-strike',0)
    }
    assert.ok(await page.evaluate(()=>{
      const g=game
      g.saveData.settings.reduced=true
      moveTime(1)
      g.saveData.settings.reduced=false
      if(g.trail.root.visible)return false
      moveTime(84)
      return !g.trail.root.visible
    }))
  }
  const bridge=await page.evaluate(()=>{
    const g=game
    g.saveData.gear[0]='';g.party.costume()
    place(0,12.7,0,.19,6.8)
    contacts.length=0
    moveTime(142,-1)
    return contacts.map(v=>v[0])
  })
  console.log('Over the bridge',bridge)
  assert.ok(bridge.includes('wood')&&bridge.includes('stone'))
  for(const [n,ground,role] of [[4,'snow','frog'],[2,'sand','dog']]){
    const data=await page.evaluate(async({n,role})=>{
      const g=game
      await g.travel.go(n)
      if(g.here!==n||g.tracks.root.visible)throw Error('failed scene reset')
      g.saveData.lead=role;g.party.sync()
      place(n===4?-13:3.55,n===4?32:24.8,0,.28,6.36)
      contacts.length=0
      moveTime(96,-1)
      const v=g.tracks.root.geometry.attributes.position
      for(let i=0;i<v.count;i++)if(!Number.isFinite(v.getY(i)))throw Error(`Non-finite stamp ${i}`)
      const {x,z}=g.motor.position
      g.camera.reset(-2.14);g.camera.pitch=.705;g.camera.zoom=7.45
      moveTime(12)
      document.querySelector('#toast').hidden=true
      return {x,z,role:g.party.leadId,steps:contacts,visible:g.tracks.root.visible,indices:g.tracks.root.geometry.drawRange.count}
    },{n,role})
    console.log(ground,data)
    assert.ok(data.steps.length>=4&&data.steps.every((f,i)=>f[0]===ground&&(!i||f[3]===-data.steps[i-1][3])))
    assert.ok(data.visible&&data.indices>0)
    await shot(ground,0)
    assert.ok(await page.evaluate(()=>{
      game.tracks.update(6.1)
      return !game.tracks.root.visible
    }))
  }
  console.log('Four live strike sockets, reduced motion, material contacts, footprints, fading and travel passed')
},{save,viewport:{width:844,height:390}})
