import {strict as assert} from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import {enemyArt} from '../src/art/enemies.ts'
import {Hero} from '../src/art/hero.ts'
import {Chase} from '../src/engine/camera.ts'
import {Collision,Motor,initPhysics} from '../src/engine/physics.ts'
import {effect} from '../src/engine/sound/cues.ts'
import {blows,bossSpace} from '../src/game/attacks.ts'
import type {Enemy} from '../src/game/enemy.ts'
import {closeStep,drive,framing,meetStrike,opening,plant,strikePoint,windBack} from '../src/game/finisher.ts'
import {roles} from '../src/game/roster.ts'
import {createActor} from '../src/game/souls.ts'
import {lotWalls,village} from '../src/world/valley.ts'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {contact,duration}=blows.finish
const foe=(x:number,z:number,state='exposed',y=0)=>({state,position:V(x,y,z),yaw:0,top:4.84,radius:1.86,boss:true}) as Enemy

test('an exposed lock wins over a nearer guard, but never across an elevation or range limit',()=>{
  const near=foe(0,1.76),far=foe(0,-4.48),high=foe(0,1.17,'exposed',3.49)
  const guard=foe(.03,.24,'wind'),ahead=foe(.1,2)
  const group=[high,guard,far,ahead,near]
  assert.equal(opening(group,V(),0),near)
  assert.equal(opening(group,V(),0,far),far)
  assert.equal(opening(group,V(),0,high),near)
  far.position.z=-4.6
  assert.equal(opening(group,V(),0,far),near)
  assert.equal(opening([guard,far,high],V(),0),undefined)
  assert.ok(plant(V(),near)<0)
  assert.ok(plant(V(),far)<0)
})

test('an eligible lock has priority independently of spawn order or tied scores',()=>{
  const p=V(),a=foe(1,2),b=foe(-1,2),distant=foe(0,-4.48)
  for(const pack of [[a,b,distant],[b,distant,a],[distant,a,b],[distant,b,a]]){
    for(const target of pack)assert.equal(opening(pack,p,0,target),target)
  }
  const outside=foe(0,4.56),above=foe(1,1,'exposed',3.41)
  for(const invalid of [outside,above,foe(0,.4,'idle')]){
    assert.equal(opening([a,distant,invalid],p,0,invalid),a)
    assert.equal(opening([invalid,distant,a],p,0,invalid),a)
  }
})

test('the shoulder loads before the drive, holds through the hit, and the framing settles at both ends',()=>{
  for(const fn of [windBack,drive,framing]){
    assert.equal(fn(0),0)
    assert.equal(fn(duration),0)
    for(let i=0;i<=96;i++){
      const v=fn(duration*i/96)
      assert.ok(v>=0&&v<=1)
    }
  }
  assert.equal(windBack(.18),1)
  assert.equal(drive(.18),0)
  assert.equal(windBack(contact),0)
  assert.equal(drive(contact),1)
  assert.equal(framing(contact),1)
  assert.equal(drive(contact+1/60),1)
  assert.equal(framing(contact+1/60),1)
})

test('all ten moving enemy jewels line up with the two elastic fighters at both mesh detail levels',()=>{
  const actors=[new Hero(),new Hero(true)]
  for(let i=0;i<10;i++){
    const kind=i<7?'boss':i===7?'scout':i===8?'brute':'caster'
    const a=enemyArt(kind,i%7),core=a.root.getObjectByName('core')
    assert.ok(core)
    const p=V(3,.16,-8)
    const d=i<7?5:kind==='brute'?3.22:2.71
    const yaw=i*.67
    a.root.position.set(p.x-Math.sin(yaw)*d,.21,p.z-Math.cos(yaw)*d)
    a.root.rotation.y=yaw
    const f={...foe(0,0),core,yaw,position:a.root.position,radius:i<7?1.86:.73} as Enemy
    for(let j=0;j<41;j++)a.animate(1/60,{speed:0,attack:0,windup:0,hit:0,phase:1,stagger:true,death:0})
    const target=strikePoint(p,f,V())
    assert.ok(target.distanceTo(core.localToWorld(V(0,0,.97)))<.0001)
    for(const actor of actors)for(const compact of [false,true]){
      actor.detail(compact)
      actor.root.position.copy(p)
      actor.root.rotation.y=yaw+Math.PI
      for(let k=0;k<=26;k++){
        const t=k*contact/26
        actor.animate(1/60,{punch:drive(t),charge:windBack(t),contact:target})
      }
      const palm=actor.limbs.find(l=>l.side===1)!.hand.getWorldPosition(V())
      const gap=palm.distanceTo(target)
      assert.ok(gap<.34,`${a.root.name} gap ${gap}`)
      assert.ok(palm.distanceTo(p)<4.85)
    }
    a.root.rotation.y=f.yaw=yaw+Math.PI
    const shell=strikePoint(p,f,V())
    assert.ok(Math.abs(Math.hypot(shell.x-f.position.x,shell.z-f.position.z)-f.radius*1.04)<.001)
  }
})

// Measure the skin that actually gets drawn. A rear prop or a hidden
// full-detail vertex can't count as the tip of the paw.
function nearestSkin(root:T.Object3D,point:T.Vector3){
  let best=Infinity
  const v=V(),near=V()
  root.updateMatrixWorld(true)
  root.traverseVisible(mesh=>{
    if(!(mesh instanceof T.SkinnedMesh))return
    const {index,drawRange:{start,count},userData}:T.BufferGeometry=mesh.geometry
    const props:[number,number][]=userData.carry??[]
    for(const i of new Set(index!.array.subarray(start,start+count))){
      if(props.some(([lo,hi])=>lo<=i&&i<hi))continue
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
      const d=v.distanceToSquared(point)
      if(d<best){near.copy(v);best=d}
    }
  })
  return near
}

test('scaled leads reach the bell, high clock and low scout, then land on the motor',async()=>{
  await initPhysics()
  const world=new Collision({...village,floor:()=>0,water:-1},[])
  try{
    const motor=new Motor(world,()=>{})
    const exposed={speed:0,attack:0,windup:0,hit:0,phase:1,stagger:true,death:0}
    const targets=[0,6,7].map(i=>{
      const boss=i<7,kind=boss?'boss':'scout'
      const art=enemyArt(kind,i%7)
      for(let j=0;j<39;j++)art.animate(1/60,exposed)
      const yaw=i===6?-.35:0
      art.root.rotation.y=yaw
      const enemy={...foe(0,0),kind,boss,yaw,core:art.root.getObjectByName('core'),
        radius:boss?1.86:.66,top:boss?4.84:2.08} as Enemy
      return {art,enemy,region:i%7}
    })
    for(const role of roles){
      if(role==='frog'||role==='powder')continue // Elastic hands covered above.
      const a=createActor(role)
      for(const {art,enemy,region} of targets){
        motor.reset({x:0,z:4.55})
        const mark=V(),p=motor.position
        motor.push(Math.PI,plant(p,enemy))
        let t=0
        // Match the opening frame, player slow time and release in Combat.
        for(let frame=0;frame<=26;frame++){
          const dt=frame===0||frame===26?1/60:.76/60
          if(frame)t+=dt
          strikePoint(p,enemy,mark,role)
          closeStep(motor,enemy,role,region,Math.PI,t,dt)
          motor.update(dt,{x:0,z:0,jump:false,jumpHeld:false,dodge:false,speed:0,face:Math.PI,freeze:true})
          if(enemy.boss)assert.ok(p.z>=bossSpace-.001)
          const root=a.root.position.copy(p)
          root.y+=.012
          a.root.rotation.y=meetStrike(role,root,Math.PI,mark,drive(t))
          a.animate(1/60,{charge:windBack(t),punch:drive(t),contact:mark})
        }
        assert.equal(drive(t),1)
        assert.equal(motor.impulse.length(),0)
        art.animate(0,{...exposed,stagger:false,hit:1,contact:mark})
        for(const compact of [false,true]){
          a.detail?.(compact)
          const near=nearestSkin(a.root,mark)
          const gap=near.distanceTo(mark)
          assert.ok(gap<.16,role+' '+enemy.kind+' '+region+' compact='+compact+' gap '+gap)
          // The gem is roughly unit radius in its own coordinates. On
          // head-on hits the skin must also meet it after recoil.
          if(!enemy.yaw)assert.ok(enemy.core!.worldToLocal(near).length()<1.2,role+' recoil')
        }
        art.animate(0,exposed)
        const landing=p.clone().setY(.012)
        const last=a.root.position.clone()
        for(;t<=duration;t+=1/60){
          const root=a.root.position.copy(landing)
          meetStrike(role,root,Math.PI,mark,drive(t))
          assert.ok(root.distanceTo(last)<.22&&root.y<=last.y+.0001,role+' landing')
          last.copy(root)
        }
        assert.deepEqual(last,landing)
      }
    }
  }finally{world.dispose()}
})

test('wind-up and contact use two separate, bounded sounds',()=>{
  for(const cue of ['drawStar','starfall'] as const){
    let voices=0,peak=0,tail=0
    effect(cue,(_color,hz,length,gain,shape={})=>{
      assert.ok(hz>0&&gain>0&&gain<.4)
      peak+=gain
      tail=Math.max(tail,(shape.delay??0)+length)
      voices++
    })
    assert.ok(voices<=9&&voices>=3)
    assert.ok(peak<(cue==='drawStar'?.4:1.95))
    assert.ok(tail<(cue==='drawStar'?.4:1))
  }
})

test('finishing past the village roof keeps both sightlines open, then returns to the unmodified chase',async()=>{
  await initPhysics()
  const p=new Collision(village,village.lots.flatMap(lotWalls))
  try{
    const m=new Motor(p,()=>{})
    const enemy=V(-17,village.floor(-17,-29),-29)
    const compare=(hz:number,reduced:boolean)=>{
      m.reset({x:-17,z:-24.69})
      const c=new Chase(new T.PerspectiveCamera(51,844/390))
      const control=new Chase(new T.PerspectiveCamera(51,844/390))
      const dt=1/hz
      let turn=0,shift=0,delta=0
      const last=V()
      for(let i=-hz/2;i<hz*.87;i++){
        const t=i/hz
        const shot=t>=0&&t<duration?{actor:enemy,height:4.84,weight:framing(t)}:undefined
        const u=Math.max(0,Math.min(t/.27,1))
        m.reset({x:-17,z:-24.69+.74*(1-(1-u)**2)})
        c.follow(dt,m,p,enemy,reduced,true,shot)
        control.follow(dt,m,p,enemy,reduced,true)
        assert.equal(c.yaw,control.yaw)
        assert.equal(c.pitch,control.pitch)
        assert.equal(c.zoom,control.zoom)
        const eye=c.view.position
        if(i>=0)delta=Math.max(delta,eye.distanceTo(last)*hz)
        last.copy(eye)
        shift=eye.distanceTo(control.view.position)
        turn=Math.max(turn,shift)
        if(reduced||!shot)assert.equal(shift,0)
        if(shot&&shift>.2){
          for(const start of [m.position.clone().add(V(0,1.14)),enemy.clone().add(V(0,4.84*.393))]){
            const d=eye.distanceTo(start)
            const ray=eye.clone().sub(start).normalize()
            assert.ok(p.clearLength(start,ray,d)>=d-.014,'clipped roof')
          }
        }
      }
      assert.equal(shift,0)
      if(!reduced)assert.ok(turn>4.2&&turn<8.1,`range ${turn}`)
      assert.ok(delta<56,`camera spike ${delta}`)
    }
    for(const hz of [30,60,120]){compare(hz,false);compare(hz,true)}
  }finally{p.dispose()}
})

test('a blocked angle falls back to the other shoulder, and an orbit returns authority to the player',()=>{
  const m={position:V(0,0,4.42),grounded:true,speed:0,roll:0} as Motor
  const lock=V()
  const check=(wall:'left'|'both'|'none',aspect=2.1)=>{
    const c=new Chase(new T.PerspectiveCamera(51,aspect))
    const physics={land:{floor:()=>0},clearLength(from:T.Vector3,ray:T.Vector3,length:number){
      const x=from.x+ray.x*length
      if((x<-.7&&wall!=='none')||(x>.7&&wall==='both'))return 1
      return length
    }} as unknown as Collision
    const step=()=>c.follow(1/60,m,physics,undefined,false,false,{actor:lock,weight:1,height:4.84})
    step()
    return {c,step}
  }
  const {c,step}=check('none')
  assert.ok(c.view.position.x< -5)
  assert.ok(check('left').c.view.position.x>5)
  assert.equal(check('both').c.view.position.x,0)
  assert.equal(check('none',.79).c.view.position.x,0)
  c.orbit(-.2,.07)
  const pitch=c.pitch
  for(let i=0;i<14;i++)step()
  assert.equal(c.yaw,.2)
  assert.equal(c.pitch,pitch)
  assert.equal(c.companionYaw,.2)
  assert.equal(c.companionStep,0)
  assert.ok(Math.abs(c.view.position.x-Math.cos(pitch)*Math.sin(.2)*c.zoom)<.0001)
  // A new attack is allowed to frame normally again.
  c.follow(1/60,m,{land:{floor:()=>0},clearLength:(_o:T.Vector3,_r:T.Vector3,d:number)=>d} as unknown as Collision)
  step()
  assert.equal(c.companionStep,1)
})
