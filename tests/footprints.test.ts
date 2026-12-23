import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { Footprints } from '../src/world/footprints.ts'
import { region as forest } from '../src/world/regions/region-1.ts'
import { region as desert } from '../src/world/regions/region-2.ts'
import { region as mountain } from '../src/world/regions/region-4.ts'
import { village, type Land } from '../src/world/valley.ts'

function at(land:Land,x:number,z:number){
  return new T.Vector3(x,land.floor(x,z),z)
}

// Construct the two triangles in earth.ts independently of the stamp sampler.
function meshHeight(land:Land,x:number,z:number){
  const step=124/172
  const i=Math.floor((x+62)/step),j=Math.floor((62-z)/step)
  function point(u:number,v:number){
    const a=-62+step*u,b=62-step*v
    return new T.Vector3(a,land.ground(a,b),b)
  }
  const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1)
  const ray=new T.Ray(new T.Vector3(x,100,z),new T.Vector3(0,-1,0)),hit=new T.Vector3()
  return (ray.intersectTriangle(a,b,d,true,hit)??ray.intersectTriangle(b,c,d,true,hit))!.y
}

test('the limbless egg leaves one round depression centred on the shell',()=>{
  const trail=new Footprints(),geo=trail.root.geometry
  const p=at(mountain.land,-21,17),a=geo.attributes.position
  for(const side of [-1,0,1]){
    trail.clear()
    trail.step(mountain.land,p,1.36,side,'snow','egg',side===0)
    assert.equal(geo.drawRange.count,150)
    assert.ok(Math.hypot(a.getX(0)-p.x,a.getZ(0)-p.z)<1e-5)
    for(let j=1;j<=10;j++){
      const r=Math.hypot(a.getX(j)-p.x,a.getZ(j)-p.z)
      assert.ok(Math.abs(r-.289*.74*(side?1:1.09))<1e-5)
    }
  }
  trail.dispose()
})

test('heel, toes and feathered bank hug the rendered slopes across grid seams',()=>{
  for(const [land,x,z,surface] of [
    [mountain.land,-21,17,'snow'],[desert.land,4,22,'sand'],
  ] as const){
    const trail=new Footprints(),geo=trail.root.geometry
    const {position:p,color}=geo.attributes
    let error=0,rise=0,min=Infinity,max=-Infinity
    for(let k=0;k<6;k++){
      trail.clear()
      trail.step(land,at(land,x+k*.3,z-k*.21),k*.76,1,surface,'frog',false)
      assert.ok(trail.root.visible)
      const used=new Set(geo.index!.array.slice(0,geo.drawRange.count))
      let outer=0,centres=0
      for(const i of used){
        const a=p.getX(i),b=p.getZ(i),ground=meshHeight(land,a,b),gap=p.getY(i)-ground
        assert.ok(gap>0&&gap<.026,`${surface} gap ${gap}`)
        error=Math.max(error,Math.abs(ground-land.floor(a,b)))
        rise=Math.max(rise,gap)
        min=Math.min(min,ground);max=Math.max(max,ground)
        if(color.getW(i)===0)outer++
        if(color.getW(i)===color.getW(0))centres++
      }
      assert.ok(outer>=20)
      assert.equal(centres,4)
    }
    assert.ok(error>.005&&rise>.016&&max-min>.1,`${surface} ${error} ${rise} ${max-min}`)
    trail.dispose()
  }
})


test('wide steps and landings crossing half-cell seams have finite positions and correct interpolated heights',()=>{
  const land=mountain.land,s=124/172
  const marks=new Footprints(),geo=marks.root.geometry,p=geo.attributes.position
  // Centre the heel close to a midpoint. The leading toes can reach over
  // the next full grid line, especially on the largest rig.
  const base=at(land,0,54.49*s)
  for(const role of ['frog','sigma','dog','rooster','fish'] as const){
    for(let j=0;j<12;j++){
      marks.clear()
      const yaw=(j-6)*Math.PI/12
      marks.step(land,base,yaw,1,'snow',role,true)
      assert.ok(geo.drawRange.count>0)
      const used=new Set(geo.index!.array.slice(0,geo.drawRange.count))
      for(const i of used){
        const y=p.getY(i)
        assert.ok(Number.isFinite(y),role+' '+yaw+' vertex '+i)
        const gap=y-meshHeight(land,p.getX(i),p.getZ(i))
        assert.ok(gap>0&&gap<.029,role+' '+yaw+' gap '+gap)
      }
    }
  }
  marks.dispose()
})

test('river leaves a diminishing wet trail on dirt, arched planks and ford stones',()=>{
  const trail=new Footprints(),geo=trail.root.geometry
  const bank=at(village,0,12),deck=at(village,0,6),rock=at(forest.land,-5.79,2.63)
  const wade=()=>trail.step(village,at(village,6,6),0,-1,'water','frog',false)
  trail.step(forest.land,rock,0,1,'stone','frog',false)
  trail.step(village,deck,0,1,'wood','frog',false)
  assert.equal(geo.drawRange.count,0)
  wade()
  assert.equal(trail.root.visible,false)
  let alpha=1
  for(const [land,where,surface] of [[village,bank,'earth'],[village,deck,'wood'],[forest.land,rock,'stone']] as const){
    const before=geo.drawRange.count
    trail.step(land,where,0,1,surface,'frog',false)
    assert.ok(geo.drawRange.count>before)
    const {position:p,color}=geo.attributes
    const strength=color.getW(geo.index!.getX(before))
    assert.ok(strength>0&&strength<alpha)
    alpha=strength
    if(surface!=='earth'){
      for(const i of geo.index!.array.slice(before,geo.drawRange.count)){
        const gap=p.getY(i)-land.floor(p.getX(i),p.getZ(i))
        assert.ok(gap>0&&gap<.008)
      }
    }
    trail.update(.24)
  }
  trail.update(7)
  trail.step(forest.land,rock,0,1,'stone','frog',false)
  assert.equal(trail.root.visible,false)
  wade()
  for(let i=0;i<7;i++)trail.step(forest.land,rock,0,1,'stone','frog',false)
  const dry=geo.drawRange.count
  assert.ok(dry>0)
  trail.step(forest.land,rock,0,1,'stone','frog',false)
  assert.equal(geo.drawRange.count,dry)
  wade()
  trail.clear()
  trail.step(forest.land,rock,0,1,'stone','frog',false)
  assert.equal(geo.drawRange.count,0)
  trail.dispose()
})

test('orientation, toe spread and pressure depend on the lead and planted foot',()=>{
  const trail=new Footprints(),{land}=mountain,p=at(land,0,40)
  const {position:v,color}=trail.root.geometry.attributes
  trail.step(land,p,Math.PI/2,-1,'snow','frog',false)
  assert.ok(v.getZ(0)>p.z+.2)
  const opacity=color.getW(0),toe=v.getX(1)
  trail.clear()
  trail.step(land,p,Math.PI/2,1,'snow','frog',true)
  assert.ok(v.getZ(0)<p.z-.2&&color.getW(0)>opacity)
  trail.clear()
  trail.step(land,p,Math.PI/2,-1,'snow','cat',false)
  assert.ok(v.getX(1)<toe-.03)
  trail.dispose()
})

test('a single bounded batch fades by elapsed time without rewriting geometry',()=>{
  const trail=new Footprints(),mesh=trail.root,geo=mesh.geometry
  const p=at(mountain.land,0,40),v=geo.attributes.position as T.InterleavedBufferAttribute
  const scene=new T.Scene()
  scene.add(mesh)
  const positions=v.array
  for(let k=0;k<100;k++){
    trail.step(mountain.land,p,k,k%2?1:-1,'snow','frog',false)
    assert.ok(geo.drawRange.count<=geo.index!.count)
  }
  assert.equal(geo.drawRange.count,geo.index!.count)
  assert.equal(positions,v.array)
  assert.equal(mesh.children.length,0)
  assert.equal(mesh.material.depthWrite,false)
  const version=v.data.version
  for(let i=0;i<360;i++)trail.update(1/60)
  assert.equal(v.data.version,version)
  assert.equal(mesh.visible,false)
  assert.equal(geo.drawRange.count,0)
  trail.step(mountain.land,p,0,1,'snow','frog',false)
  trail.update(6)
  assert.equal(mesh.visible,false)
  let released=0
  geo.addEventListener('dispose',()=>released++)
  mesh.material.addEventListener('dispose',()=>released++)
  trail.dispose()
  assert.equal(released,2)
  assert.equal(scene.children.length,0)
})
