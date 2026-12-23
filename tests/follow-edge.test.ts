import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { Chase } from '../src/engine/camera.ts'
import { Collision, initPhysics, Motor } from '../src/engine/physics.ts'
import { CompanionPath } from '../src/game/follow.ts'
import { stature } from '../src/game/stature.ts'
import { village } from '../src/world/valley.ts'

// The framed west tree and its trunk collider from woods.ts. This turn
// reproduces with the trunk alone and needs no meshes or renderer.
const x=-7.43,z=25.67,h=10.68,width=h*.035*2.86
const trunk={x,z,width,depth:width,height:h*.84,y:village.ground(x,z)+h*.29,round:true,trunk:true}
const cadences:Record<string,number[]>={
  '120 Hz':Array(216).fill(1000/120),
  '60 Hz':Array(108).fill(1000/60),
  '30 Hz':Array(54).fill(1000/30),
  '120 ms':Array(15).fill(120),
  mixed:[100,66,84,120,100,66,84,120,100,66,84,120,90,120,120,120,81,120],
}

const turns={
  'branch':{x:-8.35,z:22.1},
  'trunk':{x:-6.85,z:23.92},
}
for(const [label,start] of Object.entries(turns))for(const [name,frames] of Object.entries(cadences)){
  test('egg stays in frame beside the west '+label+' ('+name+')',async t=>{
    await initPhysics()
    const world=new Collision(village,[trunk])
    t.after(()=>world.dispose())
    const motor=new Motor(world,()=>{})
    motor.reset(start)
    const view=new PerspectiveCamera(53,568/320,.089,440)
    const camera=new Chase(view)
    camera.reset(.7)
    const {pitch,zoom}=camera
    const path=new CompanionPath(),p=motor.position
    const egg=p.clone(),last=new Vector3(),goal=new Vector3()
    const height=.8*stature.egg
    // Settle on the clear shoulder, then hold the right stick fully over.
    // The fast cadences catch a direct hit on the first pass. The slower
    // ones put the trunk between two forecast directions on the next pass.
    for(const [i,ms] of [100,...frames].entries()){
      const dt=ms/1000
      if(i)camera.orbit(dt*580*2.7/380,0)
      const previous=view.position.clone()
      camera.follow(dt,motor,world,undefined,true)
      if(i&&ms<=34){
        // Catch a single abrupt arm collapse even when both actors remain
        // inside the picture. At 60 Hz the old jump was more than 2.6 m.
        const step=previous.distanceTo(view.position)
        assert.ok(step<dt*80,'frame '+i+' moved the lens '+step.toFixed(3)+' m')
      }
      last.copy(egg)
      path.target(goal,p,camera.companionYaw,1.65,.74,world,false,i===0,{
        lens:view.position,velocity:motor.velocity,dt,height,
      })
      if(i===0)egg.copy(goal)
      else path.advance(egg,p,goal,camera.companionYaw,dt)
      world.guideCompanion(last,egg,p)
      egg.y=village.floor(egg.x,egg.z)
      assert.equal(camera.pitch,pitch)
      assert.equal(camera.zoom,zoom)
      assert.ok(camera.distance<=world.clearLength(camera.focus,camera.direction,zoom)+.001)
      assert.ok(Math.abs(p.clone().project(view).y)<=1,'frame '+i+' lead cropped')
      const center=egg.clone()
      center.y+=height
      const ndc=center.project(view)
      assert.ok(Math.max(Math.abs(ndc.x),Math.abs(ndc.y),Math.abs(ndc.z))<=1,
        'frame '+i+' yaw '+camera.yaw.toFixed(4)+' distance '+camera.distance.toFixed(4)+
        ' egg NDC '+ndc.toArray().map(n=>n.toFixed(5)).join(', '))
    }
  })
}
