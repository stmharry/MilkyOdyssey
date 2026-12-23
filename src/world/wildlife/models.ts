import * as T from 'three'
import { MeshBuilder, type Point } from '../../art/mesh.ts'

export type Species='swallow'|'kestrel'|'crane'|'fusilier'|'swallowtail'|'moon moth'

const ink=0x192340,ivory=0xfff3d4

// All animals face +Z. The outer panels bend separately from the shoulder,
// or, for the fish, sideways behind the narrow part of the tail.
class Animal extends MeshBuilder {
  skin(first:number,hinge:number,wrist:number,fish=false){
    const g=this.geometry(),p=g.attributes.position
    const reach=new T.BufferAttribute(new Float32Array(3*p.count),3)
    for(let i=first;i<p.count;i++){
      const span=fish?-p.getZ(i):Math.abs(p.getX(i))
      const inner=Math.max(0,Math.min(span,wrist)-hinge)
      reach.setXYZ(i,inner,Math.max(0,span-wrist),fish?0:Math.sign(p.getX(i)))
    }
    g.deleteAttribute('normal')
    g.setAttribute('reach',reach)
    return g
  }

  // A fan with a raised centre ridge and a contrasting edge.
  fan(center:Point,outline:Point[],base:number,edge:number){
    const k=this.positions.length/3
    this.vertex(...center,base)
    for(const [j,p] of outline.entries()){
      this.vertex(...p,edge)
      this.indices.push(k,k+j+1,k+1+(j+1)%outline.length)
    }
  }
}

function bird(b:Animal,kind:Species){
  const crane=kind==='crane',hawk=kind==='kestrel'
  const back=crane?0xf4faff:hawk?0xa44b27:0x243c70
  const breast=crane?0xb0c2d7:hawk?0xffce82:ivory
  b.oval([0,0,0],[.084,.09,.216],(_,y)=>y<0?breast:back,undefined,8)
  if(crane){
    b.beam([0,.02,.13],[0,.079,.49],.053,ink,.031)
    b.beam([0,.052,.13],[0,.103,.49],.031,ivory,.024)
    for(const s of [-1,1])b.beam([s*.03,-.02,-.16],[s*.037,-.048,-.55],.011,ink,.007,4)
  }
  const head=crane?.49:.169,y=crane?.09:.045
  b.oval([0,y,head],[.067,.068,.087],(_,v)=>crane?v>.13?0xf43a2f:ink:
    hawk?v>.02?0x536079:breast:v<.032?0xf06631:ink,undefined,7)
  b.beam([0,y,head+.052],[0,y-.009,head+(crane?.279:.13)],.03,crane?0xf9ad50:ink,.002,4)
  for(const s of [-1,1]){
    b.oval([s*.06,y+.009,head+.024],[.011,.013,.014],0x100f22,undefined,4)
    if(hawk)b.beam([s*.061,.053,.19],[s*.058,-.039,.13],.019,ink,.009,4)
    // Deeply forked streamers in the valley, a banded fan over the dunes.
    b.fan([s*.039,.012,-.204],[[0,0,-.142],[s*.059,.016,-.106],
      [s*.129,0,crane?-.288:hawk?-.421:-.485],[0,0,crane?-.28:hawk?-.44:-.246]],
      hawk?0xea9556:back,ink)
  }
  const first=b.positions.length/3
  for(const s of [-1,1]){
    // Width stations run from the shoulder over the wrist to the tip.
    const profile=crane?
      [[.041,.11,-.16],[.25,.13,-.22],[.412,.153,-.143],[.56,.11,-.12],[.71,.032,-.086]]:
      hawk?[[.041,.122,-.13],[.23,.153,-.168],[.38,.148,-.091],[.54,.046,-.088],[.68,-.115,-.126]]:
      [[.041,.091,-.132],[.175,.109,-.134],[.28,.072,-.104],[.418,-.051,-.145],[.55,-.25,-.25]]
    for(const [j,[x,front,rear]] of profile.entries()){
      const k=b.positions.length/3
      b.vertex(s*x,.016,front,j<3?back:ink)
      b.vertex(s*x,.043,(rear+front)*.5,j<3?crane?ivory:hawk?0xd77a37:0x5079ae:ink)
      b.vertex(s*x,.005,rear,j===1&&!crane?ivory:ink)
      if(j){
        b.quad(k-3,k-2,k+1,k)
        b.quad(k-2,k-1,k+2,k+1)
      }
    }
    if(crane)for(let j=0;j<6;j++){
      const x=.22+j*.086
      b.fan([s*x,.022,-.105],[[s*(x-.077),.014,-.064],[s*(x+.025),.02,-.044],
        [s*(x+.101),-.024,-.265+j*.019],[s*(x+.059),-.015,-.281+j*.016]],0x414964,ink)
    }
  }
  return b.skin(first,.041,crane?.412:hawk?.38:.28)
}

// A yellow-lined reef fish. The lateral stripe continues right into
// the fork, with a dark ocellus on each lobe.
function fusilier(b:Animal){
  const blue=0x12619f,gold=0xffc224
  const sections=[[.31,.007,.008],[.236,.062,.076],[.116,.087,.124],
    [-.022,.078,.119],[-.17,.048,.079],[-.277,.021,.031],[-.311,.012,.029]]
  b.rings(sections.length-1,10,(v,_,a)=>{
    const [z,w,h]=sections[Math.round(v*(sections.length-1))]
    return [w*Math.cos(a),h*Math.sin(a),z]
  },(_,y,_z,_v,u)=>u===0||u===.5?gold:y<0?0xc6fbff:y>.09?blue:0x36c2ec)
  for(const s of [-1,1]){
    b.oval([s*.061,.026,.224],[.012,.024,.024],ink,undefined,5)
    b.fan([s*.094,-.027,.052],[[s*.074,-.01,.11],[s*.176,-.059,-.073],
      [s*.066,-.058,.007]],gold,0xff8c33)
    b.fan([0,s*.036,-.339],[[0,0,-.269],[0,s*.036,-.291],[0,s*.139,-.467],
      [0,s*.031,-.396],[0,0,-.36]],ivory,gold)
    b.beam([0,s*.098,-.424],[0,s*.139,-.467],.014,ink,.002,3)
  }
  b.fan([0,.108,-.024],[[0,.108,.109],[0,.172,.04],[0,.064,-.219]],0x6debff,blue)
  return b.skin(0,.022,.277,true)
}

function silk(b:Animal,moon:boolean){
  const border=moon?0x75548f:0x241435,wing=moon?0xc6ffdd:0x33f3e1
  b.oval([0,0,0],[.025,.026,.123],moon?ivory:ink,undefined,6)
  for(const s of [-1,1])b.beam([0,0,.087],[s*.061,.02,.176],.007,border,.002,3)
  const first=b.positions.length/3
  for(const s of [-1,1]){
    // Scalloped hindwing with a long, tapered trailing filament.
    for(const front of [false,true]){
      const k=b.positions.length/3
      b.vertex(s*.017,.01,front?.046:-.018,border)
      const points=front?[[.129,.148],[.322,.211],[.371,.162],[.327,.071],[.275,.017],[.116,-.033]]:
        [[.268,.021],[.289,-.064],[.247,-.091],[.232,-.136],[.18,-.119],
          [moon?.12:.174,moon?-.414:-.247],[.12,-.149],[.061,-.132]]
      for(const [j,[x,z]] of points.entries()){
        const n=b.positions.length/3
        b.vertex(s*x*.75,front?.032:.014,z*.76,!front&&j===3?0xffa531:wing)
        b.vertex(s*x,front?.01:0,z,front&&j===2?ivory:border)
        if(j){
          b.indices.push(k,n-2,n)
          b.quad(n-2,n-1,n+1,n)
        }
      }
    }
  }
  return b.skin(first,.017,.18)
}

export function model(kind:Species){
  const b=new Animal()
  if(kind==='fusilier')return fusilier(b)
  if(kind==='moon moth'||kind==='swallowtail')return silk(b,kind==='moon moth')
  return bird(b,kind)
}
