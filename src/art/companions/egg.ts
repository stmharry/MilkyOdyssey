import type { Actor } from '../contracts.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const { sin, cos, PI } = Math
const sea = 0x207e7a, deep = 0x103e4c, pearl = 0xfff4d8, brass = 0xb36026

function face(r:Rig) {
  for (const s of sides) {
    r.at(r.body)
    r.oval([s*.301,1.066,.412],[.064,.03,.012],0xf68859,[-.22,s*.64,0])
    const brow = r.joint('brow.'+s,[s*.181,1.344,.352])
    r.oval([s*.181,1.344,.352],[.063,.018,.021],leather,[-.55,s*.49,-s*.12])
    // Mount the whole eye on the slope of the shell so it blinks into the face.
    const x = s*.18, y = 1.192, z = .438
    const lid = r.joint('blink.'+s,[x,y,z])
    r.oval([x,y,z],[.104,.125,.047],0x542832,undefined,16)
    r.oval([x,y-.006,z+.011],[.098,.111,.049],ivory,undefined,16)
    const gaze = r.joint('gaze.'+s,[x,y,z+.04],lid)
    r.oval([x,y,z+.044],[.084,.101,.035],wash(0x49c3a0,deep,y-.09,.13),undefined,16)
    r.oval([x,y+.009,z+.065],[.062,.078,.029],ink)
    r.oval([x-.025,y+.044,z+.09],[.021,.023,.01],0xfffdf6,undefined,10)
    r.oval([x+.028,y-.031,z+.089],[.009,.009,.006],ivory,undefined,8)
    const restY = brow.position.y, restZ = brow.position.z
    r.motion(({t,talk,action})=>{
      lid.rotation.set(-.32,s*.35,0,'YXZ')
      const close=.94*Math.max(0,1-Math.abs(t%3.98-2.65)/.105)
      lid.scale.set(.829,(1-close)*.793,.91)
      gaze.position.x = -.009*s+.008*sin(t*1.59)
      const raise = .012*talk-.021*action
      brow.position.y = restY+raise
      brow.position.z = restZ-.69*raise
      brow.rotation.z = s*(.4*action-.13*talk+.055*sin(t*2+s))
    })
  }
  // The corners stay lifted while the lower lip opens on each syllable.
  r.at(r.body)
  r.rings(12,8,(v,_,a)=>{
    const k = 2*v-1, width = .014-.009*k*k
    return [.098*k,1.025+.028*k*k-width*sin(a),.526-.014*k*k+width*cos(a)]
  },ink)
  const jaw = r.joint('mouth',[0,1.032,.525])
  r.oval([0,1.024,.526],[.078,.046,.014],0x421e2c)
  r.oval([0,1.002,.536],[.048,.017,.007],0xff806a,undefined,10)
  r.motion(({talk,action})=>{
    const open = .91*talk+.32*action
    jaw.scale.y = .16+open
    jaw.position.z = .525-.016*Math.max(0,1-5*open)
    jaw.scale.x = .86+.14*talk
  })
}

function scarf(r:Rig) {
  r.at(r.body)
  // Continuous folds with a dipped front and a tucked knot at the back.
  r.rings(8,36,(v,_,a)=>{
    const radius = .492+.089*sin(PI*v)+.01*sin(4*PI*v)
    return [radius*sin(a),.631+.239*v+.045*sin(a+.8*v)-.05*cos(a),radius*cos(a)]
  },(_x,_y,_z,v)=>v<.2?0xa02527:v<.55?0xdb3927:v<.8?0xff6334:0xff9047)
  r.oval([-.361,.752,-.418],[.137,.116,.129],0xe74824)
  for (const s of sides) {
    const end = r.joint('scarf.'+s,[-.361,.752,-.418])
    const x = -.55+.112*s, y = .375+.048*s
    r.lathe([[y,.009,.008,-.708,x],[y+.055,.088,.035,-.675,x],
      [.594,.093,.045,-.562,x+.045],[.729,.065,.052,-.447,-.37]],
      wash(0xff9845,s>0?0xe03421:0xbc2223,y,.13),10)
    r.motion(({t,run,air})=>{
      end.rotation.x = .13*sin(t*3+s)+.71*run+.53*air
      end.rotation.z = .09*sin(t*4+s)-.18*run
    })
  }
  r.at(r.body)
  r.oval([-.248,.704,.511],[.099,.103,.04],brass,[0,-.45,0])
  r.ring([-.256,.704,.531],.082,.02,gold,[0,-.45,0],16)
  r.oval([-.26,.704,.54],[.069,.072,.041],pearl,[0,-.45,0])
}

function rescuePack(r:Rig) {
  r.oval([.089,.607,-.473],[.27,.232,.133],leather,undefined,16)
  r.oval([.089,.674,-.549],[.264,.149,.088],wash(0x9d482f,0xef9552,.54,.25))
  r.box([.089,.543,-.606],[.112,.153,.034],leather)
  r.oval([.089,.632,-.632],[.104,.104,.025],gold)
  r.oval([.089,.632,-.642],[.085,.085,.025],deep)
  r.box([.089,.632,-.668],[.119,.042,.013],ivory)
  r.box([.089,.632,-.669],[.042,.119,.013],ivory)
}

function buckler(r:Rig) {
  const x = .626, y = .617, z = .631
  const hand = r.arm(1,[.49,.79,.035],[x,.56,.344],.116,sea,0xffb449)
  const elbow = hand.parent!, shoulder = elbow.parent!
  // Keep the handle in the fist. A small inward cant presents the enamel
  // to the dialogue camera, with enough space behind it for the thumb.
  const shield = r.joint('shield',[x,.56,.344],hand)
  r.beam([x,.419,.344],[x,.701,.344],.036,leather)
  for (const s of sides) {
    r.beam([x,.56+s*.14,.344],[x,.56+s*.14,z-.034],.036,brass,.046)
  }
  r.motion(({t,step,run,talk,action,charge,air})=>{
    shoulder.rotation.set(-.12-.34*action-.17*charge-.1*air+.072*run*cos(step),0,.08+.15*air)
    elbow.rotation.x = -.09-.065*talk-.23*action
    hand.rotation.x = -shoulder.rotation.x-elbow.rotation.x
    hand.scale.setScalar(1)
    shield.rotation.set(-.085+.038*sin(2*t),-.175+.11*action,-.09+.12*action)
  })
  // One continuous convex face, rolled brass rim, dark return and padded back.
  const profile = [
    [.001,.097,sea],[.165,.079,sea],[.291,.039,deep],[.309,.047,brass],
    [.327,.068,gold],[.351,.064,ivory],[.369,.039,gold],[.369,-.021,brass],
    [.347,-.047,leather],[.29,-.054,leather],[.001,-.041,0x412533],
  ]
  r.rings(profile.length-1,32,(v,_,a)=>{
    const [radius,depth] = profile[Math.round(v*(profile.length-1))]
    return [x+radius*sin(a),y+radius*cos(a),z+depth]
  },(_x,_y,_z,v)=>profile[Math.round(v*(profile.length-1))][2])
  for (let j=0;j<8;j++) {
    const a = j*PI/4
    r.oval([x+.222*sin(a),y+.222*cos(a),z+.063],[.032,j%2?.05:.073,.021],
      j%2?ivory:gold,[-.28*cos(a),.28*sin(a),-a],8)
  }
  r.ring([x,y,z+.091],.123,.028,gold)
  r.oval([x,y,z+.09],[.113,.113,.084],pearl,undefined,16)
}

/** A pearl in a sea-green sling, carrying the village's little sun shield. */
export function eggArt():Actor {
  const r = new Rig('egg',.47)
  r.feet(.209,.46,0xf8aa44,leather,.135)
  r.lathe([[.279,.01],[.31,.215],[.429,.392],[.632,.504],[.865,.524],
    [1.05,.505,.507,.009],[1.2,.469,.46,.013],[1.393,.362,.352,.009],
    [1.547,.215],[1.611,.101],[1.627,.001]],wash(0xf49c43,pearl,.69,.83),32,3)
  r.lathe([[.264,.001],[.299,.244],[.43,.412],[.587,.516],[.695,.542],[.75,.521]],
    wash(deep,sea,.27,.43),28)
  face(r)
  scarf(r)
  rescuePack(r)
  const palm = r.arm(-1,[-.49,.79,.035],[-.607,.538,.224],.116,sea,0xffb449)
  const elbow = palm.parent!, shoulder = elbow.parent!
  let last = 0, offer = 0
  r.motion(({t,talk,action,run,charge})=>{
    // Ease into one open-palm gesture across a line, independent of lip beats.
    offer += (Math.min(1,4*talk)-offer)*(1-Math.exp(-12*(t-last)))
    last = t
    const lift = offer*(1-action)*(1-run)*(1-charge)
    palm.rotation.z = -.46*lift
    if (lift>.001) {
      shoulder.rotation.x = -.13-lift*(.51+.097*sin(t*4))
      elbow.rotation.x = -.37*lift
      palm.rotation.x = .1+.72*lift
    }
  })
  r.oval([-.529,.579,.286],[.059,.068,.057],0xffbd5b)
  r.oval([-.61,.529,.314],[.076,.051,.024],0xffd581)
  buckler(r)
  return r.finish(.47)
}
