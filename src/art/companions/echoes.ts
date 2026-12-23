import * as T from 'three'
import { clamp, mix, smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import type { Point, Profile } from '../mesh.ts'
import { gold, ink, ivory, Rig, sides, wash } from './rig.ts'

const { abs, sin, cos, PI } = Math
const yolk = 0xffc531, apricot = 0xec8721, cocoa = 0x583738
const midnight = 0x22203f, pool = 0x127778, mint = 0x82ffda, coral = 0xfa6541

/** One continuous surface. Turn the face fully, feathering the rotation
 * through the shoulders so the back of the neck stays round in profile. */
function skin(r:Rig, profile:Profile[], neck:number, chin:number, belly:Point) {
  r.at(r.body)
  const body = r.bind!(0,0)[0]
  r.at(r.head)
  const head = r.bind!(0,0)[0]
  r.bind = y => [body,head,smooth(neck,chin,y)]
  const [cy,rx,ry] = belly
  const milk = new T.Color(ivory), sun = new T.Color(yolk), color = new T.Color()
  r.lathe(profile,(x,y,z)=>{
    const edge = Math.hypot(x/rx,(y-cy)/ry)
    return color.set(apricot).lerp(sun,smooth(cy-ry,cy+.1,y))
      .lerp(milk,(1-smooth(.9,1.04,edge))*smooth(.12,.3,z))
  },40,3)
  r.at(r.head)
}

/** A curved lip follows the muzzle even with the jaw stretched open. */
function lip(r:Rig,y:number,z:number,w:number,bend:number) {
  const head = r.bind!(0,0)[0]
  const jaw = r.joint('mouth',[0,y,z])
  const lower = r.bind!(0,0)[0]
  let weight = 0
  r.bind = () => [head,lower,weight]
  r.rings(20,10,(v,_,a)=>{
    const u = 2*v-1, radius = .014*(1-.94*u*u)
    weight = (1-cos(a))*.5*(1-u*u)
    return [u*w,y+bend*u*u+radius*cos(a),z-.024*u*u+radius*sin(a)]
  },ink)
  const {y:rest,z:depth} = jaw.position
  r.motion(({talk,action})=>{
    const open = talk+.3*action
    jaw.position.y = rest-open*(bend>0?.087:.059)
    jaw.position.z = depth-open*(bend>0?.023:.039)
  })
  r.at(r.head)
}

/** Soft edge light keeps the warm shoulders legible against the mountain. */
function finish(r:Rig) {
  const actor = r.finish(.54)
  actor.root.traverse(part=>{
    if (!(part instanceof T.SkinnedMesh)) return
    part.material.onBeforeCompile = (shader:T.WebGLProgramParametersWithUniforms)=>{
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edge = pow(1.0-saturate(dot(normal, normalize(vViewPosition))), 3.);
        outgoingLight += edge*(0.065+0.19*max(0.,normal.y))*vec3(1.,0.87,0.57);
        #include <opaque_fragment>`)
    }
  })
  return actor
}

/** Two little streamers and mismatched practice bands. The second hand
 * repeats the first hand's greeting a beat late. */
export function littleArt():Actor {
  const r = new Rig('little',.422,.954)
  r.feet(.198,.412,yolk,0xf7a431,.151)
  skin(r,[
    [.198,.008],[.236,.251,.245],[.36,.418,.372],[.56,.486,.434,.026],
    [.745,.48,.423,.029],[.94,.423,.368,.02],[1.114,.411,.377,.052],
    [1.257,.395,.362,.055],[1.409,.339,.31,.036],[1.518,.22,.2,.009],
    [1.57,.105,.098],[1.582,.006],
  ],.77,1.045,[.59,.316,.258])
  r.eyes(.202,1.25,.365,.119,0xdeed82,.085,1.13)
  lip(r,1.066,.427,.138,.026)
  for (const s of sides) {
    r.at(r.head)
    r.oval([s*.287,1.103,.322],[.064,.032,.019],coral,[0,s*.76,0])
    r.oval([s*.337,1.147,.264],[.019,.019,.016],ivory)
    const band = s<0?pool:coral
    const arm = r.joint('arm.'+s,[s*.399,.832,.008],r.body)
    r.oval([s*.399,.724,.008],[.121,.216,.117],wash(apricot,yolk,.48,.26),undefined,18)
    r.oval([s*.399,.594,.008],[.122,.073,.12],band)
    const hand = r.joint('hand.'+s,[s*.399,.535,.008],arm)
    r.oval([s*.399,.512,.008],[.115,.114,.103],yolk,undefined,16)
    r.oval([s*.467,.534,.081],[.061,.076,.058],yolk,[0,0,-s*.4])
    const tail = r.joint('ribbon.'+s,[0,.887,-.346],r.body)
    r.oval([s*.095,.707,-.425],[.089,.233,.04],band,[.19,0,s*.51],16)
    r.oval([s*.164,.57,-.486],[.055,.023,.021],ivory,[0,0,s*.51])
    r.motion(({t,step,run,talk,charge,air,action,punch,glide})=>{
      const wave = .5+.5*sin(t*3.6-s*.89)
      const reach = action*(s*punch<0?.3:1)
      const lift = .36+1.26*wave+.38*talk+.51*air+.36*glide
      arm.rotation.set(-.17+s*.87*run*cos(step)-1.34*reach,0,
        s*mix(lift,.21,clamp(run+reach+charge)))
      hand.rotation.z = s*(.22*wave+.28*talk)
      hand.scale.setScalar(1+.23*reach)
      tail.rotation.x = .13+.14*wave+.37*run+.39*air
      tail.rotation.z = .18*sin(t*4+s)+.16*run*cos(step)
    })
  }
  r.at(r.body)
  r.oval([0,.852,-.357],[.111,.087,.073],gold)
  r.motion(({t,run,action})=>{
    r.head.rotation.z += .175*sin(1.8*t)*(1-run)*(1-action)
  })
  return finish(r)
}

const down = new T.Vector3(0,-1,0)

/** Sculpt the arm straight down, then aim both lengths in chest space.
 * The raised knuckles and the bracing hand can unfold independently. */
function rivalArm(r:Rig,s:number) {
  const x = s*.554, y = 1.38, elbow = y-.515, wrist = elbow-.647
  const arm = r.joint('arm.'+s,[x,y,0],r.body)
  r.lathe([
    [elbow-.106,.006,.006,0,x],[elbow,.164,.171,0,x],
    [elbow+.18,.212,.23,.026,x],[y-.13,.186,.208,0,x],
    [y,.221,.217,0,x],[y+.14,.116,.128,0,x],[y+.16,.004,.004,0,x],
  ],wash(0xe99b1e,yolk,elbow,.34),16,2)
  const fore = r.joint('elbow.'+s,[x,elbow,0],arm)
  r.lathe([
    [wrist,.1,.108,0,x],[wrist+.17,.125,.134,0,x],
    [elbow-.21,.188,.189,0,x],[elbow-.07,.18,.185,0,x],
    [elbow+.035,.158,.158,0,x],[elbow+.14,.006,.006,0,x],
  ],wash(apricot,yolk,wrist,.56),16,2)
  r.oval([x,wrist+.115,0],[.154,.131,.155],midnight,undefined,14)
  r.oval([x,wrist+.153,0],[.16,.038,.162],s>0?mint:gold,undefined,14)
  const hand = r.joint('hand.'+s,[x,wrist,0],fore)
  r.oval([x,wrist-.03,0],[.11,.121,.105],cocoa,undefined,16)
  for(let i=-1;i<=1;i++) {
    r.oval([x+i*.066,wrist-.103+.017*abs(i),.019],[.049,.084,.085],
      cocoa,[-.26,0,i*.072],10)
  }
  r.oval([x-s*.086,wrist-.049,.076],[.053,.091,.057],cocoa,[-.61,0,-s*.41],10)

  const direction = new T.Vector3(), target = new T.Quaternion(), angles = new T.Euler()
  r.motion(({t,run,step,air,action,punch,charge,talk,glide})=>{
    const reach = action*(s*punch<0?.38:1)
    const release = clamp(run+air+action+charge)
    const swing = run*s*.72*cos(step)
    const lift = s*(.22+.55*air+.52*glide+.23*charge)
    const nod = .032*sin(t*2.68)+.16*talk
    direction.set(s*.062,-.4,.32)
    arm.quaternion.setFromUnitVectors(down,direction.normalize())
    target.setFromEuler(angles.set(swing-.18-1.31*reach,0,lift))
    arm.quaternion.slerp(target,release)
    if(s>0) direction.set(-.412,.522-nod,.193+nod)
    else direction.set(.566,-.069,.304)
    fore.quaternion.setFromUnitVectors(down,direction.normalize())
    target.setFromEuler(angles.set(swing-.6-1.04*reach,-s*.32,lift))
    fore.quaternion.slerp(target,release)
    fore.quaternion.premultiply(target.copy(arm.quaternion).invert())
    hand.rotation.set(.16-.42*reach,s*.39,-s*.15)
    hand.scale.setScalar(1+.15*reach)
  })
}

/** An open astrolabe behind the shoulders, with a dark edge for snow
 * and a luminous inner edge for the reverse angle. */
function astrolabe(r:Rig) {
  const y = 1.436, z = -.56
  const dial = r.joint('dial',[0,y,z],r.body)
  r.ring([0,y,z],.907,.05,midnight,[0,0,0],56)
  r.ring([0,y,z],.868,.029,mint,[0,0,0],56)
  for (let i=0;i<12;i++) {
    const a = i*PI/6, major = i%3===0
    r.oval([.9*sin(a),y+.9*cos(a),z],major?[.055,.122,.07]:[.03,.067,.058],
      major?gold:ivory,[0,0,-a],8)
  }
  r.oval([0,y,z],[.173,.173,.128],midnight)
  r.oval([0,y,z-.112],[.087,.087,.047],mint)
  for (const s of sides) {
    const hand = r.joint('clock.'+s,[0,y,z],dial)
    const len = s>0?.67:.44, depth = z-.055+s*.036
    r.oval([0,y+len*.42,depth],[.044,len*.64,.033],s>0?mint:gold,[0,0,0],16)
    r.rock([0,y+len,depth],[.071,.107,.046],gold)
    r.motion(({t,action})=>{hand.rotation.z = s>0?t*.38+action*PI:1.2+t*.04})
  }
  r.motion(({t,charge,action})=>{dial.rotation.z = .041*sin(t)-PI*.5*action+.42*charge})
}

/** A familiar face above a swimmer's heavy shoulders. The challenger
 * pauses with one hand poised just under the chin. */
export function sigmaArt():Actor {
  const r = new Rig('sigma',.623,1.394)
  r.feet(.25,.648,yolk,cocoa,.164)
  skin(r,[
    [.356,.008],[.41,.309,.287],[.561,.43,.36],[.776,.449,.388,.029],
    [.983,.481,.421,.039],[1.202,.573,.46,.018],[1.355,.642,.43,-.011],
    [1.482,.587,.391,-.034],[1.614,.428,.342,.006],[1.733,.37,.35,.088],
    [1.89,.364,.353,.111],[2.026,.331,.316,.099],[2.122,.254,.243,.081],
    [2.184,.134,.139,.064],[2.204,.006,.006,.062],
  ],1.385,1.724,[.901,.37,.419])
  r.eyes(.196,1.939,.399,.106,0x8add6c,.186,.985)
  lip(r,1.768,.452,.137,-.016)
  for (const s of sides) {
    r.at(r.head)
    // Anchor each tapered brow to the slope of the forehead above the blink.
    r.oval([s*.19,2.055,.33],[.125,.027,.028],cocoa,[0,s*.82,s*.275],16)
    r.oval([s*.294,1.827,.315],[.055,.019,.021],0xe78220,[0,s*.84,s*.22])
    r.at(r.body)
    r.oval([s*.553,1.392,-.019],[.272,.254,.285],wash(0xe48c1a,yolk,1.166,.276),
      [0,0,s*.32],22)
    r.oval([s*.261,1.307,.302],[.294,.206,.168],wash(0xeaa023,yolk,1.085,.25),
      [0,s*.367,s*.116],24)
    r.oval([s*.268,1.306,-.29],[.298,.302,.174],yolk,[0,-s*.366,-s*.494],20)
    rivalArm(r,s)
  }
  r.at(r.body)
  r.oval([0,.617,0],[.459,.116,.398],midnight,[0,0,.12],20)
  r.oval([0,.65,0],[.463,.053,.402],pool,[0,0,.12],20)
  r.rock([0,.623,.404],[.111,.13,.059],gold)
  r.rock([0,.623,.45],[.052,.079,.031],mint)
  astrolabe(r)
  const actor = finish(r)
  // The dial sweeps a larger arc than the standard roll. Lift the visual
  // model only, leaving the actor root and the gear attachment space intact.
  const model = r.body.parent!, animate = actor.animate
  actor.animate = (dt,pose)=>{
    animate(dt,pose)
    model.position.y += .58*sin(PI*(pose.roll??0))**2
  }
  return actor
}
