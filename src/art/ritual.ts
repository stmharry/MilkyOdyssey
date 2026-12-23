import * as T from 'three'
import { MeshBuilder } from './mesh.ts'
import { TAU, clamp } from '../engine/math.ts'
import { glow } from '../game/dew.ts'

/** A split brass dial. Its illuminated inlay measures a real action in
 * the world (time, force or a sequence), so there is no separate HUD bar. */
export function dial(radius:number,color:number,steps=12){
  const root=new T.Group(),m=new MeshBuilder()
  const n=steps*6
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+.93)*TAU/n
    const x=Math.sin(a),z=Math.cos(a)
    m.beam([x,.01,z],[Math.sin(b),.01,Math.cos(b)],.009,0xe9a667,.009,4)
    if(!(i%6)){
      m.rock([x,0,z],[.024,.025,.068],0xffefb4,[0,a,0])
      m.rock([x*.871,0,z*.871],[.014,.014,.036],color,[0,a,0])
    }
  }
  const base=m.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.82,depthWrite:false}),false)
  const wedge=new T.RingGeometry(.904,.953,n,1,Math.PI/2)
  const light=new T.Mesh(wedge,new T.MeshBasicMaterial({color,side:T.DoubleSide,depthWrite:false,transparent:true,opacity:.92}))
  light.rotation.x=-Math.PI/2
  root.add(base,light)
  root.position.y=.119
  root.scale.setScalar(radius)
  const set=(part:number)=>{
    wedge.setDrawRange(0,Math.round(n*clamp(part))*6)
    light.visible=part>0
  }
  set(0)
  return {root,set,update(t:number){base.rotation.y=t*.267}}
}
export function knot(){
  const ring=dial(2.16,0xbdff83,9),root=new T.Group()
  const m=new MeshBuilder()
  m.lathe([[0,.14],[.05,.32],[.18,.3],[.22,.19],[.27,.22],[.37,.16],[.43,.07],[.5,.01,.02,0,.087]],
    (_,y)=>y>.4?0xc9ee76:y>.26?0xbd742c:0x914521,12)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    m.oval([.21*Math.sin(a),.28,.21*Math.cos(a)],[.063,.042,.206],0xbbd24a,[.33,a,.2])
  }
  const glint=glow(0xc2ff6e,1.65)
  glint.position.y=.54
  root.add(m.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.72})),ring.root,glint)
  return {root,ring,update(t:number){
    ring.update(t)
    glint.position.y=.48+Math.sin(t*5)*.075
  }}
}
