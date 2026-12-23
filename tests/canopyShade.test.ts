import * as T from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { CanopyShade } from '../src/world/canopyShade.ts'

const sun=new T.Vector3(0,3,-4).normalize()
function hill(height:(x:number,z:number)=>number=()=>0){
  const geo=new T.BufferGeometry(),p:number[]=[]
  for(let z=20;z>=-20;z--)
    for(let x=-20;x<=20;x++)p.push(x,height(x,z),z)
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  return new CanopyShade(geo,40,20,sun)
}

test('canopy cover separates the overhead sky from the sunward penumbra',()=>{
  const field=hill()
  field.crown(0,6,0,2,1)
  assert.equal(field.sample(0,8,1),1)
  assert.equal(field.sample(0,-8,1),0)
  assert.equal(field.sample(0,8,0),0)
  assert.ok(field.sample(0,0,0)>.6)
  assert.equal(field.sample(0,0,1),0)
  assert.equal(field.sample(2,8,1),0)
  assert.ok(Math.abs(field.sample(1.5,8,1)-field.sample(1,8,1)*.5)<1e-6)
  assert.equal(field.sample(1,8,1),field.sample(-1,8,1))
  assert.equal(field.field.normalized,true)
  assert.equal(field.field.array.byteLength,2*41*41)
})

test('a rising bank intercepts the ray before it reaches the valley floor',()=>{
  const field=hill((_x,z)=>z>1?3:0)
  field.crown(0,6,0,2,1)
  assert.equal(field.sample(0,4,1),1)
  assert.equal(field.sample(0,8,1),0)
  const higher=hill(()=>9)
  higher.crown(0,6,0,3,1)
  assert.equal(higher.field.array.some(n=>n>0),false)
})

test('overlapping sprays converge and never wrap or spill across atlas edges',()=>{
  const field=hill()
  let last=0
  for(let i=0;i<32;i++){
    field.crown(-20,6,12,2,.45)
    const next=field.sample(-20,20,1)
    assert.ok(next>=last&&next<=1)
    last=next
  }
  assert.ok(last>.98)
  assert.equal(field.sample(-23,22,1),last)
  assert.equal(field.sample(20,20,1),0)
  assert.equal(field.sample(-20,-20,1),0)
})
