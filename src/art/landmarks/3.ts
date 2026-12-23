import type { Landmark, Prop } from '../contracts.ts'
import { Craft, around, finish, random, sin, cos, TAU, PI } from './craft.ts'
import { tint } from '../mesh.ts'
import { dais } from './dais.ts'

const chalk=0xffe3bd,stone=0x88a7aa,deep=0x234560,copper=0xba704b,brass=0xf4bb68
const green=0x37b4a0,patina=0x135a6a,coral=0xf5636e,shell=0xffb37b,pearl=0xbffff8

function column(b:Craft,x:number,z:number,r:number,y:number,h:number) {
  const profile=[[y,r,deep],[y+r*.37,r,stone],[y+r*.52,r*.73,chalk],
    [y+r*.62,r*.73,copper],[y+r*.7,r*.65,brass],[y+h-r*.63,r*.58,stone],
    [y+h-r*.58,r*.73,brass],[y+h-r*.46,r*.73,copper],[y+h-r*.12,r,chalk],[y+h,r,stone],
    [y+h,.001,stone]]
  // Alternate light and oxidised flutes. The tiny belfry shafts need
  // fewer facets than the tall columns on either side of the dial.
  const sides=r<.4?6:10
  b.rings(profile.length-1,sides,(v,u,a)=>{
    const i=Math.round(v*(profile.length-1)),[h,w]=profile[i]
    const groove=i===4||i===5 ? .046*(1-cos(u*PI*sides)) : 0
    return around(a,w*(1-groove),h,x,z)
  },(_,__,___,v,u)=>{
    const i=Math.round(v*(profile.length-1))
    const light=i===4||i===5 ? .83+.29*cos(u*PI*sides) : .95+.07*cos(u*TAU*3)
    return tint(profile[i][2],light)
  })
}

function cupola(b:Craft,l:Craft,x:number,z:number,r:number,y:number) {
  const roof=[[y,.001,deep],[y,r,deep],[y+.1*r,1.08*r,brass],[y+.16*r,1.05*r,copper],
    [y+.23*r,r,patina],[y+.51*r,.94*r,green],[y+.75*r,.81*r,green],
    [y+.94*r,.61*r,0x74d5ae],[y+1.1*r,.28*r,patina],[y+1.22*r,.14*r,brass],
    [y+1.42*r,.04*r,copper],[y+1.43*r,.001,brass]]
  b.rings(roof.length-1,24,(v,_,a)=>{
    const [h,w]=roof[Math.round(v*(roof.length-1))]
    return around(a,w,h,x,z)
  },(_,__,___,v,u)=>{
    const j=Math.round(v*(roof.length-1)),i=Math.round(u*24)
    return tint(roof[j][2],j>=4&&j<=8?(i%2?1.29:.64)+.13*cos(i*7+j*2):1)
  })
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    b.sweep([[...around(a,r,y+.17*r,x,z),r*.039],[...around(a,.936*r,y+.52*r,x,z),r*.029],
      [...around(a,.64*r,y+.925*r,x,z),r*.023],[...around(a,.13*r,y+1.22*r,x,z),.01]],copper,brass,4,2)
  }
  l.oval([x,y+1.47*r,z],[.11*r,.14*r,.11*r],pearl,undefined,8)
}

function fan(b:Craft,l:Craft,x:number,z:number,h:number) {
  for(let i=-2;i<=2;i++){
    const d=h*(1-.09*Math.abs(i)), X=x+i*.19*h,Z=z+.16*h*sin(i*4)
    b.sweep([[x,-.1,z,.098*h],[x+i*.05*h,.26*d,z,.06*h],[X,.71*d,Z,.046*h],
      [X+i*.022*h,d,Z,.025*h]],coral,shell,5,2)
    for(const s of [-1,1]){
      const p=X+s*.125*h
      b.sweep([[X,.65*d,Z,.035*h],[p,.77*d,Z,.029*h],[p,.89*d,Z,.009*h]],coral,shell,4,1)
    }
    l.oval([X+i*.022*h,d,Z],[.043*h,.04*h,.043*h],pearl,undefined,5)
  }
}

export function landmark(kind:Landmark,seed=3):Prop {
  if(kind==='altar') return dais('shell',0x719baf,0x214763,0xf9cb84,pearl)
  const b=new Craft(),l=new Craft(),rng=random(seed)
  if(kind==='monument'){
    b.stack(0,0,[[-.4,5.31,deep],[1,5.31,patina],[1.42,4.95,stone],[1.54,5,brass],
      [1.56,3.91,deep],[8.6,3.78,deep],[9,4.91,stone],[9.31,5.09,chalk],[9.6,5.06,brass],
      [9.73,4.73,patina],[11,4.3,green],[11.73,3.45,brass],[12,3.29,deep],[18.4,3.28,patina],
      [18.7,3.34,brass],[19.09,3.54,chalk],[19.25,3.29,deep],[22.23,2.98,deep]],32)
    for(let i=0;i<16;i++){
      const a=(i+.5)*TAU/16
      const [x,,z]=around(a,4.41,0)
      column(b,x,z,.6,1.52, i===3 || i===13 ? 3.95 : 7.38)
      column(b,sin(a)*3.48,cos(a)*3.48,.35,11.71,6.87)
      b.box(around(a,3.14,20.76),[.74,3.08,.63],chalk,[0,a,0])
      l.oval(around(a+PI/16,3.17,20.67),[.19,1,.19],pearl,[0,a+PI/16,0],7)
      if(i%4===0) fan(b,l,sin(a)*5,cos(a)*5,2.68)
    }
    for(let j=0;j<2;j++){
      const y=j ? 17.38 : 7.67,r=j ? 3.59 : 4.48
      for(let i=0;i<16;i++){
        const a=i*TAU/16
        for(const s of [-1,1]){
          const end=a+.145*s
          b.beam(around(a,r,y+.52),around(end,r,y),.147,brass,.171,6)
        }
        l.jewel(around(a,r,y+.14),.117,.48,pearl)
      }
    }
    cupola(b,l,0,0,4.45,22)
    for(const s of [-1,1]){
      const x=s*4.67
      column(b,x,2.59,1.1,-.31,13.52)
      for(let j=0;j<6;j++) {
        const a=j*TAU/6
        column(b,x+.83*sin(a),2.59+.83*cos(a),.21,13.18,2.53)
      }
      cupola(b,l,x,2.59,1.51,15.6)
    }
    b.arch([0,5.48,4.32],2.03,2.62,1.01,17,chalk)
    b.arch([0,5.48,4.88],2.11,2.22,.14,25,copper)
    for(const s of [-1,1]) column(b,s*2.32,4.32,.55,-.21,5.77)
  } else if(kind==='relic'){
    column(b,0,0,.61,-.13,1.12)
    for(let i=-3;i<=3;i++) {
      const a=i*.41
      b.oval([sin(a)*.27,1.21+.17*cos(a),-.21],[.13,.48,.10],i%2 ? green : brass,[0,0,-a],9)
    }
    b.stack(0,0,[[.91,.24,patina],[1.14,.65,green],[1.19,.66,brass],[1.16,.001,patina]])
    l.oval([0,1.48,.16],[.37,.37,.37],pearl,undefined,16)
  } else {
    const gate=kind==='portal',w=gate ? 3 : 1.65,h=gate ? 3.27 : rng(3.79,6.44),r=gate ? .77 : .58
    const top=h+w+r*.5
    for(const s of [-1,1]) {
      column(b,s*w,0,r,-.2,h+.24)
      fan(b,l,s*(w+(gate ? .61 : .16)),.48,gate ? 2.82 : rng(1.06,1.81))
      if(gate) cupola(b,l,s*w,0,.94,top+.32)
    }
    b.arch([0,h,0],w-r*.52,w+r*.52,1,19,chalk)
    b.arch([0,h,.52],w-r*.49,w-r*.28,.16,21,green)
    for(const s of [-1,1]) b.box([0,top+.09,s*.51],[w*2+1.28,.42,.26],stone)
    b.box([0,top-.05,0],[2*w+1.09,.29,.84],patina)
    for(let i=-3;i<=3;i++) {
      const x=i*w/3
      const y=h+Math.sqrt((w+r*.35)**2-x*x)
      if(top-y>.16) b.box([x,(y+top)/2,0],[.28,top-y,.71],chalk)
    }
    for(const s of [-1,1]) {
      for(const t of [.19,.77,.84]) {
        b.pillar([s*w,h*t,0],r*.74,r*.74,.099,t>.8 ? copper : green)
      }
      for(let i=1;i<=3;i++){
        const a=i*.406*s
        b.box([sin(a)*w,h+cos(a)*w,.53],[.18,.48,.21],brass,[0,0,-a])
      }
    }
    if(gate) l.oval([0,h+w,.63],[.47,.47,.37],pearl)
  }
  return finish(b,l)
}
