import * as T from 'three'
import { locale } from '../i18n/core.ts'
import { t } from '../i18n/artforest.ts'
import { dropShadow,MeshBuilder,tint,type Point } from './mesh.ts'
import { label,inscription,stamp,fibre } from './keepsakes/leaf.ts'
import { mix,smooth,TAU } from '../engine/math.ts'

const gold=0xe8a749,shade=0x653026
function rail(b:MeshBuilder,x:number,z:number){
  b.oval([x,.05,z],[.155,.094,.149],0x352134)
  b.beam([x,.06,z],[x,.735,z],.046,0xa94d26,.031)
  for(const y of [.123,.183,.634,.699])b.oval([x,y,z],[.072,.043,.072],gold)
  b.oval([x,.781,z],[.087,.093,.087],0xfcc458)
}
function rope(b:MeshBuilder,from:Point,to:Point){
  let prev=from
  for(let i=1;i<=20;i++){
    const k=i/20
    const p:Point=[mix(from[0],to[0],k),from[1]-.247*Math.sin(k*Math.PI),mix(from[2],to[2],k)]
    b.beam(prev,p,.032,i===1||i===20?gold:0xb22632,.032,10)
    prev=p
  }
}

function placard(visitor:boolean,monster:boolean){
  const {map:texture,refresh}=inscription(p=>{
    fibre(p,['#ffe6a2','#e8bc75'])
    const paint='#602d1f'
    p.lineWidth=9;p.strokeStyle='#81371f';p.strokeRect(25,25,974,462)
    p.lineWidth=2;p.strokeRect(39,39,946,434)
    label(p,t('title'),locale()==='en'?512:478,157,168,paint,842)
    p.fillStyle=paint;p.fillRect(131,253,761,5)
    label(p,visitor?t('attended'):t('empty'),405,362,116,paint,551)
    if(visitor)stamp(p,monster?t('beastSeal'):t('frogSeal'),841,359,144,-.219)
  },768,384)
  const mat=new T.MeshStandardMaterial({map:texture,roughness:.85,emissive:0x817167,emissiveMap:texture})
  mat.addEventListener('dispose',()=>texture.dispose())
  const face=new T.Mesh(new T.PlaneGeometry(.959,.476),mat)
  face.position.set(0,-.322,.063)
  return {face,refresh}
}

/** A salon hung on one branch in the wetlands. Leave a real opening in
 * the gilt frame so the forest and the guest are the exhibit. */
export function salon(visitor:boolean,monster:boolean){
  const root=new T.Group(),frame=new T.Group(),sign=new T.Group()
  const b=new MeshBuilder(),p=new MeshBuilder()
  const w=1.09,h=1.056,y=1.55
  for(const side of [-1,1]){
    b.beam([w*side,-.31,0],[w*side,y+h+.26,0],.113,shade,.078,9)
    b.oval([w*side,.079,0],[.273,.196,.264],0x4b4651)
    b.oval([w*side,2.933,0],[.092,.14,.09],gold)
    for(let k=0;k<4;k++){
      const d=k*.031
      const ink=[0x6b2d1b,gold,0x953817,0xf9c264][k]
      b.box([(w-d)*side,y,.045+k*.016],[.052,h*2+.048-2*d,.093],ink)
      b.box([0,y+(h-d)*side,.045+k*.016],[w*2-2*d,.052,.093],ink)
    }
    for(const s of [-1,1]){
      const x=w*side,level=y+s*h
      b.oval([x,level,.143],[.121,.121,.056],gold,[0,0,.79],8)
      b.oval([x,level,.196],[.057,.059,.027],0x47806b)
      for(let j=0;j<3;j++){
        const a=.42+.36*j
        b.oval([x+.12*side*Math.sin(a),level+.145*s*Math.cos(a),.117],[.04,.135,.03],j===1?gold:0xad5524,[0,0,-side*s*a])
      }
    }
  }
  // Follow the artist's curled signature with a small strand of gold.
  let last:Point=[0,2.72,.147]
  for(let i=1;i<=54;i++){
    const k=i/54,a=TAU*1.87*k,r=.225*k
    const at:Point=[r*Math.cos(a),2.72+r*Math.sin(a),.145]
    b.beam(last,at,.016+k*.024,tint(gold,1-k*.4),.016+k*.024)
    last=at
  }
  for(const x of [-1.281,1.188,2.167])rail(b,x,1.32)
  rope(b,[-1.281,.697,1.32],[1.188,.697,1.32])
  rope(b,[1.188,.697,1.32],[2.167,.697,1.32])
  // The gallery plate hangs freely from two eyelets under the branch.
  b.beam([.939,1.993,0],[2.202,1.993,.01],.059,shade,.038,12)
  b.oval([2.199,1.993,.01],[.073,.069,.068],gold)
  for(const s of [-1,1]){
    p.beam([s*.356,0,0],[s*.356,-.172,0],.016,0x4f2b21)
    p.oval([s*.356,0,.023],[.039,.049,.057],gold)
  }
  p.box([0,-.321,0],[1.071,.587,.091],shade)
  p.box([0,-.321,.043],[1.016,.536,.033],gold)
  // The artist brought a very official stand. Its rings give away
  // that it is the same log someone cut down behind the gallery.
  const pedestal=visitor?0:.916
  if(visitor){
    // Once the visitor has taken the middle, move the artist to the side.
    for(const [y,size,color] of [[.13,.48,0x532f24],[.38,.429,0x72341c],[.667,.507,gold],[.737,.495,0xa22322]]){
      b.box([-1.76,y,-.108],[size*2,y<.6?.47:.07,size*1.87],color)
    }
  }else{
    for(const y of [.04,.713,.835]){
      b.oval([0,y,0],[.72,.11,.548],y===.713?0x884224:gold)
    }
    b.beam([0,-.22,0],[0,.814,0],.563,0x834728,.511,15)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      b.beam([.546*Math.sin(a),.087,.538*Math.cos(a)],[.505*Math.sin(a+.04),.713,.507*Math.cos(a+.04)],.039,i%3?0xa76a38:0x542d20,.033,7)
    }
    b.box([0,.89,0],[1.483,.052,1.122],0xa22322)
  }
  const timber=new T.MeshStandardMaterial({vertexColors:true,roughness:.63})
  const card=placard(visitor,monster)
  sign.add(p.mesh(timber),card.face)
  sign.position.set(1.647,1.993,0)
  frame.add(b.mesh(timber),sign)
  const patch=dropShadow()
  patch.scale.set(2,1.56,1);patch.position.set(.36,.035,.061)
  frame.add(patch)
  root.add(frame)
  function swing(t:number,still:boolean){
    card.refresh()
    sign.rotation.x=still?0:-.31*Math.sin(t*7.91)*Math.exp(-t*1.63)
    sign.rotation.z=still?0:.052*(1-smooth(.066,1.294,t))*Math.sin(9.2*t)
  }
  return {root,swing,pedestal}
}
