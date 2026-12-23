import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { river } from '../src/world/valley.ts'
import { chartRiver } from '../src/world/whiteRiver.ts'
import { Wake } from '../src/world/river.ts'

test('flow turns with the banks and accelerates through a constriction',()=>{
  const g=new T.PlaneGeometry(32,40,32,80)
  g.rotateX(-Math.PI/2)
  const p=g.getAttribute('position'),n=g.parameters.widthSegments+1
  const depth=Array.from({length:p.count},(_,i)=>{
    const x=p.getX(i),z=p.getZ(i)
    const reach=Math.abs(x)<5?3:6
    return Math.max(reach-Math.abs(z-river(x)),1-Math.abs(z-17))
  })
  chartRiver(g,depth)
  const stream=g.getAttribute('stream')
  assert.ok(stream.array.every(Number.isFinite))
  const middle=16+46*n // (0,3)
  assert.ok(Math.abs(stream.getY(middle))<.01)
  assert.ok(stream.getZ(middle)>.4)
  assert.ok(stream.getZ(3+40*n)<0)
  const interval=(i:number)=>stream.getX(i)-stream.getX(i-1)
  for(let i=1;i<n;i++)assert.ok(interval(i)>0)
  assert.ok(Math.abs(interval(16)/interval(26)-.5)<.001)
  g.dispose()
})

test('a moving wader turns the wake while old rings drift around a bend',()=>{
  const wake=new Wake(),p=new T.Vector3(0,0,river(0))
  wake.whiteRiver=true
  wake.update(p,true,.1)
  p.z-=.3
  wake.update(p,true,.1)
  const ring=wake.rings[0]
  assert.ok(wake.velocity.value.y<0)
  assert.ok(ring.x>0&&ring.y>river(0))
  assert.ok(Math.abs(ring.y-river(ring.x))<1e-6)
  wake.update(p,false,.1)
  assert.equal(wake.velocity.value.length(),0)
  assert.equal(wake.active.value,1)
})
