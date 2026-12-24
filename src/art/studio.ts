import * as T from 'three'
import { MeshBuilder, disposeTree, dropShadow, releaseResources } from './mesh.ts'
import { Wardrobe } from './gear.ts'
import type { Pose } from './hero.ts'
import type { Actor } from './contracts.ts'
import type { Role } from '../game/roster.ts'
import { createActor } from '../game/souls.ts'
import { articulation } from '../engine/voice.ts'
import { random, TAU } from '../engine/math.ts'

// Give the opening angle to the silhouette. The dog needs room for four
// feet and a tail, the cup needs its handle and the egg faces straight out.
const entry:Record<Role,number>={
  frog:-.52,egg:0,dog:-.72,rooster:-.83,fish:-.69,sigma:.32,
  trickster:-.33,veil:-.703,mouse:-.39,little:.24,bean:-.37,powder:-.545,
  cat:.42,rabbit:-.4,soy:.47,tea:-.31,bottle:.35,
}

/** Lit turntable for the journal. Reuses the main WebGL context and renders
 * instead of the paused overworld, including on devices limited to one canvas. */
export class Studio {
  private scene=new T.Scene()
  private camera=new T.PerspectiveCamera(30,1,.1,70)
  private clock=0
  private start=0
  private actor?:Actor
  private wardrobe?:Wardrobe
  private fitted=false
  private slot=-1
  private clockStep=0
  private refresh=false
  private radius=0
  private top=0
  private podium=new T.Group()
  private dust=new T.Group()
  private glyph=new T.Group()
  private center=new T.Vector2(.24,.5)
  private area=new T.Vector2()
  private backdrop=new T.ShaderMaterial({
    depthWrite:false,
    uniforms:{center:{value:this.center},scale:{value:this.area},time:{value:0}},
    vertexShader:`varying vec2 v;
      void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }`,
    fragmentShader:`varying vec2 v;uniform vec2 center;uniform vec2 scale;uniform float time;
      float hills(float x){
        return sin(x*2.21)*.062+cos(x*6.5)*.056+sin(x*13.)*.023+cos(x*28.)*.012+sin(x*71.)*.005;
      }
      float wave(float x,float t){return sin(7.*x+t)*.024+sin(17.*x-t*.6)*.011;}
      void main(){
        vec2 p=(v-center)*scale;
        float dist=length(p);
        vec3 shade=mix(vec3(.042,.13,.18),vec3(.24,.52,.52),.36*v.y+.57*exp(-dist*1.8));
        float edge=smoothstep(.381,.383,dist);
        vec3 sun=mix(vec3(.97,.65,.29),vec3(1.,.918,.674),v.y);
        shade=mix(shade,sun,(1.-edge)*.82);
        for(int i=0;i<3;i++){
          float n=float(i),x=p.x+n*17.;
          float line=p.y+.077+n*.088-hills(x+time*.004);
          vec3 rock=mix(vec3(.28,.52,.5),vec3(.052,.20,.25),n*.49);
          shade=mix(shade,rock,(1.-smoothstep(-.003,.002,line))*(.56+n*.18));
          shade+=vec3(.24,.22,.094)*exp(-abs(p.y+.25+.013*n-wave(x,time)) * 349.);
        }
        shade=mix(shade,vec3(.037,.135,.168),smoothstep(.21,.68,-p.y));
        shade+=vec3(.43,.39,.212)*exp(-abs(dist-.4)*510.);
        shade*=1.-smoothstep(.33,1.78,dist)*.53;
        gl_FragColor=vec4(shade,1.);
      }`,
  })
  private role?:Role
  private facing=.38
  private height=2.2
  private settle=true
  private gesture?:{id:number;x:number}
  private vel=0
  release(){releaseResources(this.scene)}
  constructor(readonly panel:HTMLElement){
    const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),this.backdrop)
    backdrop.frustumCulled=false;backdrop.renderOrder=-20
    const light=new T.DirectionalLight(0xffe8ba,2.12),rim=new T.DirectionalLight(0xffe7ae,3)
    light.position.set(4,6,4);rim.position.set(-3,4,-4)
    this.scene.add(backdrop,light,rim,new T.HemisphereLight(0xfffdf4,0xffceaa,1.58),this.podium,this.dust,this.glyph)
    const b=new MeshBuilder()
    b.pillar([0,-.12,0],1.48,1.61,.19,0x27504e,80)
    b.pillar([0,-.034,0],1.615,1.616,.04,0xc6964e,80)
    b.pillar([0,-.014,0],1.532,1.523,.024,0x387071,80)
    b.pillar([0,.001,0],1.245,1.245,.012,0x9aaf8a,80)
    for(let j=0;j<48;j++){
      const a=TAU*j/48,x=1.38*Math.sin(a),z=1.38*Math.cos(a)
      b.box([x,.006,z],[.024,.012,j%4?.072:.176],0xfadc91,[0,a,0])
      if(j%4===2)b.box([x,.01,z],[.063,.012,.063],0xfaebbc,[0,a+.785,0])
    }
    this.podium.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.72}),false))
    const shadow=dropShadow();shadow.position.y=.025;shadow.scale.setScalar(1.13);this.podium.add(shadow)
    const r=random(792),dust=new MeshBuilder()
    for(let j=0;j<134;j++){
      const a=r(0,TAU),d=r(1.4,4.42),size=r(.004,.018)
      dust.rock([Math.sin(a)*d,r(-.26,4.2),Math.cos(a)*d],[size,size*1.45,size],0xffedb7)
    }
    this.dust.add(dust.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.73}),false))
    panel.addEventListener('pointerdown',e=>{
      if(!['party','gear'].includes(panel.dataset.page??'')||e.target!==panel)return
      this.gesture={id:e.pointerId,x:e.clientX};this.vel=0
      panel.setPointerCapture(e.pointerId)
    })
    panel.addEventListener('pointermove',e=>{
      if(this.gesture?.id!==e.pointerId)return
      const dx=e.clientX-this.gesture.x
      this.vel=dx*.39;this.facing+=dx*.014
      this.gesture.x=e.clientX
    })
    panel.addEventListener('lostpointercapture',()=>this.gesture=undefined)
  }
  show(role:Role,gear?:string[],slot=-1,kit=false){
    const changed=role!==this.role
    if(changed)this.change(role)
    this.actor?.kit?.(kit&&!gear?.[2])
    if(changed||slot!==this.slot){
      this.slot=slot
      this.vel=0
      // Charms sit on the back or saddle. Face the pin toward the viewer.
      const left=['egg','cat','veil','tea'].includes(role)
      this.facing=slot===1?Math.PI+(left?.56:-.56):slot===-1?entry[role]:.31
      this.settle=true
    }
    this.refresh=true
    this.fitted=!!gear?.some(Boolean)
    if(gear)this.wardrobe??=new Wardrobe(this.actor!,role)
    this.wardrobe?.equip(gear?.[0]??'',gear?.[1]??'',gear?.[2]??'')
    if(this.fitted)this.measure()
  }
  // Bound the rotating silhouette, including asymmetric equipment on small
  // characters. Scan the new rigid parts only while changing the outfit.
  private measure(){
    const model=this.actor!.root
    const sample=new T.Vector3()
    const pose={stance:'proud' as const}
    this.actor!.animate(.07,pose)
    this.wardrobe?.update(.07,pose)
    model.position.y=.019*model.scale.y
    model.updateMatrixWorld(true)
    let r2=0,top=this.height
    model.traverse(o=>{
      if(!(o instanceof T.Mesh)||!(o.name.startsWith('gear.')||o.parent?.name.startsWith('gear.')))return
      const attr=o.geometry.getAttribute('position')
      for(let i=0;i<attr.count;i++){
        const {x,y,z}=sample.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld)
        r2=Math.max(r2,x*x+z*z);top=Math.max(top,y)
      }
    })
    this.radius=Math.sqrt(r2)
    this.top=top
  }
  private change(role:Role){
    this.start=this.clock
    this.wardrobe?.dispose()
    this.wardrobe=undefined
    if(this.actor)disposeTree(this.actor.root)
    const actor=this.actor=createActor(role)
    this.glyph.add(actor.root)
    this.role=role
    actor.animate(.1,{})
    // Refresh the skin bind inverse before Box3 samples the scaled bones.
    actor.root.updateMatrixWorld(true)
    const box=new T.Box3().setFromObject(actor.root)
    // Keep the solo portrait in the rig's own proportions, including the
    // minimum framing height for a round body and the gap below its feet.
    const scale=actor.root.scale.y
    const h=this.height=Math.max(1.53*scale,box.max.y)
    this.podium.scale.setScalar(.22*scale+h*.369)
    this.dust.scale.setScalar(scale)
  }
  draw(display:T.WebGLRenderer,dt:number,reduced:boolean){
    const {camera,area,center,actor}=this
    if(!actor)return
    this.clockStep+=dt
    const resize=Math.abs(this.area.x-this.area.y*display.domElement.width/display.domElement.height)>.0001
    if(!this.refresh&&!this.gesture&&!resize&&this.clockStep<1/30-.001)return
    this.refresh=false
    dt=Math.min(.12,this.clockStep)
    this.clockStep=0
    const w=display.domElement.width,h=display.domElement.height
    const wide=w>h
    const size=wide?Math.min(w*.498,h):Math.min(h*.495,w*.98)
    const ratio=size/h
    center.set(wide?.246:.5,wide?.51:.735)
    area.set(w/size,h/size)
    this.clock+=dt
    const age=this.clock-this.start
    this.backdrop.uniforms.time.value=reduced?0:this.clock
    if(!this.gesture){
      if(reduced)this.vel=0
      else{
        this.facing+=this.vel*dt
        this.vel*=Math.exp(-8*dt)
      }
    }
    const rise=reduced||this.fitted?0:Math.exp(-11*age)
    const still=reduced||this.role==='egg'
    actor.root.rotation.y=this.facing+(still?0:Math.sin(1.4*this.clock)*.063-rise*.45)
    actor.root.position.y=(.019+rise*.22)*actor.root.scale.y
    const outfit=this.slot!==-1
    const pose:Pose={
      stance:outfit||this.role==='powder'?'proud':this.role==='frog'?'ponder':'walk',
      mouth:reduced?0:articulation(age,this.role),
      look:!outfit&&this.role==='dog'?.33:0,
    }
    // Land on the actual held pose with reduced motion, including on the
    // first frame. The player can rotate the figure with no automatic spin.
    if(reduced&&this.settle)for(let i=0;i<8;i++)actor.animate(.1,pose)
    if(!reduced||this.settle)actor.animate(dt,pose)
    this.settle=false
    this.wardrobe?.update(reduced?0:dt,pose)
    this.dust.visible=!reduced
    this.dust.rotation.y=this.clock*.064
    this.dust.position.y=Math.sin(this.clock*.73)*.21*this.dust.scale.y
    this.podium.rotation.y=this.facing*.4
    camera.fov=32
    const height=this.fitted?Math.max(this.height*.54,this.top*.48):this.height*.48
    // Allow the full sweep of the whiskers and forked tail. Keep that
    // clearance in the fitting room even when a smaller item is equipped.
    const margin=this.role==='cat'?3.675:this.role==='fish'?4:this.role==='rooster'?2.806:2.68
    const body=this.height*(margin+(this.role==='fish'&&this.fitted?.265:0))
    const distance=(this.fitted?Math.max(body,this.height*(this.slot===1?2.86:3.08),
      this.radius*4.19,(this.top-height)*4.17+this.radius*.23):body)/ratio
    camera.position.set(0,height+.191*distance,distance)
    camera.lookAt(0,height,0)
    camera.setViewOffset(w,h,(.5-center.x)*w,(center.y-.5)*h,w,h)
    display.render(this.scene,camera)
  }
}
