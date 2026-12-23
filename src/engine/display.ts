import * as T from 'three'
import { clamp } from './math.ts'

export class Display {
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(53,1,.089,440)
  renderer:T.WebGLRenderer
  small=matchMedia('(pointer: coarse)').matches || innerHeight<550
  quality=this.small?1:2
  auto=true
  private count=0
  private sum=0
  private budget=1.8
  private frameSkip=false
  private last=0
  private frames=0
  private shadowTick=0
  constructor(readonly canvas:HTMLCanvasElement){
    this.renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFShadowMap
    this.renderer.shadowMap.autoUpdate=false
    this.resize()
    new ResizeObserver(()=>this.resize()).observe(canvas)
    window.addEventListener('resize',()=>this.resize())
    window.visualViewport?.addEventListener('resize',()=>this.resize())
  }
  resize() {
    const w=Math.max(1,this.canvas.clientWidth),h=Math.max(1,this.canvas.clientHeight)
    const pixels=this.quality===2?2250000:this.quality===1?1200000:615000
    const scale=Math.min(Math.sqrt(pixels/(w*h)),devicePixelRatio*[.8,1,1.15][this.quality],1.85)
    this.renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    this.camera.aspect=w/h; this.camera.updateProjectionMatrix()
  }
  select(level:number) {
    this.auto=level<0
    this.quality=this.auto?(this.small?1:2):clamp(level,0,2)
    this.frameSkip=false;this.count=this.sum=0;this.budget=2
    this.resize()
  }
  sample(now:number) {
    const elapsed=now-this.last
    // Cap presentation only after sustained overload. Simulation always uses fixed steps.
    if(this.frameSkip && elapsed<30)return false
    this.last=now
    this.frames++
    if(this.auto && elapsed>180 && this.frames>3 && this.quality>0){
      this.quality=0;this.resize()
    }
    if(this.auto && elapsed<5000 && this.frames>8) {
      this.sum+=elapsed; this.count++
      if(this.sum>=this.budget*1000 && this.count>=12){
        const average=this.sum/this.count
        if(average>25 && this.quality>0) {
          this.quality--;this.resize()
        }else if(this.quality===0 && average>28) this.frameSkip=true
        else if(average<17.65 && this.quality<2 && this.budget>=6) {
          this.quality++;this.resize()
        }
        this.count=this.sum=0;this.budget=average>20?2.5:Math.min(10,this.budget*2)
      }
    }
    return true
  }
  draw() {
    if(this.shadowTick++%(this.quality===0?4:this.quality===1?2:1)===0)this.renderer.shadowMap.needsUpdate=true
    this.renderer.render(this.scene,this.camera)
  }
}
