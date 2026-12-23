import { modelName } from '../game/roster.ts'
import * as T from 'three'
import { contact } from './contact.ts'
import { clamp, decay, mix, smooth, TAU } from '../engine/math.ts'
import { tint } from './mesh.ts'
import { bodySkin, mouthLine, legWidth, upper as a, lower as b, rest, shoulder as shoulders, shoulderY as armHeight, shoulderZ as armDepth } from './form.ts'

export type Stance = 'walk' | 'ponder' | 'proud' | 'talk' | 'stun' | 'glide'
export interface Pose {
  speed?: number
  air?: number
  roll?: number
  stance?: Stance
  climb?: number
  punch?: number
  /** World-space contact during the final strike. */
  contact?: T.Vector3
  /** The near side of a soft target during an ordinary punch. */
  punchAt?: T.Vector3
  weapon?: string
  /** The timekeeper signals for one second with a single raised finger. */
  halt?: number
  /** Lower a carried weapon to let the companion give a signal. */
  lower?: number
  swing?: number
  charge?: number
  slam?: number
  hurt?: number
  look?: number
  mouth?: number
  glance?: number
  /** Wing-assisted travel, including the short arc to and from the carrier. */
  carry?: number
  crouch?: number
}

const down = new T.Vector3(0,-1,0)
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const leg=.305
const skinShader = (pink:boolean, contacts:T.Vector3[],gape:{value:number}) => {
  const mat = new T.MeshStandardMaterial({vertexColors:true, roughness:.718})
  mat.onBeforeCompile = shader => {
    shader.uniforms.contact={value:contacts}
    shader.uniforms.gape=gape
    shader.vertexShader='varying vec3 restPoint;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nrestPoint=position;')
    shader.fragmentShader=`
      varying vec3 restPoint;
      uniform vec3 contact[4];
      uniform float gape;
      float occlusion(vec3 offset,vec3 n,float radius){
        float d2=max(.001,dot(offset,offset));
        float facing=dot(n,offset)*inversesqrt(d2);
        return smoothstep(-.156,.963,facing)*min(1.,radius*radius/d2);
      }
    `+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=restPoint;
        // Paint the bib on the undeformed surface so its edge remains
        // smooth when the spine bends and follows the soft abdomen.
        float dy=(p.y-${pink?'1.338':'1.266'})/${pink?'.347':'.339'};
        vec2 ellipse=vec2(p.x*(1.+.215*dy)/${pink?'.517':'.472'},dy);
        float flank=max(0.,.38-p.z);
        float edge=dot(ellipse,ellipse)+5.33*flank*flank;
        float paper=(1.-smoothstep(.91,1.04,edge))*smoothstep(.12,.245,p.z);
        vec3 cream=${pink?'vec3(1.,.852,.803)':'vec3(1.,.823,.516)'};
        diffuseColor.rgb=mix(diffuseColor.rgb,cream,paper);
        vec3 eye=vec3(abs(p.x),p.y,p.z)-vec3(${pink?'.117,2.111,.394':'.155,2.131,.409'});
        float socket=1.-smoothstep(.049,.092,length(eye));
        float chin=smoothstep(.15,.325,p.z)*(1.-smoothstep(.015,.144,abs(p.y-1.946)));
        diffuseColor.rgb*=1.-.22*socket-${pink?'.196':'vec3(.115,.284,.342)'}*chin;
      `)
      // Read the primary light after Three has applied its depth test.
      // A bent wrist should not glow through the shadow of the torso.
      .replace('#include <lights_fragment_begin>',`
        vec3 primaryLight=vec3(0.);
        #if NUM_DIR_LIGHTS > 0
          primaryLight=directionalLights[0].color;
        #endif
      `+T.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= .*vDirectionalShadowCoord.*;/,`
        $&
        #if UNROLLED_LOOP_INDEX == 0
          primaryLight=mix(primaryLight,directLight.color,.838);
        #endif`))
      .replace('#include <opaque_fragment>',`
        // Soft forward scattering across the thin outline. Both the highlight
        // and the wide lobe on the cheek belong to the sky, so a camera orbit
        // moves them across the skin even when the rig is still.
        vec3 facing=normalize(vViewPosition);
        float contour=1.-saturate(dot(normal,facing));
        float edgeLight=contour*contour;
        float sky=saturate(.52+.48*dot(normal,viewMatrix[1].xyz));
        vec3 glaze = ${pink?'vec3(1.,.87,.935)':'vec3(1.,.911,.659)'};
        vec3 lightWrap=vec3(0.);
        #if NUM_DIR_LIGHTS > 0
          vec3 ray=directionalLights[0].direction;
          vec3 source=primaryLight;
          float transmit=smoothstep(-.47,.6,dot(normal,ray));
          float behind=smoothstep(-.4,.81,-dot(facing,ray));
          lightWrap=min(source*.318,vec3(1.14))*transmit*(.143+.395*behind);
        #endif
        outgoingLight*=mix(${pink?'vec3(.832,.735,.771)':'vec3(.805,.676,.568)'},vec3(1.043,1.044,1.03),sky);
        outgoingLight+=diffuseColor.rgb*(${pink?'.113':'.218'}+.21*sky*sky)*glaze;
        outgoingLight+=edgeLight*((.022+.045*sky)*glaze+lightWrap*(.54+.46*glaze));
        float shade=occlusion(contact[0]+vViewPosition,normal,.177)
          +occlusion(contact[1]+vViewPosition,normal,.153)
          +occlusion(contact[2]+vViewPosition,normal,.16)
          +occlusion(contact[3]+vViewPosition,normal,.153);
        outgoingLight*=1.-min(.6,.62*shade)*vec3(.87,1.,1.);
        float depth=1.-smoothstep(.001,.165,abs(p.y-1.904));
        outgoingLight*=1.-.161*depth*smoothstep(.18,.39,p.z);
        // The line lies on the deforming muzzle. Resolve it in bind space
        // even when the compact silhouette has fewer rings at this height.
        float lipY=p.y-${mouthLine(pink)};
        float lipAA=clamp(.58*fwidth(lipY),.001,.034);
        if(p.z>.29&&abs(lipY)<.124&&abs(p.x)<.16){
          float x=p.x/${pink?'.067':'.089'};
          float halfHeight=gape*sqrt(max(0.,1.-x*x));
          float lip=abs(lipY+.0028*x*x+.18*(gape-.0054))-halfHeight;
          float gap=max(lip,(abs(x)-1.)*.072);
          float line=1.-smoothstep(-lipAA,lipAA,gap);
          vec3 ink=${pink?'vec3(.048,.009,.014)':'vec3(.044,.015,.006)'};
          float tongue=(1.-smoothstep(-.007,.005,lipY+.43*gape+.027*x*x))*smoothstep(.013,.041,gape);
          vec3 interior=mix(ink,vec3(.45,.077,.078),.81*tongue);
          outgoingLight*=1.-.15*(1.-smoothstep(.002,.019,gap));
          outgoingLight=mix(outgoingLight,interior+.032*outgoingLight,line);
        }
        // Compress direct sun before the display clips the yellow arms and
        // the pale belly. Share part of the curve across all three channels
        // to keep the hue of the skin when one channel reaches white first.
        vec3 bright=max(vec3(0.),outgoingLight-.57);
        float peak=max(bright.r,max(bright.g,bright.b));
        float gain=(.57+peak/(1.+2.28*peak))/(.57+peak);
        vec3 graded=outgoingLight-bright+bright/(1.+2.28*bright);
        outgoingLight=mix(graded,gain*outgoingLight,.55);
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>pink?'rose-skin':'gold-skin'
  return mat
}

// One continuous cornea per eye. Project the moving pupil onto the outward
// hemisphere, so the black disc curls around the rim in profile and blinks
// with it. No white sclera and no separate highlight or floating iris.
function cornea(pink:boolean,pupil:T.Vector2) {
  const mat=new T.MeshStandardMaterial({color:pink?0x8bdbab:0x8dda79,roughness:.58})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.gaze={value:pupil}
    shader.vertexShader='varying vec3 cornea;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n cornea=position;')
    shader.fragmentShader='varying vec3 cornea; uniform vec2 gaze;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 axis=vec3(gaze,sqrt(max(0.,1.-dot(gaze,gaze))));
        float d=dot(axis,normalize(cornea));
        float aa=clamp(.498*fwidth(d),.004,.21);
        float pupil=smoothstep(${pink?'.899':'.855'}-aa,${pink?'.899':'.855'}+aa,d);
        diffuseColor.rgb*=.79+.21*smoothstep(.02,.78,cornea.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0011,.0022,.0018),pupil);
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight*=1.-.63*pupil;
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>pink?'rose-eyes':'gold-eyes'
  return mat
}

/** The mesh is authored in rest space. Torso, elbows, hips and knees blend
 * between adjacent bones. Arm targets are offsets in chest space. */
export class Hero {
  root = new T.Group()
  model = new T.Group()
  bones: T.Bone[] = []
  hip: T.Bone
  spine: T.Bone
  head: T.Bone
  material: T.MeshStandardMaterial
  eyes: T.Group[] = []
  private pupils:T.Vector2[]=[]
  private gape={value:.0054}
  limbs: {side:number; arm:T.Bone; fore:T.Bone; hand:T.Bone; thigh:T.Bone; calf:T.Bone; foot:T.Bone}[]=[]
  mesh: T.SkinnedMesh
  private settle: ReturnType<typeof contact>
  private compact=false
  private support:[ReturnType<typeof contact>,ReturnType<typeof contact>?]
  private time = 0
  private stride = .1
  private run = 0
  private think = 0
  private proud = 0
  private airborne = 0
  private glance = 0
  private sole=V()
  private blinkSeed = 0
  readonly pink: boolean

  constructor(pink = false) {
    this.pink = pink
    const contacts=[V(),V(),V(),V()]
    this.material=skinShader(pink,contacts,this.gape)
    this.root.userData.role=pink?'powder':'frog'
    this.root.name=modelName(this.root.userData.role)
    this.root.add(this.model)
    const bone = (name:string, parent:T.Object3D, x:number,y:number,z:number) => {
      const part = new T.Bone()
      part.name = name; part.position.set(x,y,z)
      parent.add(part); this.bones.push(part)
      return part
    }
    this.hip = bone('pelvis',this.model,0,.755,0)
    this.spine = bone('chest',this.hip,0,.45,0)
    this.head = bone('head',this.spine,0,.52,.105)
    for(const side of [-1,1]){
      const eye=new T.Group()
      this.head.add(eye);this.eyes.push(eye)
      eye.position.set(side*(pink?.117:.155),pink?.386:.406,pink?.289:.304)
      eye.rotation.y=side*(pink?.609:.491)
      const pupil=new T.Vector2()
      this.pupils.push(pupil)
      const dome=new T.Mesh(new T.SphereGeometry(1,28,14),cornea(pink,pupil))
      if(pink)dome.scale.set(.056,.059,.036)
      else dome.scale.set(.069,.071,.048)
      eye.add(dome)
      const arm = bone('shoulder.'+side,this.spine,side*shoulders,armHeight-1.205,armDepth)
      const fore = bone('elbow.'+side,arm,0,-a,0)
      const hand = bone('palm.'+side,fore,0,-b,0)
      const thigh = bone('thigh.'+side,this.hip,side*legWidth,0,0)
      const calf = bone('knee.'+side,thigh,0,-leg,0)
      const foot = bone('ankle.'+side,calf,0,-leg,0)
      this.limbs.push({side,arm,fore,hand,thigh,calf,foot})
      arm.rotation.z=side*rest
    }
    for(const {side,arm} of this.limbs)bone('bend.'+side,arm,0,-a,0)
    const geo=bodySkin(pink)
    this.mesh = new T.SkinnedMesh(geo,this.material)
    this.mesh.name = 'skin'
    this.mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1.05,0),6.35)
    this.mesh.castShadow = this.mesh.receiveShadow = true
    this.model.add(this.mesh)
    this.model.updateMatrixWorld(true)
    this.mesh.bind(new T.Skeleton(this.bones))
    // Soft contact from the arms moving over the abdomen. Centers are in
    // camera space so they work with the title, dialogue and wardrobe views.
    this.mesh.onBeforeRender=(_,__,camera)=>{
      for(let k=0;k<2;k++){
        const {fore,hand}=this.limbs[k]
        contacts[2*k].set(0,-.034,0).applyMatrix4(fore.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
        contacts[2*k+1].set(0,-.082,0).applyMatrix4(hand.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      }
    }
    this.settle=contact(this.root,this.model,this.mesh)
    this.support=[this.settle]
    this.blinkSeed = pink ? .17 : .51
    this.animate(0,{})
  }

  /** A second sampling of the same continuous surface for the running
   * silhouette. The face and hand joints retain their exact transforms. */
  detail(compact:boolean){
    if(compact===this.compact)return
    this.compact=compact
    this.mesh.geometry=bodySkin(this.pink,compact)
    const slot=Number(compact)
    this.settle=this.support[slot]??=contact(this.root,this.model,this.mesh)
  }

  /** Tilt each foot into the tangent of the path. Share the height
   * change between both leg segments and keep the chest upright. */
  incline(hx:number,hz:number) {
    const weight=1-.52*this.run
    if(Math.abs(hx)+Math.abs(hz)<.003)return
    const gradient=Math.hypot(hx,hz)
    const amount=weight*Math.min(1,.625/gradient)
    hx*=amount;hz*=amount
    for(const {calf,foot} of this.limbs){
      const p=foot.localToWorld(this.sole.set(0,-.139,.076))
      const dy=clamp(hx*(p.x-this.root.position.x)+hz*(p.z-this.root.position.z),-.17,.16)
      calf.position.y+=dy*.475
      foot.position.y+=dy*.525
      const angle=this.root.rotation.y+foot.rotation.y,c=Math.cos(angle),s=Math.sin(angle)
      foot.rotation.x-=Math.atan(hx*s+hz*c)
      foot.rotation.z=Math.atan(hx*c-hz*s)
    }
  }

  private reach(index:number, target:T.Vector3, pole:T.Vector3, fist:number, hold:number,crouch:number) {
    const {arm,fore,hand,side} = this.limbs[index]
    const len = Math.max(.001,target.length())
    // The folded arms reach around the belly. For strikes, extend only
    // the forearm so the shoulder keeps its resting volume.
    const length=a-(this.pink?.021:.029)*this.proud+(this.pink?0:(side===1?.051:.082)*this.think)
    fore.position.y=this.bones[15+index].position.y=-length
    const reach=this.pink?(side===1?.24:.021):(side===1?.4:.184)
    const span=Math.max(b+reach*this.think+.008*this.proud, len-length+.001)
    const direction=target.clone().divideScalar(len)
    const center=(length*length-span*span+len*len)/(2*len)
    const elbow = pole.addScaledVector(direction,-pole.dot(direction)).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0,length*length-center*center))).addScaledVector(direction,center)
    const lower = target.sub(elbow).normalize()
    arm.quaternion.setFromUnitVectors(down,elbow.normalize())
    hand.position.y=-span
    const local = lower.applyQuaternion(arm.quaternion.clone().invert())
    fore.quaternion.setFromUnitVectors(down,local)
    this.bones[15+index].quaternion.identity().slerp(fore.quaternion,.5)
    hand.rotation.set(-.115,side*.12,.103*side)
    const direct=(direction:T.Vector3,amount:number,free=false)=>{
      if(amount<.001)return
      const toLocal=arm.quaternion.clone().multiply(fore.quaternion).invert()
      if(free){
        // The hands rest behind the hips. Following the shortest arc
        // leaves the wrists round even when the elbow turns forward.
        hand.quaternion.slerp(new T.Quaternion().setFromUnitVectors(down,direction.normalize().applyQuaternion(toLocal)),amount)
        return
      }
      const y=direction.normalize().negate()
      const x=V().crossVectors(y,V(0,1,0)).normalize()
      const z=V().crossVectors(x,y)
      const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
      q.premultiply(toLocal)
      hand.quaternion.slerp(q,amount)
    }
    direct(V(-side,-.107,.332),hold)
    if(side===1)direct(V(-.291,.498,1),crouch)
    if(this.pink)direct(side===-1?V(.739,.449,-.163):V(-.881,.161,-.389),this.think)
    else direct(side===-1?V(.817,.316,-.208):V(-.881,.161,-.501),this.think)
    direct(this.pink?V(-side*.235,-1.12,-1):V(side*.446,-.485,-1.),this.proud,true)
    if(!this.pink&&this.think>.001){
      // Share pronation with the forearm without moving the palm target.
      const twist=new T.Quaternion().slerp(
        new T.Quaternion(0,hand.quaternion.y,0,hand.quaternion.w).normalize(),.68*this.think)
      fore.quaternion.multiply(twist)
      hand.quaternion.premultiply(twist.invert())
    }
    // Fold each striking hand early so its silhouette reads before impact.
    hand.scale.set(1.045+fist*.89,1.04+fist*.49,1.04+fist*.78)
    this.mesh.morphTargetInfluences![index]=clamp(Math.max(1.65*fist,
      this.run*.33,this.proud*(this.pink?.94:.81),this.think*(side===1?.49:this.pink?.238:.161)))
  }

  animate(dt:number, pose:Pose) {
    const stance = pose.stance ?? 'walk'
    const t = this.time += dt
    const speed = clamp((pose.speed??0)/5.8), air = pose.air??0, roll=pose.roll??0
    const punch=pose.punch??0, swing=pose.swing??0, charge = pose.charge??0, slam=pose.slam??0
    this.run = mix(this.run,speed,decay(14,dt))
    this.glance = mix(this.glance,pose.glance??0,decay(10,dt))
    this.airborne = mix(this.airborne,air,decay(17,dt))
    this.think = mix(this.think,+(stance==='ponder'),decay(5,dt))
    const inspecting=this.pink&&stance==='walk'&&speed<.1&&air<.01&&pose.climb===undefined&&
      !punch&&!roll&&!slam&&!charge&&!swing
    this.proud = mix(this.proud,+(stance==='proud'||inspecting),decay(7,dt))
    this.stride+=dt*(this.pink?5.4+9.8*speed:4.9+8.76*speed)*Math.min(1,this.run*6)
    const run = this.run*(1-this.airborne), phase=this.stride
    const breath=Math.sin(t*2.45), leap=this.airborne, dodge=Math.sin(roll*Math.PI)
    const crouch=pose.crouch??0
    const stunned = stance==='stun' ? 1 : 0
    this.hip.position.y=.755+.012*breath+run*(.045-.066*Math.cos(phase*2))-.155*charge-.16*slam-.21*stunned
    this.hip.rotation.set(.1*run+.18*leap+.32*charge+.18*stunned,run*.18*Math.cos(phase)-swing*.34,
      (this.pink?-.028:.071)*run*Math.sin(phase)+.035*this.think)
    this.spine.rotation.set(.085*run+.023*breath+.3*slam-.14*stunned,-.29*run*Math.cos(phase)+.33*punch-swing*.6,
      -.052*run*Math.sin(phase)+.013*Math.cos(t*1.4))
    this.head.rotation.set(-.12*run-.045*breath+.091*this.think+.117*this.glance+.109*this.proud+.31*stunned, (pose.look??0)+Math.sin(t*.82)*.06,
      +.184*this.think+Math.sin(t*1.18)*.025-(this.pink?.042*this.proud:0))
    if(!this.pink){
      // Let the hand arrive first. The head settles into it, then holds.
      const dip=4*this.think*(1-this.think)
      this.head.rotation.x+=.036*(1-this.think)+.065*dip
      this.head.rotation.z-=.122*dip
      this.head.rotation.y-=.045*this.think*Math.sin(t*.82)
    }
    if(crouch){
      this.hip.rotation.x+=.177*crouch
      this.spine.rotation.x+=.113*crouch
      this.head.rotation.x-=.176*crouch
    }
    if(pose.contact){
      // Load the rear shoulder, drive the hip first and keep looking at
      // the jewel. Pink plants in a wider, straighter martial stance.
      this.hip.rotation.y+=.21*charge-.24*punch
      this.hip.rotation.x+=(this.pink?.123:.209)*punch-.22*charge
      this.spine.rotation.y+=.46*charge-.54*punch
      this.spine.rotation.z+=.14*charge-.153*punch
      this.head.rotation.y-=.5*charge-.327*punch
      this.head.rotation.x-=.109*punch
    }
    if(pose.climb!==undefined){
      this.hip.rotation.x=-.08
      this.hip.rotation.z=Math.sin(pose.climb)*.117
      this.spine.rotation.y=Math.sin(pose.climb)*.188
      this.head.rotation.x=-.41
    }
    this.model.rotation.x = roll*TAU
    this.model.scale.set(1+.19*dodge,1-.36*dodge,1+.12*dodge)
    this.model.position.y = 1.07*(1-Math.cos(roll*TAU))*this.model.scale.y+.07*dodge
    const blink = (t+this.blinkSeed)%4.22
    const closed=Math.max(0,1-Math.abs(blink-1.78)/.095)
    const wander=Math.sin(t*1.6)
    const gaze=this.pink
      ?.166*wander+clamp(pose.look??0,-.6,.6)*.395-.129*this.think
      :mix(.035*wander,.081,this.think)+clamp(pose.look??0,-.6,.6)*.395
    for(let k=0;k<2;k++) {
      const {side,arm,thigh,calf,foot} = this.limbs[k]
      this.eyes[k].scale.y=(.98-.22*stunned)*(1-.94*closed)
      this.pupils[k].set(side*(this.pink?-.34:.022)+gaze*(this.pink?1-.69*this.proud:1),
        -.047+(this.pink?.083:.003)*this.think-(this.pink?.521:.369)*this.proud-.258*this.glance)
        .clampLength(0,.74)
      calf.position.y=foot.position.y=-leg
      foot.rotation.z=0
      // Pink takes the weight on the straighter leg. Flex the opposite
      // knee and tip its toes up as the foot comes through.
      const walk = side*Math.cos(phase), lift = Math.max(0,(this.pink?-side:side)*Math.sin(phase))
      thigh.rotation.set(-.101-run*((this.pink?.745:.824)*walk+(this.pink?.559:.441)*lift)-(.51+side*.38)*leap-.6*charge-.5*slam-.98*dodge,
        side*.08,side*(.143-.065*run+.24*charge+(this.pink?.05-.034*run:0)))
      calf.rotation.x=.133+run*(.15+.96*lift)+.65*leap+.93*charge+.9*slam+.93*dodge
      foot.rotation.x=-.09+run*(.28*walk-.2-(this.pink?.41*lift:0))+.19*leap
      foot.rotation.y=side*(.397-.301*run)
      const strike = side*punch>0 ? Math.abs(punch) : 0
      const target=V(side*(.175+.058*run),-.766+.009*breath+run*(.23+.251*Math.abs(walk)),.112+run*(.111-.514*walk))
      const hold=this.pink?0:clamp(1-crouch-run*2.3-leap-charge-slam-dodge-Math.abs(punch)-Math.abs(swing)-this.proud-stunned)
      target.lerp(V(-side*.079,-.28+.006*breath,.553),hold)
      if(this.pink)target.lerp(V(side*.147,-.132+.13*walk,.417-.226*walk),run*.747)
      target.lerp(V(side*.7,-.27+side*.16,.26),leap)
      if(stance==='glide') target.set(side*1.025,.05,.1)
      if(pose.climb!==undefined){
        const reach=side*Math.sin(pose.climb)
        target.set(side*.152,.324+.35*reach,.463+side*.11*Math.cos(pose.climb))
        thigh.rotation.x=-1.04+.41*reach
        calf.rotation.x=.73-.23*reach
        foot.rotation.x=.18
      }
      if(this.pink)target.lerp(side===-1?V(.272,.303,.508):V(-.573,-.218,.543),this.think)
      else if(this.think>.001){
        if(side===-1){
          // Follow the moving chin as the head tips down and the mouth opens.
          const chin=V(0,mouthLine(false)-1.725,.376).applyQuaternion(this.head.quaternion)
            .add(this.head.position).sub(arm.position)
          target.lerp(chin.add(V(-.049,-.173-.043*(pose.mouth??0),-.002)),this.think)
        }else{
          // Travel around the belly to cup the opposite elbow.
          target.lerp(V(-.617,-.384,.608),this.think)
          target.z+=.255*this.think*(1-this.think)
        }
      }
      // Keep the pink wrist outside the hip. The curled fingers turn
      // back and in to make contact while the elbow stays clear.
      target.lerp(this.pink?V(.244*side,-.454,-.056):V(.226*side,-.451,-.027),this.proud)
      target.lerp(V(.32*side,.035,-.47),charge)
      target.lerp(V(side*.2,-.685,.75),slam)
      target.lerp(V(side*.15,-.26,.564),dodge)
      if(pose.contact){
        const brace=side===1?charge:punch
        thigh.rotation.x-=.29*brace-.164*side*punch
        thigh.rotation.z+=side*(this.pink?.241:.169)*punch
        calf.rotation.x+=.35*brace
        foot.rotation.x-=.093*brace
        if(side===1){
          target.lerp(V(.29,this.pink?.368:.577,-.43),charge)
          if(strike>0){
            const hit=this.spine.worldToLocal(pose.contact.clone()).sub(arm.position)
            // The curled knuckles are in front of the palm socket.
            hit.setLength(clamp(hit.length()-.17,.41,4.59))
            target.lerp(hit,strike)
            const arc=4*strike*(1-strike)
            target.x+=arc*.44
            target.y+=arc*(this.pink?.48:.74)
          }
        }else{
          target.lerp(V(-.148,-.068,.788),charge)
          target.lerp(V(-.39,-.186,-.473),punch)
        }
      }else target.lerp(V(side*-.32,.031,1.65+strike*.75),strike)
      target.lerp(V(side*.69,.085,.69),Math.abs(swing))
      const pole=V(side*(.62+.12*run),-.54,-.42+.68*strike)
      pole.lerp(this.pink?V(side*.183,-.232,.312):V(side*.118,-.3,.37),hold)
      pole.lerp(this.pink?V(side,-.42,-.172):V(side,-.425,-.206),this.proud)
      if(this.pink)pole.lerp(side===-1?V(-.595,-1,.831):V(.751,-.821,1.222),this.think)
      else pole.lerp(side===-1?V(-.024,-.184,.432):V(.156,-.313,.385),this.think)
      if(crouch){
        // Heel down. Fold the thigh and shin around the knee before
        // leaning in to offer a hand, with the other resting on one knee.
        thigh.rotation.x-=1.037*crouch
        thigh.rotation.z+=side*.285*crouch
        calf.rotation.x+=1.694*crouch
        foot.rotation.x-=.834*crouch
        target.lerp(side===1?V(-.294,.013,.68):V(-.069,-.625,.373),crouch)
        pole.lerp(V(.761*side,-.56,.093),crouch)
      }
      this.reach(k,target,pole,Math.max(strike,charge,slam),hold,crouch)
    }
    this.gape.value=(this.pink?.0054:.0043)+.042*(pose.mouth??0)+.02*Math.abs(punch)+.018*stunned
    // Contacts alternate with a short flight at speed. The motor owns
    // takeoff, gravity and landing, so never pin an airborne skeleton.
    if(roll>0&&roll<1)this.settle(.063*dodge)
    else if(!air&&leap<.09){
      const flight=(this.pink?.037:.06)*run*smooth(.59,1,Math.abs(Math.cos(phase)))
      this.settle(flight,false)
    }
    this.material.emissive.copy(tint(0xff7836,pose.hurt??0))
  }
}
