import * as T from 'three'
import { clamp, mix, TAU } from '../../engine/math.ts'
import type { Pose } from '../hero.ts'
import { tint, type Point } from '../mesh.ts'
import { bronze, coral, Craft, gold, ink, jade, pale, sides } from './craft.ts'

const {abs,cos,sin,PI}=Math

/** A continuous strip with a folded centre, woven edges and a swallowtail cut.
 * Integrate the bend along the cloth so the hem doesn't stretch with speed. */
function streamer() {
  const b=new Craft(), rows=21, cols=10
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const u=abs(i-cols/2)
    const hem=u>=4||j===rows||j===rows-3
    const diamond=abs(j-14)+u===2
    b.vertex(0,0,0,hem?gold:diamond?pale:u===3?0x006b79:u===0?0x45ffda:0x00cbb1)
    const k=j*(cols+1)+i
    if(i&&j) b.quad(k-cols-2,k-cols-1,k,k-1)
  }
  const mesh=b.finish(.69)
  mesh.material.side=T.DoubleSide
  const geometry=mesh.geometry, attr=geometry.getAttribute('position') as T.BufferAttribute
  attr.setUsage(T.DynamicDrawUsage)
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),1.8)
  function wave(t:number,wind:number,swing:number,length:number) {
    let x=0,y=0,z=0
    for(let j=0;j<=rows;j++){
      const v=j/rows
      const phase=4.1*t-7*v
      const bend=mix(1.02-.73*v,1.58,wind)+(.14+.24*wind)*sin(phase)
      const turn=.28+.29*cos(phase*.74)+.53*swing
      const twist=.27*sin(phase)+.35*cos(phase*.7)
      if(j){
        y-=length*.062*cos(bend)
        x+=length*.062*sin(bend)*sin(turn)
        z-=length*.062*sin(bend)*cos(turn)
      }
      for(let i=0;i<=cols;i++){
        const u=2*i/cols-1, w=u*(.108+.105*sin(2.48*v))
        const notch=Math.max(0,1-abs(u))*Math.max(0,v-.76)*.67
        const fold=.031*cos(u*PI)+w*twist
        attr.setXYZ(j*(cols+1)+i,x+w*cos(turn),
          y+fold*sin(bend)+notch*cos(bend),z+w*sin(turn)-fold*cos(bend)+notch*sin(bend))
      }
    }
    attr.needsUpdate=true
    geometry.computeVertexNormals()
  }
  return {mesh,wave}
}

export function collar(body:T.Object3D,neck:[number,number,number,number?],scale:number,chef=false) {
  const [level,rx,rz,z=0]=neck, b=new Craft()
  const silk=chef?coral:0x00ceba, low=chef?0x912136:0x025571
  const folds=[[-.119,-.064],[-.123,.014],[-.098,.045],[-.077,.047],
    [-.039,.032],[.007,.064],[.058,.04],[.106,.05],[.129,.015],[.124,-.091]]
  b.rings(folds.length-1,36,(v,_,a)=>{
    const [y,d]=folds[Math.round(v*(folds.length-1))]
    const drape=.046*sin(a+3*v)-.055*cos(a)+.022*sin(3*a)
    return [(rx+d*scale)*sin(a),(y+drape)*scale,(rz+d*scale)*cos(a)]
  },(_,__,___,v)=>v<.17?low:v<.34?gold:v<.5?low:v<.6?silk:v<.72?low:silk)
  const knot:Point=[.57*rx,-.02,-.86*rz]
  if(chef){
    for(const s of sides) {
      b.oval([s*.088,-.134,rz+.045],[.072,.18,.056],coral,[0,0,s*.48])
      b.oval([s*.124,-.047,-rz],[.165,.096,.068],coral,[0,0,s*.28])
      b.oval([s*.069,-.161,-rz],[.068,.182,.045],0xd11c2c,[.26,0,s*.47])
    }
    b.oval([0,0,rz+.039],[.108,.096,.091],coral)
    b.oval([0,0,-rz-.035],[.087,.104,.097],gold)
  } else {
    b.oval(knot,[.161,.138,.154],low)
    b.oval([knot[0]+.053,0,knot[2]-.092],[.132,.132,.069],gold,[0,-.47,0])
    b.star([knot[0]+.066,0,knot[2]-.151],.108,.05,ink)
    b.rock([knot[0]+.078,0,knot[2]-.181],[.044,.055,.026],jade)
  }
  const root=b.finish()
  body.add(root)
  root.position.set(0,level,z)
  const tail=chef?undefined:streamer()
  if(tail) {
    root.add(tail.mesh)
    tail.mesh.position.set(...knot)
    tail.mesh.scale.setScalar(scale)
  }
  // A low collar needs a shorter drop at rest. Unfurl as the cloth lifts.
  const drop=body.name==='chest'?1:clamp(.16+.96*level,.41,.83)
  function animate(t:number,pose:Pose,wind:number,tuck:number) {
    root.scale.setScalar(1-.51*tuck)
    tail?.wave(t,wind,pose.swing??0,mix(drop,1,wind)*(1-.93*tuck))
  }
  return {root,animate}
}

export type EarFit='upright'|'floppy'

function strawHat(b:Craft,ears?:EarFit) {
  const perched=ears==='upright'
  const rim=.893
  // Double wall with curved eaves. Offset the weave every second course.
  const roof=(v:number)=>.47*(1-v)**1.28+.014*cos(v*TAU)
  b.rings(14,60,(v,_,a)=>{
    const r=(1-v)*rim
    return [r*sin(a),roof(1-v)+.014*cos(9*a)*(1-v),r*cos(a)]
  },(_,__,___,v,u)=>{
    const row=Math.round(v*14), fibre=Math.round(60*u)
    const tone=fibre%6===0?.57:(fibre+row)%2?.86:1.14
    return tint(row===2||row===11?0xb55a21:0xffbf56,tone)
  })
  b.lathe([[.389,.001],[.265,.223],[.079,.498],[-.028,.863],[.015,rim]],
    0x94502d,36,1)
  b.ring([0,.009,0],rim,.028,bronze,[PI/2,0,0],48)
  b.ring([0,.034,0],rim-.01,.014,pale,[PI/2,0,0],48)
  // A woven sweatband seats the hollow cone on the crown.
  b.lathe([[-.016,.085],[-.016,.365],[.021,.383],[.166,.377],[.244,.282]],
    (_,y)=>y<.02?bronze:0xc67532,24,1)
  b.pillar([0,.41,0],.169,.084,.111,coral,16)
  b.oval([0,.47,0],[.107,.043,.107],gold)
  if(!ears) for(const s of sides){
    const ear:Point=[s*.688,.031,.101]
    const bead:Point=[s*.614,-.294,-.309]
    b.beam(ear,bead,.019,coral)
    b.beam(bead,[s*.32,.014,-.69],.022,coral)
    b.oval(bead,[.051,.062,.051],gold)
    b.beam(bead,[s*.591,-.444,-.358],.027,coral,.046)
  }
  // Crop the back for upright ears and sweep the sides up over floppy ones.
  if(ears) for(let i=0;i<b.positions.length;i+=3) {
    if(perched) b.positions[i+2]=Math.max(b.positions[i+2],.34*b.positions[i+2])
    else b.positions[i+1]+=.16*b.positions[i]**2
  }
  const plume=new Craft()
  plume.lathe([[-.03,.013],[.142,.089,.051],[.335,.134,.046,-.017,.026],
    [.492,.084,.029,-.067,.081],[.674,.002,.002,-.091,.194]],
    (_,y)=>y>.52?gold:y>.46?ink:y>.38?jade:y>.32?ink:0x08ac96,10)
  plume.beam([0,-.067,-.043],[.027,.32,-.065],.019,pale,.011)
  plume.beam([.027,.32,-.065],[.148,.61,-.092],.011,pale,.002)
  plume.oval([0,0,0],[.095,.091,.079],coral)
  const feather=plume.finish()
  feather.position.set(.408,ears==='floppy'?.228:.201,perched?.12:-.292)
  return feather
}

function toque(b:Craft) {
  const white=0xfff9e7
  b.rings(7,48,(v,_,a)=>{
    const r=.418+.064*v+.132*v*v+.023*cos(16*a)*v
    return [r*sin(a)+.103*v*v,v*.663,r*cos(a)]
  },(_,__,___,v,u)=>tint(white,.93+.17*cos(16*u*TAU)*v))
  b.pillar([0,.098,0],.428,.446,.189,0xffe6be,32)
  b.pillar([0,.064,0],.441,.444,.064,coral,32)
  b.pillar([0,.11,0],.445,.446,.023,gold,32)
  const top=new Craft()
  for(let i=0;i<9;i++){
    const a=i*TAU/9
    top.oval([.423*sin(a),.101+.066*sin(3*a),.423*cos(a)],
      [.269,.319,.265],white,[0,a,-.136],12)
  }
  top.oval([0,.195,0],[.527,.328,.525],white,undefined,16)
  for(const s of sides) {
    b.oval([0,.289,s*.478],[.167,.133,.041],coral,undefined,10)
    b.oval([0,.284,s*.509],[.128,.104,.034],white,undefined,10)
    b.oval([.024,.281,s*.543],[.067,.065,.022],gold,undefined,10)
  }
  const crown=top.finish(.78)
  crown.position.set(.103,.569,0)
  return crown
}

export function hat(head:T.Object3D,seat:Point,scale:number,chef:boolean,ears?:EarFit) {
  const b=new Craft()
  const perched=ears==='upright'
  const trim=chef?toque(b):strawHat(b,ears)
  const root=b.finish(.72)
  root.position.set(...seat)
  root.rotation.x=perched?.36:ears==='floppy'?.052:chef?-.065:-.09
  root.add(trim)
  head.add(root)
  function animate(t:number,pose:Pose,wind:number,tuck:number){
    root.scale.setScalar(scale*(1-.94*tuck))
    const bounce=sin(13*t)*wind, lean=.16*(pose.swing??0)
    if(chef){
      trim.rotation.z=-.105+.044*sin(3*t)+.115*bounce+lean
      trim.scale.y=1+.042*sin(t*4)+.096*bounce-.16*(pose.slam??0)
    } else {
      trim.rotation.set(perched?.1:-.21-.33*wind,.15,-.78+.061*sin(t*4)+.164*bounce+lean)
    }
  }
  return {root,animate}
}
