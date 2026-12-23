import { Color } from 'three'
import { clamp, smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import type { Pose } from '../hero.ts'
import { Rig, sides, wash } from './rig.ts'

const { sin, cos, sqrt, exp, max, PI } = Math
const hip=.47

// Height and radius. The broad contact patch turns quite late into the
// belly. Keep the same contour all the way around, including the back.
const profile=[
  [0,0],[0,.222],[.004,.3],[.016,.361],[.038,.42],[.07,.475],
  [.111,.53],[.16,.579],[.22,.624],[.288,.662],[.36,.689],[.44,.708],
  [.52,.718],[.6,.721],[.68,.72],[.76,.712],[.84,.699],[.92,.679],
  [1,.654],[1.06,.631],[1.1,.614],[1.14,.596],[1.18,.575],[1.22,.554],
  [1.26,.53],[1.3,.504],[1.34,.474],[1.38,.442],[1.42,.406],
  [1.46,.365],[1.5,.318],[1.54,.262],[1.574,.203],[1.599,.141],
  [1.615,.072],[1.62,0],
]

// Carry the facial relief along the slope of the crown. Bury the returns
// below the coarser chords of the distant mesh as well.
function surface(x:number,y:number) {
  const i=profile.findIndex(([h])=>h>=y)
  const [h,r]=profile[i-1], [next,outer]=profile[i]
  const radius=r+(outer-r)*(y-h)/(next-h)
  return sqrt(radius*radius-x*x)
}

function shell(r:Rig) {
  const start=r.positions.length
  const yolk=wash(0x9d741c,0xffc342,-.02,.62)
  const light=new Color(0xffb940), shade=new Color(0xe5891d)
  r.rings(profile.length-1,64,(v,_,a)=>{
    const [y,radius]=profile[Math.round(v*(profile.length-1))]
    return [radius*sin(a),y,radius*cos(a)]
  },(x,y,z)=>{
    const c=yolk(x,y).lerp(light,smooth(.77,1.68,y)*.53)
    // Warm occlusion underneath the tiny lip fades into the yellow.
    if(z>0)c.lerp(shade,.72*exp(-((x/.21)**2+((y-1.095)/.115)**2)))
    const fill=smooth(.05,.67,y)
    c.r*=1+.27*fill
    c.g*=1+.12*fill
    return c.multiplyScalar(1+.29*fill-.09*smooth(1.2,1.62,y))
  })
  r.coat(start,'shell')
}

function face(r:Rig) {
  const green=wash(0x597d24,0x69a94a,1.22,.18)
  const reflection=new Color(0xa5ccaa)
  for(const s of sides){
    const cx=s*.222, cy=1.309
    // Fixed landmarks for the wardrobe. Every visible vertex belongs to
    // the body, even the slightly outward, low-set pupils.
    r.joint('blink.'+s,[cx,cy,surface(cx,cy)+.044])
    r.at(r.body)
    // Radius, relief and fraction of pupil offset carried by each ring.
    const lens=[
      [0,.049,1],[.46,.044,1],[.5,.043,1],[.54,.042,1],
      [.72,.034,.56],[.89,.021,.15],[.97,.012,0],[1,.006,0],[1.035,-.014,0],
    ]
    const row=(v:number)=>Math.round(v*(lens.length-1))
    r.rings(lens.length-1,32,(v,_,a)=>{
      const [radius,depth,offset]=lens[row(v)]
      const x=cx+s*.009*offset+.082*radius*sin(a)
      const y=cy-.006*offset+.09*radius*cos(a)
      const flatten=(.25*s*(x-cx)+.39*(y-cy))*(1-radius*radius)
      return [x,y,surface(x,y)+depth+flatten]
    },(x,y,_,v,u)=>{
      const j=row(v)
      if(j<=2)return 0x010206
      if(j>=6)return j===6?0x435822:0x344318
      // A soft streak in the green only. Leave the pupil completely black.
      const glint=exp(-(((x-cx-s*.043)/.02)**2+((y-cy-.041)/.024)**2))
      return green(x,y).multiplyScalar(1+.061*cos(26*PI*u)).lerp(reflection,glint)
    })
  }

  // A narrow, turned-up crease under a shallow ridge. Taper both ends
  // back into the shell so no gap appears in profile.
  const start=r.positions.length
  const lip=[
    [-.022,-.012,0xe3a031],[-.009,.009,0xe8a840],[-.004,.025,0x94511f],
    [.001,.032,0x4c230e],[.005,.034,0x835121],[.021,.025,0xc98845],
    [.033,.012,0xf7cd71],[.043,-.012,0xffcf4c],
  ]
  r.rings(24,lip.length,(v,u)=>{
    const k=1-2*v, taper=1-k*k
    const [dy,dz]=lip[Math.round(u*lip.length)]
    const x=.148*k, y=1.157+.019*k*k+.84*dy*taper
    return [x,y,surface(x,y)+dz*sqrt(taper)-.008*k**12]
  },(_x,_y,_z,_v,u)=>lip[Math.round(u*lip.length)][2])
  r.coat(start,'ink')
}

function performance(r:Rig):Actor {
  let pose:Pose={}, last=-Infinity, onset=-Infinity
  const body=r.body
  r.motion(({glance,t,talk,run,step,air,action,punch,charge,climb})=>{
    const {roll=0,look=0,hurt=0,swing=0}=pose
    if(talk>.04){
      if(t-last>.46)onset=t
      last=t
    }
    // Wait through the first syllables, give one tiny wobble, then stop.
    const age=t-onset-.34
    const reply=age>0&&age<.78?.016*sin(9*age)*(1-smooth(.1,.78,age)):0
    const dodge=sin(PI*roll), listen=clamp(glance)
    const slide=run*(1-action)*(1-dodge)
    const skip=slide*max(0,sin(step))**2
    const pitch=.035*slide+.21*action-.112*charge+.17*dodge-.09*hurt
      +(climb===undefined?-.04*air:-.12)+.019*listen
    const tip=.027*slide*cos(step)-.052*punch+.028*listen+reply
    body.rotation.set(pitch,look+.11*punch-.23*swing,tip,'YXZ')

    // Find the low edge of the tilted base in the plane of the lean.
    // The motor already faces local +Z along each dodge.
    const up=cos(pitch)*cos(tip), slope=sqrt(max(0,1-up*up))
    let seat=hip
    for(const [y,radius] of profile){
      if(y>.16)break
      seat=max(seat,(hip-y)*up+radius*slope)
    }
    body.position.set(.054*punch,seat+.054*skip+.077*dodge+.044*action,
      .175*action-.067*charge+.1*dodge)
  })
  // High roughness across the irises keeps the stare matte in full sun.
  const actor=r.finish(.96)
  const animate=actor.animate
  actor.animate=(dt,next)=>{
    pose=next
    // Use the rig clock and run/air filters without its somersault.
    animate(dt,next.roll?{...next,roll:0}:next)
  }
  return actor
}

/** 奶蛋 keeps exactly the same expression throughout a conversation or fight. */
export function eggArt():Actor {
  const r=new Rig('egg',hip)
  shell(r)
  face(r)
  r.joint('hand.-1',[-.69,.62,.234])
  return performance(r)
}
