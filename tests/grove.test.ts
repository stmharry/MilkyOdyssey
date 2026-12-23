import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {companionArt} from '../src/art/companions.ts'
import {Wardrobe} from '../src/art/gear.ts'
import type {Pose} from '../src/art/hero.ts'
import {disposeTree} from '../src/art/mesh.ts'

const roles=['bean','trickster','veil'] as const

function rig(role:typeof roles[number]){
  const actor=companionArt(role), {root}=actor
  const meshes:T.Mesh[]=[]
  root.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)})
  assert.equal(meshes.length,1)
  const mesh=meshes[0]
  assert.ok(mesh instanceof T.SkinnedMesh)
  const joint=(id:string)=>root.getObjectByName(id)!
  const world=(id:string)=>joint(id).getWorldPosition(new T.Vector3())
  function pose(p:Pose,dt=1/60){
    actor.animate(dt,p)
    root.updateMatrixWorld(true)
  }
  const g=mesh.geometry, carry=g.userData.carry as [number,number][]
  const carried=(i:number)=>carry.some(([a,b])=>i>=a&&i<b)
  const bone=(i:number)=>mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name
  function bounds(include:(id:string)=>boolean){
    const box=new T.Box3(), v=new T.Vector3()
    for(let i=0;i<g.attributes.position.count;i++){
      if(include(bone(i)))box.expandByPoint(mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld))
    }
    return box
  }
  pose({},0)
  return {actor,root,mesh,g,carry,carried,bone,bounds,joint,world,pose}
}

test('both index sets separate carried pieces and keep the inset eyes and brows visible',()=>{
  const props={bean:['hub.-1','hub.1'],trickster:['snap','fumes'],veil:['barrier.-1','barrier.1']}
  for(const role of roles){
    const {actor,root,mesh,g,carry,carried,bone,joint,world}=rig(role)
    const full=g.drawRange.count
    assert.ok(carry.length>=(role==='bean'?3:2))
    assert.ok(g.attributes.finish.normalized)
    const ray=new T.Raycaster()
    const forward=new T.Vector3(0,0,1).transformDirection((joint('head')??joint('body')).matrixWorld)
    for(const compact of [true,false]){
      actor.detail!(compact)
      const {start,count}=g.drawRange
      assert.ok(compact?count<full*.7:count===full)
      const seen=new Set<string>(), native=new Set<string>()
      for(let k=start;k<start+count;k+=3){
        const i=g.index!.getX(k), prop=carried(i)
        assert.equal(carried(g.index!.getX(k+1)),prop)
        assert.equal(carried(g.index!.getX(k+2)),prop)
        const id=bone(i)
        if(props[role].includes(id)){
          assert.ok(prop,id)
          seen.add(id)
        }
        if(!prop)native.add(id)
      }
      assert.equal(seen.size,props[role].length)
      for(const id of ['body','boot.-1','boot.1','hand.-1','hand.1','gaze.-1','gaze.1'])assert.ok(native.has(id),id)
      for(const s of [-1,1])for(const part of ['blink','brow']){
        ray.set(world(part+'.'+s).addScaledVector(forward,3),forward.clone().negate())
        const hit=ray.intersectObject(mesh)[0]
        assert.equal(bone(hit.face!.a),(part==='blink'?'gaze':'brow')+'.'+s,role)
      }
    }
    disposeTree(root)
  }
})

test('the grip stays fixed on the animated wrist or barrier while tumbling and striking',()=>{
  const poses:Pose[]=[{},{speed:6},{speed:6,air:1,stance:'glide'},{charge:1},{punch:-1},{punch:1},
    {swing:1},{slam:1},{stance:'stun'},{speed:6,roll:.2},{speed:6,roll:.5},{speed:6,roll:.75},{speed:6,roll:.9}]
  for(const role of roles){
    const {actor,root,joint,world,pose}=rig(role)
    const gear=new Wardrobe(actor,role), box=new T.Box3()
    const socket=joint(role==='veil'?'barrier.-1':'hand.-1')
    for(const [weapon,charm,outfit] of [['reed','star','straw'],['blade','bell','scarf'],['ladle','shell','chef']]){
      gear.equip(weapon,charm,outfit)
      let rest:T.Vector3|undefined
      for(const p of poses){
        pose(p,.24)
        gear.update(.24,p)
        root.updateMatrixWorld(true)
        const grip=socket.worldToLocal(world('gear.'+weapon))
        rest??=grip
        assert.ok(grip.length()<.25&&grip.distanceTo(rest)<1e-5)
        root.traverse(node=>{
          if(!node.name.startsWith('gear.'))return
          box.setFromObject(node,true)
          assert.ok(box.min.y>=0&&box.max.y<4,role+' '+node.name+' '+JSON.stringify(p))
        })
      }
    }
    gear.dispose()
    disposeTree(root)
  }
})

test('bean glides on one planted skate, looks up and accelerates through inversion',()=>{
  const {pose,root,joint,world,bounds}=rig('bean')
  const skin=bounds(id=>id==='body').getSize(new T.Vector3())
  assert.ok(skin.x>skin.y*1.14)
  const glances:number[]=[],pitch:number[]=[]
  for(let i=0;i<90;i++){
    pose({},1/24)
    glances.push(joint('gaze.1').position.y)
    pitch.push(joint('body').rotation.x)
  }
  assert.ok(Math.max(...glances)>.01&&Math.min(...pitch)<-.1)
  const strokes=[new T.Box3(),new T.Box3()]
  for(let i=0;i<42;i++){
    pose({speed:6})
    const feet=[world('boot.-1'),world('boot.1')]
    feet.forEach((p,k)=>strokes[k].expandByPoint(p))
    assert.ok(Math.abs(Math.min(feet[0].y,feet[1].y)-.115)<.001)
  }
  for(const path of strokes){
    const size=path.getSize(new T.Vector3())
    assert.ok(size.y>.04&&size.y<.07&&size.x>.06&&size.z<.2&&size.z>.15)
  }
  const angles=[0,.25,.5,.75,1].map(roll=>{
    pose({roll},0)
    if(roll===.5){
      assert.ok(joint('body').rotation.z>.18)
      assert.ok(world('boot.1').distanceTo(world('boot.-1'))<.53)
    }
    return joint('body').parent!.rotation.x
  })
  assert.ok(angles[2]-angles[1]>1.6*(angles[1]-angles[0]))
  assert.ok(Math.abs(angles[4]-2*Math.PI)<1e-6)
  disposeTree(root)
})

test('the spiral rises continuously from the low coil and recoils opposite its trap',()=>{
  const {root,g,bone,carried,pose,world,joint,bounds}=rig('trickster')
  const p=g.attributes.position
  const body=bounds(id=>id==='body')
  assert.ok(body.min.y<.105&&body.max.x-body.min.x>1.27)
  assert.ok(bounds(id=>id==='fumes').max.y<world('blink.1').y-.18)
  // Follow actual triangle adjacency from the bottom to the curled tip.
  const adjacent=new Map<number,number[]>()
  let start=-1
  for(let i=0;i<g.drawRange.count;i+=3){
    for(let k=0;k<3;k++){
      const a=g.index!.getX(i+k),b=g.index!.getX(i+(k+1)%3)
      if(carried(a)||bone(a)!=='body')continue
      if(start<0||p.getY(a)<p.getY(start))start=a
      if(!adjacent.has(a))adjacent.set(a,[])
      adjacent.get(a)!.push(b)
    }
  }
  const connected=new Set([start])
  for(const i of connected)for(const j of adjacent.get(i)??[])connected.add(j)
  assert.ok([...connected].some(i=>p.getY(i)>1.87&&g.attributes.skinWeight.getY(i)>.99))
  // The same crease climbs obliquely across the camera-facing back.
  function valley(side:number){
    let depth=Infinity,height=0
    for(const i of connected){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)/.892
      if(y<.43||y>.72||Math.abs(Math.atan2(x,z)-side*2.45)>.09)continue
      const radius=Math.hypot(x,z)
      if(radius<depth){depth=radius;height=y}
    }
    assert.ok(depth<.6)
    return height
  }
  assert.ok(valley(-1)-valley(1)>.07)
  pose({charge:1})
  const jaw=joint('snap').rotation.x, eye=joint('blink.1').scale.y
  const crown=world('swirl'), boot=world('boot.1')
  pose({punch:1},0)
  assert.ok(world('swirl').x<crown.x-.18)
  assert.ok(Math.abs(world('boot.1').x-boot.x)<.08)
  assert.ok(joint('swirl').rotation.z<-.4)
  assert.ok(joint('snap').rotation.x>jaw+.85&&joint('blink.1').scale.y>eye+.3)
  disposeTree(root)
})

test('veil carries one wrist high and lets the loose fold settle after the shoulder',()=>{
  const veil=rig('veil'), still=rig('veil')
  const {joint,world,pose,root,g,bone}=veil
  // The lifted ridge is off centre and the loose hem trails down the back.
  const p=g.attributes.position
  let high=0,peak=0,front=Infinity,back=Infinity
  for(let i=0;i<p.count;i++){
    if(bone(i)==='head'&&p.getY(i)>high){high=p.getY(i);peak=p.getX(i)}
    if(bone(i)!=='mantle')continue
    if(p.getZ(i)>.3)front=Math.min(front,p.getY(i))
    if(p.getZ(i)<-.3)back=Math.min(back,p.getY(i))
  }
  assert.ok(peak<-.08&&high>2.14)
  assert.ok(front<1&&front-back>.17)
  assert.ok(world('hand.1').y-world('hand.-1').y>.11)
  const difference=(name:string)=>Math.abs(joint(name).rotation.y-still.joint(name).rotation.y)
  function turn(look:number,frames:number){
    for(let i=0;i<frames;i++){
      pose({look})
      still.pose({})
    }
  }
  turn(.8,1)
  const first=difference('selvedge')
  assert.ok(difference('mantle')>first)
  turn(.8,7)
  assert.ok(difference('selvedge')>first*1.8)
  turn(0,60)
  assert.ok(difference('selvedge')<.005)
  pose({charge:1})
  const wrist=joint('hand.-1').rotation.z, shoulder=joint('arm.-1').rotation.x
  const shield=joint('barrier.-1').scale.x
  pose({punch:-1},0)
  assert.ok(Math.abs(joint('hand.-1').rotation.z-wrist)>.48)
  assert.ok(joint('arm.-1').rotation.x<shoulder-.8)
  assert.ok(joint('barrier.-1').scale.x>shield*2)
  disposeTree(root)
  disposeTree(still.root)
})
