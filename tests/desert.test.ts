import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { mix, TAU } from '../src/engine/math.ts'
import { groundDetails } from '../src/world/meadow.ts'
import { GroundContacts } from '../src/world/pigment.ts'
import { region } from '../src/world/regions/region-2.ts'
import { trail, type Wall } from '../src/world/valley.ts'

const {land,points:p,arena}=region
const walls:Wall[]=[]
const props=region.decorate(land,walls)
groundDetails(land,region.climate,walls,new GroundContacts())

function gap(x:number,z:number,y=land.floor(x,z)){
  let nearest=Infinity
  for(const w of walls){
    if(w.y-w.height/2>y+2||w.y+w.height/2<y)continue
    const dx=x-w.x,dz=z-w.z,c=Math.cos(w.yaw??0),s=Math.sin(w.yaw??0)
    const u=Math.max(0,Math.abs(c*dx-s*dz)-w.width/2)
    const v=Math.max(0,Math.abs(s*dx+c*dz)-w.depth/2)
    nearest=Math.min(nearest,w.round?Math.hypot(dx,dz)-w.width/2:Math.hypot(u,v))
  }
  return nearest
}

test('sun court and portal foundations are level, with space for the hero at every site',()=>{
  const {x,z}=arena.center
  assert.equal(Math.hypot(p.seal[0]-x,p.seal[1]-z),8)
  assert.equal(arena.foes.filter(([,u,v])=>Math.hypot(u-x,v-z)<arena.radius).length,2)
  for(const [u,v,r] of [[x,z,arena.radius],[p.back[0],p.back[1],5],[p.next[0],p.next[1],5]]){
    const y=land.floor(u,v)
    assert.ok(y>land.water)
    for(let i=0;i<32;i++){
      const a=TAU*i/32
      assert.equal(land.ground(u+r*Math.sin(a),v+r*Math.cos(a)),y)
    }
    assert.ok(gap(u,v)>=r)
  }
  for(const [u,v] of [...Object.values(p),...region.dew,...region.secrets,...arena.crates]){
    assert.ok(land.ground(u,v)>land.water&&gap(u,v)>1.2,`site ${u}, ${v}`)
  }
  for(const [,u,v] of arena.foes)assert.ok(gap(u,v)>1.4)
  for(const [a,b,c,d] of land.roads){
    for(let i=0;i<=20;i++){
      const u=mix(a,c,i/20),v=mix(b,d,i/20)
      assert.ok(gap(u,v)>1.1,`caravan route blocked at ${u}, ${v}`)
    }
  }
})

test('a direct grapple clears the broken bridge and the race descends through all three gates',()=>{
  const [x,z]=p.hook,[u,v]=p.landing,span=Math.hypot(x-u,z-v)
  const y=land.floor(x,z),top=land.floor(u,v)
  assert.ok(span>=12&&span<=15&&top-y>=3&&top-y<=5)
  assert.ok(land.floor((x+u)/2,(z+v)/2)<y-2)
  for(let i=0;i<=64;i++){
    const t=i/64,a=mix(x,u,t),b=mix(z,v,t),h=mix(y,top,t)
    assert.ok(gap(a,b,h)>1.5&&land.ground(a,b)<=h+.001)
  }
  const course=[p.bean,p.run1,p.run2,p.run3]
  for(let j=1;j<course.length;j++){
    const [a,b]=course[j-1],[c,d]=course[j],length=Math.hypot(c-a,d-b)
    assert.ok(length>=9&&length<=14)
    let previous=land.floor(a,b)
    for(let i=1;i<=32;i++){
      const u=mix(a,c,i/32),v=mix(b,d,i/32),h=land.floor(u,v)
      assert.ok(previous>h&&previous-h<length*.23/32)
      assert.ok(gap(u,v)>2.3&&trail(land.roads,u,v)<-1.8,`race ${u},${v} gap ${gap(u,v)}`)
      previous=h
    }
  }
})

test('the sun wheel fits the initial view above the ruins within the mobile scenery budget',()=>{
  const camera=new T.PerspectiveCamera(51,16/9,.089,440)
  const {x,z}=land.spawn,y=land.floor(x,z)+1.99
  camera.position.set(x,y+7.36*Math.sin(.139),z+7.36*Math.cos(.139))
  camera.lookAt(x,y,z)
  camera.updateMatrixWorld()
  let triangles=0,draws=0
  for(const prop of props){
    prop.update?.(1.25)
    prop.root.updateMatrixWorld()
    prop.root.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      draws++
      triangles+=o.geometry.index.count/3
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    })
  }
  assert.ok(draws<=55&&triangles<=85000)
  const sun=props.find(p=>p.root.name==='日輪神殿')!.root
  for(const dy of [-5.3,0,5.3]){
    const target=sun.localToWorld(new T.Vector3(0,22+dy,0))
    const projected=target.clone().project(camera)
    assert.ok(Math.abs(projected.y)<1&&Math.abs(projected.x)<1)
    const ray=new T.Raycaster(camera.position,target.sub(camera.position).normalize())
    const blockers=props.filter(p=>p.root!==sun).map(p=>p.root)
    assert.equal(ray.intersectObjects(blockers).length,0)
  }
})

test('the sun stays visible inside the turning wheel from the scenic overlook',()=>{
  const camera=new T.PerspectiveCamera(42,844/390,.089,440)
  camera.position.set(-2,land.floor(-2,-7)+1.37,-7)
  const sun=props.find(p=>p.root.name==='日輪神殿')!
  const core=sun.root.localToWorld(new T.Vector3(0,22,0))
  camera.lookAt(core)
  camera.updateMatrixWorld()
  const solids:T.Mesh[]=[]
  for(const p of props){
    p.root.updateMatrixWorld()
    p.root.traverse(o=>{if(o instanceof T.Mesh&&o.material.depthWrite)solids.push(o)})
  }
  // Sample the centre and a circle just inside the projected 31px limb.
  const ray=new T.Raycaster()
  for(const t of [0,1.5]){
    sun.update?.(t)
    sun.root.updateMatrixWorld()
    for(let i=0;i<=8;i++){
      const a=i*TAU/8,r=i?28:0
      ray.setFromCamera(new T.Vector2(r*Math.cos(a)/422,r*Math.sin(a)/195),camera)
      const hit=ray.intersectObjects(solids)[0]
      assert.ok(hit?.object instanceof T.Mesh&&hit.object.material instanceof T.MeshBasicMaterial)
      assert.ok(hit.point.distanceTo(core)<2)
    }
  }
})
