import type { Landmark, Prop } from '../contracts.ts'
import { Craft, around, finish, random, sin, cos, TAU } from './craft.ts'
import { dais } from './dais.ts'
import { tint } from '../mesh.ts'

const navy=0x253755,slate=0x566485,ice=0x72ccef,frost=0xc5f6ff,snow=0xfff8ed
const lacquer=0xa22d30,red=0xe35637,gold=0xf4b655,amber=0xffdf85

// A hipped roof. The snow thickens at its swept corners.
function eaves(b:Craft,x:number,z:number,y:number,r:number) {
  const rows=[
    [.08,-.05,navy],[.91,-.04,lacquer],[1,.035,gold],[1,.09,navy],
    [.82,.14,slate],[.48,.24,navy],[.22,.51,slate],[.03,.62,gold]
  ]
  b.rings(rows.length-1,32,(v,_,a)=>{
    const [d,h]=rows[Math.round(v*(rows.length-1))]
    const f=d/Math.max(Math.abs(cos(a)),Math.abs(sin(a)))
    return around(a,f*r,y+r*(h+.21*(sin(2*a)**6)*d*d),x,z)
  },(_,__,___,v)=>rows[Math.round(v*(rows.length-1))][2])
  // A windward blue cut under the snow. Let the leeward corners carry
  // more powder and leave a broken line of exposed tile above the gold.
  const cover=[[.79,.13,slate],[.944,.152,frost],[.913,.206,snow],[.49,.323,snow],
    [.23,.588,snow],[.014,.7,snow]]
  b.rings(cover.length-1,32,(v,_,a)=>{
    const [d,h]=cover[Math.round(v*(cover.length-1))]
    const drift=.031*sin(3*a+y)+.019*sin(7*a-z)-.024*sin(a)
    const f=d*(1+drift)/Math.max(Math.abs(cos(a)),Math.abs(sin(a)))
    return around(a,f*r,y+r*(h+d*d*(.21*sin(2*a)**6+.31*drift)),x,z)
  },(_,__,___,v,u)=>tint(cover[Math.round(v*(cover.length-1))][2],.94+.08*cos(TAU*u*3+y)))
  for(const s of [-1,1]) for(const t of [-1,1]){
    b.beam([x+.73*r*s,y+.21*r,z+.73*r*t],[x+s*r*1.06,y+.45*r,z+t*r*1.06],.056*r,gold,.008,6)
    b.jewel([x+.88*r*s,y-.02*r,z+.88*r*t],.053*r,.38*r,gold)
  }
}

function shrine(b:Craft,l:Craft,x:number,z:number,y:number,r:number,floors:number) {
  for(let i=0;i<floors;i++){
    const h=r*.92
    b.box([x,y+h*.5,z],[r*1.17,h,r*1.17],lacquer)
    for(let j=0;j<4;j++){
      const a=j*TAU/4
      for(let k=-2;k<=2;k++){
        const u=r*.198*k
        const p=around(a,.6*r,y+h*.54,x+u*cos(a),z-u*sin(a))
        b.box(p,[r*.185,h*.74,r*.038],navy,[0,a,0])
        l.box(around(a,.63*r,y+h*.54,x+u*cos(a),z-u*sin(a)),[r*.11,h*.53,r*.013],amber,[0,a,0])
      }
    }
    for(const s of [-1,1]) for(const t of [-1,1]) b.pillar([x+r*.61*s,y+h*.5,z+r*.61*t],r*.079,r*.064,h,red,8)
    eaves(b,x,z,y+h,r)
    y+=h+r*.23
    r*=.82
  }
  // Eight upturned bronze petals cradle the flame on the central spire.
  if(floors===4){
    b.rings(3,32,(t,_,a)=>{
      const petal=(1+cos(8*a))*.5
      const width=[.14,.27,.29+.124*petal,.16][3*t]
      const lift=[.45,.57,.64+.221*petal,.62][3*t]
      return around(a,r*width,y+r*lift,x,z)
    },(_,__,___,t)=>[navy,lacquer,gold,red][3*t])
  }
  b.stack(x,z,[[y,r*.26,navy],[y+r*.57,r*.15,gold],[y+r*.71,r*.24,red],[y+r*1.29,.001,gold]])
}

function falls(b:Craft,x:number,z:number,h:number,r:number) {
  // Glacial plinth. Broad blue fractures plunge between the ribs,
  // with ledges of white ice catching the light below each pagoda.
  const rows=[[-.14,.98,navy],[.08,1.04,slate],[.24,.94,0x4278a4],[.37,.89,ice],
    [.41,.86,0x3985a9],[.79,.82,ice],[.94,.92,frost],[1,.98,ice],
    [1.04,1.09,frost],[1.13,1.03,snow],[1.19,.68,snow],[1.19,.016,snow]]
  b.rings(rows.length-1,36,(t,_,a)=>{
    const [v,d]=rows[Math.round(t*(rows.length-1))]
    const cleft=.12*sin(7*a+x+v*.56)+.081*cos(13*a+h)+.053*sin(3*a+v*4)
    const fall=.081*sin(3*a+h)+.043*cos(a*9+x)
    const bend=1-t**4
    return around(a,r*(d+bend*cleft),h*(v+bend*fall),x+.06*r*sin(v*6),z)
  },(_,__,___,t,u)=>{
    const a=u*TAU
    const light=.875+.25*sin(7*a+x)+.15*cos(13*a+h)
    return tint(rows[Math.round(t*(rows.length-1))][2],t>.76?.95:light)
  })
  for(let i=-4;i<=4;i++){
    const a=.326*i,k=r*(.17+.09*cos(9*a+h))
    const foot=around(a,.976*r,.037*h,x,z)
    b.rock(foot,[k,k*1.79,k*1.19],(_,y)=>tint(frost,Math.max(.32,.61+.31*y/k)),[.48,a,.67*sin(i+x)])
  }
}

export function landmark(kind:Landmark,seed=4):Prop {
  if(kind==='altar') return dais('snow',0x85abc5,navy,0xf3c68e,frost)
  const b=new Craft(),l=new Craft(),rng=random(seed)
  if(kind==='monument'){
    falls(b,0,-.57,10.41,4.54)
    b.box([0,12.12,-.57],[8.43,1.11,7.95],navy)
    b.box([0,12.71,-.57],[8.62,.38,8.3],snow)
    shrine(b,l,0,-.57,12.85,4.79,4)
    for(const s of [-1,1]) {
      falls(b,s*3.66,1.51,6.47,1.69)
      shrine(b,l,s*3.66,1.51,7.61,1.83,2)
    }
  } else if(kind==='ruin'){
    falls(b,-.37,-.36,rng(3.41,7.92),1.79)
    for(const s of [-1,1]) {
      const x=s*1.01,h=rng(1.56,3.16)
      b.pillar([x,h/2,1.27],.28,.21,h,red)
      eaves(b,x,1.27,h,.68)
      l.oval([x,h-.37,1.53],[.17,.26,.16],amber)
    }
  } else if(kind==='relic'){
    b.stack(0,0,[[-.1,.67,navy],[.18,.62,slate],[.24,.55,snow],[.33,.41,gold],[.94,.24,lacquer],
      [1.02,.48,gold],[1.11,.41,navy],[1.11,.001,navy]])
    for(const s of [-1,1]) for(const t of [-1,1]) b.pillar([s*.25,1.43,t*.25],.048,.044,.68,lacquer,6)
    l.oval([0,1.39,0],[.248,.31,.248],amber)
    eaves(b,0,0,1.76,.49)
  } else {
    for(const s of [-1,1]) {
      const x=s*3
      b.stack(x,0,[[-.19,.87,navy],[.65,.79,slate],[.83,.62,snow],[.94,.66,gold],[1,.53,navy],
        [1.14,.51,red],[4.52,.44,lacquer],[4.64,.56,gold],[5.54,.56,red],[5.61,.79,navy]])
      for(const z of [-.65,.65]){
        b.beam([x,5.11,z],[x,3.98,z],.027,gold)
        l.oval([x,3.88,z],[.28,.45,.28],amber)
        b.jewel([x,3.39,z],.12,.42,red)
      }
      eaves(b,x,0,5.55,1.47)
    }
    b.box([0,4.46,0],[8.51,.42,.65],lacquer)
    b.box([0,4.72,0],[8.73,.13,.78],gold)
    b.box([0,5.45,0],[7.28,.39,.98],navy)
    eaves(b,0,0,5.68,2.49)
    l.jewel([0,5.09,.54],.39,1,amber)
  }
  return finish(b,l)
}
