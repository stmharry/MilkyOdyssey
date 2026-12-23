import {withGame} from './harness.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const tiny=!!process.env.TINY,reduced=!!process.env.REDUCED,step=process.env.FPS==='30'?2:1
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
// The same pre-party checkpoint used for the village guardian. Take a
// lethal hit and time the rescue against the unslowed simulation clock.
await withGame(async(page,shot)=>{
  await page.evaluate(({reduced,tiny})=>{
    const g=game,f=g.fight,c=g.camera,p=g.party
    g.saveData.settings.reduced=reduced
    g.saveData.settings.largeText=tiny
    g.command('begin')
    c.reset(0);p.place()
    window.rescueStep=frames=>{
      frameLogic(frames)
      c.follow(frames/60,g.motor,g.physics,undefined,reduced)
      p.animate(frames/60)
    }
    for(let i=0;i<66;i++)rescueStep(1)
    f.health=2;f.immune=0;g.motor.roll=0
    f.hurt(f.foes.find(e=>e.alive),20)
    if(!p.spent||p.buddyId!=='egg'||f.health<.3*f.maxHP||g.ui.mode!=='playing')throw Error('Rescue failed')
  },{reduced,tiny})
  let last=0
  const values=[]
  for(const [frame,label] of [[10,'burst'],[42,'wait'],[60,'lean'],[90,'still'],[120,'return']]){
    await page.evaluate(({frames,step})=>{
      for(let i=0;i<frames;i+=step)rescueStep(step)
    },{frames:frame-last,step})
    await shot(label,step/60)
    last=frame
    const v=await page.evaluate(()=>{
      const g=game,p=g.party,root=p.buddy.root
      const body=root.getObjectByName('body'),camera=g.display.camera
      const target=camera.position.clone().sub(root.position)
      const error=Math.atan2(target.x,target.z)-root.rotation.y
      const spot=root.position.clone();spot.y+=1.32
      spot.project(camera)
      return {visible:root.visible,tilt:body.rotation.z,lean:p.rescueLean,shield:p.bubble.visible,
        facing:Math.cos(error),x:spot.x,y:spot.y,revival:p.revival,speed:p.speed}
    })
    values.push(v)
    console.log(label,JSON.stringify(v))
    assert.ok(v.visible&&v.shield&&Math.abs(v.x)<.85&&Math.abs(v.y)<.85,label)
    if(frame>=42&&frame<=90){
      assert.ok(v.facing>.975&&v.speed<.92,label+' missed the look to camera')
      const expected=reduced||frame!==60?0:1
      assert.ok(Math.abs(v.lean-expected)<.001&&Math.abs(v.tilt-.028*expected)<.001,label)
    }
  }
  assert.equal(values.at(-1).revival,0)
  const spent=await page.evaluate(()=>{
    const g=game,f=g.fight
    f.shield=f.immune=0
    f.hurt(f.foes.find(e=>e.alive),200)
    return g.ui.page
  })
  assert.equal(spent,'defeat')
},{save:{schema:2,started:true,flags:['met','well','bellStart','mill','echo'],coins:66},viewport:tiny?{width:568,height:320}:{width:844,height:390}})
