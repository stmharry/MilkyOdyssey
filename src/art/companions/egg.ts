import { smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const { sin, cos, PI } = Math
const sea = 0x207e7a, deep = 0x103e4c, pearl = 0xfff4d8, brass = 0xb36026

function blink(phase:number, at:number) {
  return smooth(at-.093,at,phase)*(1-smooth(at+.025,at+.167,phase))
}

function acting(r:Rig) {
  const cue = { offer:0, blink:0, glance:0, breath:0 }
  let start = -1, last = -1
  r.motion(({t,talk,run,action,air,charge,climb})=>{
    // Bridge the gap between the two vowels. Let the dry aside hang for
    // a beat before the paw drops, even if the text stays on screen.
    const quiet = climb===undefined ? (1-run)*(1-action)*(1-air)*(1-charge) : 0
    if (talk>.04 && action===0) {
      if (t-last>.4) start=t
      last=t
    }
    cue.offer = quiet*smooth(0,.19,t-start)*(1-smooth(.14,.51,t-last))
    const phase = t%8.7
    cue.blink = blink(phase,2.68)+blink(phase,7.81)
    cue.glance = quiet*(1-cue.offer)*(smooth(2.68,2.8,phase)-smooth(3.55,3.7,phase))

    // Dampen the shared idle bounce and syllable nod on this one-piece
    // shell. Keep the rig's stance, turns, running stride and landings.
    const breath = sin(2.68*t)
    cue.breath = breath*(.14+.86*smooth(.2,.85,cos(1.34*t)))
    r.body.position.y += quiet*(.009*cue.breath-.016*breath-.03*talk)
    r.body.rotation.x += quiet*(.018*cue.breath-.04*breath-.07*talk)-.036*cue.offer
    r.body.rotation.z += .029*cue.offer-.021*quiet*sin(1.7*t)
  })
  return cue
}

type Cue = ReturnType<typeof acting>

function face(r:Rig, cue:Cue) {
  for (const s of sides) {
    r.at(r.body)
    r.oval([s*.301,1.066,.41],[.064,.03,.011],wash(0xf9a86a,0xf28259,1.04,.05),[-.2,s*.69,0])
    const brow = r.joint('brow.'+s,[s*.181,1.344,.349])
    r.rings(6,6,(v,_,a)=>{
      const k = 2*v-1, width = (.018-.004*s*k)*Math.sqrt(1-k*k)
      return [s*.181+.069*k,1.348-.009*k*k-width*sin(a),.349-.007*k*k+width*cos(a)]
    },leather)

    // One shallow lens from the pupil through the jade crescent to the
    // whites. It withdraws into a dark lid on the downslope of the shell.
    const x = s*.18, y = 1.192, z = .439
    const iris = r.positions.length
    const lid = r.joint('blink.'+s,[x,y,z])
    r.oval([x,y,z],[.09,.104,.029],0x502332,undefined,16)
    const gaze = r.joint('gaze.'+s,[x,y,z],lid)
    const lens = [
      [0,.058],[.52,.055],[.715,.051],[.75,.05],[.9,.044],
      [1,.036],[1,.033],[1,.032],[1,.024],[1,-.014],
    ]
    const jade = wash(0x56d8ae,deep,y-.083,.105)
    const lensRow = (v:number)=>Math.round(v*(lens.length-1))
    r.rings(lens.length-1,18,(v,_,a)=>{
      const row = lensRow(v)
      const [radius,depth] = lens[row]
      if (row>=8) return [x+.009*s+.08*sin(a),y+.092*cos(a),z+depth]
      return [x+.068*radius*sin(a),y+.084*radius*cos(a)+.009*(1-smooth(.22,.56,v)),z+depth]
    },(x,y,_z,v)=>{
      const row = lensRow(v)
      return row<3?ink:row<5?jade(x,y):row<7?deep:pearl
    })
    r.oval([x-.022,y+.037,z+.055],[.018,.02,.007],0xfffdf6,undefined,10)
    r.oval([x+.024,y-.025,z+.055],[.008,.008,.005],ivory,undefined,8)
    r.coat(iris,'glass')
    const restY = brow.position.y
    r.motion(({action,charge})=>{
      const focus = Math.max(action,charge)
      lid.rotation.set(-.411,s*.41,0,'YXZ')
      lid.scale.set(1,(1-.93*cue.blink)*(.96-.13*focus-.056*cue.offer),1-.6*cue.blink)
      gaze.position.set(-.009*s+.007*cue.glance,-.004-.004*cue.glance+.004*cue.offer,
        -.042*smooth(.46,.94,cue.blink))
      const raise = (s<0?.021:-.004)*cue.offer-.017*focus-.006*cue.blink
      brow.position.y = restY+raise
      brow.position.z = .349-.77*raise
      brow.rotation.set(-.61,s*.52,s*(-.1+.42*focus-.16*cue.offer),'YXZ')
    })
  }

  // The corners stay lifted while the lower lip opens on each syllable.
  r.at(r.body)
  r.rings(10,6,(v,_,a)=>{
    const k = 2*v-1, width = .013-.007*k*k
    // Sink both tips into the flatter facets of the compact shell too.
    return [.098*k,1.025+.024*k*k+.003*k-width*sin(a),.521-.019*k*k-.008*k**6+width*cos(a)]
  },ink)
  const jaw = r.joint('mouth',[0,1.032,.52])
  r.oval([0,1.024,.52],[.076,.045,.014],0x421e2c)
  r.oval([0,1.003,.531],[.045,.016,.006],0xff806a,undefined,10)
  r.motion(({talk,action})=>{
    const open = .91*talk+.32*action
    jaw.scale.y = .16+open
    jaw.position.z = .52-.018*Math.max(0,1-5*open)
    jaw.scale.x = .86+.14*talk
  })
}

function scarf(r:Rig, cue:Cue) {
  r.at(r.body)
  // The upper wrap rolls over the lower one. The valley rises diagonally
  // across the chest and both hems turn back under the shell.
  const folds = [
    [.484,0,0x95252b],[.548,.04,0xb32927],[.579,.21,0xec4126],[.582,.32,0xf7532c],
    [.568,.405,0xd43424],[.554,.44,0xa42627],[.582,.54,0xe73c22],[.587,.68,0xff5e2c],
    [.576,.81,0xff7338],[.545,.95,0xff9047],[.486,1,0xc63624],
  ]
  r.rings(folds.length-1,32,(v,_,a)=>{
    const [radius,h] = folds[Math.round(v*(folds.length-1))]
    const y = .631+.239*h+.045*sin(a+.8*h)-.05*cos(a)+.026*sin(a-.7)*sin(PI*h)
    // Both sleeves emerge through gathered openings in the side folds.
    const tuck = .052*Math.abs(sin(a))**18
    return [(radius-tuck)*sin(a),y,radius*cos(a)]
  },(_x,_y,_z,v)=>folds[Math.round(v*(folds.length-1))][2])
  r.oval([-.361,.752,-.418],[.137,.116,.129],wash(0xb12925,0xff6b31,.65,.18),[0,0,-.46])
  for (const s of sides) {
    const end = r.joint('scarf.'+s,[-.361,.752,-.418])
    const x = -.55+.112*s, y = .375+.048*s
    r.lathe([[y,.009,.008,-.708,x],[y+.055,.088,.035,-.675,x],
      [.594,.093,.045,-.562,x+.045],[.729,.065,.052,-.447,-.37]],
      wash(0xff9845,s>0?0xe03421:0xbc2223,y,.13),12)
    r.motion(({t,run,air})=>{
      const flutter = run+air
      end.rotation.x = .045*cue.breath+.71*run+.53*air+.13*flutter*sin(t*8+s)
      end.rotation.z = .033*s*cue.breath-.18*run+.09*flutter*sin(t*6+s)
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

function buckler(r:Rig, cue:Cue) {
  const x = .626, y = .617, z = .631
  const hand = r.arm(1,[.528,.79,.035],[x,.56,.344],.116,sea,0xffb449)
  const elbow = hand.parent!, shoulder = elbow.parent!
  r.oval([x-.066,.594,.418],[.059,.061,.054],0xffc360,[0,0,.47],10)
  // Keep the handle in the fist. A small inward cant presents the enamel
  // to the dialogue camera, with enough space behind it for the thumb.
  const start = r.positions.length
  const shield = r.joint('shield',[x,.56,.344],hand)
  r.beam([x,.419,.344],[x,.701,.344],.036,leather)
  for (const s of sides) {
    r.beam([x,.56+s*.14,.344],[x,.56+s*.14,z-.034],.036,brass,.046)
  }
  r.motion(({step,run,action,charge,air})=>{
    shoulder.rotation.set(-.12-.34*action-.17*charge-.1*air+.072*run*cos(step),0,.08+.15*air)
    elbow.rotation.x = -.09-.05*cue.offer-.23*action
    hand.rotation.x = -shoulder.rotation.x-elbow.rotation.x
    hand.scale.setScalar(1)
    shield.rotation.set(-.085+.021*cue.breath,-.175+.11*action,-.09+.12*action)
  })
  // Turn the pearl, bezel, enamel and return in one piece. The recess
  // under the rolled rim keeps the bright edge distinct at running size.
  const profile = [
    [0,.174,pearl],[.057,.164,pearl],[.092,.138,0xffe8bb],[.103,.116,0xde9754],
    [.108,.118,brass],[.119,.127,ivory],[.137,.122,gold],[.15,.09,brass],
    [.156,.08,deep],[.175,.075,sea],[.268,.046,0x186566],[.29,.039,deep],
    [.302,.04,brass],[.312,.054,gold],[.326,.069,ivory],[.354,.061,gold],
    [.369,.039,0xf69937],[.369,-.021,brass],[.347,-.047,leather],
    [.29,-.054,leather],[0,-.041,0x412533],
  ]
  r.rings(profile.length-1,32,(v,_,a)=>{
    const [radius,depth] = profile[Math.round(v*(profile.length-1))]
    return [x+radius*sin(a),y+radius*cos(a),z+depth]
  },(_x,_y,_z,v)=>profile[Math.round(v*(profile.length-1))][2])
  r.coat(start,'enamel')
  const sun = r.positions.length
  // Each ray tapers into the dome, with a rounded foot and a raised spine.
  for (let j=0;j<8;j++) {
    const a = j*PI/4
    r.rings(4,6,(v,_,u)=>{
      const radius = .222+(v-.5)*(j%2?.101:.139)
      const width = .035*sin(PI*v)**.64*(1.25-.6*v)
      const dx = width*sin(u), depth = .128-.312*radius+.71*width*cos(u)
      return [x+radius*sin(a)+dx*cos(a),y+radius*cos(a)-dx*sin(a),z+depth]
    },(_x,_y,_z,v)=>v<.2?brass:j%2?ivory:gold)
  }
  r.coat(sun,'brass')
  r.prop(start)
}

/** A pearl in a sea-green sling, carrying the village's little sun shield. */
export function eggArt():Actor {
  const r = new Rig('egg',.47)
  const cue = acting(r)
  r.feet(.209,.46,0xf8aa44,leather,.135)
  // Warm reflected scarf colour softens into the cream crown.
  const body=r.positions.length
  const shell = wash(0xf49c43,pearl,.69,.83)
  r.lathe([[.279,.01],[.31,.215],[.429,.392],[.632,.504],[.865,.524],
    [1.05,.505,.507,.009],[1.2,.469,.46,.013],[1.393,.362,.352,.009],
    [1.547,.215],[1.611,.101],[1.627,.001]],
    (x,y,z)=>shell(x,y+.053*z-.068*Math.exp(-((y-.89)**2)/.017)),32,3)
  r.coat(body,'shell')
  const sling=r.positions.length
  r.lathe([[.264,.001],[.299,.244],[.43,.412],[.587,.516],[.695,.542],[.75,.521]],
    wash(deep,sea,.27,.43),24)
  r.coat(sling,'cloth')
  r.prop(sling)
  face(r,cue)
  const cloth=r.positions.length
  scarf(r,cue)
  r.coat(cloth,'cloth')
  const pack=r.positions.length
  rescuePack(r)
  r.coat(pack,'leather')
  r.prop(cloth)
  const palm = r.arm(-1,[-.528,.79,.035],[-.607,.538,.224],.116,sea,0xffb449)
  const elbow = palm.parent!, shoulder = elbow.parent!
  r.motion(({action,run,charge,air,glide,climb})=>{
    const lift = cue.offer
    palm.rotation.z = -.46*lift
    if (!action && run<.01 && !charge && air<.01 && !glide && climb===undefined) {
      shoulder.rotation.z = -.08-.017*cue.breath
      shoulder.rotation.x = -.13-.55*lift
      elbow.rotation.x = -.37*lift
      palm.rotation.x = .1+.72*lift
    }
  })
  // A cupped mitten, with the thumb sprung away from the curled fingertips.
  r.oval([-.521,.581,.284],[.057,.073,.052],0xffbd5b,[.19,.1,-.52],10)
  r.oval([-.622,.53,.324],[.076,.061,.03],0xffd581,[0,-.19,0],10)
  for (const s of sides) {
    r.oval([-.632+s*.038,.619,.286],[.049,.055,.049],0xffbd5b,[.36,0,0],10)
  }
  buckler(r,cue)
  return r.finish(.47)
}
