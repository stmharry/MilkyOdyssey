import * as T from 'three'
import { clamp, decay, mix, smooth, TAU } from '../engine/math.ts'
import { MeshBuilder, tint, type Point, type Profile } from './mesh.ts'

export type Stance = 'walk' | 'ponder' | 'proud' | 'talk' | 'stun' | 'glide'
export interface Pose {
  speed?: number
  air?: number
  roll?: number
  stance?: Stance
  punch?: number
  swing?: number
  charge?: number
  slam?: number
  hurt?: number
  look?: number
  mouth?: number
}

const down = new T.Vector3(0,-1,0)
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const shoulders = .475, armHeight = 1.41, armDepth = .015
const a = .525, b = .515
const leg = .305, legWidth = .247
const skinShader = () => {
  const mat = new T.MeshStandardMaterial({vertexColors:true, roughness:.67})
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim = pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight += rim*(.075+.19*max(0.,normal.y))*vec3(1.,.83,.53);
      outgoingLight += diffuseColor.rgb*vec3(.095,.045,.018);
      #include <opaque_fragment>`)
  }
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
  material = skinShader()
  eyes: T.Group[] = []
  pupils: T.Group[] = []
  mouth: T.Mesh
  limbs: {side:number; arm:T.Bone; fore:T.Bone; hand:T.Bone; thigh:T.Bone; calf:T.Bone; foot:T.Bone}[]=[]
  mesh: T.SkinnedMesh
  private time = 0
  private stride = .1
  private run = 0
  private think = 0
  private proud = 0
  private airborne = 0
  private blinkSeed = 0
  readonly pink: boolean

  constructor(pink = false) {
    this.pink = pink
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
    const builder = new MeshBuilder()
    const skin = new T.Color(pink?0xff8da5:0xffc627)
    const belly = new T.Color(pink?0xffdbcd:0xffe6b5)
    const hands = pink?0x653a42:0x725039, feet = pink?0x753d42:0x785037
    builder.bind = y => y < 1.24 ? [0,1,smooth(.84,1.24,y)] : [1,2,smooth(1.49,1.94,y)]
    const profile:Profile[] = [
      [.565,.004,.004,0],[.59,.259,.26,0],[.66,.472,.443,.009],[.78,.592,.558,.034],
      [.99,.647,.611,.061],[1.17,.633,.577,.054],[1.38,.561,.496,.029],
      [1.54,.482,.41,.015],[1.72,.387,.36,.063],[1.88,.354,.356,.124],
      [2.018,.344,.339,.151],[2.134,.295,.297,.151],[2.222,.203,.208,.14],
      [2.263,.105,.112,.136],[2.276,.006,.005,.132],
    ]
    if (pink) for (const p of profile) {
      p[1] *= p[0]<1.48 ? 1.055 : .984
      p[2]! *= p[0]<1.48 ? 1.095 : .98
    }
    const color = new T.Color()
    builder.lathe(profile,(x,y,z)=>{
      const patch = Math.hypot(x/(pink?.541:.503), (y-1.064)/.46)
      const warmth = .81+.19*smooth(.67,1.26,y)-.09*Math.exp(-45*(y-1.495)**2)*Math.abs(x)
      return color.copy(skin).lerp(belly,(1-smooth(.953,1.034,patch))*smooth(.165,.365,z))
        .multiplyScalar(warmth)
    },64,5)
    const sclera = surface(pink?0x78b992:0x8bd15a,.41), iris = surface(0x0e1713,.32)
    const sparkle = new T.MeshBasicMaterial({color:0xffffed})
    for (const side of [-1,1]) {
      const eye = new T.Group()
      this.head.add(eye); this.eyes.push(eye)
      eye.position.set(side*.207,.274,.304)
      eye.rotation.y = side*.447
      ball(eye,sclera,[0,0,0],[.098,.101,.067],28)
      const pupil = new T.Group()
      eye.add(pupil); this.pupils.push(pupil)
      pupil.position.set(-side*.017,-.006,.052)
      ball(pupil,iris,[0,0,0],[.056,.059,.025])
      ball(pupil,sparkle,[-.018,.021,.023],[.009,.009,.005],10)
      const i = this.bones.length
      const arm = bone('shoulder.'+side,this.spine,side*shoulders,armHeight-1.205,armDepth)
      const fore = bone('elbow.'+side,arm,0,-a,0)
      const hand = bone('palm.'+side,fore,0,-b,0)
      const thigh = bone('thigh.'+side,this.hip,side*legWidth,0,0)
      const calf = bone('knee.'+side,thigh,0,-leg,0)
      const foot = bone('ankle.'+side,calf,0,-leg,0)
      this.limbs.push({side,arm,fore,hand,thigh,calf,foot})
      const ax = side*shoulders, az = armDepth
      const wrist = armHeight-a-b, elbow = armHeight-a
      builder.bind = y => y < wrist+.085 ? [i+2,i+1,smooth(wrist-.04,wrist+.085,y)] :
        [i+1,i,smooth(elbow-.15,elbow+.15,y)]
      const cross:Profile[] = [
        [wrist-.04,.018],[wrist,.081],[wrist+.118,.108],[wrist+.28,.13],
        [elbow,.133],[elbow+.23,.148],[armHeight-.055,.181],
        [armHeight+.045,.161],[armHeight+.119,.096],[armHeight+.15,.003],
      ]
      for (const p of cross) {p[1] *= pink ? 1.09 : 1; p[2]=p[1]*1.1;p[3]=az;p[4]=ax}
      builder.lathe(cross,(_,y)=> color.set(hands).lerp(skin,smooth(wrist-.005,wrist+.075,y)),24,3)
      builder.bind=()=>[i+2]
      builder.oval([ax,wrist-.071,az],[.087,.115,.104],hands,undefined,20)
      for (let k=-1;k<=1;k++) builder.oval([ax-side*.011,wrist-.147+Math.abs(k)*.012,az+.054*k],
        [.042,.071,.037],hands,[k*.053,0,-side*.11])
      builder.oval([ax-side*.056,wrist-.066,az+.082],[.041,.079,.041],hands,[-.52,0,-side*.25])
      builder.bind = y => y<.239 ? [i+5,i+4,smooth(.108,.239,y)] : [i+4,i+3,smooth(.34,.558,y)]
      const tx = legWidth*side
      const legProfile:Profile[] = [
        [.09,.01,.01,0,tx],[.138,.082,.097,0,tx],[.23,.105,.113,0,tx],
        [.416,.154,.149,.016,tx],[.57,.195,.201,.011,tx],[.715,.217,.253,0,tx],
        [.816,.186,.215,0,tx],[.888,.013,.015,0,tx],
      ]
      builder.lathe(legProfile,(_,y)=>color.set(feet).lerp(skin,smooth(.133,.247,y)).multiplyScalar(.83),24,3)
      builder.bind=()=>[i+5]
      builder.oval([tx,.079,.053],[.126,.083,.19],feet,undefined,20)
      for (let k=-1;k<=1;k++) builder.oval([tx+k*.079,.051,.198-Math.abs(k)*.02],
        [.051,.049,.081],feet,[0,k*.22,0])
    }
    this.mouth = ball(this.head,surface(0x422118),[0,.086,.366],[.131,.009,.014])
    const geo = builder.geometry()
    this.mesh = new T.SkinnedMesh(geo,this.material)
    this.mesh.name = 'skin'
    this.mesh.frustumCulled=false
    this.mesh.castShadow = this.mesh.receiveShadow = true
    this.model.add(this.mesh)
    this.model.updateMatrixWorld(true)
    this.mesh.bind(new T.Skeleton(this.bones))
    this.blinkSeed = pink ? .17 : .51
    this.animate(0,{})
  }

  private reach(index:number, target:T.Vector3, pole:T.Vector3, fist:number) {
    const {arm,fore,hand,side} = this.limbs[index]
    const len = Math.max(.001,target.length())
    const stretch = Math.max(1,len/(a+b-.002))
    target.multiplyScalar(1/stretch)
    const r = len/stretch, direction = target.clone().divideScalar(r)
    const center = (a*a-b*b+r*r)/(2*r)
    const elbow = pole.addScaledVector(direction,-pole.dot(direction)).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0,a*a-center*center))).addScaledVector(direction,center)
    const lower = target.sub(elbow).normalize()
    arm.quaternion.setFromUnitVectors(down,elbow.normalize())
    arm.scale.set(1,stretch,1)
    const local = lower.applyQuaternion(arm.quaternion.clone().invert())
    fore.quaternion.setFromUnitVectors(down,local)
    if (stretch>1) {
      // During an extension the whole arm approaches a straight line.
      fore.quaternion.slerp(new T.Quaternion(),smooth(1,1.8,stretch))
    }
    hand.rotation.set(-.28*this.think,side*(.15+this.think*.7),.12*side)
    hand.scale.set(1+fist*.94,(1+fist*.35)/stretch,1+fist*.82)
  }

  animate(dt:number, pose:Pose) {
    const stance = pose.stance ?? 'walk'
    const t = this.time += dt
    const speed = clamp((pose.speed??0)/5.8), air = pose.air??0, roll=pose.roll??0
    const punch=pose.punch??0, swing=pose.swing??0, charge = pose.charge??0, slam=pose.slam??0
    this.run = mix(this.run,speed,decay(14,dt))
    this.airborne = mix(this.airborne,air,decay(17,dt))
    this.think = mix(this.think,+(stance==='ponder'),decay(5,dt))
    this.proud = mix(this.proud,+(stance==='proud'),decay(7,dt))
    this.stride+=dt*(4.9+9*speed)*Math.min(1,this.run*6)
    const run = this.run*(1-this.airborne), phase=this.stride
    const breath=Math.sin(t*2.45), leap=this.airborne, dodge=Math.sin(roll*Math.PI)
    const stunned = stance==='stun' ? 1 : 0
    this.hip.position.y=.755+.012*breath+run*(.045-.066*Math.cos(phase*2))-.155*charge-.16*slam-.21*stunned
    this.hip.rotation.set(.1*run+.18*leap+.32*charge+.18*stunned,run*.18*Math.cos(phase)-swing*.34,
      .054*run*Math.sin(phase)+.035*this.think)
    this.spine.rotation.set(.085*run+.023*breath+.3*slam-.14*stunned,-.29*run*Math.cos(phase)+.33*punch-swing*.6,
      -.052*run*Math.sin(phase)+.013*Math.cos(t*1.4))
    this.head.rotation.set(-.12*run-.045*breath+.069*this.think+.31*stunned, (pose.look??0)+Math.sin(t*.82)*.06,
      -.105*this.think+Math.sin(t*1.18)*.025)
    this.model.rotation.x = roll*TAU
    this.model.scale.set(1+.19*dodge,1-.36*dodge,1+.12*dodge)
    this.model.position.y = 1.07*(1-Math.cos(roll*TAU))*this.model.scale.y+.07*dodge
    const blink = (t+this.blinkSeed)%4.22
    for(let k=0;k<2;k++) {
      const {side,thigh,calf,foot} = this.limbs[k]
      this.eyes[k].scale.y = .98-.92*Math.max(0,1-Math.abs(blink-1.78)/.095)-.22*stunned
      this.pupils[k].position.x = -side*.017+Math.sin(t*1.6)*.008-.019*this.think
      this.pupils[k].position.y = -.006+.009*this.think
      const walk = side*Math.cos(phase), lift = Math.max(0,side*Math.sin(phase))
      thigh.rotation.set(-.101-run*(.81*walk+.46*lift)-(.51+side*.38)*leap-.6*charge-.5*slam-.98*dodge,
        side*.08,side*(.115+.046*run+.24*charge))
      calf.rotation.x=.177+run*(.15+.96*lift)+.65*leap+.93*charge+.9*slam+.93*dodge
      foot.rotation.x=-.09+run*(.28*walk-.2)+.19*leap
      const strike = side*punch>0 ? Math.abs(punch) : 0
      const target=V(side*(.226+.081*run),-.934+.013*breath+run*(.24+.24*Math.abs(walk)),.164-.66*walk*run)
      target.lerp(V(side*.7,-.27+side*.16,.26),leap)
      if(stance==='glide') target.set(side*1.025,.05,.1)
      target.lerp(side===1?V(-.385,.182,.627):V(.49,-.281,.798),this.think)
      target.lerp(V(.172*side,-.478,-.021),this.proud)
      target.lerp(V(.32*side,.035,-.47),charge)
      target.lerp(V(side*.2,-.685,.75),slam)
      target.lerp(V(side*.15,-.26,.564),dodge)
      target.lerp(V(side*-.32,.031,1.65+strike*.75),strike)
      target.lerp(V(side*.69,.085,.69),Math.abs(swing))
      const pole=V(side*(.33+this.proud+(side===-1?.64:0)*this.think),-.83,-.69+(side===1?1.25:1.86)*this.think+.68*strike)
      this.reach(k,target,pole,Math.max(strike,charge,slam))
    }
    this.mouth.scale.y=.009+.042*(pose.mouth??0)+.02*Math.abs(punch)+.018*stunned
    this.material.emissive.copy(tint(0xff7836,pose.hurt??0))
  }
}
