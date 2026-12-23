import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import type { Adventure } from '../src/game/adventure.ts'
import type { Framing } from '../src/game/framing.ts'
import type { Line } from '../src/game/director.ts'
import { Morning } from '../src/game/morning.ts'
import { Reunion } from '../src/game/reunion.ts'
import { village } from '../src/world/valley.ts'

const frame={fit(){},face(){}} as unknown as Framing
const beat=(tag:Line['beat']):Line=>({beat:tag,who:'',say:''})
function set<T extends Morning|Reunion>(stage:new(g:Adventure,guest:T.Group)=>T,x=-17,z=-29){
  const world=new T.Group(),guest=new T.Group()
  guest.position.set(x,village.floor(x,z),z)
  const home=guest.position.clone()
  world.add(guest)
  const sounds:string[]=[]
  const g={world:{land:village},audio:{play(name:string){sounds.push(name)}}} as unknown as Adventure
  const actor=new stage(g,guest)
  const c=new T.PerspectiveCamera(39,844/390,.05,120)
  const step=(line:Line,t:number,dt=1/60,reduced=false)=>{
    const {distance}=actor.frame(c,line,dt,t,reduced,frame)
    assert.ok(distance>.4&&Number.isFinite(distance))
    assert.ok(!guest.visible)
    assert.deepEqual(guest.position,home)
  }
  const cleanup=()=>{
    actor.dispose()
    assert.ok(guest.visible)
    assert.equal(world.children.length,1)
    assert.equal(world.children[0],guest)
  }
  return {actor,step,cleanup,sounds,c}
}

test('the striker leaves the bite, bounces once and never replays on a held page',()=>{
  const {actor,step,cleanup,sounds}=set(Reunion)
  const hold=beat('striker'),release={who:'奶狗',say:'汪！',actor:'dog'} as const
  for(let n=0;n<50;n++)step(hold,n/60)
  const bell=actor['bell']
  const at=bell.position.clone()
  assert.ok(at.y>1.3&&bell.visible)
  step(release,0)
  assert.ok(bell.position.distanceTo(at)<.001)
  const heights:number[]=[]
  for(let n=1;n<141;n++){
    step(release,n/60);heights.push(bell.position.y)
  }
  const bottom=heights.at(-1)!
  assert.ok(Math.min(...heights)>=bottom-.0001)
  bell.updateMatrix()
  const p=new T.Vector3(),pos=bell.geometry.attributes.position
  const contacts=[Infinity,Infinity]
  for(let j=0;j<pos.count;j++){
    p.fromBufferAttribute(pos,j)
    const side=Number(p.x>0)
    p.applyMatrix4(bell.matrix)
    contacts[side]=Math.min(contacts[side],p.y)
  }
  for(const y of contacts)assert.ok(y>=.041&&y<=.068,'Rest on the dais '+y)
  assert.ok(heights[31]>bottom+.025&&heights[47]===bottom)
  for(const tag of ['collar','reverse'] as const){
    const read=beat(tag)
    for(let n=0;n<85;n++)step(read,n/60)
    assert.ok(!bell.visible&&actor['tag'].visible&&!actor['partner'].root.visible)
    const outward=new T.Vector3(0,0,1).applyQuaternion(actor['tag'].quaternion)
    assert.equal(outward.z>0,tag==='collar')
  }
  assert.deepEqual(sounds,['clapper','clasp','clasp'])
  cleanup()
})

test('three sniffs settle the muzzle into the near hand at both playback rates',()=>{
  for(const rate of [30,60]){
    const {actor,step,sounds,cleanup}=set(Reunion)
    const head=actor['head'],hand=actor['frog'].limbs[1].hand
    const line=beat('kneel')
    let dips=0,last=0
    for(let n=0;n<rate*5;n++){
      const t=n/rate
      step(line,t,1/rate)
      const pitch=head.rotation.x
      if(pitch>.16&&last<=.16&&t<1.27)dips++
      last=pitch
      if(t<1.78)continue
      const nose=head.localToWorld(new T.Vector3(0,.34,.866))
      const pad=hand.localToWorld(new T.Vector3(0,-.082,0))
      const separation=pad.distanceTo(nose)
      assert.ok(separation>.045&&separation<.134,'Nose to palm '+separation)
    }
    assert.equal(dips,3)
    assert.deepEqual(sounds,['sniff','sniff','sniff'])
    assert.equal(actor['leash'].root.visible,false)
    cleanup()
  }
})

test('skipping ahead preserves the decision, and both ends of the lead follow live joints',()=>{
  const {actor,step,sounds,cleanup}=set(Reunion)
  step(beat('striker'),.05)
  step({...beat(undefined),choices:[]},.89)
  const line=beat('leash')
  const matrix=new T.Matrix4()
  const links=actor['leash'].root.children[0] as T.InstancedMesh
  assert.ok(links.isInstancedMesh)
  for(let i=0;i<65;i++){
    step(line,i/30,1/30)
    assert.ok(actor['leash'].root.visible)
    let prior=actor['mouth']().clone()
    for(let k=0;k<links.count;k++){
      links.getMatrixAt(k,matrix)
      const a=new T.Vector3(0,-.5,0).applyMatrix4(matrix)
      assert.ok(prior.distanceTo(a)<.005)
      prior=new T.Vector3(0,.5,0).applyMatrix4(matrix)
    }
    const wrist=actor['frog'].limbs[1].hand.getWorldPosition(new T.Vector3())
    assert.ok(actor['court'].localToWorld(prior).distanceTo(wrist)<.003)
  }
  assert.deepEqual(sounds,[])
  cleanup()
})

test('the scarf and the stream have different gestures and a stable reduced-motion camera',()=>{
  const {actor,step,c,cleanup}=set(Morning,-1.44,16.52)
  const wrist=actor['partner'].root.getObjectByName('hand.-1')!
  const sample=(action:Line)=>{
    step(action,.1,1/60,true)
    const eye=c.matrixWorld.clone()
    for(let n=0;n<75;n++)step(action,.1+n/30,1/30,true)
    assert.deepEqual(eye.elements,c.matrixWorld.elements)
    return wrist.getWorldPosition(new T.Vector3())
  }
  const shell=actor['partner'].root.getObjectByName('body')!
  const scarf=sample(beat('scarf'))
  const local=shell.worldToLocal(scarf.clone())
  const radius=Math.hypot(local.x,local.z)
  assert.ok(radius>.623&&radius<.649&&local.y>.197&&local.y<.292)
  assert.ok(Math.abs(wrist.rotation.y+1.17)<.0001)
  const stream=sample(beat('stream'))
  assert.equal(wrist.rotation.y,0)
  assert.ok(scarf.distanceTo(stream)>.25)
  const speech=beat('scarf')
  for(let i=0;i<330;i++)step(speech,i/60)
  assert.ok(Math.abs(wrist.rotation.y+1.17)<.0001)
  step(beat('stream'),0)
  assert.equal(wrist.rotation.y,0)
  cleanup()
})
