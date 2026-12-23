import type { Land, Wall } from '../world/valley.ts'
import type { XZ } from '../engine/math.ts'

/** A reverse flood from the find gives the dog a route from any place
 * the player wanders during a sniff. Reuse it until the target changes.
 * The grid marks real solid footprints, excluding overhead gate beams. */
export class ScentRoute {
  private unit=.62
  private half:number
  private side:number
  private blocked:Uint8Array
  private next:Int32Array
  private queue:Int32Array
  private goal=-1
  private target?:XZ
  constructor(land:Land,walls:Wall[]){
    const half=this.half=Math.ceil(land.limit/this.unit)+2
    const side=this.side=half*2+1
    const n=side*side
    this.blocked=new Uint8Array(n)
    this.next=new Int32Array(n)
    this.queue=new Int32Array(n)
    const u=this.unit
    for(let x=-half;x<=half;x++)for(let z=-half;z<=half;z++){
      if((x*x+z*z)*u*u>land.limit*land.limit)this.blocked[this.index(x,z)]=1
    }
    for(const w of walls){
      if(w.y-w.height*.5>land.floor(w.x,w.z)+1.95)continue
      const r=Math.hypot(w.width,w.depth)*.5+.64
      const a=Math.cos(w.yaw||0),b=Math.sin(w.yaw||0)
      const left=Math.max(-half,Math.ceil((w.x-r)/u)),right=Math.min(half,Math.floor((w.x+r)/u))
      const top=Math.max(-half,Math.ceil((w.z-r)/u)),bottom=Math.min(half,Math.floor((w.z+r)/u))
      for(let z=top;z<=bottom;z++)for(let x=left;x<=right;x++){
        const dx=x*u-w.x,dz=z*u-w.z
        const ox=Math.max(0,Math.abs(dx*a-dz*b)-w.width*.5)
        const oz=Math.max(0,Math.abs(dx*b+dz*a)-w.depth*.5)
        if(w.round?dx*dx+dz*dz<(w.width*.5+.61)**2:ox*ox+oz*oz<.61**2)
          this.blocked[this.index(x,z)]=1
      }
    }
  }
  private index(x:number,z:number){return (z+this.half)*this.side+x+this.half}
  private point(i:number){return {x:(i%this.side-this.half)*this.unit,z:(Math.floor(i/this.side)-this.half)*this.unit}}
  private nearest(p:XZ,reachable=false){
    const x=Math.round(p.x/this.unit),z=Math.round(p.z/this.unit)
    for(let r=0;r<=6;r++){
      let best=-1,score=Infinity
      for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
        const i=this.index(x+a,z+b)
        if(this.blocked[i]!==0||(reachable&&this.next[i]<0))continue
        const d=((x+a)*this.unit-p.x)**2+((z+b)*this.unit-p.z)**2
        if(d<score){score=d;best=i}
      }
      if(best>=0)return best
    }
    return -1
  }
  private sniff(target:XZ){
    this.target=target
    const goal=this.goal=this.nearest(target)
    const {queue,next,blocked,side}=this
    next.fill(-1)
    if(goal<0)return
    let head=0,count=1
    queue[0]=goal;next[goal]=goal
    const steps=[-1,1,-side,side,1+side,-1-side,side-1,1-side]
    while(head<count){
      const at=queue[head++]
      for(let k=0;k<8;k++){
        const offset=steps[k],i=at+offset
        if(blocked[i]||next[i]!==-1)continue
        if(k>3){
          const across=offset===side+1||offset===1-side?1:-1
          if(blocked[at+across]||blocked[i-across])continue
        }
        next[i]=at;queue[count++]=i
      }
    }
  }
  private clear(a:XZ,b:XZ){
    const x=b.x-a.x,z=b.z-a.z
    const n=Math.ceil(Math.hypot(x,z)*3/this.unit)
    for(let i=1;i<n;i++)if(this.blocked[this.index(Math.round((a.x+x*i/n)/this.unit),Math.round((a.z+z*i/n)/this.unit))])return false
    return true
  }
  /** Waypoints in world coordinates. The visible track only needs the
   * next few metres. Leave the last footstep outside the target's collider. */
  path(start:XZ,target:XZ,range=17):XZ[]{
    if(this.target!==target)this.sniff(target)
    const result:XZ[]=[{x:start.x,z:start.z}]
    let id=this.nearest(start,true)
    if(id<0||this.goal<0)return [...result,target]
    let at=this.point(id)
    const raw=[at]
    while(id!==this.goal&&range>0){
      id=this.next[id]
      const p=this.point(id)
      range-=Math.hypot(p.x-at.x,p.z-at.z)
      raw.push(p);at=p
    }
    if(id===this.goal&&this.clear(at,target))raw.push(target)
    for(let i=0;i<raw.length;){
      let j=raw.length-1
      while(j>i&&!this.clear(result[result.length-1],raw[j]))j--
      result.push(raw[j]);i=j+1
    }
    return result
  }
}
