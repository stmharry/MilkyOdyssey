import { pave } from './footing.ts'
import { clipPatches } from './visibility.ts'
import * as T from 'three'
import { MeshBuilder,tint } from '../art/mesh.ts'
import { mix, noise, random } from '../engine/math.ts'
import { naturalSurface, type GroundContacts } from './pigment.ts'
import type { Land } from './valley.ts'

type Node=[x:number,z:number]
const {sin,cos}=Math
/** The original crossing follows the low ridge. Flat stones sit flush with the
 * sampled walking surface, with broken shoulders and grass in the wider gaps. */
export function stonework(land:Land,contact:GroundContacts) {
  const mark=pave(land)
  const m=new MeshBuilder(),r=random(8075)
  const stone=new T.Color(0xd8c9ae)
  const face=new T.Color(0x736b67),lichen=new T.Color(0x979349)
  function flag(x:number,z:number,yaw:number,w:number,d:number,bank=false){
    const h=land.ground(x,z)
    if(h<land.water+.038)return
    const steps=[
      [-1,.51],[-.69,1],[.63,1],[1,.5],
      [1,-.57],[.65,-1],[-.55,-1],[-1,-.54],
    ]
    const start=m.positions.length/3
    const tone=tint(stone,r(.72,1.19)).lerp(face,r(.12,.54))
    const pale=tone.clone().lerp(lichen,bank?.36:.038)
    const height=bank?r(.109,.294):r(.021,.061)
    const bevel=bank?.16:.086
    const wear=r(.84,1.07)
    const across=cos(yaw),along=sin(yaw)
    mark(x,z,w,d,across,along)
    for(const [a,b] of steps){
      const width=w*a*r(.888,1.073),depth=d*b*r(.834,1.069)
      const dx=across*width+along*depth,dz=across*depth-along*width
      const gy=land.ground(x+dx,z+dz)
      const y=bank?mix(h,gy,.58):gy
      const color=tone.clone().lerp(pale,noise(x+dx*2,z+dz*2)+.41)
      const edge=r(.52,1.19)
      m.vertex(x+dx,y-(bank?.47:.092),z+dz,tint(color,.184))
      m.vertex(x+dx,y+height*.55,z+dz,tint(color,edge*.53))
      const px=dx*(1-bevel),pz=dz*(1-bevel)
      m.vertex(x+px,mix(y,h,bevel)+height*r(.84,1.09),z+pz,tint(color,wear))
    }
    const center=m.positions.length/3
    m.vertex(x,h+height+.009,z,tint(tone,1.09))
    for(let j=0;j<steps.length;j++){
      const a=start+j*3,b=start+((j+1)%steps.length)*3
      m.quad(a,b,b+1,a+1);m.quad(a+1,b+1,b+2,a+2)
      m.indices.push(a+2,b+2,center)
    }
    contact.stamp(x,z,w*1.87,d*1.79,yaw,bank?.33:.159,bank?.64:.49)
  }
  function course(points:Node[],size:number,joint:number,rows=1,border=false) {
    let remaining=0
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i]
      const gap=Math.hypot(u-x,v-z),yaw=Math.atan2(u-x,v-z)
      const ax=cos(yaw),az=-sin(yaw)
      while(remaining<gap){
        const len=joint*r(.74,1.31)
        const t=(remaining+len*.5)/gap
        if(t>1.12)break
        const cx=mix(x,u,t),cz=mix(z,v,t)
        const broken=!border&&r()<.12
        for(let j=0;j<rows;j++){
          if(broken||(rows>1&&r()<.152))continue
          const off=size*(j-(rows-1)*.5)+r(-.107,.107)
          flag(cx+ax*off,cz+az*off,yaw+r(-.169,.169),
            size*r(.356,.493),len*r(.376,.47),border)
        }
        remaining+=len
      }
      remaining=Math.max(0,remaining-gap)
    }
  }
  course([[1.19,23.42],[1.42,21.69],[.72,19.27],[-.11,16.61],[.114,11.3]],.994,.708)
  course([[-3.97,24.6],[-2.81,20.42],[-1.88,17.87],[-.42,12.17]],1.27,.79)
  course([[.04,13.81],[0,10.31]],1.15,.809,3)
  course([[.05,-4.38],[-.08,-6.19],[-.91,-10.24]],1.17,.787,3)
  course([[-1.47,-10.3],[-3.67,-13.13],[-6.34,-13.45],[-9.56,-11.84]],1.29,.778)
  course([[.7,-10.4],[4.7,-13.89],[8.48,-18.04],[10.6,-24],[10.9,-32.82]],1.069,.84,2)
  course([[.17,-9.04],[3.2,-9.92],[6.17,-10.277],[10.07,-9.16]],1.21,.79)
  course([[-5.03,17.23],[-9.02,17.66],[-11.07,17.24]],.987,.886)
  course([[11.11,20.11],[17.52,21.68]],1.01,.953,2)
  // Low terrace edges and the two worn corners of the bridge approaches.
  for(const side of [-1,1]){
    course([[2.06*side,10.306],[2.19*side,11.983],[2.96*side,12.958]],.426,.638,1,true)
    course([[2.07*side,-4.138],[2.43*side,-5.441],[3.23*side,-5.966]],.479,.712,1,true)
  }
  course([[7.47,-6.26],[10.7,-5.64],[13.38,-5.722],[16.95,-6.47]],.652,.931,1,true)
  course([[-5.264,-4.772],[-8.82,-3.47],[-13.47,-3.604],[-15.17,-5.25]],.512,.753,1,true)
  course([[-6.71,18.9],[-9.02,18.84],[-13.12,20.56]],.448,.89,1,true)
  const mesh=m.mesh(naturalSurface('paving'),false)
  mesh.name='River steps and terracing'
  mesh.receiveShadow=true
  return clipPatches(mesh,6)
}
