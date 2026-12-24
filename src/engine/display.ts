import {GraphicsUnavailable} from '../i18n/loading.ts'
import * as T from 'three'
import { Pacing, resolution } from './pacing.ts'
import { Lens } from './lens.ts'
import { releaseResources } from '../art/mesh.ts'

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
    this.renderer=this.createRenderer()
    this.resize()
    // The document defines the requested size. Observing the constrained
    // canvas itself would trigger another delivery while applying the limit.
    new ResizeObserver(()=>this.resize()).observe(document.body)
    window.addEventListener('resize',()=>this.resize())
    window.visualViewport?.addEventListener('resize',()=>this.resize())
    // An installed game can rotate while its document is frozen. Repaint
    // even if WebKit restores the very same size behind a paused menu.
    const restore=()=>{
      if(document.hidden)return
      this.resize()
      this.dirty=true
    }
    window.addEventListener('pageshow',restore)
    document.addEventListener('visibilitychange',restore)
    document.addEventListener('fullscreenchange',restore)
  }
  /** Some drivers defer pipeline setup until the first draw, even after the
   * programs have linked. Touch one triangle of each selected mesh under
   * the loading cover. Keep the same lights, masks and target as gameplay. */
  prepare(objects:T.Object3D[]){
    const {renderer:r,scene,camera}=this
    const undo:(()=>void)[]=[]
    const isolate=(o:T.Object3D)=>{
      const mask=o.layers.mask
      undo.push(()=>o.layers.mask=mask)
      o.layers.set(30)
    }
    const clip=r.getScissor(new T.Vector4()),wasClipped=r.getScissorTest()
    const shadows=r.shadowMap.needsUpdate
    try{
      isolate(camera)
      scene.traverseVisible(o=>{if(o instanceof T.Light)isolate(o)})
      for(const root of objects)root.traverse(o=>{
        if(!(o instanceof T.Mesh))return
        isolate(o)
        for(let node:T.Object3D|null=o;node;node=node.parent)if(!node.visible){
          const parent=node
          undo.push(()=>parent.visible=false)
          node.visible=true
        }
        const {geometry,frustumCulled}=o,{start,count}=geometry.drawRange
        undo.push(()=>{o.frustumCulled=frustumCulled;geometry.setDrawRange(start,count)})
        o.frustumCulled=false
        geometry.setDrawRange(0,3)
      })
      r.shadowMap.needsUpdate=false
      r.setScissor(0,0,1,1)
      r.setScissorTest(true)
      r.render(scene,camera)
    }finally{
      r.setScissor(clip)
      r.setScissorTest(wasClipped)
      r.shadowMap.needsUpdate=shadows
      for(let i=undo.length-1;i>=0;i--)undo[i]()
    }
  }
  resize() {
    // Some Home Screen windows expose a shorter hit-test area even when
    // the root requests the full height. Keep lower controls reachable
    // until WebKit grants the extra space. Never size from screen.height.
    const surface=this.canvas.parentElement!
    const wanted=document.body.clientHeight
    const visible=window.visualViewport?.height??innerHeight
    const clipped=visible>0&&wanted>visible+1&&
      !document.elementFromPoint(innerWidth/2,wanted-1)
    const limit=clipped?visible+'px':''
    if(surface.style.maxHeight!==limit)surface.style.maxHeight=limit
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight
    if(!w||!h||this.renderer.getContext().isContextLost())return
    const {width,height}=resolution(w,h,devicePixelRatio,this.quality,this.pace.relief)
    if(this.canvas.width!==width||this.canvas.height!==height){
      this.renderer.setSize(width,height,false)
      this.dirty=true
    }
    if(this.camera.aspect!==w/h){
      this.camera.aspect=w/h
      this.camera.updateProjectionMatrix()
      this.dirty=true
    }
  }
  private createRenderer(){
    const canvas=this.canvas
    const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
    if(!context||context.isContextLost())throw new GraphicsUnavailable()
    const renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true})
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    renderer.shadowMap.autoUpdate=false
    return renderer
  }
  interrupt(){
    // Dispose before restoration. Otherwise a later rotation can make old
    // Three listeners delete framebuffers in the new WebGL context.
    releaseResources(this.scene)
    this.lens=undefined
    this.renderer.dispose()
  }
  restore() {
    this.renderer=this.createRenderer()
    this.resize()
    this.renderer.shadowMap.needsUpdate=true
    this.shadowTick=0
    this.pace.clear()
    this.dirty=true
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
