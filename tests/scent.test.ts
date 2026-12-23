import {strict as assert} from 'node:assert'
import test from 'node:test'
import { ScentRoute } from '../src/game/scent.ts'
import { lotWalls, village, type Wall } from '../src/world/valley.ts'
import { distance, type XZ } from '../src/engine/math.ts'

function check(points:XZ[],walls:Wall[],target:XZ){
  const end=points.at(-1)!
  assert.ok(distance(end,target)<1.13,'scent stopped short of '+JSON.stringify(target))
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    const n=Math.ceil(distance(a,b)*16)
    for(let j=0;j<=n;j++){
      const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n
      for(const w of walls){
        if(w.y-w.height*.5>village.floor(w.x,w.z)+1.95)continue
        const c=Math.cos(w.yaw||0),s=Math.sin(w.yaw||0)
        const dx=x-w.x,dz=z-w.z
        const clear=w.round?Math.hypot(dx,dz)-w.width*.5:
          Math.max(Math.abs(dx*c-dz*s)-w.width*.5,Math.abs(dx*s+dz*c)-w.depth*.5)
        assert.ok(clear>.023,JSON.stringify({x,z,w}))
      }
    }
  }
}

test('the post route turns at cottage walls and can be followed in any order',()=>{
  const walls=village.lots.flatMap(lotWalls)
  const route=new ScentRoute(village,walls)
  const letters=[{x:-6.6,z:12.05},{x:9.78,z:-20.52},{x:-25.96,z:-17.85}]
  for(const target of letters){
    for(const start of [village.spawn,{x:15.1,z:20},{x:-17,z:-29},...letters]){
      if(start!==target)check(route.path(start,target,120),walls,target)
    }
  }
})

test('the trail fits under the mountain gate and ends outside a covered target',()=>{
  const walls=village.lots.flatMap(lotWalls)
  const route=new ScentRoute(village,walls)
  const from={x:11,z:-31},to={x:11,z:-39}
  const path=route.path(from,to)
  assert.equal(path.length,2)
  check(path,walls,to)
  const direction=route.path({x:0,z:-11},{x:-4.3,z:-10.2})
  assert.ok(distance(direction.at(-1)!,{x:-4.3,z:-10.2})>1.4)
})
