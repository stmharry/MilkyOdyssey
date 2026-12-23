import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import type { Adventure } from '../src/game/adventure.ts'
import type { Framing } from '../src/game/framing.ts'
import type { Line } from '../src/game/director.ts'
import { Morning } from '../src/game/morning.ts'
import { Reunion } from '../src/game/reunion.ts'
import { stature } from '../src/game/stature.ts'
import { village } from '../src/world/valley.ts'

const frame={fit(){},face(){}} as unknown as Framing
const beat=(tag:Line['beat']):Line=>({beat:tag,who:'',say:''})
function both(name:string,check:(compact:boolean)=>void){
  for(const compact of [false,true])test(name+(compact?' (compact)':' (full)'),()=>check(compact))
}
function set<T extends Morning|Reunion>(stage:new(g:Adventure,guest:T.Group)=>T,compact:boolean,x=-17,z=-29){
  const world=new T.Group(),guest=new T.Group()
  guest.position.set(x,village.floor(x,z),z)
  const home=guest.position.clone()
  world.add(guest)
  const sounds:string[]=[]
  const g={world:{land:village},audio:{play(name:string){sounds.push(name)}}} as unknown as Adventure
  const actor=new stage(g,guest)
  const partner=actor['partner']
  actor['frog'].detail(compact)
  partner.detail!(compact)
  const scale=stature[actor instanceof Morning?'egg':'dog']
  assert.deepEqual(partner.root.getWorldScale(new T.Vector3()).toArray(),[scale,scale,scale])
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

both('the striker leaves the bite, bounces once and never replays on a held page',compact=>{
  const {actor,step,cleanup,sounds}=set(Reunion,compact)
  const hold=beat('striker'),release={who:'奶狗',say:'汪！',actor:'dog'} as const
  const bell=actor['bell'],dog=actor['partner'].root
  const bite=dog.getObjectByName('bite')!
  for(let n=0;n<50;n++){
    step(hold,n/60)
    const grip=bell.getWorldPosition(new T.Vector3())
    assert.ok(grip.distanceTo(bite.getWorldPosition(new T.Vector3()))<.001)
    // The minimum grip height is authored in the unscaled hound rig.
    assert.ok(dog.worldToLocal(grip).y>1.3&&bell.visible)
  }
  const at=bell.position.clone()
  const token=bell.getObjectByName('鐘牌') as T.Mesh
  assert.ok(token&&token.parent===bell)
  let lowest=Infinity
  step(release,0)
  assert.ok(bell.position.distanceTo(at)<.001)
  const heights:number[]=[]
  for(let n=1;n<141;n++){
    step(release,n/60);heights.push(bell.position.y)
    token.updateWorldMatrix(true,false)
    const rest=new T.Vector3(),tag=token.geometry.attributes.position
    for(let k=0;k<tag.count;k++){
      rest.fromBufferAttribute(tag,k).applyMatrix4(token.matrixWorld)
      lowest=Math.min(lowest,rest.y-actor['court'].position.y)
    }
  }
  assert.ok(lowest>.034&&lowest<.079,'Tag lands on the stone '+lowest)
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
  for(const tag of ['plate','reverse'] as const){
    const read=beat(tag)
    for(let n=0;n<85;n++)step(read,n/60)
    assert.ok(!bell.visible&&actor['tag'].visible&&!actor['partner'].root.visible)
    const outward=new T.Vector3(0,0,1).applyQuaternion(actor['tag'].quaternion)
    assert.equal(outward.z>0,tag==='plate')
  }
  assert.deepEqual(sounds,['clapper','clasp','clasp'])
  cleanup()
})

both('three whole-body chuckles settle the chin into the near hand at both playback rates',compact=>{
  for(const rate of [30,60]){
    const {actor,step,sounds,cleanup}=set(Reunion,compact)
    const head=actor['head'],body=actor['body'],hand=actor['frog'].limbs[1].hand
    const line=beat('kneel')
    let dips=0,last=0
    for(let n=0;n<rate*5;n++){
      const t=n/rate
      step(line,t,1/rate)
      const pitch=body.position.y
      if(pitch>.807&&last<=.807&&t<1.27)dips++
      last=pitch
      if(t<1.78)continue
      const chin=head.localToWorld(new T.Vector3(0,-.04,.411))
      const pad=hand.localToWorld(new T.Vector3(0,-.082,0))
      const separation=pad.distanceTo(chin)
      assert.ok(chin.y>pad.y&&separation>.034&&separation<.123,'Chin to palm '+separation)
    }
    assert.equal(dips,3)
    assert.deepEqual(sounds,['chuckle','chuckle','chuckle'])
    assert.equal(actor['leash'].root.visible,false)
    cleanup()
  }
})

both('skipping ahead preserves the decision, and both ends of the lead follow live joints',compact=>{
  const {actor,step,sounds,cleanup}=set(Reunion,compact)
  step(beat('striker'),.05)
  step({...beat(undefined),choices:[]},.89)
  const line=beat('leash')
  const matrix=new T.Matrix4()
  const links=actor['leash'].root.children[0] as T.InstancedMesh
  assert.ok(links.isInstancedMesh)
  for(let i=0;i<65;i++){
    step(line,i/30,1/30)
    assert.ok(actor['leash'].root.visible)
    let prior=actor['partner'].root.getObjectByName('bite')!.getWorldPosition(new T.Vector3())
    for(let k=0;k<links.count;k++){
      links.getMatrixAt(k,matrix)
      const a=links.localToWorld(new T.Vector3(0,-.5,0).applyMatrix4(matrix))
      assert.ok(prior.distanceTo(a)<.005)
      prior=links.localToWorld(new T.Vector3(0,.5,0).applyMatrix4(matrix))
    }
    const wrist=actor['frog'].limbs[1].hand.getWorldPosition(new T.Vector3())
    assert.ok(prior.distanceTo(wrist)<.003)
  }
  assert.deepEqual(sounds,[])
  cleanup()
})

both('the pillow and tap punchlines hold one stare, then rock once at 30 and 60 Hz',compact=>{
  for(const rate of [30,60])for(const tag of ['stream','pillow'] as const){
    const {actor,step,c,cleanup}=set(Morning,compact,-1.44,16.52)
    const egg=actor['partner'].root,body=egg.getObjectByName('body')!
    const speech={...beat(tag),who:'奶蛋',actor:'egg'} as const
    const eyes=[-1,1].map(s=>egg.getObjectByName('blink.'+s)!)
    const hold=eyes.map(e=>e.position.clone())
    const stare=eyes.map(e=>e.getWorldPosition(new T.Vector3()))
    let peaks=0,prior=0,peak=0
    for(let i=0;i<rate*4;i++){
      const t=i/rate
      step(speech,t,1/rate)
      const tilt=body.rotation.z
      if(t<.69||t>1.44)assert.equal(tilt,0)
      if(prior===0&&tilt>0)peaks++
      prior=tilt
      peak=Math.max(peak,tilt)
      eyes.forEach((eye,j)=>{
        assert.deepEqual(eye.position,hold[j])
        if(tilt===0)assert.ok(eye.getWorldPosition(new T.Vector3()).distanceTo(stare[j])<.001)
        assert.deepEqual(eye.scale.toArray(),[1,1,1])
      })
    }
    assert.equal(peaks,1)
    assert.ok(peak>.018&&peak<.029)
    step(speech,0,1/rate,true)
    const view=c.matrixWorld.clone()
    for(let i=1;i<rate*2;i++){
      step(speech,i/rate,1/rate,true)
      assert.equal(body.rotation.z,0)
      assert.deepEqual(c.matrixWorld.elements,view.elements)
    }
    cleanup()
  }
})
