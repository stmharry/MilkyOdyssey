import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { Wildlife } from '../src/world/wildlife.ts'
import { encounter } from '../src/world/wildlife/fauna.ts'
import { village } from '../src/world/valley.ts'
import { spring } from '../src/world/sky.ts'
import { region as forest } from '../src/world/regions/region-1.ts'
import { region as desert } from '../src/world/regions/region-2.ts'
import { region as city } from '../src/world/regions/region-3.ts'
import { region as snow } from '../src/world/regions/region-4.ts'
import { region as orchard } from '../src/world/regions/region-5.ts'
import { region as domain } from '../src/world/regions/region-6.ts'

const regions=[{land:village,climate:spring},forest,desert,city,snow,orchard,domain]
const step=1/60

function position(mesh:T.InstancedMesh,i=0){
  const m=new T.Matrix4()
  mesh.getMatrixAt(i,m)
  return new T.Vector3().setFromMatrixPosition(m)
}

test('one local draw, no shadow pass, no low quality uploads, and clean teardown',()=>{
  for(const {land,climate} of regions){
    const wildlife=new Wildlife(land,climate)
    const extras=wildlife.root.children.filter((o):o is T.InstancedMesh=>o instanceof T.InstancedMesh)
    assert.equal(extras.length,land.id===1?0:1)
    const mesh=extras[0]
    if(!mesh){wildlife.dispose();continue}
    const g=mesh.geometry
    assert.ok(!mesh.castShadow&&!mesh.receiveShadow&&!Array.isArray(mesh.material))
    assert.equal(g.groups.length,0)
    assert.ok(mesh.count*g.index!.count/3<=900)
    const p=mesh.boundingSphere!.center.clone()
    const stroke=g.getAttribute('stroke')
    assert.ok(stroke instanceof T.InstancedBufferAttribute)
    assert.ok(g.getAttribute('reach').array.some(v=>v>0))
    wildlife.update(2.5,step,p,2)
    assert.ok(mesh.visible)
    const version=mesh.instanceMatrix.version
    const pose=stroke.array.slice()
    wildlife.update(3,step,p,0)
    assert.ok(!mesh.visible)
    wildlife.update(3,step,p.clone().addScalar(40),2)
    assert.ok(!mesh.visible)
    assert.equal(mesh.instanceMatrix.version,version)
    assert.deepEqual(stroke.array,pose)
    wildlife.update(3,step,p,1)
    assert.ok(mesh.visible)
    assert.notDeepEqual(stroke.array,pose)
    const disposed=[0,0,0]
    mesh.addEventListener('dispose',()=>disposed[0]++)
    g.addEventListener('dispose',()=>disposed[1]++)
    mesh.material.addEventListener('dispose',()=>disposed[2]++)
    wildlife.dispose()
    assert.deepEqual(disposed,[1,1,1])
    assert.equal(wildlife.root.children.length,0)
  }
})

test('full circuits clear the terrain and stay inside the static culling sphere',()=>{
  for(const {land} of regions){
    const group=encounter(land)
    if(!group)continue
    const {mesh}=group,bounds=mesh.boundingSphere!
    const p=bounds.center.clone()
    p.z+=10
    p.y=land.id===3?-4:land.floor(p.x,p.z)
    for(let frame=0;frame<420;frame++){
      group.update(frame/30,1/30,p,2)
      assert.ok(mesh.visible)
      for(let i=0;i<mesh.count;i++){
        const v=position(mesh,i)
        assert.ok(bounds.distanceToPoint(v)<-1.2,mesh.name)
        const floor=land.id===3?land.ground(v.x,v.z):Math.max(land.floor(v.x,v.z),land.water)
        assert.ok(v.y>floor+.25,mesh.name)
        if(land.id===0)assert.ok(v.x>3)
        if(land.id===2)assert.ok(v.x< -2.5)
      }
    }
  }
})

test('swallows leave the cover clear, skim in sequence and climb for a wader',()=>{
  const group=encounter(village)!,{mesh}=group
  const p=new T.Vector3(village.spawn.x,4.7,village.spawn.z)
  group.update(2,step,p,2)
  assert.ok(!mesh.visible)
  p.set(0,1.6,6)
  group.update(2,step,p,2)
  const low=position(mesh)
  assert.ok(low.y<.5&&village.ground(low.x,low.z)<0)
  assert.ok(position(mesh,1).x<low.x-1.5)
  for(let frame=0;frame<15;frame++)group.update(2+frame*step,step,low,2)
  assert.ok(position(mesh).y>low.y+1.5)
  group.update(2+Math.PI/.95,step,p,2)
  assert.ok(position(mesh).y>3)
})

test('the lagoon school breaches in pairs, stays submerged near a swimmer and culls beneath opaque water',()=>{
  const group=encounter(city.land)!,{mesh}=group
  const bank=new T.Vector3(0,0,18)
  group.update(2.5,step,bank,2)
  assert.ok(position(mesh).y>.9)
  assert.ok(position(mesh,2).y< -1.5)
  group.update(2.89,step,bank,1)
  assert.equal(mesh.count,3)
  assert.ok(position(mesh,1).y>.45)
  group.update(6,step,bank,2)
  assert.ok(!mesh.visible)
  const diver=new T.Vector3(-4,-4,8)
  group.update(6,step,diver,2)
  assert.ok(mesh.visible)
  assert.equal(mesh.count,4)
  const swimmer=new T.Vector3(-1,0,10)
  for(let f=0;f<=60;f++)group.update(12.5+f*step,step,swimmer,2)
  assert.ok(position(mesh).y<0)
})
