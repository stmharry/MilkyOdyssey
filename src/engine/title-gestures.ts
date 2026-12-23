import type { Action } from './input.ts'
import { clamp } from './math.ts'

/** Empty space on the title is a small stage. Capture starting there,
 * never on a control, so a swipe across Start cannot activate it. */
export class TitleGestures {
  private id?:number
  private x0=0
  private y0=0
  private radius=0
  private at=0
  x=0
  z=0
  private cover=document.getElementById('cover')!
  get active(){return !this.cover.hidden&&!this.cover.inert}
  constructor(tap:(a:Action)=>void){
    const cover=this.cover
    cover.addEventListener('pointerdown',e=>{
      if(!this.active||this.id!==undefined||e.button!==0)return
      if((e.target as Element).closest('button,a,label,input,select,.interactive'))return
      try{cover.setPointerCapture(e.pointerId)}catch{return}
      e.preventDefault()
      this.id=e.pointerId
      this.at=e.timeStamp
      this.x0=e.clientX;this.y0=e.clientY
      this.radius=0
    })
    cover.addEventListener('pointermove',e=>{
      if(this.id!==e.pointerId||!this.active)return
      const x=e.clientX-this.x0,y=e.clientY-this.y0,r=Math.hypot(x,y)
      this.radius=Math.max(this.radius,r)
      const scale=clamp((r-7)/44)/Math.max(r,1)
      this.x=x*scale;this.z=y*scale
    })
    cover.addEventListener('pointerup',e=>{
      if(this.id!==e.pointerId)return
      if(this.active){
        const x=e.clientX-this.x0,y=e.clientY-this.y0
        if(this.radius<=8&&Math.hypot(x,y)<=8)tap('attack')
        else if(e.timeStamp-this.at<=430&&Math.abs(y)>Math.max(34,1.28*Math.abs(x)))tap(y>0?'dodge':'skill')
      }
      this.reset()
    })
    for(const type of ['pointercancel','lostpointercapture'] as const)
      cover.addEventListener(type,e=>{if(e.pointerId===this.id)this.reset()})
  }
  reset(){
    const id=this.id
    this.id=undefined
    this.x=this.z=0
    if(id!==undefined&&this.cover.hasPointerCapture(id))this.cover.releasePointerCapture(id)
  }
}
