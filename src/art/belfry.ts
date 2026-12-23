import * as T from 'three'
import { MeshBuilder, type Point } from './mesh.ts'
import { TAU } from '../engine/math.ts'
import { glow } from '../game/dew.ts'
import { dial } from './ritual.ts'

export function listeningStone(i:number){
  const root=new T.Group(),b=new MeshBuilder(),c=new MeshBuilder()
  const tone=[0xff9954,0x77ecff,0xffef91][i]
  b.lathe([[-.21,.54],[.08,.7],[.16,.68],[.23,.56],[.26,.58],[.37,.56],[.49,.32],[.6,.27]],
    (_,y)=>y<.18?0x455f59:y<.25?0x92876a:y<.37?0xdee0b2:0x81916d,9,1)
  for(const s of [-1,1]){
    b.beam([s*.41,.22,0],[s*.51,1.42,0],.113,0x775735,.064)
    b.beam([s*.51,1.41,0],[s*.74,1.76,.02],.061,0x734827,.014)
    b.oval([s*.66,1.68,.02],[.09,.22,.049],0x9bb54e,[0,-s*.75,-s*.87])
    b.oval([s*.69,1.5,.12],[.092,.18,.038],0xcb8b38,[0,-s*.62,-s*1.41])
    for(const z of [-1,1])b.oval([s*.49,.24,z*.31],[.154,.08,.104],0x7e9b45)
  }
  b.beam([-.57,1.45,0],[.57,1.45,0],.057,0xcc9243)
  b.beam([0,1.46,0],[0,1.27,0],.024,0x885739)
  c.lathe([[-.39,.23],[-.32,.241],[-.28,.18],[-.12,.15],[-.04,.094],[0,.027]],
    (_,y)=>y<-.34?0xf7db92:y<-.24?0xb97d3b:0xffdc78,12,1)
  c.oval([0,-.403,0],[.054,.073,.054],0xeb9b41)
  const bell=c.mesh(new T.MeshStandardMaterial({roughness:.34,metalness:.26,vertexColors:true,side:T.DoubleSide}))
  bell.position.y=1.28
  const spark=glow(tone,1.97),ring=dial(i===1?2.82:2.37,tone,8)
  spark.position.y=.89
  root.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true})),bell,spark,ring.root)
  let chime=-10,done=false
  return {root,ring,tone,
    sound(t:number){chime=t;done=true;ring.set(1)},
    update(t:number){
      const wobble=t-chime
      bell.rotation.z=.11*Math.sin(t*1.94+i)+Math.sin(16*wobble)*.91*Math.exp(-wobble*1.67)
      spark.scale.setScalar((done?.63:1.05)+.162*Math.sin(t*3.5)+Math.exp(-wobble*1.67))
      ring.root.visible=!done||wobble<1.76
      ring.update(t)
    },
  }
}
export function breezeGate(){
  const root=new T.Group(),m=new MeshBuilder()
  const point=(r:number,a:number):Point=>[r*Math.sin(a),r*Math.cos(a),0]
  for(let i=0;i<64;i++){
    const a=i*TAU/64
    m.beam(point(1.96,a),point(1.96,a+TAU/64),.021,0xffeda9,.012)
    if(i%2===0){
      m.oval(point(2.06,a),[.189,.053,.026],i%4===0?0xffc258:0xe0fff4,[0,0,-a-.32],7)
      m.rock(point(1.81,a),[.026,.079,.028],0xffeac3,[0,0,-a])
    }
  }
  const hoop=m.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.85}),false)
  hoop.position.y=3.21;root.add(hoop)
  for(let i=0;i<4;i++){
    const star=glow(0xffed93,2.36)
    star.position.set(...point(2,i*TAU/4))
    hoop.add(star)
  }
  return {root,update(t:number){hoop.rotation.z=t*.44;hoop.position.y=3.21+Math.sin(t*2)*.14}}
}
