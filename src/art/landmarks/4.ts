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
  function skin(powder:boolean){
    b.rings(rows.length-1,32,(v,_,a)=>{
      const [d,h]=rows[Math.round(v*(rows.length-1))]
      const f=d/Math.max(Math.abs(cos(a)),Math.abs(sin(a)))
      const curve=.21*(sin(2*a)**6)*d*d
      return around(a,f*r*(powder ? .945 : 1),y+r*(h+curve+(powder ? .083 : 0)),x,z)
    },(_,__,___,v)=>powder ? v<.4 ? frost : snow : rows[Math.round(v*(rows.length-1))][2])
  }
  skin(false)
  skin(true)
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
  b.stack(x,z,[[y,r*.26,navy],[y+r*.57,r*.15,gold],[y+r*.71,r*.24,red],[y+r*1.29,.001,gold]])
}

function falls(b:Craft,x:number,z:number,h:number,r:number) {
  b.rock([x,h*.54,z],[r,h*.67,r],(_,y)=>tint(slate,.69+.46*y/h),undefined,1)
  b.rock([x,h,z],[r*1.17,.23*h,r*1.18],snow)
  for(let i=-5;i<=5;i++){
    const t=i/6,k=.11*r*(1+.24*cos(i*3)),u=x+r*t,d=z+.88*r*Math.sqrt(1-t*t)
    const y=h*(1.08+.06*sin(i*4))
    b.stack(u,d,[[-.24,k*1.37,navy],[.22*h,k*1.17,ice],[y*.78,k,frost],[y,k,ice],
      [y+.08*r,.01,snow]],6)
    b.jewel([u,h*.84,d+k*1.07],k*.77,h*(.33+.18*cos(i)),i%2 ? frost : snow,5)
    b.rock([u,.12,d+.15*r],[.25*r,.27*r,.23*r],frost)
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
