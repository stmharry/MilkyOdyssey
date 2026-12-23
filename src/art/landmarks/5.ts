import type { Landmark, Prop } from '../contracts.ts'
import { Craft, around, finish, random, sin, cos, TAU, PI } from './craft.ts'
import { dais } from './dais.ts'
import { tint } from '../mesh.ts'

const ash=0x282036,basalt=0x58415f,coal=0x180f26,wine=0x6c193e,briar=0x9b2542
const scarlet=0xeb3451,pink=0xff70a2,magma=0xff5428,fire=0xffc150

// Fracture the front faces of fluted basalt into a broken seam of hot rock.
function shard(b:Craft,l:Craft,x:number,z:number,r:number,h:number,lean:number) {
  const section=[[-.09,.83],[.18,1],[.39,.89],[.45,.91],[.56,.85],[.73,.77],[.89,.53],[1,.001]]
  const point=(j:number,a:number,d=1)=> {
    const [y,w]=section[j]
    return around(a,w*r*d,h*y,x+lean*y*y,z)
  }
  // Ash gathers under each shelf while the exposed lip catches sunset.
  const strata=[ash,0x3e2d48,basalt,ash,0x77516a,0x513248,0x965167,0xcc7660]
  b.rings(7,7,(v,_,a)=>point(Math.round(v*7),a),
    (_,__,___,v,u)=>tint(strata[Math.round(v*7)],.83+.31*cos(u*TAU*3+x)+.12*sin(14*v+z)))
  for(const s of [-1,1]){
    const path=[0,.18,.49,.16,.53,.38,.61]
    for(let j=1;j<7;j++){
      const p=l.positions.length/3
      for(const [k,t] of [[j-1,0],[j-1,.087],[j,.087],[j,0]]){
        const u=path[k]+(k?.09*sin(k*1.32+x+s):0)+t*(.68+.37*cos(k*2.3+z))
        const a=point(k,0,1.016), d=point(k,s*TAU/7,1.016)
        l.vertex(a[0]+(d[0]-a[0])*u,a[1],a[2]+(d[2]-a[2])*u,k%3 ? magma : fire)
      }
      if(s===1) l.quad(p,p+1,p+2,p+3)
      else l.quad(p+3,p+2,p+1,p)
    }
  }
}

function flower(b:Craft,l:Craft,x:number,y:number,z:number,r:number,n=8) {
  // Broad turned petals taper to hooks around the molten seed pod.
  for(let j=0;j<n*2;j++) {
    const a=j*PI/n, d=j%2 ? 1 : .72
    const curl=.27+.16*sin(2.4*j+x),blush=.83+.21*cos(j*2.11+z)
    const rows=[[0,-.34,.06],[.31,-.22,.19],[.67,.09,.24],[.84,.31,.13],[.96,.4,.08],[1.13,.27,.001]]
    b.rings(5,8,(v,_,angle)=>{
      const [u,h,w]=rows[Math.round(v*5)]
      const t=-w*r*sin(angle)
      const turn=a+v*curl,flute=.34*cos(angle)+.13*cos(3*angle)
      return around(turn,u*r*d,y+(h+(1-d)*v*1.6+w*flute)*r,
        x+t*cos(turn),z-t*sin(turn))
    },(_,__,___,v,u)=>tint([coal,wine,briar,scarlet,j%2 ? scarlet : pink,wine][Math.round(v*5)],
      blush*(1.12+.4*cos(u*TAU)+.24*cos(3*u*TAU))))
    if(j%2===0){
      const p=around(a,.26*r,y+.69*r,x,z)
      b.sweep([[x,y,z,r*.025],[...p,r*.016]],scarlet,fire,5,1)
      l.stack(p[0],p[2],[[p[1]-.115*r,.001,magma],[p[1],.051*r,fire],[p[1]+.115*r,.001,0xffef9d]],5)
    }
  }
  l.oval([x,y+.14*r,z],[.31*r,.48*r,.31*r],(_,h)=>tint(magma,1.3+(h-y)/r),undefined,10)
}

function thorn(b:Craft,x:number,z:number,h:number,s:number,r:number) {
  b.sweep([[x,-.4,z,r],[x+s*.42*r,h*.32,z,r*.81],[x+s*.15*r,h*.64,z-.21*r,r*.6],
    [x-s*r,h*.87,z,r*.39],[x-s*r*2.7,h,z+.28*r,.008]],ash,briar,10,4,.11)
  for(let j=0;j<6;j++){
    const t=.19+j*.093,u=x+.23*s*r
    b.sweep([[u,h*t,z,.32*r],[u+s*r,h*(t+.011),z,.25*r],
      [u+s*(1.49+.51*cos(j*2))*r,h*(t+.086),z+.14*r,.003]],wine,pink,6,2)
  }
}

export function landmark(kind:Landmark,seed=5):Prop {
  if(kind==='altar') return dais('thorn',0x51364b,coal,0xb74548,magma)
  const b=new Craft(),l=new Craft(),rng=random(seed)
  if(kind==='monument') {
    for(let i=0;i<15;i++){
      const a=i*TAU/15
      shard(b,l,4.51*sin(a),4.51*cos(a),rng(.82,1.46),rng(4,12),1.12*sin(a))
    }
    shard(b,l,0,0,4.16,17.76,-.74)
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      b.sweep([[...around(a,2.67,-.75),1.52],[...around(a+.9,3.17,9),1.41],
        [...around(a+1.91,1.81,16),1.44],[...around(a+2.74,2.16,21),1.19],
        [...around(a+3.12,1.36,25),.82]],coal,briar,11,5,.15)
      for(let k=0;k<4;k++){
        const t=a+1.98+k*.31,y=16+k*2.02
        b.sweep([[...around(t,1.98,y),.61],[...around(t+.05,3.56,y+.24),.44],
          [...around(t+.28,4.29,y+1.7),.004]],wine,scarlet,7)
      }
    }
    for(const s of [-1,1]) {
      thorn(b,s*3.61,0,21.36,s,1.36)
      b.sweep([[s*3,8,0,.84],[s*5,11,1,.59],[s*6,15,2,.38]],wine,briar)
      flower(b,l,s*6,15.37,2,2.41,6)
    }
    flower(b,l,0,26,0,7.34,12)
  } else if(kind==='ruin'){
    for(let j=-1;j<=1;j++) shard(b,l,j*1.16,-.24,rng(.68,.92),rng(3.15,6.13),j*.77)
    const h=rng(5.31,8.34)
    thorn(b,-.37,.5,h,-1,.81)
    flower(b,l,.39,h*.8,.57,1.66)
  } else if(kind==='portal'){
    for(const s of [-1,1]){
      shard(b,l,3.55*s,0,.93,7.56,s*.51)
      thorn(b,3*s,.42,6.59,s,.85)
      b.sweep([[s*3,3.98,.4,.39],[s*2.43,4.91,0,.44],[0,5.57,0,.31],
        [-s*1.23,6.28,0,.005]],coal,scarlet)
    }
    flower(b,l,0,5.86,.16,1.88,10)
    l.jewel([0,4.96,.12],.29,1.16,fire)
  } else {
    shard(b,l,0,0,.59,1.27,0)
    flower(b,l,0,1.32,0,.65)
    l.jewel([0,1.82,0],.104,.47,fire)
  }
  return finish(b,l)
}
