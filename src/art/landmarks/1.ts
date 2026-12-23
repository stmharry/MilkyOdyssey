import type { Landmark, Prop } from '../contracts.ts'
import { Craft, around, finish, random, sin, cos, TAU, type Point } from './craft.ts'
import { dais } from './dais.ts'
import { tint } from '../mesh.ts'

const bark=0x503239, cedar=0xa5653f, moss=0x8eb947, shade=0x165148, leaf=0x4c9947
const spore=0x91ffe1, gill=0xffdf84, sap=0x198987

function shelf(b:Craft,l:Craft,[x,y,z]:Point,r:number) {
  b.pillar([x,y-.28*r,z],.21*r,.14*r,.7*r,0xf4c58d,7)
  l.stack(x,z,[[y-.18*r,.08*r,gill],[y-.04*r,.94*r,spore],[y+.06*r,r,spore]],10)
  b.stack(x,z,[[y+.05*r,r,sap],[y+.25*r,.83*r,0x32dfb7],[y+.47*r,.49*r,sap],[y+.55*r,.001,shade]],10)
  for(let i=0;i<4;i++) l.oval(around(i*1.61,.73*r,y+.32*r,x,z),[.08*r,.048*r,.08*r],gill,undefined,5)
}

function lantern(b:Craft,l:Craft,y:number,r:number) {
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    b.sweep([[0,y-r,0,.12*r],[...around(a,.74*r,y-.35*r),.19*r],
      [...around(a,.86*r,y+.36*r),.11*r],[...around(a+.51,.48*r,y+1.3*r),.008]],cedar,moss,6)
  }
  l.oval([0,y,0],[.64*r,r,.64*r],(_,h)=>tint(spore,1.1+.51*(h-y)/r))
}

export function landmark(kind:Landmark,seed=1):Prop {
  if(kind==='altar') return dais('leaf',0x67877c,0x274b49,0xcaba77,spore)
  const b=new Craft(),l=new Craft(),rng=random(seed)
  if(kind==='monument'){
    // Two buttresses separate, twine back together and open into the high crown.
    for(const s of [-1,1]){
      b.sweep([[s*2.4,-1,0,3],[s*3,4,0,2.01],[s*3.6,10,.2,1.89],
        [s*2.3,15,-.44,2.38],[s*.94,20,.75*s,2.81],[s*2.15,24,0,2.5],
        [s*5.65,27,-1,1.42],[s*7.4,28,.6,.11]],bark,cedar,21,4,.13)
      for(let j=0;j<8;j++){
        const a=TAU*j/8
        b.sweep([[s*2.3+cos(a)*2,-.5,sin(a)*2.4,.75],[s*3.32+cos(a+.38)*1.68,5,sin(a+.38)*1.72,.63],
          [s*3.5+cos(a)*1.53,10,sin(a)*1.66,.48],[s*2.2+cos(a-.56)*2,15,sin(a-.56)*2-.55,.68],
          [s*1.18+cos(a)*2.33,20,sin(a)*2.27+s*.74,.51],[s*2.24+cos(a+.7)*2,24,sin(a+.7)*2,.06]],
          j%3===0 ? moss : cedar,j%2===0 ? bark : 0x825332,7,4)
      }
      b.sweep([[s*2.1,15,0,1.25],[s*5.91,18.4,1,.87],[s*7.3,21,2,.41],[s*9.1,21.56,2,.01]],bark,moss)
    }
    for(let i=0;i<11;i++){
      const a=TAU*i/11
      b.sweep([[...around(a,6.1,-.34),.39],[...around(a+.14,4.6,.84),.94],
        [...around(a+.43,3.39,2.78),.85],[Math.sign(sin(a+.5))*3.21,6,cos(a)*.9,.1]],bark,leaf,10,4,.15)
      const y=rng(26,30), r=rng(4.3,8.7)
      b.sweep([[0,20,0,1.6],[...around(a-.22,.56*r,y-3),1.42],[...around(a,r,y),.3]],bark,moss,9)
      for(let j=0;j<4;j++){
        const p=around(a+j*.15,r-j*1.24,y+j*.89)
        b.rock(p,[3.69,2.05,3.3],(_,h)=>tint([shade,leaf,leaf,moss][j],1+.33*(h-p[1])),undefined,1)
      }
      for(let j=0;j<3;j++){
        const p=around(a+j*.1,r+1,y-.6), d=rng(2.1,7)
        b.sweep([[...p,.17],[p[0]-.49,p[1]-d*.46,p[2],.1],[p[0],p[1]-d,p[2]+.45,.019]],shade,moss,5,3)
        l.jewel([p[0],p[1]-d,p[2]+.45],.13,.61,spore)
      }
      if(i%2===0) {
        b.sweep([[...around(a,1.3,16),1.27],[...around(a-.13,5.4,18.7),.91],
          [...around(a,7.52,21.51),.23]],bark,moss)
        for(let j=0;j<5;j++){
          const p=around(a+.19*(j-2),7.52+.38*sin(j),21.51+.81*cos(j*3))
          b.rock(p,[2.36,1.56,2.11],(_,h)=>tint(j%2 ? shade : leaf,1+.36*(h-p[1])))
        }
      }
    }
    for(let i=0;i<23;i++){
      const y=rng(1,18), s=i%2 ? 1 : -1
      shelf(b,l,[s*(y>13 ? 2.3 : 3.2)+rng(-.95,.95),y,i%4<2 ? 1.94 : -1.96],rng(.45,1.39))
    }
    b.sweep([[0,16,.2,.35],[.28,13,0,.14],[0,10,0,.21]],moss,cedar)
    lantern(b,l,8.48,1.72)
  } else if(kind==='relic'){
    b.stack(0,0,[[-.12,.69,bark],[.24,.58,cedar],[.31,.6,moss],[.74,.28,bark],[.85,.39,moss],[.89,.01,moss]])
    lantern(b,l,1.33,.55)
    for(const s of [-1,1]) shelf(b,l,[s*.37,.4,.28],.21)
  } else {
    const gate=kind==='portal',w=gate ? 3 : 1.63,h=gate ? 6.31 : rng(4.23,7.45)
    for(const s of [-1,1]){
      const y=gate || s===1 ? h : h*.66
      b.sweep([[s*w,-.4,0,.82],[s*(w+.14),y*.49,.15,.67],[s*(w-.08),y*.7,0,.54],
        [s*w*.61,y*.9,-.22,.44],[gate ? -.61*s : s*.77,y,0,.22],
        [gate ? -1.6*s : s*1.13,y+.81,.21,.01]],bark,cedar,13,4,.16)
      for(let j=0;j<4;j++){
        const x=s*(w+.16*j),z=(j-1.5)*.52
        b.sweep([[x,-.19,z*1.73,.32],[x,.88,z,.38],[s*w,y*.57,.28,.09]],bark,moss,7)
        shelf(b,l,[s*(w+rng(-.26,.46)),rng(.69,y*.68),j%2 ? .65 : -.63],rng(.28,.57))
      }
      for(let j=0;j<4;j++) {
        const x=s*(w+.42*cos(j*2)),z=.53*sin(j*2),Y=y*.72+.22*cos(j)
        b.rock([x,Y,z],[.52,.38,.51],(_,h)=>tint(j%2 ? leaf : shade,1+1.34*(h-Y)))
        b.sweep([[x,Y,z,.058],[x+s*.23,Y-.35,z+.29,.046],
          [x+s*.21,Y-.71-.31*j,z+.46,.006]],leaf,moss,5,2)
      }
      for(let j=0;j<3;j++){
        const z=.63+.071*j
        b.sweep([[s*(w+.31*j),-.16,z,.12],[s*(w+.17*j),y*.3,z,.11],
          [s*(w-.4+.22*j),y*.52,z-.08,.089],[s*(w-.32),y*.76,z-.46,.023]],cedar,moss,5)
      }
    }
    if(gate) lantern(b,l,5.25,.74)
    else b.sweep([[-w,1.04,0,.44],[-.85,2.52,.37,.36],[.25,2.91,.49,.29],[w,1.91,0,.35]],cedar,moss,11,5)
  }
  return finish(b,l)
}
