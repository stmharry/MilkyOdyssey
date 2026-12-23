import { Craft, cos, sin, TAU } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import type { Land } from '../../valley.ts'

// Wind-scoured flakes. Bury the broken skirt on the downhill side too.
export function spall(b:Craft,land:Land,x:number,z:number,r:number,h:number,a:number,c:number){
  const y=land.ground(x,z),k=b.positions.length/3
  for(let j=0;j<5;j++){
    const t=j*TAU/5,d=r*(.94+.16*sin(7*t+a))
    const u=d*(sin(t)*cos(a)+.66*cos(t)*sin(a)),v=d*(.66*cos(t)*cos(a)-sin(t)*sin(a))
    b.vertex(x+u,Math.min(y,land.ground(x+u,z+v))-.12,z+v,tint(c,.37))
    b.vertex(x+u*.78,y+h*(.63+.28*sin(t+a)),z+v*.78,tint(c,.8+.23*cos(t*2)))
    const i=k+j*2,n=k+(j+1)%5*2
    b.quad(i,n,n+1,i+1)
    b.indices.push(i+1,n+1,k+10)
  }
  b.vertex(x+r*.25*cos(a),y+h,z-r*.25*sin(a),tint(c,1.34))
}

// A battered block with eight unequal corner cuts and a sand-darkened foot.
// Split the cap normals from the faces to keep a crisp, light-catching rim.
export function ashlar(b:Craft,x:number,y:number,z:number,w:number,h:number,d:number,c:number,yaw=0,batter=.96){
  const k=b.positions.length/3,seed=3*x+7*y-2*z
  for(let i=0;i<8;i++){
    const cut=.16+.28*(.5+.5*sin(seed+4*i))
    const u=(i<4?1:-1)*w*.5*(i%4===0||i%4===3?1-cut:1)
    const v=((i+2)%8<4?1:-1)*d*.5*(i%4===1||i%4===2?1-cut:1)
    const a=u*cos(yaw)+v*sin(yaw),l=v*cos(yaw)-u*sin(yaw)
    const shade=.9+.17*cos(seed+6.8*i)
    b.vertex(x+a,y,z+l,tint(c,.55*shade))
    b.vertex(x+a*batter,y+h*(.975+.025*sin(seed+2*i)),z+l*batter,tint(c,1.17*shade))
    const j=k+2*i,n=k+2*((i+1)%8)
    b.quad(j,n,n+1,j+1)
    if(i>1)b.indices.push(k,j,j-2)
  }
  const cap=b.positions.length/3
  for(let i=0;i<8;i++){
    const j=(k+i*2+1)*3
    b.vertex(b.positions[j],b.positions[j+1],b.positions[j+2],tint(c,1.15+.13*sin(seed+3*i)))
    if(i>1)b.indices.push(cap,cap+i-1,cap+i)
  }
}
