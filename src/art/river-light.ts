import * as T from 'three'
import { MeshBuilder,tint } from './mesh.ts'
import { TAU } from '../engine/math.ts'
import { glow } from '../game/dew.ts'

/** A folded lotus with alternating valleys and ridges. Each petal has a
 * tinted outer face and a warm inner face. The narrow end rests on a wick. */
export function lotus(paper:MeshBuilder,color:number,y:number){
  const cream=new T.Color(0xffebbd),initial=new T.Color(color)
  for(let row=0;row<2;row++){
    const low=row?.167:.135,high=row?.306:.244
    for(let i=0;i<8;i++){
      const a=TAU*(i+row*.5)/8,index=paper.positions.length/3
      const fold=(angle:number,r:number,h:number,paint:T.ColorRepresentation)=>{
        paper.vertex(Math.sin(angle)*r,y+h,Math.cos(angle)*r,paint)
      }
      fold(a,.057,.013,tint(color,.45))
      fold(a-.461,row?.151:.231,low,initial)
      fold(a,row?.198:.327,high,cream)
      fold(a+.461,row?.151:.231,low,initial)
      fold(a,row?.169:.257,low,initial.clone().lerp(cream,.51))
      for(let j=0;j<4;j++)paper.indices.push(index+j,index+4,index+(j+1)%4)
    }
  }
  paper.pillar([0,y+.116,0],.075,.069,.217,0xffce4a,12)
  paper.pillar([0,y+.238,0],.012,.009,.051,0x7d4418,6)
}

export function lampStand(color:number) {
  const root=new T.Group(),b=new MeshBuilder()
  b.rock([0,.03,0],[.244,.174,.24],0x766155)
  b.pillar([0,.461,0],.062,.049,.811,0x8f6035,8)
  for(const y of [.136,.501,.802])b.pillar([0,y,0],.077,.079,.038,0xf6b44c,8)
  b.lathe([[.752,.053],[.797,.086],[.805,.122],[.837,.138],[.866,.217],[.898,.226],[.909,.212],[.926,.239],[.938,.206],[.938,.001]],
    (_,h,__,v,u)=>h<.835||h>.903?0xffbf5d:tint(0x951f16,.91+.13*Math.cos(u*TAU*8)),24,1)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    b.box([.224*Math.sin(a),.889,.224*Math.cos(a)],[.032,.028,.014],0xffdd75,[0,a,Math.PI/4])
  }
  b.box([0,.619,.081],[.121,.38,.015],0xffe1a5,[0,0,-.11])
  b.box([-.01,.77,.093],[.059,.059,.009],0xb73525,[0,0,.674])
  for(const i of [-1,1]){
    b.beam([0,.69,0],[i*.185,.476,0],.015,0xaa2c22)
    b.rock([i*.185,.421,0],[.037,.109,.037],0xcb3622)
  }
  const sculpture=b.mesh(new T.MeshStandardMaterial({vertexColors:true}),false)
  root.add(sculpture)
  const flower=new MeshBuilder()
  lotus(flower,color,.927)
  const wash=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,emissive:0xff7623,roughness:.8})
  const petals=flower.mesh(wash,false),halo=glow(0xffc545,1.641)
  const fire=new MeshBuilder()
  fire.lathe([[0,.001],[.026,.036],[.059,.043],[.109,.029,.027,0,.009],[.144,.018,.017,0,.016],[.207,.001,.001,0,.009]],
    (_,y)=>y<.024?0xff8e24:y<.118?0xfffed2:0xffcc45,12,2)
  const flame=fire.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  flame.position.y=1.172
  halo.position.set(0,1.27,0)
  root.add(flame)
  root.add(petals,halo)
  return {root,light(yes:boolean){
    wash.emissiveIntensity=yes?.716:.018
    halo.visible=flame.visible=yes
  },flutter(t:number){
    if(!halo.visible)return
    const spark=Math.sin(6.51*t)+.71*Math.sin(10.53*t)
    flame.scale.y=1+.072*spark
    flame.rotation.z=.088*spark
    halo.material.uniforms.scale.value=1.391+.104*spark
    wash.emissiveIntensity=.72+.051*spark
  }}
}
