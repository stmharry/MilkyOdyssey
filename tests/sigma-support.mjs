// From the homecoming save produced by voyage.mjs. Call him on either
// side of the starting view, with enough time between casts for recovery.
import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame} from './harness.mjs'

const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json')))
assert.equal(save.partner,'sigma')
const small=process.env.TINY==='1'
const dais=process.env.DAIS==='1'
if(dais)save.at={x:-14.55,z:-19.07,yaw:0}
Object.assign(save.settings,{quality:small||dais?0:1,largeText:small||dais,sound:false})
const viewport=small?{width:568,height:320}:{width:844,height:390}
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
await withGame(async(page,shot)=>{
  await page.evaluate(()=>game.command('begin'))
  await page.waitForFunction(()=>!game.travel.busy&&game.ui.mode==='playing')
  const views=dais?[['dais',0]]:[['home',0],['river',Math.PI],['bridge',-1.1]]
  for(const [name,yaw] of views){
    const result=await page.evaluate(({yaw,dais})=>{
      const g=game,c=g.camera,m=g.motor,b=g.party.buddy.root
      const tick=n=>{
        for(let i=0;i<n;i++){
          frameLogic(1)
          c.follow(1/60,m,g.physics)
          g.hero.root.position.copy(m.position)
          g.hero.root.rotation.y=m.facing
          g.hero.animate(1/60,g.fight.pose)
          g.party.animate(1/60)
          g.fight.animate(1/60)
        }
      }
      c.reset(yaw)
      if(dais){
        // Check the first view before the follower has time to change sides.
        tick(1)
        const lens=g.display.camera.position
        for(const eye of ['gaze.-1','gaze.1']){
          const ray=b.getObjectByName(eye).getWorldPosition(b.position.clone()).sub(lens)
          const length=ray.length()
          if(g.physics.solidLength(lens,ray.normalize(),length)<length)throw Error('Cottage hides '+eye)
        }
        tick(4)
      }else tick(Math.ceil(g.party.cooldown*60)+117)
      g.input.tap('partner')
      tick(20)
      const cam=g.display.camera
      cam.updateMatrixWorld()
      b.updateMatrixWorld(true)
      const part=id=>b.getObjectByName(id),pos=id=>part(id).getWorldPosition(b.position.clone())
      const front=part('head').getWorldDirection(b.position.clone()).dot(cam.position.clone().sub(pos('head')).normalize())
      const pixel=id=>{
        const p=pos(id).project(cam)
        return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
      }
      const x=pixel('fingertip')[0],eyes=[pixel('gaze.-1')[0],pixel('gaze.1')[0]]
      const tip=pixel('fingertip')
      const blocked=[...document.querySelectorAll('#actions .action')].some(el=>{
        const box=el.getBoundingClientRect()
        return x>=box.left&&x<=box.right&&tip[1]>=box.top&&tip[1]<=box.bottom
      })
      return {front,tip,eyes,blocked,
        separation:Math.min(...eyes.map(v=>Math.abs(x-v))),
        angle:[-1,1].map(s=>Math.cos(part('clock.'+s).rotation.z)),
        stop:g.fight.timeLock}
    },{yaw,dais})
    console.log(name,JSON.stringify(result))
    await shot(name,0)
    assert.ok(!result.blocked,'action button covers the fingertip')
    assert.ok(result.stop>1&&result.front>.78,'look up at the player')
    assert.ok(result.angle.every(a=>a>.99999),'hands meet at twelve')
    assert.ok(result.tip[0]>0&&result.tip[0]<viewport.width&&result.tip[1]>0,'finger off screen')
    assert.ok(result.separation>Math.abs(result.eyes[1]-result.eyes[0]),'finger behind face')
  }
},{viewport,save})
