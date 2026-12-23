import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {Chase} from '../src/engine/camera.ts'
import type {Motor,Collision} from '../src/engine/physics.ts'
import {addresses} from '../src/game/households.ts'
import {createActor,taller} from '../src/game/souls.ts'
import {village} from '../src/world/valley.ts'

// Isolate living foreground from any accidental lift due to a cottage wall.
// All hosts face their approaching visitor. Include the tallest vertex of
// the real rig, since the eye line omits ears, combs, and headpieces.
const open={land:{floor:()=>-100},clearLength(_p:T.Vector3,_d:T.Vector3,length:number){return length}} as unknown as Collision
const pos=(x:number,z:number)=>new T.Vector3(x,village.floor(x,z),z)
test('a resumed camera clears nearby villagers, including the rooster on the uphill side of the new instrument',()=>{
  const mistakes:string[]=[]
  const cam=new Chase(new T.PerspectiveCamera(51,812/375))
  for(const {role,x,z} of addresses){
    const actor=createActor(role)
    actor.animate(.4,{})
    const crown=new T.Box3().setFromObject(actor.root,true).max.y
    const node=new T.Group()
    node.position.copy(pos(x,z))
    cam.lookPast(node,taller(role),.59,true)
    for(const angle of [0,.46,1.57,2.38,3.41,4.13,5.37]){
      const d=4.41
      const player=pos(x-d*Math.sin(angle),z-d*Math.cos(angle))
      if(Math.abs(player.y-node.position.y)>1.25)continue
      const hero={position:player,grounded:true,roll:0,speed:0} as Motor
      cam.reset(angle);cam.follow(1/60,hero,open)
      const eye=cam.view.position
      const along=d/Math.hypot(eye.x-player.x,eye.z-player.z)
      if(along>=1)continue
      const waist=player.y+1.02
      const clear=waist+(eye.y-waist)*along-node.position.y-crown
      if(clear<0)mistakes.push(role+' '+angle+' gap '+clear.toFixed(3))
      assert.equal(cam.yaw,angle)
      assert.ok(cam.direction.y<.78)
    }
    cam.forget(node)
  }
  assert.equal(mistakes.length,0,JSON.stringify(mistakes.slice(0,7)))
})

test('a host outside the travel line leaves the selected view alone',()=>{
  const cam=new Chase(new T.PerspectiveCamera())
  const hero={position:pos(-4.43,24.16),grounded:true,roll:0,speed:0} as Motor
  const host=new T.Group()
  host.position.copy(pos(-2.55,28.14))
  cam.lookPast(host,taller('rooster'),.59,true)
  cam.reset(.46)
  host.visible=false;cam.follow(1/60,hero,open)
  assert.ok(Math.abs(cam.direction.y-Math.sin(cam.pitch))<.001)
  host.visible=true;cam.follow(1/60,hero,open)
  assert.ok(cam.direction.y>Math.sin(cam.pitch))
  cam.orbit(1.72,0)
  for(let i=0;i<70;i++)cam.follow(1/60,hero,open)
  assert.ok(Math.abs(cam.direction.y-Math.sin(cam.pitch))<.001)
})
