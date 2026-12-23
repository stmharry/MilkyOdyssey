import {t} from '../../i18n/relics.ts'
import * as T from 'three'
import { MeshBuilder,type Point } from '../mesh.ts'
import { random,smooth,TAU } from '../../engine/math.ts'
import type { Find } from '../../game/keepsake.ts'
import { grain,label,reading,shine,tablet,type Pen } from './leaf.ts'

const {cos,sin}=Math
const smoke='#331a1b',light='#ffe5aa'
function engraving(p:Pen,text:string,x:number,y:number,w:number,size:number){
  label(p,text,x-2,y-4,size,smoke,w,-.014)
  label(p,text,x,y,size,light,w,-.014)
}
function edge(p:Pen){
  grain(p,true)
  p.lineWidth=4;p.strokeStyle='#e7a266b6';p.strokeRect(77,66,861,386)
  p.lineWidth=3;p.strokeStyle=smoke;p.strokeRect(83,72,849,374)
  for(const x of [116,898])for(const y of [106,404])shine(p,x,y,14,light)
  const rng=random(712)
  for(let j=0;j<12;j++){
    const s=j%2?1:-1
    let x=j%2?1024:0,y=rng(16,494)
    p.strokeStyle=j%4?'#27161ab3':'#d7572d80'
    p.lineWidth=rng(2,6);p.beginPath();p.moveTo(x,y)
    for(let i=0;i<8;i++){
      x-=s*rng(2,23);y+=rng(-24,16)
      p.lineTo(x,y)
    }
    p.stroke()
  }
}
function dawn(p:Pen){
  edge(p)
  p.strokeStyle=light;p.lineWidth=7;p.lineCap='round'
  p.beginPath();p.arc(511,189,58,-Math.PI,0)
  p.moveTo(384,189);p.lineTo(635,189)
  for(let j=0;j<7;j++){
    const a=j/6*2.52+.32
    p.moveTo(511+74*Math.cos(a),189-74*Math.sin(a))
    p.lineTo(511+91*Math.cos(a),189-91*Math.sin(a))
  }
  p.stroke()
  engraving(p,t('earlyRiser'),512,268,722,103)
  p.beginPath()
  for(let j=0;j<7;j++){
    const x=388+j*38
    p.moveTo(x,397-j);p.lineTo(x+16,355-j)
  }
  p.stroke()
}
function answer(p:Pen){
  edge(p)
  engraving(p,t('promise'),503,161,528,86)
  engraving(p,t('waking'),530,260,448,70)
  engraving(p,t('together'),526,358,656,77)
}

function tie(){
  const rope=new MeshBuilder()
  const a=new T.Vector3(),b=new T.Vector3()
  for(let i=0;i<3;i++){
    for(let j=0;j<31;j++){
      const t=j/30,u=TAU*t,twist=8*u+TAU*i/3
      b.set(.062*sin(u)*(.96-.16*cos(u))+.004*sin(twist),.084*(1-cos(u))+.006*cos(twist),
        .01*sin(2*u)+.005*cos(twist))
      if(j)rope.beam(a.toArray() as Point,b.toArray() as Point,.008,i===0?0xffb46a:0x942c24,.007,5)
      a.copy(b)
    }
  }
  for(let j=0;j<5;j++)rope.pillar([0,.008*j,0],.023,.021,.009,j%2?0xe9b75f:0xe57b3f,12)
  return rope.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.714}))
}
export const bedside:Find={
  get title(){return t('bedside')},
  make(){
    const sign=tablet(1.162,.519,.058,0x2f1b1f,[
      [0,.033],[.097,.06],[.085,.016],[.152,.031],[.206,.015],[.789,0],[.942,.017],[1,.061],
      [.977,.106],[.971,.195],[.988,.31],[.934,.408],[.998,.434],[.985,.811],
      [.969,.827],[.99,.93],[.938,.894],[.971,.977],[.764,1],[.721,.985],[.093,.981],
      [.009,.923],[.035,.838],[.008,.808],[.046,.542],[.098,.501],[.009,.466],[.028,.337],
    ],dawn,answer,.007)
    const cord=tie()
    cord.position.set(-.234,.25,0)
    sign.leaf.add(cord)
    const pin=new MeshBuilder()
    pin.pillar([-.234,.206,0],.031,.031,.082,0xac5f2e,16,[Math.PI/2,0,0])
    for(const s of [-1,1])pin.beam([-.234,.274,.004*s],[-.234,.206,.041*s],.011,0x803222)
    sign.leaf.add(pin.mesh(new T.MeshStandardMaterial({vertexColors:true})))
    const hot=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),38)
    const rng=random(553),one=new T.Object3D()
    const coal=Array.from({length:hot.count},(_,i)=>{
      hot.setColorAt(i,new T.Color(i%3?0xff792b:0xffd48b))
      return {x:(i%2?1:-1)*rng(.442,.531),z:rng(-.25,.247),h:rng(0,1),r:rng(.004,.014)}
    })
    hot.frustumCulled=false
    sign.item.add(hot)
    return {item:sign.item,yaw:-1.256,grip:sign.grip,
      move({shot,t,still,beat}){
        sign.turn(shot,t,still)
        const flip=shot===2?smooth(.086,.878,t):0
        cord.rotation.x=still?0:-.348+.483*Math.sin(7.14*t)*Math.exp(-1.73*t)-.811*Math.sin(Math.PI*flip)
        cord.rotation.z=still?0:.09*Math.sin(3.769*t)*Math.exp(-1.134*t)
        hot.visible=!still&&shot===0&&t<3.331
        if(hot.visible){
          coal.forEach(({x,z,h,r},i)=>{
            const v=(t*.682+h)%1
            one.position.set(x+Math.sin(h*19)*v*.23,.148+.459*v-z*.25,z+v*.37)
            one.scale.setScalar(r*Math.sin(v*Math.PI)*smooth(3.326,1.195,t))
            one.rotation.z=i+v*9.867
            one.updateMatrix();hot.setMatrixAt(i,one.matrix)
          })
          hot.instanceMatrix.needsUpdate=true
        }
        if(shot===0)beat(.317,'boards',.661,.484)
        if(shot===2){
          beat(.463,'windLine',.57,.241)
          beat(.905,'boards',.842,.46)
        }
        if(shot===0||shot===2)return reading(t,shot===2,37.395)
      },dispose:sign.dispose}
  },
}
