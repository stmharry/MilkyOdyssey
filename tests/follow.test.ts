import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import type { Collision } from '../src/engine/physics.ts'
import { CompanionPath } from '../src/game/follow.ts'

test('a grazing wall never flips a companion repeatedly between shoulders',()=>{
  const path=new CompanionPath(),lead=new Vector3(),goal=new Vector3()
  let left=2,right=2
  const hall={clearLength(_:Vector3,dir:Vector3,max:number){
    return Math.min(max,dir.x<-.5?left:dir.x>.5?right:1.8)
  }} as Collision
  const sample=(snap=false)=>path.target(goal,lead,0,1.65,.74,hall,false,snap)
  sample(true)
  assert.ok(goal.x<0)
  left=.8
  sample()
  assert.ok(goal.x>0)
  for(let i=0;i<90;i++){
    left=1.31+.1*Math.cos(i)
    right=2.62-left
    sample()
    assert.ok(goal.x>=0)
  }
  left=right=2
  sample()
  assert.ok(goal.x>0)
  sample(true)
  assert.ok(goal.x<0)
})

test('a shoulder change passes behind the lead from the camera’s perspective',()=>{
  for(const fps of [20,30,60,120]){
    const path=new CompanionPath(),p=new Vector3(),pos=new Vector3(-1.65,0,.74)
    const goal=new Vector3(1.65,0,.74)
    for(let i=0;i<fps;i++){
      const last=pos.clone()
      path.advance(pos,p,goal,0,1/fps)
      assert.ok(pos.distanceTo(last)<=18/fps)
      assert.ok(pos.z<0||Math.abs(pos.x)>1.14)
      assert.ok(pos.length()>1.5)
    }
    assert.ok(pos.distanceTo(goal)<.001)
  }
})

test('mirrored action pads give a companion the same room at either shoulder',()=>{
  // Face the bridge. Block the left shoulder only on the right-pad run,
  // so the traveller must move round to the clear side.
  for(const farSide of [-1,1]){
    const open={land:{floor:()=>0},
      solidLength(_p:Vector3,_d:Vector3,length:number){return length},
      clearLength(_p:Vector3,d:Vector3,length:number){return d.x*farSide<0?.3:length},
    } as unknown as Collision
    const path=new CompanionPath(),lead=new Vector3(),goal=new Vector3()
    const span=Math.hypot(1.65,.74)
    let depth=0
    for(const largeActions of [false,true]){
      path.target(goal,lead,0,1.65,.74,open,false,true,{
        lens:new Vector3(0,2.3,7),velocity:new Vector3(),height:.504,dt:1/60,farSide,largeActions,
      })
      assert.ok(goal.x*farSide>1.2)
      assert.ok(Math.abs(goal.length()-span)<.001)
      assert.ok(goal.z<depth)
      depth=goal.z
    }
  }
})
