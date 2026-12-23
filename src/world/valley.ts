import { clamp, fbm, mix, noise, smooth, type XZ } from '../engine/math.ts'
import type { Roof, Structure } from '../art/contracts.ts'

export interface Lot extends XZ {
  type: Structure
  yaw: number
  roof?: Roof
  base: number
  radius: number
}
export interface Wall extends XZ {
  y: number
  width: number
  height: number
  depth: number
  yaw?: number
  round?: boolean
  trunk?: boolean
}
export type Route = [number,number,number,number,number]
export const spawn = {x:1.25,z:26}
export const river = (x:number) => 3+3.25*Math.sin(x*.154) - 6.8*smooth(17,36,-x) + 4.6*smooth(16,36,x)
export const bank = (x:number, z:number) => Math.abs(z-river(x)) - (3.35+1.06*Math.sin(x*.218)**2)
const lots:Lot[]=[
  // A processional path leads across the water from the overlook to the bell.
  {type:'bridge',x:0,z:3,yaw:0,base:1.07,radius:0},
  {type:'mill',x:13,z:-11,yaw:-.52,roof:'rust',base:3.5,radius:4.8},
  {type:'cottage',x:-11,z:-8.9,yaw:.52,roof:'rust',base:1.85,radius:4.1},
  {type:'shop',x:-6,z:-17.8,yaw:.18,roof:'teal',base:2.06,radius:4.7},
  {type:'cottage',x:4.6,z:-19.7,yaw:-.38,roof:'gold',base:2.45,radius:4.35},
  {type:'cottage',x:-18.5,z:-14.7,yaw:.86,roof:'gold',base:2.77,radius:4},
  {type:'shrine',x:21,z:20.2,yaw:-1.08,roof:'teal',base:3.95,radius:3.8},
  {type:'cottage',x:-14.9,z:16.3,yaw:1.22,roof:'teal',base:2.85,radius:4.2},
  {type:'gate',x:11,z:-36,yaw:0,base:4.2,radius:4.3},
  {type:'well',x:-4.3,z:-10.2,yaw:.12,base:1.84,radius:1.82},
  {type:'stall',x:5,z:-7,yaw:-1.4,base:1.93,radius:2.3},
  {type:'shrine',x:-31.6,z:-21,yaw:1.6,roof:'rust',base:3.6,radius:3.2},
]
const roads:Route[]=[
  [-6,38,-3.6,22,1.52],[-3.6,22,0,10,1.62],[0,10,0,-5,2.13],
  [0,-5,-.9,-10,3.15],[-.9,-10,-5,-12.8,2.7],[-5,-12.8,-9,-6,1.45],
  [-.7,-10,6,-15.2,1.83],[1,-10,10,-7.5,1.59],[6,-15.2,10.5,-24,1.44],
  [10.5,-24,11,-41,1.65],[-6,-12,-15,-11,1.63],[-14,-11,-18.5,-24,1.2],
  [-1.7,17,-11.5,17.7,1.2],[.2,14,10.6,19.8,1.26],[10.6,19.8,17.8,21.5,1.24],
]
const warp=.42,grain=.11
// A whole row or meadow tile can skip roads beyond its last visible ramp.
// Include the full edge noise and a centimetre for rounded vertex positions.
export function roadsNear(roads:Route[],x:number,z:number,halfWidth:number,halfDepth:number,ramp:number){
  const pad=ramp+warp+grain+.01
  return roads.filter(([x1,z1,x2,z2,w])=>
    Math.min(z1,z2)<=z+halfDepth+w+pad&&Math.max(z1,z2)>=z-halfDepth-w-pad&&
    Math.min(x1,x2)<=x+halfWidth+w+pad&&Math.max(x1,x2)>=x-halfWidth-w-pad)
}

export function trail(roads:Route[], x:number,z:number) {
  let gap = 20
  for(const [x1,z1,x2,z2,w] of roads){
    const dx=x2-x1,dz=z2-z1
    const t = clamp(((x-x1)*dx+(z-z1)*dz)/(dx*dx+dz*dz))
    const ox=x-x1-t*dx,oz=z-z1-t*dz
    const d2=ox*ox+oz*oz
    if(d2<(gap+w)*(gap+w)) gap = Math.min(gap,Math.sqrt(d2)-w)
  }
  return gap+warp*noise(x*.72,z*.72)+grain*noise(x*2,z*2)
}
export interface Land {
  id:number
  seed:number
  limit:number
  lots:Lot[]
  roads:Route[]
  water:number
  spawn:XZ
  ground:(x:number,z:number)=>number
  floor:(x:number,z:number)=>number
  bank:(x:number,z:number)=>number
  clear:(x:number,z:number,padding?:number)=>boolean
}

function ground(x:number,z:number) {
  const side = bank(x,z)
  const rim = smooth(34,56,Math.hypot(x,z))
  let y = 1.8+fbm(x*.064+11.4,z*.058+22,3)*1.57+.32*noise(x*.165,z*.16)
  y+=smooth(12,29,z)*2.1+smooth(21,37,-z)*1.96
  y+=rim*(6.7+fbm(x*.068,z*.06)*12)
  y+=1.4*Math.exp(-((x-14)**2+(z+13)**2)*.011)
  y+=1.72*Math.exp(-((x-20)**2+(z-22)**2)*.015)
  y=mix(y,4.7+.058*(z-26)-.018*x,smooth(9,2.6,Math.hypot(x-1,z-26)))
  y=mix(y,3.38,smooth(15,10,Math.hypot(x+17,z+29)))
  y=mix(-1.2+noise(.2*x,.2*z)*.27,y,smooth(-2,5.8,side))
  y=mix(y,1.07,smooth(5,2,Math.abs(x))*smooth(3.1,.64,Math.abs(Math.abs(z-3)-7)))
  for(const l of lots) {
    if(!l.radius||Math.abs(l.x-x)>l.radius+3.8||Math.abs(l.z-z)>l.radius+3.8) continue
    y=mix(y,l.base,smooth(l.radius+3.8,l.radius*.85,Math.hypot(l.x-x,l.z-z)))
  }
  return y
}

export const bridgeHeight = (z:number) => 1.07+.6*Math.sin(Math.PI*clamp((z+4)/14))
export const village:Land = {
  id:0,seed:7535,limit:46,spawn,lots,roads,ground,bank,water:0,
  floor(x,z){
    const y = ground(x,z)
    if(Math.abs(x)<2.02 && z>=-4.3 && z<=10.3) return Math.max(bridgeHeight(z),y)
    return Math.max(-.49,y)
  },
  clear(x,z,pad=0) {
    if(trail(roads,x,z)<pad) return true
    if(Math.hypot(x+17,z+29)<11.7+pad || Math.hypot(x-1.25,z-26)<3+pad) return true
    return lots.some(l=>l.radius && (x-l.x)**2+(z-l.z)**2<(l.radius+pad)**2)
  }
}

export function lotWalls(l:Lot):Wall[] {
  const out:Wall[]=[]
  function add(w:number,d:number,h:number,dx=0,dz=0,round=false,dy=0) {
    out.push({x:l.x+Math.cos(l.yaw)*dx+Math.sin(l.yaw)*dz,z:l.z+Math.cos(l.yaw)*dz-Math.sin(l.yaw)*dx,
      y:l.base+h/2+dy,width:w,height:h,depth:d,yaw:l.yaw,round})
  }
  switch(l.type) {
    case 'cottage': add(5.48,4.68,5.2);break
    case 'mill': add(6,6,11,0,0,true);break
    case 'shop': add(6.1,5.08,5.6);break
    case 'stall':add(3.28,2.34,3);break
    case 'shrine':add(4,3.12,4);break
    case 'well':add(2.76,2.76,2.5,0,0,true);break
    case 'gate':for(const s of [-1,1])add(.93,1.4,4.5,s*2.65);add(7.1,1.95,1.76,0,0,false,4.24);break
    case 'bridge':for(const s of [-1,1])add(.31,13.96,2.6,s*2.09,0,false,-1.28);break
    case 'lamp':add(.34,.34,2.7,0,0,true);break
  }
  return out
}
