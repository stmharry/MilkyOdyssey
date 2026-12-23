import * as T from 'three'
import { mix,clamp } from '../engine/math.ts'
import { glow } from '../game/dew.ts'
import { dial } from './ritual.ts'
import { Craft, finish, sin, cos, TAU, around } from './landmarks/craft.ts'

const ink=0x1c2041,indigo=0x503f82,cream=0xf4d9b9,gold=0xffb44b,light=0xffe69e,sea=0x56edea,maroon=0xb74225

export function hours(i:number){
  const b=new Craft(),l=new Craft(),hand=new Craft()
  const hue=[0xffb984,0x72eaff,0xf3f392][i]
  b.stack(0,0,[[-.34,1.06,indigo],[.14,1.15,ink],[.23,1.18,gold],[.3,.82,indigo],
    [.39,.76,cream],[.41,.64,ink],[.48,.58,gold],[.47,.002,ink]],20)
  for(const s of [-1,1]){
    b.beam([.59*s,.24,.029],[.91*s,1.49,.05],.148,indigo,.072)
    l.jewel([s*.927,1.57,.061],.116,.45,hue)
    b.beam([s*.46,.34,.47],[s*.29,.73,.374],.089,maroon,.056)
  }
  b.hoop([0,1.562,0],.971,.153,indigo)
  b.hoop([0,1.562,.063],.884,.061,gold)
  for(let j=0;j<12;j++){
    const a=TAU*j/12,n=(j+i*2)%3===0
    b.beam([sin(a)*.782,1.562+cos(a)*.782,.078],[.918*sin(a),1.562+.918*cos(a),.078],n?.036:.018,n?gold:cream)
    if(n)l.jewel([sin(a)*.779,1.562+cos(a)*.779,.127],.054,.157,hue,4)
  }
  l.jewel([0,2.671,0],.107,.33,hue,4)
  b.pillar([0,1.566,.02],.274,.286,.1,ink,14,[Math.PI/2,0,0])
  b.pillar([0,1.566,.084],.218,.218,.09,gold,14,[Math.PI/2,0,0])
  for(let j=0;j<=i;j++)l.beam([.076*(j-i/2),1.482,.162],[.076*(j-i/2),1.654,.162],.015,hue)
  hand.beam([0,-.67,0],[0,.67,0],.025,gold,.038)
  hand.jewel([0,.64,0],.081,.269,hue,4)
  const needle=hand.mesh(new T.MeshBasicMaterial({vertexColors:true}))
  const prop=finish(b,l),flare=glow(hue,1.64)
  prop.root.add(needle,flare)
  needle.position.set(0,1.561,.043)
  flare.position.set(0,1.566,.075)
  let found=false
  return {root:prop.root,set(on:boolean){found=on;flare.visible=on},update(t:number){
    needle.rotation.z=found?0:-i*TAU/3-.024*sin(2.35*t)
    flare.material.uniforms.scale.value=1.78+.39*cos(3.16*t)
  }}
}

export function plate(first:boolean){
  const root=new T.Group(),b=new Craft(),l=new Craft(),tone=first?sea:light
  b.stack(0,0,[[-.32,1.99,ink],[.04,2.36,gold],[.061,2.32,ink],[.078,1.89,indigo],[.083,1.74,ink],[.09,.004,ink]],36)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    b.box(around(a,1.655,.097),[.093,.021,i%3===0?.39:.2],gold,[0,a,0])
    const k=i%3===0?.33:.19
    l.rock(around(a,1.322,.12),[k*.37,.022,k],tone,[0,a,0])
    l.beam(around(a,.36,.12),around(a+TAU/12,.36,.12),.023,tone)
    if(!first)l.beam(around(a,.54,.12),around(a,.88,.12),.033,gold,.016)
  }
  if(first)b.pillar([.22,.136,.08],.323,.321,.032,ink,18)
  const arc=dial(2.4,tone,18),shine=glow(tone,3.14)
  shine.position.y=.17
  root.add(finish(b,l).root,arc.root,shine)
  const set=(part:number,active:boolean)=>{
    arc.set(part)
    shine.visible=active
  }
  set(0,false)
  return {root,set,update(t:number){arc.update(t*.6);shine.material.uniforms.scale.value=2.94+.51*cos(t*3.59)}}
}

export function rhythm(){
  const root=new T.Group(),circle=dial(2.06,sea)
  const ring=new T.Mesh(new T.RingGeometry(.94,1,72),new T.MeshBasicMaterial({
    color:gold,depthWrite:false,transparent:true,opacity:.91,side:T.DoubleSide}))
  ring.rotation.x=-Math.PI/2
  const stars=new Craft()
  for(let i=0;i<8;i++){
    stars.jewel(around(i*TAU/8,2.13,0),.078,.365,light,4)
  }
  const sparks=stars.mesh(new T.MeshBasicMaterial({vertexColors:true}))
  root.add(ring,sparks,circle.root)
  return {root,frame(t:number,pulse:number,on:boolean,part:number){
    circle.set(on?1-part:pulse)
    ring.position.y=on?.172:.33
    ring.scale.setScalar(on?2.047:mix(3.82,2.047,pulse))
    ring.material.color.setHex(on?sea:gold)
    sparks.position.y=on?.58+.19*sin(t*12):.06
    sparks.rotation.y=t*.44
  }}
}

/** The hand and its shadow turn in the same space as the hit test. */
export function minute(){
  const root=new T.Group(),b=new Craft(),l=new Craft()
  for(const s of [-1,1]){
    b.beam([s*.214,.342,1.41],[s*.086,.34,10.8],.147,indigo,.074)
    l.beam([s*.28,.526,1.451],[s*.068,.46,10.77],.081,0xff7d5c,.039)
    l.beam([s*.61,.29,1.43],[s*.38,.32,10.64],.036,light,.042)
    for(let i=0;i<7;i++){
      const z=1.75+i*1.21
      l.beam([s*.43,.245,z],[s*.236,.258,z+.51],.025,0xff9041)
    }
    l.beam([s*.46,.39,9.32],[0,.39,10.91],.07,0xff9f3d,.013)
  }
  b.pillar([0,.128,0],1.38,1.38,.11,indigo,22)
  b.pillar([0,.223,0],1.26,1.26,.12,gold,22)
  b.pillar([0,.287,0],1.1,1.09,.07,ink,22)
  l.jewel([0,.512,0],.17,.72,sea)
  const sweep=finish(b,l)
  const ray=new T.Mesh(new T.PlaneGeometry(1.574,9.94),new T.MeshBasicMaterial({
    side:T.DoubleSide,transparent:true,opacity:.6,color:0xe73828,depthWrite:false}))
  ray.rotation.x=-Math.PI/2
  ray.position.set(0,.152,6.02)
  root.add(ray,sweep.root)
  root.visible=false
  return {root,frame(angle:number,warning:number){
    root.rotation.y=angle
    ray.material.opacity=.26+.43*clamp(warning)
    sweep.root.scale.y=.47+.58*clamp(warning)
  }}
}
