import {locale} from '../../i18n/core.ts'
import {t} from '../../i18n/relics.ts'
import * as T from 'three'
import { MeshBuilder } from '../mesh.ts'
import { random, smooth, TAU } from '../../engine/math.ts'
import { fibre,label,reading,shine,stamp,tablet,type Pen } from './leaf.ts'
import type {Find} from '../../game/keepsake.ts'

// Legacy TW dialogue corpus fixture. The ticket itself reads the live row.
export const refund=t.messages.refund[0]
const salt='#17505b',orange='#b94322'
function lines(p:Pen){
  fibre(p,['#f0ead6','#91b9be'],466)
  for(let j=0;j<43;j++){
    p.beginPath()
    for(let i=0;i<=160;i++){
      const a=i*TAU/160
      p.lineTo(512+(445+j*.7)*Math.sin(a),256+(196+j*.7)*Math.cos(a)+11*Math.sin(a*14+j*.439))
    }
    p.strokeStyle='#17637117';p.lineWidth=1.6;p.stroke()
  }
  for(let i=0;i<2;i++){
    p.strokeStyle=salt
    p.lineWidth=i?3:6
    const x=38+i*12
    p.strokeRect(x,x,1024-x*2,512-x*2)
  }
  p.setLineDash([7,9])
  p.lineWidth=5
  p.beginPath();p.moveTo(824,45);p.lineTo(824,478);p.stroke()
  p.setLineDash([])
  for(let j=0;j<2;j++)shine(p,896,101+j*307,17,orange)
}
function harbour(p:Pen){
  lines(p)
  for(let j=0;j<6;j++){
    p.fillStyle=j<3?'#87a1a4':'#648c8a'
    const x=111+j*110
    p.beginPath()
    p.moveTo(x-57,340)
    p.lineTo(x+16,238-11*Math.sin(j))
    p.lineTo(x+144,340)
    p.fill()
  }
  p.fillStyle='#d17d46';p.beginPath();p.arc(673,241,49,0,TAU);p.fill()
  p.fillStyle=salt
  p.beginPath();p.moveTo(281,299);p.lineTo(623,299);p.lineTo(565,339);p.lineTo(325,339);p.fill()
  p.fillRect(381,267,134,29)
  p.beginPath();p.moveTo(332,264);p.lineTo(439,211);p.lineTo(569,264);p.fill()
  p.fillRect(443,174,8,77)
  p.fillStyle=orange;p.fillRect(451,177,66,22)
  p.strokeStyle=salt
  for(let i=0;i<4;i++){
    p.lineWidth=5-i*.86
    p.beginPath()
    for(let x=92;x<764;x+=3)p.lineTo(x,346+i*8+4*Math.sin(.084*x+i))
    p.stroke()
  }
  label(p,t('ferry'),locale()==='en'?388:438,131,93,salt,531)
  label(p,t('crossing'),418,416,51,salt,614)
  tab(p,t('oneWay'))
  stamp(p,t('riverSeal'),727,136,95,-.146)
}
function tab(p:Pen,text:string){
  if(locale()==='en')label(p,text,898,251,66,salt,248,-Math.PI/2)
  else for(const [i,c] of [...text].entries())label(p,c,898,200+102*i,70,salt)
}
function seats(p:Pen){
  lines(p)
  label(p,t('passenger'),442,116,69,salt,626)
  for(const [i,id] of [t('seatSeven'),t('seatEight')].entries()){
    const x=283+i*307
    p.fillStyle=i?'#28667516':'#28667538'
    p.fillRect(x-128,172,251,143)
    p.lineWidth=4;p.strokeStyle=salt;p.strokeRect(x-128,172,251,143)
    label(p,id,x,246,88,i?orange:salt,218)
  }
  const rule=t('refund')
  if(locale()==='en'){
    // Give the two halves of the instruction their own lines.
    const cut=rule.lastIndexOf(' ',Math.ceil(rule.length/2))
    label(p,rule.slice(0,cut),444,367,46,salt,685)
    label(p,rule.slice(cut+1),444,417,46,salt,685)
  }else label(p,rule,444,392,42,salt,685)
  tab(p,t('stub'))
  stamp(p,t('seal'),691,318,63,.229)
}

export const ticket:Find={
  get title(){return t('ticket')},
  make(){
    const card=tablet(1.123,.534,.013,0x95afac,[
      [.009,.004],[.791,.004],[.805,.056],[.818,.006],[.993,.006],[1,.419],
      [.973,.433],[.959,.467],[.956,.524],[.97,.569],[.997,.584],[.993,.994],
      [.817,.994],[.805,.944],[.793,.994],[.007,.994],[.004,.593],
      [.033,.559],[.044,.5],[.033,.433],[.001,.411],
    ],harbour,seats,.003,.135)
    const edge=new MeshBuilder()
    for(let j=0;j<7;j++){
      const y=.047*(j-3)
      edge.pillar([.342,y,0],.009,.009,.028,0x42524e,9,[Math.PI*.5,0,0])
    }
    for(const s of [-1,1]){
      edge.box([-.093,s*.253,0],[.861,.004,.028],0xffd180)
      for(const x of [-.526,.513])edge.pillar([x,s*.232,0],.011,.012,.034,0xcb9844,10,[Math.PI*.5,0,0])
    }
    card.leaf.add(edge.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.29})))
    // Grains sit on the silver while the traveller picks it up. They
    // accelerate separately off the lower edge and fall out of the shot.
    const rng=random(7767)
    const sand=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
      new T.MeshStandardMaterial({roughness:.61}),96)
    const one=new T.Object3D()
    const drifts=Array.from({length:sand.count},(_,i)=>{
      sand.setColorAt(i,new T.Color([0xf6bd72,0xd89457,0xe3947d,0xffd695][i%4]))
      return {x:rng(-.46,.36),y:rng(-.203,.215),s:rng(.008,.032),a:rng(-.12,.541),r:rng(-.16,.182)}
    })
    sand.frustumCulled=false
    card.leaf.add(sand)
    return {item:card.item,yaw:-1.317,grip:card.grip,
      move({shot,t,still,beat}){
        card.turn(shot,t,still)
        sand.visible=shot===0&&t<1.47&&!still
        if(sand.visible){
          drifts.forEach(({x,y,s,a,r},i)=>{
            const q=Math.max(0,t-a)
            const dy=q*q*1.619
            const h=Math.max(0,dy-y-.268)
            one.position.set(x+q*r,y-dy,s+.013-h*2.486)
            one.rotation.set(dy*17+x,dy*9+h,12*y+dy)
            one.scale.setScalar(s*(1-smooth(.026,.562,h)))
            one.updateMatrix()
            sand.setMatrixAt(i,one.matrix)
          })
          sand.instanceMatrix.needsUpdate=true
        }
        if(shot===0)beat(.192,'sift')
        if(shot===2)beat(.504,'coin',.802,.378)
        if(shot===4)beat(.032,'ferry')
        if(shot===0||shot===2)return reading(t,shot===2)
      },dispose:card.dispose}
  },
}
