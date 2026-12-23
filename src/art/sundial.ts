import * as T from 'three'
import { MeshBuilder, type Point } from './mesh.ts'
import { glow } from '../game/dew.ts'
import { dial } from './ritual.ts'
import { TAU } from '../engine/math.ts'

const matte=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.61})
const lit=()=>new T.MeshBasicMaterial({vertexColors:true})
const ring=(b:MeshBuilder,r:number,w:number,c:number,pos:Point)=>{
  const circle=new T.TorusGeometry(r,w,6,36)
  b.append(circle,pos,[1,1,1],c)
  circle.dispose()
}
const brass=0xe99a36,ivory=0xffdf8a,cobalt=0x214852,sea=0x24978a

/** Obsidian on one face, fluted brass on the other. The white bead
 * always runs on the outside rim, so either side can time the catch. */
export function mirror(id:number){
  const root=new T.Group(),b=new MeshBuilder(),e=new MeshBuilder(),needle=new MeshBuilder()
  b.lathe([[-.17,.73],[.16,.82],[.21,.66],[.37,.64],[.43,.4],[.51,.28],[.86,.22],[.91,.19]],
    (_,y)=>y<.21?0xaa5b38:y<.4?0xedd699:y<.46?brass:cobalt,12,1)
  const y=1.68
  ring(b,.891,.053,brass,[0,y,0])
  ring(b,.793,.119,cobalt,[0,y,0])
  for(let i=0;i<28;i++){
    const a=i*TAU/28
    b.rock([.798*Math.sin(a),y+.798*Math.cos(a),.09],[.038,.085,.03],i%2?ivory:sea,[0,0,-a])
    if(i%2===0)b.rock([.921*Math.sin(a),y+.921*Math.cos(a),0],[.064,.15,.041],brass,[0,0,-a])
  }
  b.oval([0,y,0],[.699,.699,.082],(_,h)=>h<y-.04?sea:0x8fe7de,undefined,28)
  for(const sign of [-1,1]){
    ring(e,.492,.017,ivory,[0,y,.092*sign])
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      e.rock([.298*Math.sin(a),y+.298*Math.cos(a),.11*sign],[.069,.166,.021],ivory,[0,0,-a])
    }
    e.oval([0,y,.109*sign],[.15,.15,.036],0xfff2b2)
  }
  for(const d of [-1,1])e.rock([d*.394,y+1.042,0],[.087,.206,.085],0xffe597,[0,0,d*-.35])
  const arc=new T.TorusGeometry(1.096,.047,5,18,.81)
  e.append(arc,[0,y,0],[1,1,1],0xffffd1,[0,0,Math.PI/2-.405])
  arc.dispose()
  needle.oval([0,1.09,0],[.116,.116,.116],0xfff7ea)
  const hand=needle.mesh(lit(),false),light=glow(0xfff9c1,1.55)
  hand.position.y=y;light.position.y=1.09;hand.add(light)
  const sun=glow(0xffef86,3.7);sun.position.y=y
  root.add(b.mesh(matte()),e.mesh(lit(),false),hand,sun)
  root.rotation.y=id===0?.51:-.51
  const beam=new T.Mesh(new T.CylinderGeometry(.039,.021,1,6),
    new T.MeshBasicMaterial({color:0xfff09d,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.77}))
  const direction=new T.Vector3(),up=new T.Vector3(0,1,0)
  root.add(beam)
  return {root,display(angle:number,locked:boolean,target:T.Vector3,finished:boolean){
    hand.rotation.z=locked?0:angle
    sun.visible=locked||Math.cos(angle)>.917
    hand.visible=!locked
    beam.visible=locked&&!finished
    if(!beam.visible)return
    direction.subVectors(target,root.position)
    direction.y+=2.42-y
    direction.applyAxisAngle(up,-root.rotation.y)
    beam.position.copy(direction).multiplyScalar(.5);beam.position.y+=y
    beam.scale.y=direction.length()
    beam.quaternion.setFromUnitVectors(up,direction.normalize())
  }}
}

export function grappleRing(){
  const root=new T.Group(),b=new MeshBuilder(),e=new MeshBuilder()
  for(let i=0;i<9;i++){
    const a=i*TAU/9
    e.rock([.72*Math.sin(a),.72*Math.cos(a),0],[.078,.226,.064],i%3?ivory:0xffac57,[0,0,-a])
  }
  ring(b,.544,.107,brass,[0,0,0])
  ring(e,.47,.021,0xfff3b1,[0,0,.081])
  for(const d of [-1,1]){
    b.beam([d*.534,0,0],[d*1.12,-.54,0],.067,cobalt,.081)
    b.rock([d*1.12,-.54,0],[.131,.205,.131],sea)
    for(let j=0;j<8;j++)b.oval([d*(1.12-j*.012),-.586-j*.21,0],[.039,.11,.039],j%2?ivory:brass)
  }
  const orb=new T.Group()
  orb.add(b.mesh(matte()),e.mesh(lit(),false),glow(0xffde74,3))
  root.add(orb)
  const landing=dial(1.61,ivory)
  root.add(landing.root);landing.set(.83)
  return {root,update(t:number){
    orb.position.y=2.86+.09*Math.sin(t*2)
    orb.rotation.y=.24*Math.cos(t*.54);landing.update(t)
  }}
}

export function pennants(n:number,yaw:number){
  const root=new T.Group(),b=new MeshBuilder(),e=new MeshBuilder()
  for(const d of [-1,1]){
    const x=d*2.38
    b.beam([x,-.5,0],[x,3.16,0],.063,cobalt,.047)
    b.oval([x,3.1,0],[.12,.23,.12],brass)
    for(let i=0;i<=n;i++){
      b.beam([x,2.81-i*.6,0],[x-d*.83,2.72-i*.6,0],.169,i%2?ivory:0xf8643d,.006,4)
    }
    e.rock([x,3.49,0],[.11,.24,.11],ivory)
  }
  const flag=b.mesh(matte())
  root.rotation.y=yaw
  root.add(flag,e.mesh(lit(),false))
  return {root,update(t:number){flag.rotation.x=.048*Math.sin(t*3+n)}}
}
