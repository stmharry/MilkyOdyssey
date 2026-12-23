import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { Warning } from '../src/art/battle.ts'
import { attacks, inside, type Zone } from '../src/game/attacks.ts'
import { response } from '../src/game/refrain.ts'
import { village } from '../src/world/valley.ts'

const land={...village,water:.5,floor:(x:number,z:number)=>.5+.28*(x-3)-.17*(z+2)}
const origin={x:3,z:-2},target={x:1,z:4}

function checkFootprint(warning:Warning,zone:Zone,echo:boolean){
  const {strike:s,yaw,origin:o}=zone
  const {mesh}=warning
  warning.draw(zone,land)
  const {answer,crests,innerEdge}=mesh.material.uniforms
  assert.equal(answer.value,echo)
  assert.equal(crests.value>0,s.air)
  assert.equal(innerEdge.value,s.shape==='ring'||s.shape==='lane')

  // Probe the rendered triangles independently of the UV layout and
  // shared hit helpers. Three's positive Y rotation faces +Z towards +X.
  const ray=new T.Raycaster(),up=new T.Vector3(0,1,0)
  ray.ray.direction.set(0,-1,0)
  function probe(x:number,z:number,hit:boolean){
    const p=new T.Vector3(x,20,z).applyAxisAngle(up,yaw)
    p.x+=o.x;p.z+=o.z
    const label=`${s.name} at (${x}, ${z}), yaw ${yaw}`
    assert.equal(inside(zone,p,.78),hit,label)
    assert.equal(inside(zone,p,.781),hit&&!s.air,label)
    ray.ray.origin.copy(p)
    assert.equal(ray.intersectObject(mesh).length>0,hit,label)
  }
  if(s.shape==='lane'){
    const width=s.radius+.09
    for(const side of [-1,1]){
      probe(side*(width-.001),s.depth*.6,true)
      probe(side*(width+.001),s.depth*.6,false)
      // Both square corners extend beyond the nominal attack.
      const x=side*(width-.001)
      probe(x,-.219,true)
      probe(x,-.221,false)
      probe(x,s.depth+.219,true)
      probe(x,s.depth+.221,false)
    }
    return
  }
  // Along a vertex ray there is no polygon chord error.
  probe(0,s.radius+.189,true)
  probe(0,s.radius+.191,false)
  if(s.shape==='ring'){
    probe(0,s.depth-.121,false)
    probe(0,s.depth-.119,true)
    probe(.01,0,false)
  }else{
    probe(.003,.004,true)
  }
  if(s.shape==='cone'){
    probe(0,-.319,true)
    probe(0,-.321,false)
    for(const side of [-1,1])for(const delta of [-.001,.001]){
      const a=side*(s.depth+delta)
      probe(2*Math.sin(a),2*Math.cos(a),delta<0)
    }
  }else{
    // Between vertices the largest 48-sided arc misses by < .02 units.
    const a=Math.PI/48
    const radial=(r:number,hit:boolean)=>probe(r*Math.sin(a),r*Math.cos(a),hit)
    radial(s.radius+.169,true)
    radial(s.radius+.211,false)
    if(s.shape==='ring'){
      radial(s.depth-.141,false)
      radial(s.depth-.099,true)
    }
  }
}

test('rotated ordinary and echo contours agree with ground hits and jump clearance',()=>{
  const ordinary=new Warning(),echo=new Warning(true)
  for(const yaw of [-1.27,.83]){
    for(const strike of Object.values(attacks))checkFootprint(ordinary,{origin,yaw,strike},false)
    const first={origin,yaw,strike:attacks.charge}
    for(let i=1;i<=6;i++)checkFootprint(echo,response(i,origin,target,yaw,first),true)
  }
})

test('a reused warning follows the shoreline and changes only sweep progress during windup',()=>{
  const warning=new Warning(true),{mesh}=warning
  const {position,uv}=mesh.geometry.attributes
  const {warn,crests,extent}=mesh.material.uniforms
  assert.equal(mesh.material.forceSinglePass,true)
  assert.equal(mesh.geometry.groups.length,0)
  assert.equal(mesh.geometry.index!.count,48*9*6)
  for(const strike of [attacks.nova,attacks.bolt,attacks.quake,attacks.circle]){
    warning.draw({origin,yaw:.63,strike},land)
    assert.equal(warn.value,0)
    assert.equal(crests.value>0,strike.air)
    let water=0,min=Infinity,max=-Infinity
    for(let i=0;i<position.count;i++){
      const ground=land.floor(position.getX(i),position.getZ(i))
      if(ground<land.water)water++
      assert.ok(Math.abs(position.getY(i)-Math.max(ground,land.water)-.113)<1e-5)
      const v=(uv.getY(i)-extent.value.y)/extent.value.z
      min=Math.min(min,v);max=Math.max(max,v)
    }
    assert.ok(water>0&&water<position.count)
    assert.ok(Math.abs(min)<1e-6&&Math.abs(max-1)<1e-6)
    const vertices=position.array.slice(),coords=uv.array.slice()
    for(const t of [.3,.78,.94,1]){
      warning.update(t)
      assert.equal(warn.value,t)
      assert.deepEqual(position.array,vertices)
      assert.deepEqual(uv.array,coords)
    }
  }
})
