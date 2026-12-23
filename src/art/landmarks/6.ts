import type { Landmark, Prop } from '../contracts.ts'
import { Craft, around, finish, random, sin, cos, TAU, PI } from './craft.ts'
import { dais } from './dais.ts'

const night=0x171d49,ink=0x3c3275,iris=0x8063d1,china=0xe5e4ff,bronze=0xad6442
const gilt=0xffc961,pale=0xfff6b2,star=0x91f6ff
const limestone=0xead5bc, patina=0x488382, shadow=0x283650

// A turned bell under each floating plate. The flutes run across the shoulder
// into a brass throat, leaving the centre of the tower open below the finial.
function bell(b:Craft,x:number,z:number,y:number,r:number,sides:number){
  const rows=[
    [-1.21,.002,gilt],[-1.12,.13,bronze],[-1.01,.14,patina],[-.97,.22,gilt],
    [-.91,.22,bronze],[-.88,.17,night],[-.78,.23,patina],[-.65,.48,shadow],
    [-.61,.53,gilt],[-.56,.53,bronze],[-.53,.48,night],[-.33,.48,shadow],
    [-.3,.83,bronze],[-.265,.91,gilt],[-.22,.93,patina],[-.15,1,night],
  ]
  b.rings(rows.length-1,sides,(v,u,a)=>{
    const [h,d]=rows[Math.round(v*(rows.length-1))]
    const flute=h>=-.88&&h<=-.65&&Math.round(u*sides)%2===0
    return around(a,(d+(flute?.054:0))*r,y+h*r,x,z)
  },(_,__,___,v,u)=>{
    const [h,,color]=rows[Math.round(v*(rows.length-1))]
    return h>=-.88&&h<=-.65&&Math.round(u*sides)%2===0 ? gilt : color
  })
}

// The exposed wheel advances one tooth per second. It sits in the recess
// between the bell and the cornice, inside the path of both satellites.
function escapement(y:number,r:number){
  const b=new Craft()
  b.stack(0,0,[[y-.53*r,.46*r,night],[y-.53*r,.62*r,bronze],[y-.5*r,.69*r,gilt],
    [y-.39*r,.69*r,patina],[y-.37*r,.71*r,gilt],[y-.34*r,.71*r,bronze]],36)
  for(let i=0;i<36;i++){
    const a=i*TAU/36
    b.box(around(a,.72*r,y-.442*r),[.065*r,.117*r,.12*r],i%3?bronze:gilt,[0,a,0])
  }
  return b
}

function plinth(b:Craft,x:number,z:number,y:number,r:number) {
  const grounded=y>0&&y<1
  const sides=grounded||r>2?24:12
  if(!grounded)bell(b,x,z,y,r,sides)
  const h=grounded?y+.12:.15*r
  b.stack(x,z,[[grounded?-.17:y-h,r,night],[y-h*.76,r,bronze],
    [y-h*.68,.972*r,gilt],[y-h*.59,.972*r,shadow],[y-h*.26,.972*r,patina],
    [y-h*.22,1.01*r,gilt],[y,r,limestone],[y,.93*r,china],
    [y,.9*r,gilt],[y,.84*r,night],[y,.001,ink]],sides)
  for(let i=0;i<12;i++) {
    const a=i*TAU/12
    b.box(around(a,.75*r,y+.012*r,x,z),[.057*r,.029*r,.26*r],gilt,[0,a,0])
    // Shallow folded fans in the recessed frieze.
    const k=b.positions.length/3
    b.vertex(...around(a,1.002*r,y-.65*h,x,z),bronze)
    for(const s of [-2,-1,0,1,2])b.vertex(...around(a+s*.118,.982*r,y-h*(s%2?.43:.24),x,z),
      s%2?bronze:limestone)
    for(let j=1;j<=4;j++)b.indices.push(k,k+j+1,k+j)
  }
}

function spire(b:Craft,l:Craft,x:number,y:number,z:number,r:number,h:number) {
  b.stack(x,z,[[y,r,night],[y+.075*h,r,shadow],[y+.09*h,.98*r,bronze],
    [y+.105*h,.98*r,gilt],[y+.132*h,.77*r,patina],[y+.17*h,.74*r,shadow],
    [y+.19*h,.82*r,limestone],[y+.22*h,.71*r,china],[y+.61*h,.65*r,limestone],
    [y+.64*h,.71*r,china],[y+.65*h,.79*r,bronze],[y+.68*h,.83*r,gilt],
    [y+.74*h,.87*r,shadow],[y+.765*h,.89*r,bronze],[y+.78*h,.78*r,gilt],
    [y+.84*h,.55*r,patina],[y+.91*h,.29*r,shadow],[y+.93*h,.31*r,gilt],[y+h,.001*r,bronze]],8)
  // A pointed enamel window with a raised gold arris on either side.
  for(let i=0;i<4;i++){
    const a=i*PI/2
    const k=b.positions.length/3
    for(const [level,w,d] of [[.19,.015,.81],[.28,.42,.635],[.54,.36,.596],[.631,.01,.69]]){
      for(const s of [-1,0,1]){
        b.vertex(...around(a+w*s,r*(d+(s?0:.3*w)),y+h*level,x,z),s?patina:night)
      }
    }
    for(let j=k;j<k+9;j+=3){
      b.quad(j,j+1,j+4,j+3)
      b.quad(j+1,j+2,j+5,j+4)
    }
    for(const s of [-1,1]){
      const p=around(a+s*.36,r*.63,y+.54*h,x,z)
      b.beam(p,around(a,r*.74,y+.637*h,x,z),r*.046,gilt,r*.026,3)
    }
    l.jewel(around(a,r*.756,y+.476*h,x,z),r*.112,.205*h,star,4)
  }
}

// A clock face made of open concentric rails and enamel hour markers.
function dial(b:Craft,x:number,y:number,z:number,r:number,n:number) {
  const sides=r>2?48:24
  b.hoop([x,y,z],r,.065*r,gilt,sides)
  b.hoop([x,y,z],r*.78,.022*r,china,sides)
  b.arch([x,y,z],.83*r,.96*r,.093*r,12,ink,0,TAU,.082)
  for(let i=0;i<n;i++){
    const a=TAU*i/n,large=i%(n/12)===0
    b.box([x+sin(a)*.89*r,y+cos(a)*.89*r,z+.047*r],
      [r*(large ? .046 : .019),r*(large ? .32 : .067),.041*r],large ? gilt : china,[0,0,-a])
    if(large) b.box([x+sin(a)*.727*r,y+cos(a)*.727*r,z+.05*r],[.061*r,.061*r,.051*r],pale,[0,0,PI/4-a])
  }
}

function pointer(r:number,c:number) {
  const b=new Craft()
  b.beam([0,-.28*r,0],[0,r,0],.066*r,c,.003,5)
  b.jewel([0,r*.79,0],.079*r,.36*r,c,4)
  b.hoop([0,-.33*r,0],.115*r,.033*r,c,12)
  return b
}

export function landmark(kind:Landmark,seed=6):Prop {
  if(kind==='altar') return dais('clock',0x585298,night,gilt,star)
  const b=new Craft(),l=new Craft(),rng=random(seed)
  if(kind==='monument') {
    plinth(b,0,0,.68,5.96)
    plinth(b,0,0,10.72,5.74)
    for(let i=0;i<8;i++) {
      const a=(i+.5)*TAU/8
      const [x,,z]=around(a,4.89,0)
      spire(b,l,x,.66,z,.68,i%2 ? 4.11 : 3.02)
    }
    for(const s of [-1,1]){
      spire(b,l,s*4.27,10.68,0,.97,8.75)
      b.sweep([[s*3.89,10.56,0,.76],[s*7.86,14.77,0,.47],
        [s*9.23,19.82,0,.25],[s*8.44,24.61,0,.016]],ink,gilt,9,5)
      l.jewel([s*8.44,24.61,0],.39,1.69,star)
    }
    dial(b,0,21,0,7.89,60)
    b.hoop([0,21,0],4.63,.17,iris,64)
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      b.beam([sin(a)*4.63,21+cos(a)*4.63,0],[sin(a)*6.21,21+cos(a)*6.21,0],.14,gilt,.065)
      l.jewel([sin(a)*4.64,21+cos(a)*4.64,0],.19,.69,pale)
    }
    b.jewel([0,30.19,0],1.39,5.25,gilt,4)
    l.jewel([0,30.19,1.06],.59,2.14,star,4)
    l.oval([0,21,0],[1.41,1.41,1.41],star,undefined,20)
    l.jewel([0,2.44,0],.68,3.19,star)
    const orbit=new Craft()
    orbit.hoop([0,0,0],3.99,.18,gilt,48)
    orbit.hoop([0,0,0],3.45,.09,china,48)
    for(let i=0;i<5;i++) {
      const a=i*TAU/5
      orbit.oval([3.68*sin(a),3.68*cos(a),0],[.41,.41,.41],i%2 ? gilt : iris,undefined,8)
    }
    const moons=new Craft()
    for(const s of [-1,1]) {
      plinth(moons,s*7.56,0,0,1.71)
      moons.jewel([s*7.56,1.57,0],.51,2.47,gilt)
    }
    return finish(b,l,
      {shape:escapement(10.72,5.74),motion:(m,t)=>{
        const step=Math.floor(t),f=Math.min(1,(t-step)*4)
        m.rotation.y=-(step+f*f*(3-2*f))*TAU/36
      }},
      {shape:orbit,motion:(m,t)=>{m.position.y=21;m.rotation.set(.54,t*.32,.43)}},
      {shape:moons,motion:(m,t)=>{m.position.y=6.14+.49*sin(t);m.rotation.y=t*.08}},
      {shape:pointer(6.81,pale),motion:(m,t)=>{m.position.set(0,21,1.05);m.rotation.z=.79-t*.14}})
  }
  if(kind==='ruin') {
    const h=rng(4.41,7.02)
    spire(b,l,-1.36,0,-.24,.69,h)
    plinth(b,1.11,.38,.27,1.41)
    const floating=new Craft()
    plinth(floating,1.11,.38,0,1.32)
    dial(floating,1.11,1.3,.38,1.27,24)
    l.jewel([1.11,h,.38],.35,1.23,star)
    return finish(b,l,{shape:floating,motion:(m,t)=>{m.position.y=h-1.31+.27*sin(t+seed)}})
  }
  if(kind==='portal'){
    for(const s of [-1,1]){
      spire(b,l,s*3,-.2,0,.96,7.81)
      b.arch([0,3.86,0],2.65,3.13,.69,7,china,s<0 ? -PI/2 : 0,s<0 ? 0 : PI/2)
    }
    b.hoop([0,6.83,0],1.65,.12,gilt)
    l.jewel([0,6.83,.58],.41,1.48,star)
    const wheel=new Craft()
    dial(wheel,0,0,0,1.41,36)
    return finish(b,l,{shape:wheel,motion:(m,t)=>{m.position.set(0,6.83,.52);m.rotation.z=-.21*t}})
  }
  plinth(b,0,0,.51,.73)
  dial(b,0,1.29,0,.69,24)
  l.jewel([0,1.29,0],.21,.77,star)
  const orbit=new Craft()
  orbit.hoop([0,0,0],.46,.051,gilt)
  orbit.oval([0,.46,0],[.09,.09,.09],pale)
  return finish(b,l,{shape:orbit,motion:(m,t)=>{m.position.y=1.29;m.rotation.set(.35,t*1.46,t*.85)}})
}
