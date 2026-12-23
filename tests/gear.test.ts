import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { companionArt } from '../src/art/companions.ts'
import type { Actor } from '../src/art/contracts.ts'
import { disposeTree } from '../src/art/mesh.ts'
import { Wardrobe } from '../src/art/gear.ts'
import { Hero, type Pose } from '../src/art/hero.ts'
import { roles, type Role } from '../src/game/roster.ts'

const make=(role:Role):Actor=>role==='frog'||role==='powder'?new Hero(role==='powder'):companionArt(role)
const kits:[string,string,string][]=[
  ['reed','star','straw'],['blade','bell','scarf'],['ladle','shell','chef'],['reed','wick','scarf'],
]
const poses:Pose[]=[
  {},{speed:6},{speed:6},{speed:6,air:1,stance:'glide'},{charge:1},
  {punch:-1},{punch:1},{swing:1},{slam:1},{stance:'stun'},
  {speed:6,roll:.2},{speed:6,roll:.4},{speed:6,roll:.5},{speed:6,roll:.75},{speed:6,roll:.9},
]
function pose(actor:Actor,gear:Wardrobe,p:Pose,dt=.24) {
  actor.animate(dt,p)
  gear.update(dt,p)
  actor.root.updateMatrixWorld(true)
}
function pieces(root:T.Object3D) {
  const result:T.Object3D[]=[]
  root.traverse(o=>{if(o.name.startsWith('gear.')) result.push(o)})
  return result
}
function meshes(root:T.Object3D) {
  const result:T.Mesh[]=[]
  root.traverse(o=>{if(o instanceof T.Mesh) result.push(o)})
  return result
}

test('all rigs carry gear on live sockets, above the floor, within six meshes and 10k triangles',()=>{
  for(const role of roles) {
    const actor=make(role), {root}=actor, gear=new Wardrobe(actor,role)
    const native=meshes(root).map(o=>o.uuid)
    const joint=(name:string)=>root.getObjectByName(name)!
    const torso=joint('chest')??joint('body'), head=joint('head')??torso
    const socket=joint('palm.-1')??joint('hand.-1')??joint('wing.-1')??joint('paddle.-1')
    const point=new T.Vector3(), box=new T.Box3()
    for(const kit of kits) {
      gear.equip(...kit)
      const roots=pieces(root), parts=roots.flatMap(meshes)
      const [weapon,charm,outfit]=kit
      const prop=joint('gear.'+weapon)
      assert.equal(roots.length,outfit==='chef'?4:3,role)
      assert.equal(joint('gear.'+charm).parent,torso,role)
      assert.ok(roots.some(o=>o.name==='gear.'+outfit&&o.parent===(outfit==='scarf'?torso:head)),role)
      assert.ok(parts.length<=6)
      assert.ok(parts.reduce((n,m)=>n+m.geometry.index!.count/3,0)<=10000)
      let rest:T.Vector3|undefined
      for(const p of poses) {
        pose(actor,gear,p)
        const label=role+' '+kit+' '+JSON.stringify(p)
        socket.worldToLocal(prop.getWorldPosition(point))
        rest??=point.clone()
        const reach=role==='rooster'||role==='fish'?.56:.22
        assert.ok(point.length()<reach,label+' disconnected grip')
        assert.ok(point.distanceTo(rest)<1e-5,label+' drifting grip')
        for(const piece of roots) {
          box.setFromObject(piece,true)
          assert.ok(box.min.y>=0&&box.max.y<4,label+' '+piece.name+' height '+box.min.y+'..'+box.max.y)
        }
      }
    }
    gear.dispose()
    assert.equal(pieces(root).length,0)
    assert.deepEqual(meshes(root).map(o=>o.uuid),native)
  }
})

test('the faces and ear bases stay clear of equipment, with charms visible from behind',()=>{
  const v=new T.Vector3()
  const rear=new T.Vector3(0,.24,-1).normalize()
  const ray=new T.Raycaster()
  for(const role of ['frog','powder','egg','dog','cat','rabbit','mouse','veil','fish','rooster'] as const) {
    const actor=make(role), {root}=actor, gear=new Wardrobe(actor,role)
    const joint=(name:string)=>root.getObjectByName(name)!
    const eyes=actor instanceof Hero?actor.eyes:role==='dog'?[]:[joint('blink.-1'),joint('blink.1')]
    for(const kit of kits) {
      const [weapon,charm,outfit]=kit
      gear.equip(...kit)
      pose(actor,gear,{},1)
      const pendant=joint('gear.'+charm)
      const visible=[-.14,0,.14].some(x=>{
        const target=pendant.localToWorld(new T.Vector3(x,-.34,0))
        ray.set(target.addScaledVector(rear,5),rear.clone().negate())
        return ray.intersectObject(root)[0]?.object===pendant
      })
      assert.ok(visible,role+' hidden '+charm)
      const hat=pieces(root).find(o=>o.name==='gear.'+outfit&&o.children.length&&outfit!=='scarf')
      const prop=joint('gear.'+weapon)
      const samples:Pose[]=[{},{stance:'ponder'},{speed:6},{charge:1},{punch:-1},{swing:1},{slam:1}]
      for(const p of samples) {
        pose(actor,gear,p,.75)
        const label=role+' '+kit+' '+JSON.stringify(p)
        const centers=role==='dog'?[-1,1].map(side=>joint('bite').localToWorld(new T.Vector3(.212*side,.329,-.1))):
          eyes.map(o=>o.getWorldPosition(new T.Vector3()))
        if(hat) {
          const seat=hat.getWorldPosition(v)
          const rise=seat.y-Math.max(...centers.map(e=>e.y))
          assert.ok(rise>.05&&rise<.55,label+' crown '+rise)
        }
        const forward=new T.Vector3(0,0,1).transformDirection((joint('head')??joint('body')).matrixWorld)
        for(const eye of centers) {
          ray.set(v.copy(eye).addScaledVector(forward,5),forward.clone().negate())
          const hit=ray.intersectObjects(pieces(root))[0]
          assert.ok(!hit||hit.distance>5,label+' gear across eye '+(hit?.object.name||hit?.object.parent?.name)+' '+hit?.distance)
        }
        let distance=Infinity
        for(const mesh of [...meshes(prop),...(hat?meshes(hat):[])]) {
          const attr=mesh.geometry.attributes.position
          for(let i=0;i<attr.count;i++) {
            v.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld)
            for(const eye of centers) distance=Math.min(distance,v.distanceToSquared(eye))
          }
        }
        assert.ok(distance>.09**2,label+' eye clearance '+Math.sqrt(distance))
        if(role==='egg') {
          const hand=joint('hand.-1').getWorldPosition(v)
          assert.ok(hand.distanceTo(prop.getWorldPosition(new T.Vector3()))<.08,label)
          assert.equal(joint('shield'),undefined)
          const lip=joint('body').localToWorld(new T.Vector3(0,.687,.619))
          ray.set(lip.addScaledVector(forward,3),forward.clone().negate())
          const edge=ray.intersectObjects(pieces(root))[0]
          assert.ok(!edge||edge.distance>3,label+' smile under gear')
        }
        if(role==='dog'){
          const bite=joint('bite').getWorldPosition(new T.Vector3())
          ray.set(bite.addScaledVector(forward,3),forward.clone().negate())
          const edge=ray.intersectObjects(pieces(root))[0]
          assert.ok(!edge||edge.distance>3,label+' laugh hidden under gear')
        }
        if(role==='dog'&&hat) for(const side of [-1,1]) {
          const ear=joint('ear.'+side).getWorldPosition(v)
          assert.ok(hat.worldToLocal(ear).y<-.065,label+' ear under brim')
        }
      }
    }
    gear.dispose()
  }
})

test('scarves and chef collars show across the upper chest on each revised body',()=>{
  const v=new T.Vector3(),dir=new T.Vector3(),ray=new T.Raycaster()
  for(const role of ['veil','mouse','rooster','fish','cat','rabbit'] as const){
    const actor=make(role),gear=new Wardrobe(actor,role),{root}=actor
    actor.kit?.(false)
    const body=root.getObjectByName('body')!
    for(const id of ['scarf','chef']){
      gear.equip('','',id)
      const collar=body.children.find(o=>o.name==='gear.'+id&&o.children.length===Number(id==='scarf'))!
      for(const stance of [{},{stance:'proud'} as const,{speed:6},{charge:1}]){
        pose(actor,gear,stance,.23)
        let front=0
        for(const x of [-.046,.071])for(let j=-6;j<=7;j+=2){
          ray.set(v.copy(collar.position).add(new T.Vector3(x,j*.023,3)).applyMatrix4(body.matrixWorld),
            dir.set(0,0,-1).transformDirection(body.matrixWorld))
          if(ray.intersectObject(root)[0]?.object===collar)front++
        }
        assert.ok(front>=6,role+' '+id+' visible samples '+front)
      }
    }
    gear.dispose()
    disposeTree(root)
  }
})

test('empty, repeated, swapped and removed slots preserve the native rig and dispose only gear',()=>{
  const actor=make('frog'), {root}=actor
  const snapshot=()=>{
    const nodes:unknown[]=[]
    root.traverse(o=>nodes.push([o.uuid,o.parent?.uuid,...o.position,...o.quaternion,...o.scale,o.visible,
      o instanceof T.Mesh?[o.geometry.uuid,o.material.uuid]:null]))
    return nodes
  }
  const original=snapshot()
  const disposed=new Set<string>()
  const track=(mesh:T.Mesh)=>{
    for(const resource of [mesh.geometry,...[mesh.material].flat()]) resource.addEventListener('dispose',()=>{
      assert.ok(!disposed.has(resource.uuid))
      disposed.add(resource.uuid)
    })
  }
  meshes(root).forEach(track)
  const gear=new Wardrobe(actor,'frog')
  gear.equip('','','')
  assert.deepEqual(snapshot(),original)
  gear.equip('reed','shell','chef')
  const first=pieces(root), old=first.flatMap(meshes)
  old.forEach(track)
  gear.equip('reed','shell','chef')
  assert.deepEqual(pieces(root).map(o=>o.uuid),first.map(o=>o.uuid))
  assert.equal(disposed.size,0)
  gear.equip('blade','shell','chef')
  assert.equal(disposed.size,4)
  assert.ok(first.filter(o=>o.name!=='gear.reed').every(o=>o.parent))
  const replacement=meshes(root.getObjectByName('gear.blade')!)
  replacement.forEach(track)
  gear.equip('','','')
  assert.equal(disposed.size,2*(old.length+replacement.length))
  assert.deepEqual(snapshot(),original)
  gear.equip('ladle','star','scarf')
  const last=pieces(root).flatMap(meshes)
  last.forEach(track)
  gear.dispose()
  gear.dispose()
  assert.equal(disposed.size,2*(old.length+replacement.length+last.length))
  assert.deepEqual(snapshot(),original)
})
