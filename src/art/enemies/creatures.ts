import { tint } from '../mesh.ts'
import { Rig, PI, sides, sin, cos, stroke, hoop, bud, gold, bronze, ink, ivory, jade, mint } from './rig.ts'

// Local dyes for fur, enamel and moth wings.
const dyes = [
  [0x377e8a,0xeb6742], [0x43775d,0xf4b04e], [0xb95935,0x47d4bd],
  [0x325598,0xe7759b], [0x6689b7,0x9ff6f7], [0x632f6f,0xf34d7f], [0x433b89,0x75e4ca],
]

function feet(r:Rig, heavy:boolean) {
  for (const s of sides) {
    const leg = r.part(r.model,[s*(heavy?.43:.246),.49,0],b=>{
      b.oval([0,-.12,0],[.2,.32,.22],ink)
      b.oval([0,-.37,.09],[.19,.125,.27],bronze)
      b.pillar([0,-.24,0],.202,.197,.084,gold)
      for (let i=-1;i<2;i++) b.oval([i*.098,-.408,.28],[.058,.079,.105],ivory,undefined,8)
    })
    leg.scale.set(heavy?1.55:.9,1,heavy?1.43:.89)
    r.moves.push(({step,run,strike})=>{
      leg.position.z = step*s*(heavy?.24:.31)+strike*(heavy?.15:.34)
      leg.position.y = .49+Math.max(0,s*step)*.21+.04*run
      leg.rotation.x = .18*s*step
    })
  }
}

export function scout(r:Rig, region:number) {
  const [fur,scarf] = dyes[region]
  feet(r,false)
  const trunk = r.part(r.body,[0,.79,0],b=>{
    b.oval([0,0,-.06],[.42,.47,.45],fur)
    b.oval([0,-.036,.224],[.32,.31,.208],ivory)
    b.oval([0,.193,0],[.48,.143,.45],scarf)
    for (const s of sides) {
      b.oval([s*.416,-.02,.062],[.126,.28,.153],fur,[-.48,0,s*.32])
      b.oval([s*.466,-.214,.196],[.135,.142,.16],ink)
    }
  })
  const head = r.part(trunk,[0,.52,.139],b=>{
    b.lathe([[-.319,.01],[-.27,.345,.32,.06],[-.11,.541,.451],
      [.115,.484,.462,-.035],[.283,.315,.296,-.052],[.343,.002]],fur,20)
    for (const s of sides) {
      stroke(b,[[s*.251,.166,0,.16],[s*.445,.355,-.2,.13],[s*.56,.489,-.59,0]],fur,ink)
      b.oval([s*.382,.296,-.074],[.073,.174,.065],scarf,[-.85,0,-s*.67])
      b.oval([s*.185,-.142,.315],[.247,.109,.145],ivory,[0,s*.37,.26*s])
      b.oval([s*.217,.107,.351],[.244,.059,.112],jade,[0,.32*s,.33*s])
    }
    b.oval([0,-.102,.466],[.1,.068,.072],ink)
    bud(b,[0,.193,.379],.083)
  })
  r.eyes(head,[0,.012,.404],.215,.147,.36)
  r.core(trunk,[0,.082,.43],.128)
  const tail = r.part(trunk,[0,-.11,-.31],b=>{
    stroke(b,[[0,0,0,.12],[0,.06,-.4,.184],[0,.29,-.672,.226],
      [0,.65,-.8,.176],[0,.872,-.984,.004]],fur,ivory,1,12)
    for (const s of sides) stroke(b,[[s*.24,.335,.06,.09],[s*.31,.244,-.45,.095],
      [s*.46,.52,-.81,.01]],scarf,gold,.5)
  })
  r.moves.push(({t,breath,step,gather,charge,strike,follow,stun,run})=>{
    trunk.position.y = .79+.026*breath+.116*Math.abs(step)+.09*gather-.21*charge+.14*strike-.13*follow
    trunk.position.z = .51*strike-.19*charge
    trunk.rotation.set(.18*run+.28*charge+.49*strike,.19*step,-.08*step-.19*stun)
    head.rotation.set(-.15*run+.38*stun-.22*charge,-.24*step,.08*sin(t*2)-.21*charge)
    tail.rotation.set(-.25*run-.64*charge+.46*strike-.37*follow-.53*stun,.34*sin(t*5)+.36*step,0)
  })
}

export function brute(r:Rig, region:number) {
  const [shell,trim] = dyes[region]
  feet(r,true)
  const body = r.part(r.body,[0,1.16,0],b=>{
    b.lathe([[-.69,.04],[-.55,.55,.49],[-.1,.8,.63],[.426,.84,.668,-.04],
      [.835,.519,.469,-.103],[.94,.002]],(_,y)=>tint(shell,.68+.33*y),20)
    for (let i=0;i<3;i++) {
      b.oval([0,.17+i*.286,-.34],[.736-.087*i,.27,.49],i===1?bronze:shell)
      b.rock([0,.31+i*.309,-.572],[.22,.262,.245],trim)
    }
    b.oval([0,-.267,0],[.803,.171,.662],bronze)
    hoop(b,[0,-.286,0],.69,.054,gold,[PI/2,0,0])
  })
  const head = r.part(body,[0,.475,.299],b=>{
    b.oval([0,0,0],[.633,.482,.516],shell,undefined,18)
    b.oval([0,-.166,.396],[.378,.206,.233],bronze)
    for (const s of sides) {
      b.oval([s*.14,-.14,.581],[.07,.096,.05],ink,[0,s*.35,-s*.26],10)
      stroke(b,[[s*.31,-.26,.39,.095],[s*.433,-.17,.5,.073],[s*.471,.06,.573,0]],ivory,gold)
      b.oval([s*.256,.243,.365],[.299,.095,.105],gold,[0,s*.39,s*.36])
      b.oval([s*.554,.247,-.1],[.132,.254,.16],trim,[.08,0,-s*.65])
    }
    bud(b,[0,.31,.406],.118)
  })
  r.eyes(head,[0,.095,.458],.227,.15,.36)
  r.core(body,[0,-.235,.655],.207)
  for (const s of sides) {
    const arm = r.part(body,[s*.824,.307,0],b=>{
      b.oval([0,0,0],[.359,.358,.378],trim)
      b.oval([0,-.29,.032],[.29,.423,.29],ink)
      b.lathe([[-1.1,.002,.002,.217],[-1,.342,.343,.214],[-.732,.385,.373,.178],
        [-.476,.342,.34,.145],[-.391,.05,.05,.07]],bronze,14)
      for(const y of [-.84,-.52]) b.pillar([0,y,.171],.386,.386,.078,gold,14)
      bud(b,[0,-.672,.536],.147)
      for(let j=-1;j<2;j++) b.oval([.189*j,-.955,.439],[.112,.184,.121],ink,undefined,8)
    })
    r.moves.push(({charge,strike,follow,step,stun})=>{
      arm.rotation.set(-.23-.31*s*step-2.38*charge-1.16*strike+.39*follow+.22*stun,
        0,s*(.151+.41*charge+.29*stun))
      arm.position.z = .47*strike+.17*follow
    })
  }
  r.moves.push(({breath,step,gather,charge,strike,follow,stun})=>{
    body.position.y = 1.16+.038*breath+.063*Math.abs(step)-.14*gather+.14*charge-.18*strike-.09*follow
    body.rotation.set(-.21*charge+.32*strike,.138*step,-.104*step)
    head.rotation.set(-.21*charge+.41*stun,0,-.26*stun)
  })
}

export function caster(r:Rig, region:number) {
  const [silk,dot] = dyes[region]
  const cloak = r.part(r.body,[0,1.28,0],b=>{
    b.lathe([[-.94,.005,.005,-.296],[-.658,.29,.24,-.145],[-.399,.378,.34],
      [-.06,.223],[.1,.07]],(_,y)=>tint(silk,1.18+.53*y))
    b.oval([0,-.132,0],[.484,.171,.392],ivory)
    b.oval([0,.239,0],[.442,.41,.372],ink,undefined,16)
    b.oval([0,.454,-.05],[.49,.265,.419],silk)
    for(const s of sides) {
      stroke(b,[[s*.119,.533,0,.048],[s*.24,.833,-.071,.03],[s*.418,.918,-.136,.019]],bronze,gold)
      b.rock([s*.418,.918,-.136],[.079,.11,.075],mint)
      b.oval([s*.228,.395,.274],[.246,.073,.098],gold,[0,s*.32,.28*s])
    }
    bud(b,[0,.496,.354],.099,dot)
  })
  r.eyes(cloak,[0,.237,.34],.184,.147,.18,mint)
  r.core(cloak,[0,-.178,.388],.162)
  for(const s of sides) {
    const wing = r.part(cloak,[s*.201,.016,-.19],b=>{
      for(const j of [1,-1]) {
        const rot:[number,number,number] = [0,0,-s*j*(j===1?.79:1.03)]
        const x = j===1?.461:.427, y = j===1?.39:-.305
        b.oval([s*x,y,0],[.316,.727,.094],ink,rot)
        b.oval([s*x,y,.009],[.264,.663,.103],silk,rot)
        for(const z of [-1,1]) {
          b.oval([s*x*1.38,y*1.36,z*.084],[.154,.254,.044],dot,rot,10)
          b.oval([s*x*1.37,y*1.28,z*.111],[.102,.163,.035],ink,rot,8)
          b.rock([s*x*1.39,y*1.34,z*.143],[.056,.081,.032],mint)
        }
      }
    })
    const hand = r.part(cloak,[s*.359,-.142,.073],b=>{
      stroke(b,[[0,0,0,.114],[s*.134,-.159,.094,.092],[s*.21,-.149,.31,.052]],ink,jade)
      b.oval([s*.21,-.149,.31],[.123,.119,.123],gold)
      hoop(b,[s*.21,-.149,.31],.187,.027,jade)
    })
    r.moves.push(({t,gather,charge,strike,follow,stun})=>{
      wing.rotation.y = s*(.5+.46*cos(t*10)*(1-charge)*(1-stun)+.45*gather-.45*charge+.92*strike)
      wing.rotation.z = s*(.47*charge-.35*follow-.49*stun)
      hand.rotation.x = -1.35*charge-.39*strike+.22*sin(t*4)+.63*stun
      hand.position.x = s*(.359-.38*charge+.21*strike)
    })
  }
  const spark = r.part(cloak,[0,.08,.91],b=>{
    b.rock([0,0,0],[.26,.26,.26],mint,undefined,1)
    hoop(b,[0,0,0],.333,.032,gold)
  },true)
  r.moves.push(({t,breath,step,run,gather,charge,strike,follow,stun})=>{
    cloak.position.y = 1.28+.105*breath-.15*gather+.31*charge-.17*follow-.13*stun
    cloak.rotation.set(.153*run-.22*charge+.32*strike,.09*step,.074*sin(t*3)+.13*stun)
    spark.scale.setScalar(.002+.98*charge+.37*strike)
    spark.rotation.y = t*7
    spark.position.y = .08+.23*charge
    spark.position.z = .91+strike
  })
}
