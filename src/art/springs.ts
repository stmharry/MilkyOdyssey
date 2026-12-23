import * as T from 'three'
import {MeshBuilder,tint,type Point} from './mesh.ts'
import {TAU,mix,smooth} from '../engine/math.ts'

type Vec=T.Vector3
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const pt=(p:Vec):Point=>[p.x,p.y,p.z]
const up=v(0,1,0)
const gold=0xffb533, lemon=0xffeca8
const green=0x478446, mint=0xa7c567, teal=0x308574
const sin=Math.sin,cos=Math.cos

// The flower is modelled open. Each separate corolla folds into its
// own bud along its own axis. The stems and leaves stay attached.
class Sprig extends MeshBuilder {
  private folded:number[]=[]
  bud(base:Vec,axis:Vec,draw:()=>void){
    const start=this.positions.length
    draw()
    for(let i=start;i<this.positions.length;i+=3){
      const p=v().fromArray(this.positions,i).sub(base)
      const height=p.dot(axis)
      const depth=Math.sqrt(Math.max(0,p.lengthSq()-height*height))
      p.multiplyScalar(.176).addScaledVector(axis,.34*height+.52*depth).add(base)
      this.folded[i]=p.x;this.folded[i+1]=p.y;this.folded[i+2]=p.z
    }
  }
  flower(){
    const geo=this.geometry()
    const closed=new Float32Array(this.positions)
    this.folded.forEach((value,i)=>closed[i]=value)
    geo.morphAttributes.position=[new T.BufferAttribute(closed,3)]
    geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.59,side:T.DoubleSide}))
    mesh.receiveShadow=mesh.castShadow=true
    return mesh
  }
}

// A curved blade with an arched vein. A petal can curl towards its
// focal axis while a leaf can droop away from a stem.
function blade(m:Sprig,p:Vec,span:Vec,n:Vec,w:number,h:number,from:number,to:number,round=.68){
  const side=v().crossVectors(n,span).normalize()
  const edge=new T.Color(to)
  const start=m.positions.length/3
  const rows=6
  for(let j=0;j<=rows;j++){
    const t=j/rows
    const width=w*(.024+Math.pow(sin(t*Math.PI),round))
    const center=p.clone().addScaledVector(span,t).addScaledVector(n,h*(.75*t*t+.31*sin(t*Math.PI)))
    const col=new T.Color(from).lerp(edge,t)
    for(let s=-1;s<=1;s++){
      const a=center.clone().addScaledVector(side,width*s).addScaledVector(n,(1-Math.abs(s))*.23*width)
      m.vertex(a.x,a.y,a.z,tint(col,s===0?1.12:s<0?.95:1.03))
      if(j&&s!==1){
        const b=start+(j-1)*3+s+1
        m.quad(b,b+3,b+4,b+1)
      }
    }
  }
}
function bloom(m:Sprig,p:Vec,axis:Vec,r:number,num:number,from:number,to:number,tiers=1){
  const n=axis.clone().normalize()
  const wide=v().crossVectors(up,n)
  if(wide.lengthSq()<.01)wide.set(1,0,0)
  wide.normalize()
  const along=v().crossVectors(n,wide)
  m.bud(p,n,()=>{
    for(let j=0;j<tiers;j++){
      const nPetals=num-2*j
      for(let k=0;k<nPetals;k++){
        const a=(k+.48*j)*TAU/nPetals
        const d=wide.clone().multiplyScalar(cos(a)).addScaledVector(along,sin(a))
        const length=r*(.97-.129*j+.055*sin(a*7))
        const spread=d.multiplyScalar(length)
        const base=p.clone().addScaledVector(n,j*.026)
        blade(m,base,spread,n,r*3.78/nPetals,r*(.22+j*.34+.091*sin(a*3)),from,to,tiers===1?.51:.8)
      }
    }
    const q=new T.Quaternion().setFromUnitVectors(up,n)
    m.oval(pt(p.clone().addScaledVector(n,.133*r)),[.312*r,.172*r,.312*r],gold,q,10)
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      const seed=v(r*sin(a)*.236,r*.254,r*cos(a)*.236).applyQuaternion(q).add(p)
      m.oval(pt(seed),[.038*r,.105*r,.045*r],lemon,q,5)
    }
  })
}
function tuft(m:Sprig,p:Vec,r:number,n:number,base=teal,tip=mint){
  for(let j=0;j<n;j++){
    const a=j*2.39996
    const height=.16+.27*(j%3)
    blade(m,p,v(sin(a)*r,r*height,cos(a)*r),up,r*.217,r*(-.18+.31*sin(a)),base,tip)
  }
}
function stem(m:Sprig,points:Vec[],w=.027,color=green){
  for(let i=1;i<points.length;i++){
    const s=w*(1-.52*i/points.length)
    m.beam(pt(points[i-1]),pt(points[i]),s,color,s*.89,6)
  }
}

function rice(m:Sprig){
  tuft(m,v(),.583,11)
  for(let i=-1;i<=1;i++){
    const knee=v(.21*i,.43,.022*i)
    const tip=v(.412*i-.037,i?.81-.084*i:1.195,i?.118:-.07)
    stem(m,[v(),knee,tip],.039)
    blade(m,knee,v(i?.31*i:-.29,.22,.01),up,.098,.041,teal,mint)
    bloom(m,tip,v(i*.28,.57+i*.16,1),i?.248:.438,i?9:13,0xf9ad2e,0xfffcde)
  }
}
function cap(m:Sprig,p:Vec,r:number,tilt:number){
  const q=new T.Quaternion().setFromAxisAngle(v(0,0,1),tilt)
  const at=(x:number,y:number,z:number)=>v(x*r,y*r,z*r).applyQuaternion(q).add(p)
  const top=at(0,0,0)
  const axis=up.clone().applyQuaternion(q)
  m.oval([p.x,p.y/2,p.z],[r*.31,p.y*.62,r*.29],0xffe2af,undefined,11)
  m.bud(top,axis,()=>{
    m.rings(7,22,(t,_,a)=>{
      const u=Math.PI*.5*t
      const l=cos(u)*(1+.036*sin(4*a))
      return pt(at(l*sin(a),.69*sin(u)-.05*cos(3*a)*l,l*cos(a)))
    },(_x,_y,_z,t)=>new T.Color(0xff9750).lerp(new T.Color(0xbe3031),t))
    m.oval(pt(at(0,.04,0)),[r*.94,r*.13,r*.94],0xffddad,q,15)
    for(let i=0;i<12;i++){
      const a=i*2.39996,l=.18+.65*(i/11)
      const pos=at(l*sin(a),.69*Math.sqrt(1-l*l),l*cos(a))
      m.oval(pt(pos),[r*.128,r*.054,r*.12],0xffedc4,q,6)
    }
  })
}
function mushrooms(m:Sprig){
  tuft(m,v(),.56,8,0x315e54,0x96c158)
  cap(m,v(-.127,.9,-.06),.56,.163)
  cap(m,v(.395,.526,.135),.326,-.16)
  cap(m,v(-.26,.335,.311),.227,.24)
}
function cactus(m:Sprig){
  tuft(m,v(),.466,6,0x297d5c,0x9fbe49)
  const pads=[v(0,.48,0),v(-.301,.922,-.053),v(.365,.691,.04)]
  for(const [i,p] of pads.entries()){
    const r=i===0?.383:i===1?.302:.264
    const q=new T.Quaternion().setFromEuler(new T.Euler(.08,i*.33,i===2?-.61:i===1?.46:.015))
    m.oval(pt(p),[r*.84,r*1.35,r*.485],i===1?0x91b740:0x54964b,q,14)
    for(let j=0;j<13;j++){
      const u=2.39996*j,d=Math.sqrt(j/15)
      const sp=v(.84*sin(u)*d,1.35*cos(u)*d,.485*Math.sqrt(1-d*d)).applyQuaternion(q).multiplyScalar(r).add(p)
      m.beam(pt(sp),[sp.x+.035*sin(u),sp.y+.052,sp.z+.043],.017,0xffda85,.003,4)
    }
  }
  bloom(m,v(-.402,1.233,.017),v(-.3,.69,.77),.346,10,0xd91f58,0xffb6c8,2)
  bloom(m,v(.531,.925,.123),v(.53,.58,.68),.229,8,0xed5e39,0xffdaf4,2)
}
function coral(m:Sprig){
  tuft(m,v(),.581,8,0x265873,0x68d7b1)
  const split=(p:Vec,a:number,len:number,depth:number,w:number,phase:number)=>{
    const q=p.clone().add(v(sin(a)*len,cos(a)*len,.135*cos(phase)*len))
    m.beam(pt(p),pt(q),w,depth===2?0xc14e46:0xeb6b56,w*.751)
    m.oval(pt(q),[w*.809,w*.887,w*.828],0xf1785b,undefined,6)
    if(depth){
      for(const s of [-1,1])split(q,a*.71+s*.57,len*.771,depth-1,w*.633,phase+s)
    }else{
      bloom(m,q,v(sin(a),.89,.62),.147,6,0xff7947,0xffe6b3)
    }
  }
  split(v(0,0,-.05),-.19,.493,2,.091,2)
  split(v(.12,0,.116),.55,.393,2,.067,3)
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    m.oval([.4*sin(a),.085,.4*cos(a)],[.071,.082,.071],0xffe4cd,undefined,7)
  }
}
function snow(m:Sprig){
  tuft(m,v(),.6,12,0x276576,0xa7dbed)
  for(let i=-2;i<=2;i++){
    const x=.261*i,y=1.48-.201*Math.abs(i)+.078*i
    const z=Math.abs(i)%2?.042:-.144
    const point=v(x,y,z+.161)
    stem(m,[v(),v(x*.48,y*.751,z-.121),v(x*.823,y+.04,z),v(x,y+.06,z+.112),point],.029,teal)
    const r=i?.166:.208
    m.bud(point,v(0,-1,0),()=>{
      m.rings(6,18,(t,_,a)=>{
        const d=r*(.071+.784*Math.sin(t*1.62)+.145*t)
        return [x+d*sin(a),y-r*(t*1.58+.146*sin(5*a)*t*t),point.z+cos(a)*d]
      },(_x,_y,_z,t)=>new T.Color(0x61b3d6).lerp(new T.Color(0xffffff),smooth(.05,.74,t)))
      m.beam(pt(point),[x,y-r*1.83,point.z],.013,0xf5c458)
      m.oval([x,y-r*1.84,point.z],[.049,.068,.049],gold,undefined,7)
    })
  }
}
function vine(m:Sprig){
  tuft(m,v(),.535,8)
  for(const s of [-1,1]){
    const row:Vec[]=[]
    for(let j=0;j<13;j++){
      const t=j/12
      const p=v(s*(.198*sin(t*5.4)+.64*t*t),t*1.382,.17*cos(t*5.4)*s)
      row.push(p)
      if(j%3===1||j===12)blade(m,p,v(.31*s,.25,.206),up,.128,.026,0x24643c,0xadc951)
    }
    stem(m,row,.04,0x448345)
    const start=row.at(-1)!
    const q=start.clone().add(v(.061*s,-.633,.144))
    stem(m,[start,q],.024)
    m.bud(start,v(0,-1,0),()=>{
      for(let j=0;j<18;j++){
        const t=j/18,a=j*2.4
        const p=start.clone().lerp(q,t)
        const r=.147-.069*t
        const c=new T.Color(0x7556b2).lerp(new T.Color(0xffc9f3),t)
        m.oval([p.x+sin(a)*r*.918,p.y,p.z+cos(a)*r*.95],[r*.65,r*.98,r*.77],c,[.114,a,.383],7)
      }
    })
  }
}
function lotus(m:Sprig){
  for(let i=0;i<7;i++){
    const a=i*2.4
    m.oval([.294*sin(a),.05+.036*(i%3),.29*cos(a)],[.251,.033,.23],i%2?teal:0x428352,[.134,a,.108],11)
  }
  stem(m,[v(),v(-.131,.43,-.11),v(0,.788,0)],.056,teal)
  bloom(m,v(0,.788,0),v(0,.543,.84),.631,13,0xec6034,0xffec9c,3)
  m.bud(v(0,.85,0),up,()=>{
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      m.beam([0,1.352,.187],[.193*sin(a),1.352+.193*cos(a),.187],.066,0xffd353,.004)
    }
    m.oval([0,1.352,.187],[.091,.091,.055],0xfffadd,undefined,8)
  })
}
export function plant(i:number){
  const m=new Sprig()
  ;[rice,mushrooms,cactus,coral,snow,vine,lotus][i](m)
  return m.flower()
}
