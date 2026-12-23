import * as T from 'three'
import { contact } from './contact.ts'
import { clamp, decay, mix, smooth, TAU } from '../engine/math.ts'
import { tint, type Point } from './mesh.ts'
import { bodySkin, legWidth, upper as a, lower as b, rest, shoulder as shoulders, shoulderY as armHeight, shoulderZ as armDepth } from './form.ts'

export type Stance = 'walk' | 'ponder' | 'proud' | 'talk' | 'stun' | 'glide'
export interface Pose {
  speed?: number
  air?: number
  roll?: number
  stance?: Stance
  climb?: number
  punch?: number
  swing?: number
  charge?: number
  slam?: number
  hurt?: number
  look?: number
  mouth?: number
  glance?: number
}

const down = new T.Vector3(0,-1,0)
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const leg=.305
const skinShader = (pink:boolean, contacts:T.Vector3[]) => {
  const mat = new T.MeshStandardMaterial({vertexColors:true, roughness:.718})
  mat.onBeforeCompile = shader => {
    shader.uniforms.contact={value:contacts}
    shader.vertexShader='varying vec3 restPoint;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nrestPoint=position;')
    shader.fragmentShader=`
      varying vec3 restPoint;
      uniform vec3 contact[4];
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
        float dy=(p.y-${pink?'1.338':'1.3'})/${pink?'.347':'.363'};
        vec2 ellipse=vec2(p.x*(1.+.215*dy)/${pink?'.489':'.483'},dy);
        float edge=dot(ellipse,ellipse);
        float paper=(1.-smoothstep(.91,1.04,edge))*smoothstep(.12,.245,p.z);
        vec3 cream=${pink?'vec3(1.,.818,.755)':'vec3(1.,.823,.516)'};
        diffuseColor.rgb=mix(diffuseColor.rgb,cream,paper);
        vec3 eye=vec3(abs(p.x),p.y,p.z)-vec3(.15,2.125,.419);
        float socket=1.-smoothstep(.049,.092,length(eye));
        float chin=smoothstep(.15,.325,p.z)*(1.-smoothstep(.015,.144,abs(p.y-1.946)));
        diffuseColor.rgb*=1.-.22*socket-.196*chin;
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
        outgoingLight*=mix(vec3(.805,.676,.568),vec3(1.043,1.044,1.03),sky);
        outgoingLight+=diffuseColor.rgb*(.113+.21*sky*sky)*glaze;
        outgoingLight+=edgeLight*((.022+.045*sky)*glaze+lightWrap*(.54+.46*glaze));
        float shade=occlusion(contact[0]+vViewPosition,normal,.177)
          +occlusion(contact[1]+vViewPosition,normal,.153)
          +occlusion(contact[2]+vViewPosition,normal,.16)
          +occlusion(contact[3]+vViewPosition,normal,.153);
        outgoingLight*=1.-min(.6,.62*shade)*vec3(.87,1.,1.);
        float depth=1.-smoothstep(.001,.165,abs(p.y-1.904));
        outgoingLight*=1.-.161*depth*smoothstep(.18,.39,p.z);
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>pink?'rose-skin':'gold-skin'
  return mat
}

function surface(color: number, roughness = .62) {
  return new T.MeshStandardMaterial({color, roughness})
}
function ball(parent: T.Object3D, material: T.Material, p: Point, scale: Point, sides = 20) {
  const mesh = new T.Mesh(new T.SphereGeometry(1,sides,sides/2),material)
  mesh.position.set(...p); mesh.scale.set(...scale); parent.add(mesh)
  return mesh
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
  pupils: T.Group[] = []
  mouth: T.Mesh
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
    this.material=skinShader(pink,contacts)
    this.root.name = pink ? '奶粉' : '奶蛙'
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
    const sclera=surface(pink?0x80c394:0x95d66b,.58),iris=surface(0x070b09,.418)
    const sparkle=new T.MeshBasicMaterial({color:0xfffee1})
    for(const side of [-1,1]){
      const eye=new T.Group()
      this.head.add(eye);this.eyes.push(eye)
      eye.position.set(side*(pink?.132:.15),pink?.367:.404,pink?.287:.285)
      eye.rotation.y=side*(pink?.524:.528)
      ball(eye,sclera,[0,0,0],pink?[.057,.061,.036]:[.066,.068,.037],28)
      const pupil=new T.Group()
      eye.add(pupil);this.pupils.push(pupil)
      pupil.position.set(-side*.009,-.003,.033)
      ball(pupil,iris,[0,0,0],[.035,.035,.012],24)
      ball(pupil,sparkle,[-.017,.017,.011],[.0037,.0037,.0015],10)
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
    this.mouth=ball(this.head,surface(pink?0x552830:0x442619),[0,pink?.284:.293,pink?.332:.372],[.089,.006,.012],24)
    const lip=this.mouth.geometry.getAttribute('position')
    for(let i=0;i<lip.count;i++)lip.setZ(i,lip.getZ(i)-1.69*lip.getX(i)**2)
    this.mouth.geometry.computeVertexNormals()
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
   * silhouette. Eye, mouth and hand joints retain their exact transforms. */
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

  private reach(index:number, target:T.Vector3, pole:T.Vector3, fist:number, hold:number) {
    const {arm,fore,hand,side} = this.limbs[index]
    const len = Math.max(.001,target.length())
    // Only the forearm extends. The upper arm keeps its shoulder volume
    // intact even when the striking hand reaches beyond its natural arc.
    const length=a+.037*this.proud
    fore.position.y=this.bones[15+index].position.y=-length
    const span=Math.max(b+(side===1?.24:.021)*this.think+.124*this.proud, len-length+.001)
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
    direct(V(-side,.034,.386),hold)
    direct(side===-1?V(.76,.388,-.185):V(-.84,.08,-.42),this.think)
    direct(V(side*.192,-.46,-1.),this.proud,true)
    hand.scale.set(1+fist*.94,1+fist*.35,1+fist*.82)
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
    this.proud = mix(this.proud,+(stance==='proud'||(this.pink&&stance==='walk'&&speed<.1&&air<.01&&!punch&&!roll&&!slam&&!charge&&!swing)),decay(7,dt))
    this.stride+=dt*(this.pink?5.4+9.8*speed:4.9+8.76*speed)*Math.min(1,this.run*6)
    const run = this.run*(1-this.airborne), phase=this.stride
    const breath=Math.sin(t*2.45), leap=this.airborne, dodge=Math.sin(roll*Math.PI)
    const stunned = stance==='stun' ? 1 : 0
    this.hip.position.y=.755+.012*breath+run*(.045-.066*Math.cos(phase*2))-.155*charge-.16*slam-.21*stunned
    this.hip.rotation.set(.1*run+.18*leap+.32*charge+.18*stunned,run*.18*Math.cos(phase)-swing*.34,
      (this.pink?.036:.071)*run*Math.sin(phase)+.035*this.think)
    this.spine.rotation.set(.085*run+.023*breath+.3*slam-.14*stunned,-.29*run*Math.cos(phase)+.33*punch-swing*.6,
      -.052*run*Math.sin(phase)+.013*Math.cos(t*1.4))
    this.head.rotation.set(-.12*run-.045*breath+.091*this.think+.117*this.glance+.109*this.proud+.31*stunned, (pose.look??0)+Math.sin(t*.82)*.06,
      +.184*this.think+Math.sin(t*1.18)*.025)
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
    for(let k=0;k<2;k++) {
      const {side,thigh,calf,foot} = this.limbs[k]
      this.eyes[k].scale.y = .98-.92*Math.max(0,1-Math.abs(blink-1.78)/.095)-.22*stunned
      this.pupils[k].position.x = -side*.009+Math.sin(t*1.6)*.004-.006*this.think
      this.pupils[k].position.y = -.003+.005*this.think-.021*this.proud-.017*this.glance
      calf.position.y=foot.position.y=-leg
      foot.rotation.z=0
      const walk = side*Math.cos(phase), lift = Math.max(0,side*Math.sin(phase))
      thigh.rotation.set(-.101-run*((this.pink?.745:.824)*walk+(this.pink?.559:.441)*lift)-(.51+side*.38)*leap-.6*charge-.5*slam-.98*dodge,
        side*.08,side*(.143-.065*run+.24*charge+(this.pink?.131:0)))
      calf.rotation.x=.133+run*(.15+.96*lift)+.65*leap+.93*charge+.9*slam+.93*dodge
      foot.rotation.x=-.09+run*(.28*walk-.2)+.19*leap
      foot.rotation.y=side*(.397-.301*run)
      const strike = side*punch>0 ? Math.abs(punch) : 0
      const target=V(side*(.175+.058*run),-.766+.009*breath+run*(.23+.251*Math.abs(walk)),.112+run*(.111-.514*walk))
      const hold=this.pink?0:clamp(1-run*2.3-leap-charge-slam-dodge-Math.abs(punch)-Math.abs(swing)-this.think-this.proud-stunned)
      target.lerp(V(-side*.12,-.301+.006*breath,.496),hold)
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
      target.lerp(side===-1?V(.255,.327,.527):V(-.537,-.144,.57),this.think)
      target.lerp(V(.256*side,-.476,-.106),this.proud)
      target.lerp(V(.32*side,.035,-.47),charge)
      target.lerp(V(side*.2,-.685,.75),slam)
      target.lerp(V(side*.15,-.26,.564),dodge)
      target.lerp(V(side*-.32,.031,1.65+strike*.75),strike)
      target.lerp(V(side*.69,.085,.69),Math.abs(swing))
      const pole=V(side*(.62+.12*run),-.54,-.42+.68*strike)
      pole.lerp(V(side*.31,-.806,.381),hold)
      pole.lerp(V(side, .318,-.409),this.proud)
      pole.lerp(side===-1?V(-.42,-.97,.8):V(.75,-.64,1.18),this.think)
      this.reach(k,target,pole,Math.max(strike,charge,slam),hold)
    }
    this.mouth.scale.y=.0054+.042*(pose.mouth??0)+.02*Math.abs(punch)+.018*stunned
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
