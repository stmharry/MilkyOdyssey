import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { Warning } from '../src/art/battle.ts'
import type { EnemyKind, EnemyPose } from '../src/art/contracts.ts'
import { enemyArt } from '../src/art/enemies.ts'
import { Rig } from '../src/art/enemies/rig.ts'
import { attacks } from '../src/game/attacks.ts'
import { village } from '../src/world/valley.ts'

const rest:EnemyPose={speed:0,windup:0,attack:0,hit:0,stagger:false,death:0,phase:1}

test('the cocked pose bridges strike entry, lands at contact and settles through recovery',()=>{
  const rig=new Rig(true)
  let gather=0,charge=0,strike=0,follow=0
  rig.moves.push(m=>{gather=m.gather;charge=m.charge;strike=m.strike;follow=m.follow})
  rig.animate(.1,{...rest,windup:.21})
  assert.ok(gather>.95&&charge<.2)
  rig.animate(.5,{...rest,windup:.96})
  assert.ok(charge>.99&&gather===0)
  rig.animate(1/30,rest) // Enemy.release enters strike with attack=0
  assert.ok(charge>.99&&strike===0)
  rig.animate(.03,{...rest,attack:.093})
  assert.ok(strike>.7&&charge<.3&&follow===0)
  rig.animate(.26,{...rest,attack:.95})
  assert.ok(strike>.5&&follow>.95)
  rig.animate(.08,rest)
  assert.ok(strike>.1&&strike<.4&&follow>.5)
  rig.animate(.8,rest)
  assert.ok(strike<.01&&follow<.01)
})

test('the phase change keeps its own cue through hit stop and the rage windup',()=>{
  const rig=new Rig(true),signal=rig.signal.emissive
  const second={...rest,phase:2}
  rig.animate(0,second)
  rig.animate(.6,{...second,windup:.99})
  assert.ok(signal.b>signal.r)
  rig.animate(.6,{...second,windup:.09})
  rig.animate(.03,second)
  rig.animate(.8,{...second,windup:.99})
  assert.ok(signal.r>signal.b)
})

test('windup and exposure keep the core visible within the original rig budgets',()=>{
  // v0.6.5 caps by region, then the three shared monster rigs.
  const budgets=[
    [13,25360],[9,16016],[16,10020],[13,14168],[12,16344],[17,12724],[15,13400],
    [8,5136],[9,6548],[9,6472],
  ]
  const monsters:EnemyKind[]=['scout','brute','caster']
  const eye=new T.Vector3(0,2.5,8)
  for(const [i,[meshes,triangles]] of budgets.entries()){
    const kind=monsters[i-7]??'boss',region=i%7
    const art=enemyArt(kind,region),root=art.root
    const core=root.getObjectByName('core') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    const signal=core.material.emissive
    const idleSize=core.getWorldScale(new T.Vector3()).x
    let draws=0,tris=0
    root.traverse(o=>{
      if(o instanceof T.Mesh){
        draws++
        tris+=(o.geometry.index??o.geometry.attributes.position).count/3
      }
    })
    assert.ok(draws<=meshes&&tris<=triangles,root.name)
    const phase=kind==='boss'?2:1
    art.animate(1.2,{...rest,phase})
    if(kind==='boss'){
      const first=enemyArt(kind,region)
      first.animate(1.2,rest)
      const width=(o:T.Group)=>new T.Box3().setFromObject(o,true).getSize(new T.Vector3()).x
      assert.ok(width(root)>width(first.root)+.15,root.name)
    }
    const checkCore=()=>{
      root.updateMatrixWorld()
      const ray=new T.Raycaster(eye,core.getWorldPosition(new T.Vector3()).sub(eye).normalize())
      assert.equal(ray.intersectObject(root)[0]?.object.id,core.id,root.name)
      assert.ok(core.getWorldScale(new T.Vector3()).x>1.25*idleSize,root.name)
      assert.ok(new T.Box3().setFromObject(root,true).min.y>-.15,root.name)
    }
    art.animate(.8,{...rest,phase,windup:.93})
    assert.ok(signal.r>signal.g*3,root.name)
    checkCore()
    art.animate(0,{...rest,phase,hit:1,stagger:true}) // hit stop
    assert.ok(signal.g>signal.r*3&&signal.g>1,root.name)
    art.animate(.42,{...rest,phase,stagger:true})
    checkCore()
    art.animate(.01,{...rest,phase})
    assert.ok(signal.g<.4,root.name)
  }
})

test('one warning mesh keeps every rotated footprint fixed as its sweep advances',()=>{
  const warning=new Warning(),{mesh}=warning
  const land={...village,water:.5,floor:(x:number,z:number)=>.3*x+.5*z}
  const origin={x:2,z:-1},yaw=.73,c=Math.cos(yaw),s=Math.sin(yaw)
  const {position,uv}=mesh.geometry.attributes
  const {warn,borders}=mesh.material.uniforms
  assert.equal(mesh.material.forceSinglePass,true)
  assert.equal(mesh.geometry.index!.count,48*9*6)
  for(const strike of Object.values(attacks)){
    warning.draw({origin,yaw,strike},land)
    assert.equal(warn.value,0)
    const lane=strike.shape==='lane',cone=strike.shape==='cone'
    assert.equal(borders.value,lane?2:cone?1:0)
    for(let i=0;i<position.count;i++){
      const wx=position.getX(i),wz=position.getZ(i)
      const x=(wx-origin.x)*c-(wz-origin.z)*s,z=(wx-origin.x)*s+(wz-origin.z)*c
      const u=uv.getX(i),v=uv.getY(i)
      assert.ok(Math.abs(position.getY(i)-Math.max(land.water,land.floor(wx,wz))-.113)<1e-5)
      if(lane){
        assert.ok(Math.abs(x-(2*u-1)*strike.radius)<1e-5)
        assert.ok(Math.abs(z-v*strike.depth)<1e-5)
      }else{
        const inner=strike.shape==='ring'?strike.depth:.016
        assert.ok(Math.abs(Math.hypot(x,z)-inner-v*(strike.radius-inner))<1e-5)
        if(cone)assert.ok(Math.abs(Math.atan2(x,z)-(2*u-1)*strike.depth)<2e-5)
      }
    }
    const before=position.array.slice()
    warning.update(.92)
    assert.equal(warn.value,.92)
    assert.deepEqual(position.array,before)
  }
})
