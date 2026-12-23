import * as T from 'three'
import { clamp, mix } from '../engine/math.ts'

/**
 * Bake the broad light loss under a crown and along its sun ray into the
 * existing terrain vertices. The first channel is the fraction of the sky
 * obscured overhead, the second is penumbra. Thin branches still use the
 * moving depth map. This has no render target or texture sampling cost.
 */
export class CanopyShade {
  readonly field:T.BufferAttribute
  private values:Uint8Array
  private stride:number
  private perMeter:number
  private floor=Infinity
  private ground:T.BufferAttribute|T.InterleavedBufferAttribute
  constructor(geo:T.BufferGeometry,private count:number,private radius:number,private sun:T.Vector3){
    this.stride=count+1
    this.perMeter=count/(2*radius)
    this.ground=geo.getAttribute('position')
    if(this.ground.count!==this.stride*this.stride||sun.y<=0)throw new Error('Invalid terrain or sun')
    for(let i=0;i<this.ground.count;i++)this.floor=Math.min(this.floor,this.ground.getY(i))
    this.values=new Uint8Array(this.ground.count*2)
    this.field=new T.BufferAttribute(this.values,2,true)
    geo.setAttribute('cover',this.field)
  }
  // A sloping bank can meet the light much sooner than the river below it.
  // Clip to the swept sphere on the lowest possible plane, then intersect
  // a ray from the actual surface point. Reject casts uphill of the crown.
  crown(x:number,y:number,z:number,r:number,opacity:number){
    const s=this.sun,n=this.count,f=this.perMeter,h=this.radius
    const reach=(y+r-this.floor)/s.y
    const edge=r*1.63
    const left=Math.max(0,Math.ceil((x-Math.max(0,s.x*reach)-edge+h)*f))
    const right=Math.min(n,Math.floor((x-Math.min(0,s.x*reach)+edge+h)*f))
    const first=Math.max(0,Math.ceil((h-z+Math.min(0,s.z*reach)-edge)*f))
    const last=Math.min(n,Math.floor((h-z+Math.max(0,s.z*reach)+edge)*f))
    const inv=1/(r*r),data=this.values
    for(let j=first;j<=last;j++){
      const dz=z-h+j/f
      for(let i=left;i<=right;i++){
        const dx=x+h-i/f,point=j*this.stride+i,idx=point*2
        const dy=y-this.ground.getY(point)
        if(dy<0)continue
        const flat=dx*dx+dz*dz
        const sky=1-flat*inv*.38
        if(sky>0)data[idx]+=Math.round((255-data[idx])*sky*sky*.656*opacity)
        const along=dx*s.x+dy*s.y+dz*s.z
        if(along<=0)continue
        const core=1-Math.max(0,flat+dy*dy-along*along)*inv
        if(core>0)data[idx+1]+=Math.round((255-data[idx+1])*core*core*(3-2*core)*opacity)
      }
    }
  }
  // Reuse the same field for one clump of grass at a time.
  sample(x:number,z:number,channel:0|1){
    const n=this.count,k=this.stride*2,values=this.values
    const a=clamp((this.radius+x)*this.perMeter,0,n),b=clamp((this.radius-z)*this.perMeter,0,n)
    const i=Math.min(n-1,a|0),j=Math.min(n-1,b|0)
    const p=j*k+i*2+channel
    return mix(mix(values[p],values[p+2],a-i),mix(values[p+k],values[p+k+2],a-i),b-j)/255
  }
}
