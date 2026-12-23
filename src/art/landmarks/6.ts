import type { Landmark, Prop } from '../contracts.ts'
import { Craft, around, finish, random, sin, cos, TAU, PI } from './craft.ts'
import { dais } from './dais.ts'

const night=0x171d49,ink=0x3c3275,iris=0x8063d1,china=0xe5e4ff,bronze=0xad6442
const gilt=0xffc961,pale=0xfff6b2,star=0x91f6ff

function plinth(b:Craft,x:number,z:number,y:number,r:number) {
  const grounded = y>0 && y<1
  if(!grounded) b.stack(x,z,[[y-1.21*r,.001,iris],[y-.61*r,.46*r,ink],[y-.54*r,.63*r,night],
    [y-.32*r,.81*r,ink],[y-.28*r,.85*r,gilt],[y-.23*r,.85*r,bronze],[y-.15*r,r,night]],24)
  b.stack(x,z,[[grounded ? -.17 : y-.15*r,r,night],
    [y-.08*r,r,iris],[y-.055*r,1.01*r,gilt],[y,r,china],[y,.93*r,china],
    [y,.9*r,gilt],[y,.84*r,night],[y,.001,ink]],24)
  for(let i=0;i<12;i++) {
    const a=i*TAU/12
    if(!grounded) b.jewel(around(a,.61*r,y-.48*r,x,z),.104*r,r*(i%3 ? .46 : .94),i%3 ? iris : gilt,4)
    b.box(around(a,.75*r,y+.012*r,x,z),[.057*r,.029*r,.26*r],gilt,[0,a,0])
  }
}

function spire(b:Craft,l:Craft,x:number,y:number,z:number,r:number,h:number) {
  b.stack(x,z,[[y,r,night],[y+.09*h,r,ink],[y+.11*h,r*.89,gilt],
    [y+.17*h,r*.72,bronze],[y+.21*h,r*.73,china],[y+.66*h,r*.69,0xb3ace5],
    [y+.69*h,r*.83,gilt],[y+.77*h,r*.87,night],[y+.82*h,r*.63,iris],
    [y+.91*h,r*.34,gilt],[y+h,.001,bronze]],8)
  for(let i=0;i<4;i++){
    const a=i*PI/2
    b.box(around(a,r*.693,y+.43*h,x,z),[r*.31,h*.47,r*.11],night,[0,a,0])
    l.jewel(around(a,r*.76,y+.51*h,x,z),r*.117,.22*h,star,4)
  }
}

// A clock face made of open concentric rails and enamel hour markers.
function dial(b:Craft,x:number,y:number,z:number,r:number,n:number) {
  b.hoop([x,y,z],r,.065*r,gilt,48)
  b.hoop([x,y,z],r*.78,.022*r,china,48)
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
      orbit.oval([3.68*sin(a),3.68*cos(a),0],[.41,.41,.41],i%2 ? gilt : iris)
    }
    const moons=new Craft()
    for(const s of [-1,1]) {
      plinth(moons,s*7.56,0,0,1.71)
      moons.jewel([s*7.56,1.57,0],.51,2.47,gilt)
    }
    return finish(b,l,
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
