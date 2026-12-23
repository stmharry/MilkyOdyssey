import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import type { Adventure } from '../src/game/adventure.ts'
import { Collision, initPhysics, Motor } from '../src/engine/physics.ts'
import { ascend, holds } from '../src/game/climb.ts'
import { together } from '../src/game/resonance.ts'
import { region } from '../src/world/regions/region-4.ts'
import type { Wall } from '../src/world/valley.ts'

const {land,points}=region
const site=(key:string)=>{
  const [x,z]=points[key]
  return new T.Vector3(x,land.floor(x,z),z)
}

test('the ascent rests between holds, can be reversed, and arrives on the summit floor',async()=>{
  await initPhysics()
  const walls:Wall[]=[]
  region.decorate(land,walls)
  const p=new Collision(land,walls)
  try{
    const nodes=holds(land,site('foot'),site('peak'))
    for(let i=1;i<9;i++){
      const a=nodes[i-1],b=nodes[i]
      assert.ok(b.z<a.z,'progression '+i)
      assert.ok(b.y>a.y&&b.y<1+a.y)
      assert.ok(b.y>=land.floor(b.x,b.z)-.001)
    }
    const motor=new Motor(p,()=>{})
    let active=true,drop=false
    const fake={motor,party:{has:()=>true,powers:{}},input:{held:()=>active,pressed:()=>drop},
      camera:{reset:()=>{}},audio:{play:()=>{}},effects:{burst:()=>{}},fight:{immune:0}} as unknown as Adventure
    for(const cancel of [true,false]){
      let result:boolean|undefined
      active=true;drop=false
      const climb=ascend(fake,nodes,arrived=>{result=arrived})
      for(let i=0;i<69;i++)assert.equal(climb.advance(1/60),true)
      active=false
      const rest=motor.position.clone()
      for(let i=0;i<30;i++)assert.equal(climb.advance(1/60),true)
      assert.ok(motor.position.distanceTo(rest)<.005)
      assert.ok(rest.y>nodes[0].y+1.9)
      active=true;drop=cancel
      for(let i=0;i<160&&result===undefined;i++)climb.advance(1/60)
      assert.equal(result,!cancel)
      assert.ok(motor.position.distanceTo(nodes[cancel?0:8])<.03)
    }
  }finally{p.dispose()}
})

test('moonstep and shadowstrike work in either leadership position',()=>{
  for(const [role,move] of [['rabbit','moon'],['cat','rooftops']] as const){
    assert.equal(together('frog',role),move)
    assert.equal(together(role,'frog'),move)
  }
})
