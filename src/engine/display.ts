import * as T from 'three'
import { Pacing, resolution } from './pacing.ts'
import { Lens } from './lens.ts'

export class Display {
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(53,1,.089,440)
  renderer:T.WebGLRenderer
  small=matchMedia('(pointer: coarse)').matches || innerHeight<550
  pace=new Pacing(this.small)
  get quality(){return this.pace.quality}
  dirty=true
  private shadowTick=0
  private lens?:Lens
  constructor(readonly canvas:HTMLCanvasElement){
    const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
    if(!context)throw new Error('請開啟 WebGL 2，並使用支援 3D 加速的瀏覽器。')
    this.renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true})
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFShadowMap
    this.renderer.shadowMap.autoUpdate=false
    this.resize()
    new ResizeObserver(()=>this.resize()).observe(canvas)
    window.addEventListener('resize',()=>this.resize())
    window.visualViewport?.addEventListener('resize',()=>this.resize())
  }
  /** Issue program links while the cover or travel fade is still on screen.
   * Use the actual lights and materials, even for a distant LOD or a hidden
   * particle batch. No extra draws, readbacks or waits on the driver. */
  prepare(objects:T.Object3D[]){
    for(const root of objects)this.renderer.compile(root,this.camera,this.scene)
  }
  resize() {
    const w=Math.max(1,this.canvas.clientWidth),h=Math.max(1,this.canvas.clientHeight)
    const {width,height}=resolution(w,h,devicePixelRatio,this.quality,this.pace.relief)
    if(this.canvas.width!==width||this.canvas.height!==height){
      this.renderer.setSize(width,height,false)
      this.dirty=true
    }
    this.camera.aspect=w/h; this.camera.updateProjectionMatrix()
  }
  select(level:number) {
    this.pace.select(level);this.resize()
    this.dirty=true
  }
  sample(now:number) {
    const current=this.quality,relief=this.pace.relief
    const ready=this.pace.sample(now)
    if(this.quality!==current||this.pace.relief!==relief)this.resize()
    return ready
  }
  snapshot(){
    return {...this.pace.report(),width:this.canvas.width,height:this.canvas.height}
  }
  draw(distance=0,aperture=0) {
    this.dirty=false
    if(this.shadowTick++%(this.quality===0?4:this.quality===1?2:1)===0)this.renderer.shadowMap.needsUpdate=true
    if(distance>0&&aperture>0&&this.quality>0){
      this.lens??=new Lens()
      this.lens.render(this.renderer,this.scene,this.camera,distance,aperture)
    }else{
      this.lens?.release()
      this.renderer.render(this.scene,this.camera)
    }
  }
}
