import type { Prop } from '../../../art/contracts.ts'
import { landmark } from '../../../art/landmarks/3.ts'
import { around, Craft, cos, finish, PI, random, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import type { Land, Wall } from '../../valley.ts'
import { clockTower } from './clock.ts'

const bone=0xffe7c8,ash=0x98b5c4,shadow=0x375773,slate=0x19394e
const copper=0xc46c49,brass=0xf9b363,green=0x247579,lit=0xffda86

// x, z, radius and absolute eaves height. Some roofs barely clear the tide.
const domes=[
  [-14,11,2.65,1.76],[13,9,2.23,-.16],[14,-3,3.08,5.48],[-17.6,-11.5,2.53,6.9],
  [-10,-16,1.84,2.45],[38,4,3.38,10.1],[-36,22,2.78,8.5],[-10,36,2.49,8.1],
  [10,-39,2.8,9.7],[-33,-24,2.46,11.5],[10,33,2.15,6.84],
]
const ruins=[[-29,-21,-.43],[29,4,.19],[-10,4,.5]]
// x, z, half-span, spring height, surviving left and right portions.
const arches=[
  [0,28,4.48,6.96,.86,.68],[0,16,3.78,2.87,.37,1.18],
  [0,1.8,7.8,2.65,.68,.39],[-30,-6.55,6.4,6.78,.76,1.08],
  [19,15,2.96,4.49,1.15,.69],[-5,-24,3.62,6.15,.36,1.16],
]
export const precincts:[number,number,number][]=[
  ...domes.map(([x,z,r]):[number,number,number]=>[x,z,r+1]),
  ...ruins.map(([x,z]):[number,number,number]=>[x,z,2.8]),
  ...arches.map(([x,z,r]):[number,number,number]=>[x,z,r+1]),
]

function rotunda(b:Craft,l:Craft,x:number,z:number,r:number,y:number,far=false) {
  const sides=far?10:20,n=far?5:10
  // Recessed midnight windows and limestone pilasters sit below an
  // oxidised lip. Use a separate profile for each copper roof panel.
  b.stack(x,z,[[-6,r,shadow],[y-2.84,r,ash],[y-2.63,r*1.04,bone],[y-2.49,r,slate],
    [y-.46,r,slate],[y-.23,r*1.08,bone],[y,r*1.13,green],[y+.13,r*1.13,brass]],sides)
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    b.box(around(a+.5*TAU/n,r*.98,y-1.49,x,z),[r*.22,2.22,.34],bone,[0,a+.5*TAU/n,0])
    if((i+Math.floor(y))%3!==0)l.box(around(a,r,y-1.53,x,z),[r*.113,1.29,.072],lit,[0,a,0])
    if(!far) {
      b.box(around(a,r,y-.83,x,z),[.28,.28,.14],brass,[0,a,.785])
      b.box(around(a,r,y-2.5,x,z),[r*.41,.17,.31],green,[0,a,0])
    }
  }
  const roof=y+.12
  const profile=[[1.08,0],[1,.13],[.84,.46],[.58,.69],[.22,.83],[.12,.99],[.004,1.17]]
  for(let j=0;j<n;j++){
    const color=(j+Math.round(x))%5===0?0x53a196:copper
    const k=b.positions.length/3
    for(let i=0;i<profile.length;i++){
      const [w,h]=profile[i]
      for(const u of [0,.5,1]){
        const a=TAU*(j+u)/n
        const c=i===0?green:i>4?brass:tint(color,(.77+h*.63)*(u===.5?1:.81))
        b.vertex(...around(a,w*r,roof+h*r,x,z),c)
      }
      if(i)for(let s=0;s<2;s++){
        const v=k+3*i+s
        b.quad(v-3,v-2,v+1,v)
      }
    }
    if(!far){
      const a=j*TAU/n
      b.rings(4,4,(v,_,theta)=>{
        const [w,h]=profile[v*4]
        const [u,t,z0]=around(a,w*r+.056*cos(theta),roof+h*r+.046*cos(theta),x,z)
        return [u+.055*sin(theta)*cos(a),t,z0-.055*sin(theta)*sin(a)]
      },brass)
    }
  }
  if(!far)l.jewel([x,roof+1.17*r,z],.13,.52,lit)
}

// Flying ribs fan out into the sea. The lower curve is cut away, leaving
// a swim-through passage between each pier and the central drum.
function ribs(b:Craft,walls:Wall[],x:number,z:number,r:number,y:number){
  for(let j=0;j<5;j++){
    const a=TAU*j/5+.33
    const [u,,v]=around(a,r+2.2,0,x,z)
    const spring=y-4.1
    b.stack(u,v,[[-6,.52,slate],[spring-.38,.43,ash],[spring-.19,.54,bone],
      [spring,.54,brass],[spring+.19,.44,bone],[spring+.96,.02,green]],8)
    walls.push({x:u,z:v,width:.93,depth:.93,height:spring+7,y:(spring-5)/2,round:true})
    for(const s of [-1,1]){
      const point=(t:number):Point=>around(a+s*.126/r,r+2.2*cos(t),spring+2.72*sin(t),x,z)
      for(let i=0;i<6;i++)b.beam(point(i*PI/12),point((i+1)*PI/12),.17,s>0?bone:ash,.17,5)
    }
    const [cx,,cz]=around(a,r+1.1,0,x,z)
    walls.push({x:cx,z:cz,width:.59,height:1.58,depth:2.2,y:spring+2.03,yaw:a})
  }
}

function arcade(b:Craft,l:Craft,land:Land,walls:Wall[],x:number,z:number,r:number,y:number,left:number,right:number){
  for(const s of [-1,1]){
    const u=x+s*r,h=land.ground(u,z)
    const n=Math.ceil((s<0?left:right)*r/.58)
    const start=s<0?-PI/2:PI/2-right,end=s<0?start+left:PI/2
    b.stack(u,z,[[h-1,.79,shadow],[h+.36,.79,ash],[h+.46,.65,bone],[h+.55,.64,green],
      [h+.61,.49,brass],[y-.46,.44,bone],[y-.39,.55,copper],[y-.2,.64,bone],[y,.68,ash],[y,.001,shadow]],10)
    b.arch([x,y,z],r-.44,r+.44,.98,n,bone,start,end)
    b.arch([x,y,z+.51],r-.47,r-.29,.12,n,green,start,end)
    b.arch([x,y,z+.51],r+.31,r+.43,.1,n,brass,start,end)
    l.jewel([u,y-.82,z+.51],.134,.51,lit)
    walls.push({x:u,z,y:(h+y)/2,width:1.21,depth:1.21,height:y-h+1.9,round:true})
    // Match the arc in short boxes, keeping the missing span clear for the camera.
    for(let j=0;j<n;j+=2){
      const a=start+(end-start)*j/n,c=start+(end-start)*Math.min(j+2,n)/n
      walls.push({x:x+r*sin((a+c)*.5),z,y:y+r*cos((a+c)*.5),depth:1.09,
        width:.84*Math.abs(sin(a))+r*(sin(c)-sin(a)),height:.89*cos(c)+r*Math.abs(cos(c)-cos(a))})
    }
  }
}

// Paving follows the analytic slope. Beyond the last dry flags the
// staircase breaks into short, progressively more scattered flights.
function stair(b:Craft,land:Land){
  const rng=random(6834)
  for(let j=0;j<31;j++){
    const z=33-j*.83
    const submerged=z<19
    for(let i=-1;i<=1;i++){
      if(submerged&&rng()<.16)continue
      const x=i*1.53+rng(-.044,.044)
      const y=land.ground(x,z)
      const slope=(land.ground(x,z+.42)-land.ground(x,z-.42))/.84
      const angle=submerged?rng(-.065,.06):-Math.atan(slope)
      const thick=submerged?.63:.25
      b.box([x,y-thick*.5+(submerged?.078:.049),z],[1.46,thick,.805/Math.cos(angle)],
        tint(i?ash:bone,rng(.7,1)),[angle,submerged?rng(-.11,.11):0,0])
      if(!submerged&&i)b.box([x+i*.49,y+.044,z],[.098,.029,.8/Math.cos(angle)],brass,[angle,0,0])
    }
  }
}

function quay(b:Craft,walls:Wall[]){
  const rng=random(823)
  // Old seawall at the breach, with a gap wide enough to fight through.
  for(let i=-4;i<=4;i++){
    if(Math.abs(i)<2)continue
    const z=-13+i*1.13,y=i%2===0?2.44:1.81
    b.box([-22,.18,z],[.94,2.56,1.1],shadow)
    b.box([-22,(1.41+y)/2,z],[.88,y-1.41,1.08],ash)
    b.box([-22,y,z],[1.04,.19,1.11],bone,[rng(-.09,.09),0,0])
    b.box([-22,y-.15,z],[.93,.11,1.07],copper)
    walls.push({x:-22,z,y:(y-.89)/2,height:y+1.12,width:1,depth:1.12})
  }
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    if(i*i+j*j>12||rng()<.17)continue
    const x=-27+i*1.32+(j%2)*.27,z=-13+j*1.22
    b.box([x,1.337,z],[1.27,.21,1.18],tint(ash,rng(.87,1.24)),[0,rng(-.026,.026),0])
  }

  // A torn fishing net hangs in the shallows below the line anchor.
  for(const x of [-21,-17]){
    b.stack(x,14,[[-2,.19,slate],[.13,.18,green],[1.65,.16,0x905444],[1.75,.19,brass],
      [1.82,.16,0xca8a5d],[1.82,.001,bone]],7)
    walls.push({x,z:14,y:0,width:.37,depth:.37,height:3.64,round:true})
  }
  function knot(i:number,j:number):Point{
    const t=i/12
    return [-21+4*t,1.64-.47*sin(PI*t)-j*.235,14+.085*j*sin(PI*t)+.03*cos(j+i)]
  }
  for(let i=0;i<12;i++){
    const depth=Math.abs(i-8)<2?1:i%4===1?4:5
    b.beam(knot(i,0),knot(i+1,0),.042,0xbd8a58,.042,5)
    if(i%2)b.oval(knot(i,0),[.082,.124,.082],i%3?copper:bone,undefined,5)
    for(let j=0;j<depth;j++){
      b.beam(knot(i,j),knot(i+1,j+1),.013,0x885643,.013,3)
      b.beam(knot(i+1,j),knot(i,j+1),.013,0x597372,.013,3)
    }
  }
  walls.push({x:-19,z:14.11,y:.95,width:3.99,depth:.26,height:1.29})
}

function skyline(land:Land):Prop{
  const b=new Craft(),l=new Craft(),rng=random(land.seed+244)
  for(let j=0;j<26;j++){
    const a=TAU*(j+rng(-.24,.24))/26,r=rng(51,57)
    const [x,,z]=around(a,r,0),h=land.ground(x,z)
    const y=h+rng(2,11)+(j%3===1?5:0)
    if(j%3===0){
      b.box([x,(y-5)*.5,z],[7,y+5,6],shadow,[0,a,0])
      for(const k of [-1,1])b.box(around(a+k*PI/2,2.6,y,x,z),[1.1,4,6.5],ash,[0,a,0])
      b.box([x,y,z],[7.26,.41,6.7],bone,[0,a,0])
    }else{
      const radius=rng(2.3,4.08)
      rotunda(b,l,x,z,radius,y,true)
      // Viewed low from the east arena the near slope can hide the entire
      // footing. Fan dressed buttresses downhill and shade the lower course.
      if(x>5&&z<-9){
        const top=Math.min(y-3,h+1.26)
        b.stack(x,z,[[h-7,radius+1.33,slate],[top-.34,radius+.38,shadow],
          [top-.31,radius+.47,green],[top,radius+.41,bone],[top+.07,radius,tint(ash,.78)]],10)
        for(let k=-2;k<=2;k++){
          const u=a+PI+k*.63
          const foot=around(u,radius+1.43,h-5.65,x,z)
          const tip=around(u,radius+.13,top+1.35,x,z)
          b.beam(foot,tip,.59,shadow,.32,5)
          b.box(around(u,radius+.21,top+.96,x,z),[.74,.19,.86],bone,[0,u,0])
          if(k%2)l.box(around(u+.314,radius,top-.2,x,z),[.39,2.41,.18],lit,[0,u+.314,0])
        }
      }
    }
  }
  const prop=finish(b,l)
  prop.root.traverse(o=>{o.castShadow=false})
  return prop
}

export function city(land:Land,walls:Wall[]):Prop[]{
  const b=new Craft(),l=new Craft()
  const props=clockTower(walls)
  // Plinth below the monument extends to the uneven bed of the lagoon.
  b.stack(-1,-14.8,[[-6,4.31,slate],[-3.14,4.31,green],[-2.77,4.32,ash],[-2.71,.02,slate]],24)
  for(const [x,z,yaw] of ruins){
    const p=landmark('ruin',land.seed+x)
    const y=land.ground(x,z)
    p.root.name='潮蝕門'
    p.root.position.set(x,y,z)
    p.root.rotation.y=yaw
    props.push(p)
    const h=random(land.seed+x)(3.79,6.44)
    for(const s of [-1,1]){
      const u=x+s*1.65*cos(yaw),v=z-s*1.65*sin(yaw)
      b.pillar([u,y-.35,v],.63,.6,.71,shadow,10)
      walls.push({x:u,z:v,y:y+h*.5,width:1.01,depth:1.01,height:h+1.33,round:true})
    }
    walls.push({x,z,y:y+h+1.66,width:4.35,height:1.48,depth:1.09,yaw})
  }
  for(const [x,z,r,y] of domes){
    rotunda(b,l,x,z,r,y)
    walls.push({x,z,y:(y-6+r)/2,width:r*2.1,depth:r*2.1,height:y+6+r,round:true})
    if(x===14||x===-17.6)ribs(b,walls,x,z,r,y)
  }
  for(const [x,z,r,y,left,right] of arches)arcade(b,l,land,walls,x,z,r,y,left,right)
  stair(b,land)
  quay(b,walls)
  const blocks=finish(b,l)
  blocks.root.name='沉城拱廊'
  props.push(blocks,skyline(land))
  return props
}
