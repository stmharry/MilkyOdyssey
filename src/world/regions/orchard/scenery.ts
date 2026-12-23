import * as T from 'three'
import { around, cos, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import { landmark } from '../../../art/landmarks/5.ts'
import type { Prop } from '../../../art/contracts.ts'
import { tint } from '../../../art/mesh.ts'
import { mix, random } from '../../../engine/math.ts'
import type { Land, Wall } from '../../valley.ts'
import { spores, wineStream } from './effects.ts'
import { Garden, bark, claret, gold } from './garden.ts'
import { weather } from './surfaces.ts'
import { shelter } from './shelter.ts'

// Tilted organ pipes. Build the ember faults from the very edges of their
// host faces, so the vein stays seated through every offset of the strata.
function column(g:Garden,x:number,z:number,r:number,h:number,angle:number,hot:boolean){
  const {body:b,fire,rng}=g
  const y=g.land.ground(x,z),sides=6
  const strata=[[-Math.max(1.82,r*1.65),.91],[.19*h,1],[.38*h,.91],[.43*h,.96],[.58*h,.92],[.82*h,.85],[h,.68]]
  const base=rng(0,TAU)
  const corner=(j:number,k:number):Point=>{
    const [v,w]=strata[j],a=base+k*TAU/sides
    const d=Math.max(0,v/h)
    // Chip the upper rim inward without expanding the pillar footprint.
    const chip=j<4?1:1-.24*sin(a*5+base)**2
    return around(a,r*w*chip,y+v+r*(.26*sin(2*a)+.13*cos(3*a+base))*d,x+.42*r*d*sin(angle),z+.42*r*d*cos(angle))
  }
  if(Math.hypot(x,z)<47+r)g.trunk(x,z,r*.938,h+r)
  for(let k=0;k<sides;k++){
    const i=b.positions.length/3,shade=.76+.36*cos(5*k+base)
    const heat=hot&&k%3===0
    for(let j=0;j<=6;j++){
      const color=[0x2c203d,0x392947,0x5c4361,0x33253e,0x544062,0x4a405c,0x947185][j]
      // Carry a little of the fissure light into the adjoining stone.
      const rock=tint(color,shade)
      if(heat)rock.r+=[.03,.12,.23,.12,.057,.02,0][j]
      b.vertex(...corner(j,k),rock)
      b.vertex(...corner(j,k+1),rock.multiplyScalar(.91))
      const p=i+j*2
      if(j)b.quad(p-2,p-1,p+1,p)
    }
    const p=b.positions.length/3
    b.vertex(...corner(6,k),0x916779)
    b.vertex(...corner(6,k+1),0x765d79)
    b.vertex(...around(angle,.42*r,y+h+.1*r,x,z),0xb27a70)
    b.indices.push(p,p+1,p+2)
    if(!heat)continue
    const start=fire.positions.length/3
    for(let j=0;j<=6;j++){
      const a=corner(j,k),d=corner(j,k+1)
      const t=rng(.14,.86),w=j===6?.002:rng(.018,.067)
      const normal=base+(k+.5)*TAU/sides
      for(const s of [-1,1]){
        fire.vertex(...around(normal,.015,mix(a[1],d[1],t+w*s),mix(a[0],d[0],t+w*s),mix(a[2],d[2],t+w*s)),
          [0xf43e29,0xff7e32,0xffc652,0xff8442,0xf8403f,0xe91e48,claret][j])
      }
      const p=start+j*2
      if(j)fire.quad(p-2,p-1,p+1,p)
    }
  }
}

function ravine(g:Garden){
  // Two black ribs span the western gorge, hung with strings of spent fruit.
  for(const [x,z,h] of [[-37,2,11],[-43,1,14]]){
    for(const side of [-1,1])column(g,x,z+side*7.4,1.82,h-2,side>0?Math.PI:0,true)
    const rib=(t:number):Point=>[x+1.95*sin(t*4),h+2.41*cos(t*3.38)-1.3*t,z+t*7.4]
    g.body.sweep(Array.from({length:9},(_,i)=>[...rib(i/4-1),.48+.24*cos(i*.8)]),bark,claret,7,2,.16)
    for(let i=0;i<14;i++){
      const [u,y,v]=rib((i-6.5)*.12),d=g.rng(2.8,7.2)
      const vine=(t:number):Point=>[u-.37*sin(t*4),y-d*t,v+.18*sin(t*4.9)]
      g.body.sweep(Array.from({length:7},(_,j)=>[...vine(j/6),.073-.007*j]),bark,claret,4,1)
      if(i%3===0)g.pod(vine(1),.33)
      for(let j=0;j<6;j++)g.blade(vine(j/6),j*2.4,.53,.144,-.12,.41,bark,0xb52a56)
    }
  }
}

function caldera(g:Garden){
  for(let j=0;j<33;j++){
    const a=j*TAU/33
    const [x,,z]=around(a,g.rng(13.56,15.08),0,-7,-22)
    const r=g.rng(.98,1.85)
    if(g.land.clear(x,z,r+.3)||Math.abs(x+6)<5.6&&z<-29)continue
    column(g,x,z,r,g.rng(2.1,7.4),a,true)
  }
}

function bloom(g:Garden,x:number,z:number,h:number,r:number,spent=false){
  const y=g.land.ground(x,z),a=g.rng(0,TAU)
  g.trunk(x,z,.34,h+.47)
  const p=around(a,.44,y+h,x,z)
  g.body.sweep([[x,y-.33,z,.46],[...around(a+1.75,.35,y+h*.56,x,z),.23],[...p,.19]],bark,claret,7,3)
  for(let i=0;i<8;i++)g.blade([x,y+.24,z],a+i*2.4,r*1.04,.32*r,r*.59,g.rng(-.24,.68)*r,bark,0x92284c)
  for(let j=0;j<3;j++){
    const [u,,v]=around(a+j*2.4,r*.71,0,x,z)
    if(!g.land.clear(u,v,.4))g.shoots([u,g.land.ground(u,v)-.09,v],r*.38,a+j,8,0xff954a)
  }
  g.orchid(p,r,spent)
}

// The uninfected herbs stop at the stream. Across the water only
// fire-red shoots still grow out of the ash.
function understory(g:Garden){
  const {land,rng}=g
  for(let i=0;i<102;i++){
    const nursery=i<22,mirror=i>=85
    const a=rng(0,TAU)
    const [x,,z]=nursery?around(a,rng(2.4,4.86),0,-24,23):
      mirror?around(a,rng(2.51,3.52),0,i%2?25:36,i%2?19:12):
      around(a,rng(6,43),0)
    if(!mirror&&land.clear(x,z,.23))continue
    const ground=land.ground(x,z)
    if(!mirror&&ground<.08)continue
    const y=mirror?land.water+.054:ground-.092
    const r=mirror?.46:rng(.53,1.18)
    if(!nursery&&!mirror)g.shoots([x,y,z],r*.97,a+1,6,0xf78356)
    const tip=mirror?0x8adae3:nursery?0xbacf58:i%2?0xf46558:0xd53b55
    for(let j=0;j<7;j++){
      const h=mirror?rng(.03,.19):rng(.37,.87)*r
      g.blade([x,y,z],j*2.4+a,r*rng(.47,1.23),r*.189,h,mirror?.024:rng(-.22,.36),
        nursery?0x276351:mirror?0x3b7795:claret,tip)
    }
    if(nursery||mirror)g.fire.jewel([x,y+r*.51,z],.076,r*.69,mirror?0xffead4:gold,4)
  }
  // Low colonies on the irregular high water line. Leave both springs
  // and the paths clear, including the return track from the ford.
  const seed=random(7381)
  for(let i=0,placed=0;i<720&&placed<67;i++){
    const x=seed(-35,34),z=seed(-5,11)
    if(land.bank(x,z)>2||land.clear(x,z,.42))continue
    const y=land.ground(x,z)
    if(y<.15)continue
    placed++
    g.shoots([x,y-.12,z],seed(.46,.95),seed(0,TAU),7,i%3?0xf56345:0xffae58)
  }
}

export function decorate(land:Land,walls:Wall[]):Prop[]{
  const g=new Garden(land,walls),{rng}=g
  const props:Prop[]=[]
  function place(kind:'monument'|'ruin',x:number,z:number,scale:number){
    const prop=landmark(kind,Math.round(land.seed+z))
    prop.root.traverse(o=>{
      if(o instanceof T.Mesh&&o.material instanceof T.MeshStandardMaterial)weather(o.material,false)
    })
    prop.root.name=kind
    prop.root.position.set(x,land.ground(x,z)-.34,z)
    prop.root.scale.setScalar(scale)
    g.trunk(x,z,(kind==='monument'?5.74:1.88)*scale,(kind==='monument'?27:7)*scale)
    props.push(prop)
  }
  place('monument',-6,-40,.81)
  place('ruin',-33,-10,1.22)
  place('ruin',22,6,1)
  shelter(g)
  props.push(g.batch('晚霞藥棚'))
  caldera(g)
  ravine(g)
  props.push(g.batch('垂藤與熔岩'))
  // Beyond the paths, fluted spires break up the skyline in uneven ranks.
  for(let j=0;j<53;j++){
    const a=j*TAU/53,d=rng(49.8,55)
    const [x,,z]=around(a,d,0)
    if(z<-35&&x<4&&x>-32)continue
    column(g,x,z,rng(2.41,4.14),rng(3.9,14.3),a,j%4===0)
  }
  props.push(g.batch('落霞石林'))
  for(const [x,z,r,h] of [
    [-9,35,1.81,4],[-26,29,1.64,3.2],[12,27,1.61,3.7],[15,26,1.2,1.9],
    [-27,6,1.13,2.9],[-28,7,1.46,4.1],[-29,7,1,3.2],
    [7,-23,2.06,6.3],[9,-24,1.46,7.9],[8,-26,1.21,5.1],
    [18,-4,1.38,5.21],[20,-5,1.58,3.66],[18,-6,1.06,2.98],
    [-18,-13,1.42,3.66],[-17,-11,1.11,2.31],
  ])column(g,x,z,r,h,rng(0,TAU),true)
  for(const [x,z] of [[25,19],[36,12]]){
    for(let i=0;i<6;i++){
      const a=1.0+i*.265
      const [u,,v]=around(a,4.47,0,x,z)
      column(g,u,v,.81,1.06+2.7*sin(i*.76)**2,a,false)
    }
  }
  props.push(g.batch('斷層'))
  for(const [x,z,h,a] of [
    [-7,27,9.4,-1.1],[7,29,11.3,2.12],[21,26,7.8,1.1],[-20,29,8.2,2],
    [-20,12,9.2,2.46],[-36,16,12,-2.2],[10,10,8,1.2],[-8,8,7,-2],
  ])g.tree(x,z,h,a,h>9)
  props.push(g.batch('蝕果園',true))
  for(const [x,z,h,a] of [
    [40,16,9.3,.9],[24,-1,8.37,2],[33,-18,10.34,2],[21,-23,12,-1],[10,-4,10,.8],
    [-28,-24,8.5,1.5],[-17,-6,7.8,-1.7],[-32,-2,11,-2.05],[-13,-38,9.5,1.16],
  ])g.tree(x,z,h,a,h>9.5)
  props.push(g.batch('枯心林',true))
  // The flowers uphill from the line have already shed their pollen.
  // Keep their stamens out of the gold clips' colour range.
  bloom(g,-25,-16,3,2.8,true)
  bloom(g,-27,-11,2.22,1.9,true)
  bloom(g,-20,-9,1.9,1.64,true)
  for(const [x,z,h,r] of [
    [13,7,2.4,2.07],
    [-5,13,2.55,2.41],[19,31,2.17,1.63],[25,-22,3.4,2.81],[37,-4,1.88,1.67],
  ])bloom(g,x,z,h,r)
  understory(g)
  props.push(g.batch('棘花園'),wineStream(g),spores(g))
  return props
}
