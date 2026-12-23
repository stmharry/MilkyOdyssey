import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {soyArt,teaArt,bottleArt} from '../src/art/companions/brewers.ts'
import type {Actor} from '../src/art/contracts.ts'
import type {Pose} from '../src/art/hero.ts'
import {disposeTree} from '../src/art/mesh.ts'
import {Powers} from '../src/game/powers.ts'
import type {Party} from '../src/game/party.ts'
import {together} from '../src/game/resonance.ts'

function garden(){
  const foe=(x:number,alive=true)=>({position:new T.Vector3(x,0,0),radius:.5,alive,poison:0})
  const foes=[foe(2),foe(8),foe(.5,false)]
  const position=new T.Vector3(0,1,0)
  const fight={foes,lure:undefined as T.Vector3|undefined,health:88,maxHP:100,float:()=>{}}
  const scene=new T.Scene()
  const party={leadId:'frog',g:{fight,world:{land:{floor:()=>.6}},motor:{position,facing:1.7},
    elapsed:0,display:{scene},effects:{burst:()=>{}},audio:{play:()=>{}}}}
  const powers=new Powers(party as unknown as Party)
  return {party,powers,fight,position,foes,scene}
}

test('tonic pulses heal in range, spare the fallen and expire with the simulation',()=>{
  const {powers,fight,position,foes}=garden()
  powers.brew(position,2)
  powers.step(1/60)
  assert.equal(fight.health,95)
  assert.ok(foes[0].poison>2)
  assert.ok(!foes[1].poison&&!foes[2].poison)
  position.x=8.5
  for(let i=0;i<49;i++)powers.step(1/60)
  assert.equal(fight.health,95)
  assert.equal(powers.elixir?.x,0)
  position.x=1.4
  for(let i=0;i<80;i++)powers.step(1/60)
  assert.equal(fight.health,100)
  assert.equal(powers.elixir,undefined)
})

test('the decoy is independent of player motion and superseded lures are respected',()=>{
  const {powers,fight,position,party,scene}=garden()
  powers.decoy(position,1)
  position.x=7
  powers.animate(.01,true)
  assert.equal(fight.lure?.x,0)
  assert.equal(fight.lure?.y,.6)
  const substitute=new T.Vector3(3,.6,4)
  fight.lure=substitute
  powers.step(.1)
  assert.equal(fight.lure,substitute)
  assert.ok(!scene.children[0].visible)
  party.leadId='tea'
  powers.decoy(position,.41)
  assert.equal(scene.children.length,1)
  assert.equal(fight.lure.x,7)
  for(let i=0;i<26;i++)powers.step(1/60)
  assert.equal(fight.lure,undefined)
  powers.brew(position,5)
  powers.decoy(position,7)
  powers.clear()
  assert.equal(fight.lure,undefined)
  assert.equal(powers.elixir,undefined)
  assert.ok(scene.children.every(node=>!node.visible))
})

test('either slot can cast a herbalist or a trickster fusion',()=>{
  for(const [role,name] of [['tea','mirage'],['soy','cauldron']] as const){
    assert.equal(together('frog',role),name)
    assert.equal(together(role,'frog'),name)
  }
})

function study(actor:Actor){
  const {root}=actor
  const skins:T.SkinnedMesh[]=[]
  root.traverse(o=>{if(o instanceof T.SkinnedMesh)skins.push(o)})
  assert.equal(skins.length,1)
  const [mesh]=skins, g=mesh.geometry
  const bone=(name:string)=>root.getObjectByName(name)!
  const point=(name:string)=>bone(name).getWorldPosition(new T.Vector3())
  function pose(p:Pose,dt=1/60){
    actor.animate(dt,p)
    root.updateMatrixWorld(true)
  }
  const owner=(i:number)=>mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name
  const carry:[number,number][]=g.userData.carry
  const carried=(i:number)=>carry.some(([a,b])=>i>=a&&i<b)
  const vertices=Array.from({length:g.attributes.position.count},(_,i)=>i)
  const part=(name:string)=>{
    const indices=vertices.filter(i=>owner(i)===name)
    assert.ok(indices.length,name)
    return indices
  }
  const bounds=(indices:number[],yaw=0)=>{
    const box=new T.Box3(), v=new T.Vector3(), up=new T.Vector3(0,1,0)
    for(const i of indices)box.expandByPoint(mesh.getVertexPosition(i,v).applyAxisAngle(up,yaw))
    assert.ok(!box.isEmpty())
    return box
  }
  const hit=(target:T.Vector3,view:T.Vector3)=>{
    const ray=new T.Raycaster(target.addScaledVector(view,3),view.negate())
    const front=ray.intersectObject(mesh)[0]
    assert.ok(front?.face)
    return owner(front.face.a)
  }
  return {pose,bone,point,bounds,part,carried,vertices,hit}
}

test('豆奶 keeps the flasks below the cheeks and supports a level tray through the stride and cast',()=>{
  const actor=soyArt()
  const {pose,bone,point,bounds,part,vertices,carried,hit}=study(actor)
  for(const compact of [false,true]){
    actor.detail!(compact)
    pose({})
    for(const name of ['brow.-1','brow.1','mouth']){
      assert.equal(hit(point(name),new T.Vector3(0,0,1)),name)
    }
  }
  const tray=vertices.filter(carried)
  for(const side of [-1,1])assert.ok(part('essence.'+side).every(carried))
  assert.ok(part('hand.1').some(i=>!carried(i)))
  const steps:number[]=[]
  for(let i=0;i<48;i++){
    pose({speed:6})
    const stride=point('boot.-1').z
    if(Math.abs(stride)>.3){
      assert.ok(stride*point('hand.-1').z<0)
      steps.push(stride)
    }
    assert.ok(point('hand.1').y>point('elbow.1').y)
  }
  assert.ok(Math.min(...steps)<-.31&&Math.max(...steps)>.31)
  for(const speed of [6,0])for(const motion of ['charge','punch','swing','slam']){
    const start=motion==='swing'||motion==='punch'?-10:0
    for(let i=start;i<=10;i++){
      pose({speed,[motion]:i/10})
      const palm=bone('hand.1')
      assert.ok(new T.Vector3(0,1,0).transformDirection(palm.matrixWorld).y>.999)
      assert.ok(point('hand.1').y>point('elbow.1').y)
      const top=bounds(tray).max.y
      assert.ok(top<Math.min(point('blink.-1').y,point('blink.1').y)-.095)
    }
  }
  pose({},.12)
  const lifted=bone('brow.1').position.y
  pose({},.5)
  assert.ok(lifted>bone('brow.1').position.y+.02)
  disposeTree(actor.root)
})

test('奶茶 bows to show the brew, breaks the wink into a laugh and releases clear of the lip',()=>{
  const actor=teaArt()
  const {pose,bone,point,bounds,part,carried,hit}=study(actor)
  const rim=part('body').filter(i=>!carried(i))
  const twins=[part('double.-1'),part('double.1')]
  for(const twin of twins)assert.ok(twin.every(carried))
  for(const compact of [false,true]){
    actor.detail!(compact)
    pose({},.3)
    assert.equal(hit(point('gaze.-1'),new T.Vector3(0,0,1)),'gaze.-1')
    const foot=point('boot.1'), jaw=bone('mouth').scale.y
    pose({charge:1})
    const clasp=point('hand.-1').distanceTo(point('hand.1'))
    for(let i=0;i<=10;i++){
      pose({slam:i/10})
      for(const yaw of i<6?[0]:[-.58,0,.58]){
        const lip=bounds(rim,yaw)
        assert.ok(bounds(twins[0],yaw).max.x<lip.min.x-.03)
        assert.ok(bounds(twins[1],yaw).min.x>lip.max.x+.03)
      }
    }
    assert.ok(point('boot.1').distanceTo(foot)<.001)
    assert.ok(point('hand.-1').distanceTo(point('hand.1'))>clasp+1)
    assert.ok(point('hand.-1').y>point('hand.1').y+.2)
    assert.ok(bone('mouth').scale.y>jaw+.4)
    assert.equal(hit(point('laugh'),new T.Vector3(0,0,1)),'laugh')
    assert.equal(hit(point('brew'),new T.Vector3(0,0,1)),'brew')
  }
  disposeTree(actor.root)
})

test('奶瓶 steps lightly under the supporting hip, keeping a low flask and the healing fan free',()=>{
  const actor=bottleArt()
  const {pose,bone,point,part,carried,bounds}=study(actor)
  const flask=part('flask'), heart=part('pulse')
  assert.ok(flask.every(carried)&&!heart.some(carried))
  const feet=[part('boot.-1'),part('boot.1')]
  pose({})
  assert.ok(bounds(flask).max.y<bounds(heart).getCenter(new T.Vector3()).y)
  const brow=bone('brow.-1').position.y
  const planted=new Set<number>()
  for(let i=0;i<48;i++){
    pose({speed:6})
    const [left,right]=feet.map(foot=>bounds(foot).min.y)
    assert.ok(Math.abs(Math.min(left,right))<.005)
    assert.ok(Math.max(left,right)<.09)
    assert.ok(Math.abs(point('boot.-1').z)<.16)
    if(Math.abs(left-right)>.05){
      const side=left<right?-1:1
      assert.ok(point('body').x*side>.03)
      planted.add(side)
    }
  }
  assert.equal(planted.size,2)
  pose({slam:1},.5)
  assert.ok(bone('brow.-1').position.y>brow+.012)
  for(const s of [-1,1]){
    assert.ok(point('hand.'+s).x*s>.74)
    assert.ok(!part('hand.'+s).some(carried))
    assert.ok(part('dew.'+s).every(carried))
  }
  disposeTree(actor.root)
})
