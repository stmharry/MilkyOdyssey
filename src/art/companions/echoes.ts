import type { Actor } from '../contracts.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const {sin,cos,PI}=Math

/** The mimic has made a frog hat from a folded lily pad. A tiny padded
 * training glove and a much larger one betray the imperfect imitation. */
export function littleArt():Actor {
  const r=new Rig('little',.422, .954)
  const lime=0xb4d951, pine=0x186448, honey=0xffbc32
  r.feet(.188,.412,lime,pine,.142)
  r.oval([0,.683,.023],[.384,.445,.357],lime,undefined,18)
  r.oval([0,.646,.222],[.301,.321,.176],ivory,undefined,16)
  r.oval([0,.936,.012],[.436,.124,.39],pine,undefined,16)
  for(const s of sides){
    const x=s*.507
    r.arm(s,[s*.339,.889,.033],[x,.527,.221],.093,lime,leather)
    const size=s>0?.178:.134
    r.oval([x,.512,.252],[size,size*1.11,size],honey)
    r.oval([x-s*size*.78,.535,.315],[.062,.075,.065],0xd6791e)
    r.pillar([x,.629,.203],size*.86,size*.79,.088,leather,10,[-.39,0,s*.32])
    r.at(r.head)
    r.oval([s*.232,1.328,.177],[.181,.193,.19],lime,undefined,16)
    const leaf=r.joint('mantle.'+s,[0,.975,-.236],r.body)
    r.oval([s*.156,.718,-.317],[.197,.366,.065],s<0?pine:0x349351,[.32,0,s*.394])
    r.beam([s*.055,.958,-.312],[s*.262,.449,-.47],.021,lime,.006)
    r.motion(({t,run,step,air})=>{
      leaf.rotation.x=.141*sin(t*3+s)+.468*run+.251*air+run*.129*sin(step*2)
    })
  }
  r.at(r.head)
  r.oval([0,1.133,.052],[.424,.293,.364],wash(0xfbe582,lime,1.022,.216),undefined,18)
  r.eyes(.233,1.34,.341,.113,ivory)
  r.mouth(1.115,.411,.127)
  for(const s of sides) r.oval([s*.262,1.128,.337],[.054,.034,.025],0xef8557,[0,s*.64,0])
  const hat=r.joint('lily',[0,1.38,0])
  r.oval([0,1.446,-.067],[.54,.088,.424],0x2b9752,[-.173,0,.086],20)
  r.beam([-.09,1.451,-.072],[-.196,1.684,-.098],.043,pine,.022)
  for(const s of sides) r.oval([-.193+s*.089,1.677,-.104],[.128,.045,.079],lime,[0,0,s*.39])
  r.motion(({t,step,run,action})=>{hat.rotation.z=.071*sin(t*3)+.137*run*cos(step)-.173*action})
  return r.finish()
}

/** Midnight archivist. The tilted cowl hides a counterfeit yellow face.
 * The dial sits clear of the hood, with hands visible from behind. */
export function sigmaArt():Actor {
  const r=new Rig('sigma',.623,1.394)
  const navy=0x17182d, silk=0x433955, bronze=0xbb7133, amber=0xffca44, jade=0x61ddc8
  r.feet(.237,.648,silk,navy,.154)
  r.lathe([[.291,.007],[.354,.631,.546,-.056],[.436,.623,.551,-.05],
    [.886,.432,.409],[1.28,.493,.451],[1.467,.264],[1.508,.014]],
    wash(navy,silk,.319,1.061),24)
  r.lathe([[.339,.616,.542,-.056],[.372,.646,.562,-.056],[.411,.636,.564,-.052]],bronze,24,1)
  for(const s of sides) {
    r.at(r.body)
    r.oval([s*.242,1.302,.313],[.153,.402,.099],navy,[.036,s*.39,-s*.937])
    r.beam([0,1.097,.495],[s*.449,1.449,.242],.024,gold,.011)
    r.arm(s,[s*.424,1.27,.042],[s*.687,.682,.267],.196,navy,bronze)
    r.oval([s*.655,.778,.223],[.223,.135,.214],silk,[-.414,0,s*.365])
    r.oval([s*.677,.731,.242],[.211,.076,.214],gold,[-.414,0,s*.365])
    r.oval([s*.708,.614,.321],[.126,.169,.13],amber)
  }
  r.at(r.body)
  r.rock([0,1.128,.493],[.114,.174,.066],gold)
  r.rock([0,1.13,.538],[.065,.104,.041],jade)
  r.at(r.head)
  r.lathe([[1.254,.05],[1.322,.419,.426],[1.548,.533,.493],[1.861,.481,.416,-.044],
    [2.124,.338,.342,-.109],[2.254,.191,.218,-.21,-.126],[2.322,.011,.018,-.32,-.289]],
    wash(navy,0x595078,1.31,.98),24)
  r.oval([0,1.678,.312],[.454,.426,.244],bronze,undefined,20)
  r.oval([0,1.671,.34],[.431,.4,.248],0x100f20,undefined,20)
  r.oval([0,1.633,.479],[.315,.259,.169],wash(0xe08d1a,amber,1.457,.27),undefined,18)
  for(const s of sides) {
    r.oval([s*.181,1.802,.547],[.13,.13,.107],amber,undefined,14)
    r.beam([s*.076,1.85,.634],[s*.267,1.938,.564],.026,ink,.007)
  }
  r.eyes(.18,1.798,.637,.088,jade,.24,.91)
  r.mouth(1.588,.641,.094)
  const center=1.629, z=-.576
  const dial=r.joint('dial',[0,center,z],r.body)
  r.ring([0,center,z],.827,.036,gold,[0,0,0],48)
  r.ring([0,center,z],.758,.015,bronze,[0,0,0],40)
  for(let i=0;i<12;i++) {
    const a=i*PI/6
    r.box([.799*sin(a),center+.799*cos(a),z],[i%3?.039:.072,i%3?.124:.224,.062],gold,[0,0,-a])
    if(i%3===0) r.rock([.892*sin(a),center+.892*cos(a),z],[.074,.107,.077],jade,[0,0,-a])
  }
  r.motion(({t,charge,action})=>{dial.rotation.z=.041*sin(t)-PI*.5*action+.42*charge})
  r.oval([0,center,z],[.142,.142,.093],gold)
  for(const s of sides) {
    const hand=r.joint('clock.'+s,[0,center,z],dial)
    const len=s>0?.67:.428
    r.beam([0,center-.121,z-s*.029],[0,center+len,z-s*.029],.042,s>0?jade:gold,.017)
    r.rock([0,center+len,z-s*.029],[.048,.096,.054],gold)
    r.motion(({t,action})=>{hand.rotation.z=s>0?t*.38+action*PI:1.2+t*.04})
  }
  return r.finish(.47)
}
