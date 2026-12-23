import * as T from 'three'
import { Craft, around, assemble, cos, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import { mix } from '../../../engine/math.ts'
import type { Pair } from '../../region.ts'
import type { Pass } from './pass.ts'
import { halo, lamplight } from './lantern.ts'
import { drift, icicle } from './ice.ts'

const ink=0x212f4d,wood=0x662431,red=0xc73529,scarlet=0xf45c3d,gold=0xffbc5a
const brass=0xb87536,light=0xffda88,stone=0x596881,ice=0xafd8f8,snow=0xfff9ed

export function lantern({body:b,glow:g,light:lamps,land,solid,rng:r}:Pass,x:number,z:number){
  const y=land.ground(x,z)-r(0,.37)
  b.stack(x,z,[[y-.69,.46,ink],[y+.3,.38,stone],[y+.39,.26,ink],
    [y+.63,.23,0x35546b],[y+.69,.245,brass],[y+.86,.21,stone],
    [y+.96,.44,stone],[y+1.06,.4,snow],[y+1.09,.28,wood]],6)
  // Amber paper darkens at the frame, brightest just above the wick.
  g.stack(x,z,[[y+1.075,.28,0xb64921],[y+1.18,.276,0xffb846],
    [y+1.32,.268,0xfff4b3],[y+1.49,.257,light],[y+1.605,.25,0xcb5c27]],6)
  // The mounting rings close the ends of each slender mullion.
  for(let i=0;i<6;i++){
    const [u,,v]=around(TAU*i/6,.27,y,x,z)
    b.stack(u,v,[[y+1.06,.036,ink],[y+1.62,.036,ink]],4)
  }
  b.stack(x,z,[[y+1.57,.28,wood],[y+1.62,.56,ink],[y+1.69,.57,ice],
    [y+1.77,.54,snow],[y+1.97,.2,snow],[y+2,.09,gold],[y+2.22,.003,gold]],6)
  lamplight(lamps,land,x,y+1.34,z)
  drift(b,x,y+.09,z,.76,.32)
  solid(x,z,y-.45,2.53,.77)
}

// Cast the tower bell in one piece. The scalloped edge of the enamel
// follows the raised petals, with a polished bead on either side.
function templeBell(metal:Craft){
  const patina=0x195257,bronze=0x924823
  const profile=[
    [-.96,.21,ink],[-1.17,.47,wood],[-1.16,.56,bronze],[-1.12,.57,light],
    [-1.07,.565,gold],[-1.04,.51,bronze],[-1,.485,gold],
    [-.97,.476,patina],[-.83,.451,patina],[-.8,.46,light],[-.765,.433,gold],
    [-.67,.402,bronze],[-.64,.421,light],[-.6,.415,gold],[-.58,.389,bronze],
    [-.4,.363,0xe69340],[-.32,.348,gold],[-.28,.325,bronze],
    [-.23,.304,light],[-.19,.22,brass],[-.19,.003,bronze],
  ]
  metal.rings(profile.length-1,32,(t,_,a)=>{
    const i=Math.round(t*(profile.length-1)),[h,r]=profile[i]
    const petal=i>=8&&i<=10?cos(8*a):0
    return around(a,r-.009*petal,h+.061*petal)
  },(_,__,___,t,u)=>{
    const a=u*TAU,i=Math.round(t*(profile.length-1))
    // Reflected skylight on the curved casting, even under the eaves.
    const gleam=Math.max(0,cos(3*a+.81))**6
    return tint(profile[i][2],.93+.86*gleam+.12*cos(a))
  })
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    metal.jewel(around(a,.47,-.883),.061,.161,light,4)
    metal.oval(around(a,.376,-.48),[.045,.046,.045],gold,undefined,6)
  }
}

// Local pivot at the eye of the bell keeps the tongue and silk knot
// swinging together. A deep bronze skirt is turned back inside the mouth.
function bell(p:Pass,x:number,y:number,z:number,s:number){
  const metal=new Craft()
  if(s>1)templeBell(metal)
  else {
    metal.stack(0,0,[[-.96,.21,ink],[-1.17,.47,wood],[-1.16,.56,gold],[-1.05,.57,brass],
      [-1.02,.48,gold],[-.66,.39,brass],[-.64,.4,gold],[-.38,.36,brass],[-.2,.26,gold],[-.19,.003,brass]],12)
    for(let i=0;i<8;i++)metal.jewel(around(i*TAU/8,.436,-.83),.058,.21,light,4)
  }
  metal.hoop([0,-.15,0],.12,.055,gold,10)
  metal.beam([0,-.8,0],[0,-1.47,0],.033,wood)
  metal.jewel([0,-1.19,0],.119,.22,gold)
  metal.pillar([0,-1.53,0],.092,.046,.31,red,6)
  const bell=assemble({shape:metal,motion:(m,t)=>{m.rotation.z=.14*sin(2.7*t+x)*(.65+.35*cos(.87*t+z))}})
  bell.root.position.set(x,y,z)
  bell.root.scale.setScalar(s)
  p.props.push(bell)
}

export function pavilion(p:Pass,x:number,z:number,tower:boolean){
  const {body:b,glow:g,solid,land}=p
  const base=land.ground(x,z),h=tower?5.7:4.22,y=base+h
  // Open approach from the south. Leave the centre free for the letter.
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const u=x+s*2.6,v=z+t*1.9
      b.stack(u,v,[[base-.83,.45,ink],[base+.36,.4,stone],[base+.48,.34,gold],
        [base+.59,.25,wood],[y-.9,.19,red],[y-.82,.23,gold],[y,.25,red]],10)
      solid(u,v,base-1,h+1,.63)
      b.beam([u,y-1.25,v],[u-s*1.12,y-.22,v],.15,wood,.16,4)
      b.box([u,y-.39,v],[1.32,.21,.76],scarlet)
      b.box([u,y-.24,v],[.91,.19,1.62],red)
      b.box([u,y-.11,v],[1.68,.13,.92],gold)
    }
    b.box([x,y-.57,z+s*1.9],[6.8,.36,.29],red)
    b.box([x,y-.33,z+s*1.9],[7.1,.13,.33],gold)
    b.box([x+s*2.6,y-.31,z],[.42,.39,5.1],wood)
  }
  if(!tower){
    b.box([x,base+1.84,z-2.1],[5.4,4.03,.23],wood)
    solid(x,z-2.1,base-.4,4.46,5.4,.25)
    for(const s of [-1,1]){
      b.box([x+s*2.65,base+.69,z],[.18,1.59,3.8],wood)
      b.box([x+s*2.65,base+1.51,z],[.3,.14,3.86],red)
      b.box([x+s*2.65,base+1.62,z],[.32,.1,3.9],snow)
      solid(x+s*2.65,z,base-.4,2,.25,3.8)
      halo(p.light,x+s*1.48,base+2.33,z-1.8,2.5)
      g.box([x+s*1.48,base+2.33,z-1.96],[1.33,1.72,.05],light)
      for(let j=-2;j<=2;j++)b.box([x+s*1.48+.29*j,base+2.33,z-1.9],[.058,1.82,.08],wood)
      for(const j of [-1,1])b.box([x+s*1.48,base+2.33+j*.39,z-1.89],[1.41,.06,.08],red)
    }
  }else{
    b.box([x,y-.35,z],[.74,.66,5.56],red)
    b.stack(x,z,[[base-.78,1.09,ink],[base+.29,1.2,stone],[base+.4,1.24,gold],
      [base+.55,1.16,red],[base+.61,.001,wood]],10)
    solid(x,z,base-.73,5.82,2.32)
    bell(p,x,y-.65,z,2.39)
  }
  // A sweeping ridge with copper edge flashing. Cross sections run from
  // the dark soffit to the ridge, each one bent up at its outer corners.
  const rows=[
    [.06,-.12,ink],[.99,-.12,wood],[1,.01,gold],[1,.14,ink],[.97,.22,stone],
    [.98,.31,ice],[.96,.42,snow],[.61,.68,snow],[.27,1.37,snow],[.01,1.59,snow],
  ]
  b.rings(rows.length-1,48,(t,_,a)=>{
    const [d,dy]=rows[Math.round(t*(rows.length-1))]
    const k=1/Math.max(Math.abs(sin(a)),Math.abs(cos(a)))
    const powder=dy>.3?d*(.058+.053*cos(a*5+z)-.041*sin(a)):0
    return [x+sin(a)*k*(1.52+2.28*d),y+dy+powder+.71*d*d*sin(2*a)**6,z+cos(a)*k*3*d]
  },(_,__,___,t)=>rows[Math.round(t*(rows.length-1))][2])
  b.sweep([[x-2,y+2,z,.05],[x-1.48,y+1.69,z,.19],[x,y+1.64,z,.21],
    [x+1.48,y+1.69,z,.19],[x+2,y+2,z,.05]],red,gold,8,4)
  solid(x,z,y-.36,1.82,7.07,5.37)
  for(const s of [-1,1]){
    bell(p,x+s*3.44,y+.35,z+2.67,.61)
    for(const t of [-1,1])b.beam([x+3.34*s,y+.59,z+2.64*t],[x+4*s,y+1.34,z+3.16*t],.18,brass,.02)
    for(const u of [.93,1.12,1.26,2.31,2.53,2.66,2.82]){
      const reach=u+.058*sin(13*u+x*s)
      const lift=.71*sin(2*Math.atan(reach/3.8))**6
      const width=.074+.029*cos(16*u+z*s)
      icicle(b,x+reach*s,y+lift+.24,z+2.972,width,width*(7+3*cos(4*u+s)))
    }
  }
  b.hoop([x,y-.51,z+2.12],.48,.083,gold,20)
  b.box([x,y-.51,z+2.13],[.57,.57,.09],ink,[0,0,Math.PI/4])
  g.jewel([x,y-.51,z+2.21],.15,.49,light)
}

export function streamers(p:Pass,a:Pair,b:Pair,h:number){
  const {body,land,solid}=p
  const cloth=new Craft(),weights:number[]=[]
  const c=land.ground(...a)+h,d=land.ground(...b)+h
  for(const [x,z,y] of [[...a,c],[...b,d]]){
    body.pillar([x,y-h*.5-.25,z],.156,.093,h+.86,red,8)
    body.jewel([x,y+.33,z],.18,.57,gold)
    body.pillar([x,y,z],.14,.14,.21,brass,8)
    solid(x,z,y-h-.45,h+.92,.32)
  }
  function line(t:number):Point{
    return [mix(a[0],b[0],t),mix(c,d,t)-5.9*t*(1-t),mix(a[1],b[1],t)]
  }
  const colors=[0xd94832,0xffb23c,0x138ca3,0xf6edef,0x344c93]
  const n=Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/.74)
  for(let i=0;i<n;i++){
    body.beam(line(i/n),line((i+1)/n),.037,brass,.037,5)
    const index=cloth.positions.length/3
    for(let j=0;j<6;j++)for(let k=0;k<3;k++){
      const [x,y,z]=line((i+.12+.38*k)/n),t=j/5
      const len=i%3?.83:1.17
      const col=j===0||j===4?gold:colors[i%5]
      cloth.vertex(x+t*.24,y-t*len,z+t*(.32+.22*sin(i)),tint(col,k===1?1.12:.88))
      weights.push(t)
      if(j&&k){
        const v=index+j*3+k
        cloth.quad(v-4,v-3,v,v-1)
      }
    }
  }
  const clock={value:0}
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=s=>{
    s.uniforms.time=clock
    s.vertexShader='uniform float time;attribute float freeEdge;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float ripple=sin(position.x*2.5+position.z-time*4.4+freeEdge*4.);
      transformed+=freeEdge*vec3(.17*ripple,.12*ripple,.27*sin(time*3.+position.x)+.1*ripple);`)
  }
  const mesh=cloth.mesh(mat,false)
  mesh.geometry.setAttribute('freeEdge',new T.Float32BufferAttribute(weights,1))
  const root=new T.Group()
  root.add(mesh)
  p.props.push({root,update:t=>{clock.value=t}})
}
