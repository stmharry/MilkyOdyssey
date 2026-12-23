import { stature } from './stature.ts'
import * as T from 'three'
import { clamp } from '../engine/math.ts'
import type { Role } from './roster.ts'

const toRadians=Math.PI/180

// A small stable envelope around the speaking features, measured from the
// conversation anchor. Z is forward, so a dog’s grin is closer than its
// forehead. Do not chase a blinking eyelid with the camera.
type Marks=readonly [crown:number,back:number,chin:number,front:number]
const portraits:Partial<Record<Role,Marks>>={
  frog:[.703,.225,.01,.42],
  dog:[.705,.49,-.329,.948],
  egg:[.583,.028,-.099,.653],
  little:[.571,.14,-.314,.41],
  rabbit:[1.079,.08,-.479,.446],
  // Both lean deep into the foreground when speaking. Protect the low
  // muzzle and the underside of the cup's grin above large subtitles.
  cat:[.812,.245,-.643,1.211],
  bean:[.448,.063,-.405,.69],
  rooster:[.894,.094,-.383,.615],
  fish:[.608,.088,-.436,.74],
  veil:[.211,.193,-.266,.345],
  mouse:[.81,.11,-.458,.546],
  trickster:[.731,.135,-.427,.513],
  sigma:[.667,.089,-.264,.431],
  tea:[.799,.095,-.729,.817],
  soy:[.71,.04,-.578,.53],
  powder:[.722,.194,-.262,.436],
}
const common:Marks=[.71,.04,-.38,.381]

/** Fit a pair of camera-space angles inside the usable vertical interval
 * [bottom,top] of the viewport. Prefer the authored lens, then a small
 * tilt, widening only if both constraints cannot be met at that lens. */
export function compose(fov:number,top:number,bottom:number,hi:number,lo:number){
  const lens=Math.tan(fov*toRadians*.5)
  let t=lens
  if(Math.atan(top*t)-Math.atan(bottom*t)<hi-lo){
    let min=t,max=Math.tan(Math.max(78,fov)*toRadians*.5)
    for(let n=0;n<11;n++){
      const mid=(min+max)*.5
      if(Math.atan(top*mid)-Math.atan(bottom*mid)<hi-lo)min=mid
      else max=mid
    }
    t=max
  }
  const up=hi-Math.atan(top*t),down=lo-Math.atan(bottom*t)
  const tilt=up>down?(up+down)/2:clamp(0,up,down)
  return {fov:t===lens?fov:Math.atan(t)*2/toRadians,tilt}
}

export class Framing {
  private dirty=true
  private panel?:HTMLElement
  private top=.84
  private bottom=-.3
  private point=new T.Vector3()
  private observer=new ResizeObserver(()=>{this.dirty=true})
  constructor(private scene:HTMLElement){this.observer.observe(scene)}
  caption(panel?:HTMLElement){
    if(this.panel)this.observer.unobserve(this.panel)
    this.panel=panel
    if(panel)this.observer.observe(panel)
    this.dirty=true
  }
  private measure(){
    if(!this.dirty||!this.panel)return
    const h=this.scene.clientHeight
    if(!h)return
    const matte=this.scene.querySelector<HTMLElement>('.cinema')!.clientTop
    const air=Math.max(8,.029*h)
    this.top=1-2*(matte+air)/h
    this.bottom=1-2*clamp((this.panel.offsetTop-air)/h,.32,.934)
    this.dirty=false
  }
  private elevation(view:T.PerspectiveCamera,anchor:T.Vector3,y:number,z:number,yaw:number){
    const p=this.point.copy(anchor)
    p.x+=Math.sin(yaw)*z
    p.y+=y
    p.z+=Math.cos(yaw)*z
    p.applyMatrix4(view.matrixWorldInverse)
    return Math.atan2(p.y,-p.z)
  }
  face(view:T.PerspectiveCamera,role:Role,anchor:T.Vector3,yaw:number){
    this.fit(view,anchor,yaw,portraits[role]??common,stature[role])
  }
  fit(view:T.PerspectiveCamera,anchor:T.Vector3,yaw:number,marks:Marks,scale=1){
    this.measure()
    view.updateMatrixWorld()
    const hi=this.elevation(view,anchor,marks[0]*scale,marks[1]*scale,yaw)
    const lo=this.elevation(view,anchor,marks[2]*scale,marks[3]*scale,yaw)
    const {fov,tilt}=compose(view.fov,this.top,this.bottom,hi,lo)
    if(tilt)view.rotateX(tilt)
    view.fov=fov
  }
}
