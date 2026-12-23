import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {addresses,lit} from '../src/game/households.ts'
import {roles} from '../src/game/roster.ts'
import {fresh,anotherMorning,migrate} from '../src/game/save.ts'
import {canGather,evening,festivalNotes,flotilla,launch,readyToLaunch,setEvening,slips,wishIndex} from '../src/game/wishes.ts'
import {placeLight,paperBoats} from '../src/world/flotilla.ts'
import {skyLanterns} from '../src/art/past-dusk.ts'
import {disposeTree} from '../src/art/mesh.ts'
import {village} from '../src/world/valley.ts'
function returnHome(n:number){
  const s=fresh()
  s.started=true
  s.flags=['met','rescued0',...Array.from({length:7},(_,i)=>'chapter'+i),'r6/meal']
  s.party=[...roles]
  s.found=addresses.slice(0,n).map(a=>'wish/'+a.role)
  return s
}

test('the first night requires a reunion and at least three wishes, then remembers a single reply',()=>{
  const early=returnHome(16)
  early.flags.pop()
  for(const s of [early,returnHome(2)]){
    assert.equal(canGather(s),false)
    assert.equal(launch(s,0),false)
    setEvening(s,true)
    assert.equal(evening(s),false)
    assert.equal(wishIndex(s),-1)
  }
  for(const [i,slip] of slips.entries()){
    const s=returnHome(3)
    assert.equal(readyToLaunch(s),true)
    assert.equal(launch(s,i),false)
    assert.equal(readyToLaunch(s),false)
    assert.equal(evening(s),true)
    assert.equal(wishIndex(s),i)
    assert.ok(festivalNotes(s).includes(slip.wish))
    assert.equal(launch(s,(i+1)%slips.length),false)
    assert.equal(wishIndex(s),i)
    assert.equal(flotilla(s).length,4)
    setEvening(s,false)
    assert.ok(!evening(s)&&!evening(migrate(s)))
    setEvening(s,true)
    assert.ok(evening(migrate(s)))
  }
})

test('the seventeenth lamp awards one wearable gift, without replacing an equipped charm or repeating a purchase',()=>{
  const s=returnHome(3)
  s.gear[1]='bell';s.inventory.push('bell')
  launch(s,1)
  for(const {role} of addresses)if(!lit(s,role))s.found.push('wish/'+role)
  assert.ok(readyToLaunch(s))
  assert.ok(launch(s,2))
  assert.equal(s.gear[1],'bell')
  assert.deepEqual(s.inventory,['bell','wick'])
  assert.equal(wishIndex(s),1)
  assert.equal(flotilla(s).length,17)
  assert.equal(launch(s,1),false)
  assert.ok(!readyToLaunch(s))
  const next=anotherMorning(migrate(s))
  assert.deepEqual(next.inventory,s.inventory)
  assert.deepEqual(flotilla(next),[])
  assert.equal(wishIndex(next),-1)
  assert.equal(evening(next),false)
  const all=returnHome(16)
  assert.ok(launch(all,0))
  assert.equal(all.inventory.length,1)
})

test('the lamp procession remains on water, uses five batches and releases its instanced buffers',()=>{
  const p=new T.Vector3()
  for(const count of [4,8,17])for(let i=0;i<count;i++)for(let t=0;t<120;t+=.9){
    const size=placeLight(p,i,count,t)
    assert.ok(size>=0&&size<=1)
    assert.ok(village.bank(p.x,p.z)<-1.72)
    assert.ok(village.ground(p.x,p.z)<-.2)
  }
  const lamps=paperBoats(),fire=skyLanterns(),s=returnHome(16)
  launch(s,1)
  lamps.load(flotilla(s))
  let meshes=0,released=0
  lamps.update(50,1)
  fire.update(50,1,1)
  for(const obj of [lamps,fire]){
    obj.root.traverse(m=>{
      if(!(m instanceof T.InstancedMesh))return
      meshes++
      m.addEventListener('dispose',()=>released++)
      assert.ok(m.instanceMatrix.array.every(Number.isFinite))
      assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
    })
  }
  lamps.update(56,0)
  fire.update(56,0,0)
  for(const obj of [lamps,fire]){
    assert.equal(obj.root.visible,false)
    disposeTree(obj.root)
  }
  assert.equal(meshes,5)
  assert.equal(released,meshes)
})
