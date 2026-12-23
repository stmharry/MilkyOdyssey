import type { Actor } from '../contracts.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const { sin, cos } = Math

/** A tracking hound with a heavy nose, wind-blown ears and a brass bell. */
export function dogArt():Actor {
  const r = new Rig('dog',.64,1.27)
  const fur = 0xc56835, russet = 0x843a27, vest = 0x365653
  r.feet(.25,.61,fur,leather,.17)
  r.lathe([[.387,.01],[.431,.315],[.68,.486,.379],[1.025,.552,.464],
    [1.22,.491,.402],[1.35,.29],[1.39,.04]],wash(0x1e3036,vest,.4,.68),20)
  r.oval([0,.939,.334],[.327,.416,.155],ivory,undefined,16)
  r.oval([0,1.212,0],[.561,.12,.484],0xbb3327,undefined,18)
  r.ring([0,1.123,.479],.113,.026,gold,[0,0,0],14)
  r.oval([0,1.012,.495],[.103,.123,.095],gold)
  r.oval([0,.976,.582],[.057,.012,.012],leather,undefined,8)
  const tail=r.joint('wag',[0,.602,-.315],r.body)
  r.lathe([[.517,.01,.01,-.34],[.658,.125,.193,-.481],[.851,.13,.147,-.667],
    [1.013,.1,.091,-.706],[1.177,.007,.01,-.619]],wash(fur,ivory,.816,.18),12)
  r.motion(({t,run,talk})=>{tail.rotation.y=.69*sin(t*(5.1)+run+talk)*(.73+.45*run)})
  for(const s of sides) {
    r.arm(s,[s*.472,1.078,.01],[s*.63,.59,.144],.167,fur,ivory)
    for (const k of sides) r.oval([s*.63+.051*k,.557,.292],[.03,.041,.035],leather,undefined,8)
    r.at(r.head)
    const ear=r.joint('ear.'+s,[s*.395,1.855,.015])
    r.oval([s*.534,1.613,.04],[.192,.41,.161],s>0?russet:leather,[.09,0,s*.39],16)
    r.motion(({t,step,run,air})=>{
      ear.rotation.set(.11*sin(t*3+s)+run*(.52+.32*cos(step*2+s))+.67*air,0,s*.08*sin(t*4))
    })
  }
  r.at(r.head)
  r.oval([0,1.622,.057],[.534,.48,.467],wash(fur,0xf5a754,1.38,.63),undefined,22)
  r.oval([.199,1.706,.443],[.185,.217,.077],russet,[-.17,.38,.29],16)
  r.eyes(.214,1.71,.48,.092,ivory)
  r.oval([0,1.503,.488],[.349,.214,.224],ivory,undefined,18)
  r.oval([0,1.589,.673],[.162,.1,.117],ink,undefined,14)
  r.oval([-.045,1.631,.776],[.042,.015,.012],0x956966,undefined,8)
  const tongue = r.joint('tongue',[0,1.434,.608])
  r.oval([0,1.389,.625],[.089,.129,.053],0xeb6b69,[-.2,0,-.12])
  r.motion(({t,run,talk,action})=>{tongue.scale.y=.69+talk+.43*run+.24*action+.115*sin(t*9)})
  return r.finish()
}

/** An itinerant appraiser. A scroll of contracts is strapped to the pack. */
export function mouseArt():Actor {
  const r=new Rig('mouse',.423,.963)
  const fur=0x9d8181, rose=0xf39e8a, plum=0x752c51
  r.feet(.174,.43,fur,leather,.128)
  r.lathe([[.245,.01],[.32,.33],[.507,.389],[.914,.297],[1.087,.183],[1.1,.01]],
    wash(plum,0xc55043,.3,.59),16)
  r.pillar([0,.544,0],.401,.38,.106,leather,18)
  r.box([0,.553,.399],[.14,.118,.042],gold)
  r.box([0,.553,.423],[.064,.053,.012],leather)
  r.oval([0,.714,-.35],[.38,.394,.244],0xaf6034,undefined,14)
  r.pillar([0,.968,-.464],.096,.098,.861,ivory,10,[0,0,Math.PI/2])
  for(const s of sides) {
    r.pillar([s*.234,.968,-.464],.105,.105,.058,leather,10,[0,0,Math.PI/2])
    r.arm(s,[s*.286,.865,.029],[s*.439,.528,.22],.101,plum,rose)
    if(s>0) {
      r.beam([.442,.426,.226],[.474,.831,.25],.03,leather)
      r.ring([.49,.962,.254],.139,.029,gold,[0,.23,0],16)
      r.beam([.388,1.034,.279],[.433,1.075,.267],.013,ivory)
    }
    const ear=r.joint('fan.'+s,[s*.277,1.39,.007])
    r.oval([s*.457,1.59,.006],[.325,.346,.132],fur,[0,s*.33,-s*.27],18)
    r.oval([s*.481,1.596,.078],[.251,.253,.093],rose,[0,s*.33,-s*.27],14)
    if(s<0) r.ring([-.71,1.412,.161],.071,.019,gold,[0,-.37,0],12)
    r.motion(({t,run,step,talk})=>{ear.rotation.y=s*(.17*sin(t*2+s)+run*.33*cos(step)+talk*.27)})
  }
  const tail=r.joint('curl',[0,.365,-.225],r.body)
  for(let i=0;i<11;i++) {
    const curl=(a:number):[number,number,number]=>[-.055*a,.363+.021*a*a/6,-.252-.074*a]
    r.beam(curl(i),curl(i+1),.036-i*.002,rose,.034-i*.002)
  }
  r.motion(({t,step,run})=>{tail.rotation.y=.45*sin(3*t)+run*.27*cos(step)})
  r.at(r.head)
  r.oval([0,1.29,.042],[.416,.411,.403],wash(fur,0xc5aa94,1.12,.55),undefined,20)
  r.eyes(.188,1.344,.403,.097,ink)
  r.oval([0,1.183,.365],[.245,.169,.239],ivory,undefined,14)
  r.oval([0,1.235,.584],[.073,.058,.064],0x9c4154)
  r.mouth(1.133,.593)
  r.box([0,1.067,.563],[.081,.082,.035],0xfff7ca)
  for(const s of sides) for(const k of sides) {
    r.beam([s*.137,1.18,.535],[s*.486,1.18+k*.081,.549],.012,leather,.004)
  }
  return r.finish()
}

/** A cliff scout in indigo with climbing hooks and a striped balancing tail. */
export function catArt():Actor {
  const r=new Rig('cat',.656,1.325)
  const fur=0x454266, dark=0x262642, moss=0x43b292, coral=0xff8254
  r.feet(.179,.651,fur,dark,.131)
  r.lathe([[.434,.01],[.529,.309,.281],[.699,.322,.293],[.981,.246,.237],
    [1.223,.364,.312],[1.378,.181],[1.404,.01]],wash(dark,0x4d537d,.5,.85),16)
  r.pillar([0,.785,0],.328,.288,.134,moss,16,[0,0,.14])
  r.oval([0,1.271,0],[.416,.138,.371],coral,undefined,16)
  r.ring([.101,.789,.289],.072,.017,gold,[0,.27,0],12)
  r.rock([.118,.696,.307],[.048,.088,.035],gold,[0,.27,.165])
  const tail=r.joint('balance',[-.13,.58,-.2],r.body)
  const curve=(i:number):[number,number,number]=>[-.13-.589*sin(i*.245),.58+.052*i+.0027*i*i,-.22-.069*i]
  for(let j=0;j<12;j++) {
    const width=.069+.003*j
    r.beam(curve(j),curve(j+1),width,j>9?ivory:j%4===1?dark:fur,width+.003,9)
    r.oval(curve(j+1),[width,width,width],j>9?ivory:fur,undefined,8)
  }
  r.motion(({t,run,air,action})=>{tail.rotation.set(.21*run+.47*air,.41*sin(t*2)+action,.16*cos(t*2.3))})
  for(const s of sides) {
    r.arm(s,[s*.304,1.177,.046],[s*.493,.641,.228],.126,fur,dark)
    for(let j=-1;j<=1;j++) r.beam([s*.496+j*.054,.627,.304],[s*.512+j*.06,.461,.431],.031,ivory,.002)
    const ear=r.joint('point.'+s,[s*.272,1.869,.035])
    r.lathe([[1.751,.17,.143,.049,s*.268],[1.951,.179,.135,.044,s*.302],
      [2.21,.006,.008,.04,s*.422]],fur,12,2)
    r.oval([s*.344,1.985,.135],[.083,.16,.024],coral,[.23,0,-s*.376])
    r.motion(({t,talk,action})=>{ear.rotation.z=s*(.18*sin(t*4+s)**9-.49*action-.17*talk)})
  }
  r.at(r.head)
  r.oval([0,1.666,.044],[.496,.416,.419],fur,undefined,20)
  for(const s of sides) {
    r.oval([s*.17,1.526,.386],[.184,.111,.081],0xc2a5a8,[0,s*.32,s*.13])
    for(const j of sides) r.beam([s*.213,1.539,.454],[s*.58,1.541+j*.063,.406],.012,ivory,.003)
  }
  r.eyes(.206,1.729,.42,.116,0xa5ee80,.3,.85)
  r.oval([0,1.57,.464],[.059,.036,.031],coral)
  r.mouth(1.501,.437,.046)
  r.rock([0,1.928,.386],[.055,.121,.031],gold,[.618,0,0])
  return r.finish()
}

/** A long-legged courier. One ear is knotted with a red dispatch cord. */
export function rabbitArt():Actor {
  const r=new Rig('rabbit',.677,1.258)
  const snow=0xfff2d4, rose=0xeb956d, red=0xc83426, blue=0x427495
  r.feet(.227,.692,snow,red,.16)
  r.lathe([[.415,.01],[.5,.349],[.75,.406,.374],[1.119,.32,.302],[1.35,.201],[1.36,.01]],
    wash(0x294569,blue,.55,.57),18)
  r.oval([0,.601,-.396],[.219,.217,.204],snow)
  r.oval([0,1.212,0],[.372,.139,.357],red,undefined,18)
  // A dispatch wallet with a folded flap and a button of sealing wax.
  r.beam([-.236,1.187,.219],[.213,.734,.347],.042,leather,.042,8)
  r.oval([.229,.69,.314],[.227,.179,.098],leather,[0,.38,-.12])
  r.oval([.242,.743,.379],[.217,.113,.051],0xb56836,[0,.38,-.12])
  r.oval([.264,.707,.424],[.057,.059,.021],red,[0,.38,0])
  r.oval([.271,.712,.441],[.024,.025,.013],gold,undefined,8)
  for(const s of sides) {
    r.arm(s,[s*.318,1.104,.005],[s*.481,.729,.153],.117,blue,snow)
    const ear=r.joint('sail.'+s,[s*.141,1.792,0])
    r.oval([s*.254,2.136,-.079],[.134,.502,.103],snow,[-.218,0,-s*.288],16)
    r.oval([s*.255,2.149,-.005],[.08,.394,.047],rose,[-.218,0,-s*.288])
    if(s<0) {
      r.oval([-.266,2.217,-.097],[.15,.08,.115],red,[-.218,0,.288])
      r.oval([-.381,2.242,-.051],[.071,.072,.061],gold)
    }
    r.motion(({t,step,run,air})=>{
      ear.rotation.set(-.08*sin(t*2+s)-run*(.81+.21*sin(step*2+s))-.47*air,0,.11*cos(3*t+s))
    })
    const ribbon=r.joint('streamer.'+s,[0,1.236,-.281],r.body)
    r.oval([s*.156,1.104,-.679],[.085,.462,.04],s<0?red:0xef542a,[1.26,0,s*.36])
    r.motion(({t,air,run})=>{ribbon.rotation.x=.23*sin(t*4+s)+.24*air+.35*run})
  }
  r.at(r.head)
  r.oval([0,1.576,.054],[.445,.397,.402],wash(0xf2c4a4,snow,1.22,.336),undefined,20)
  r.eyes(.179,1.621,.418,.084,0x98384b,0,1.29)
  for(const s of sides) r.oval([s*.266,1.487,.363],[.069,.04,.021],rose,[0,s*.54,0])
  r.oval([0,1.517,.45],[.056,.036,.033],rose)
  r.mouth(1.45,.433,.061)
  return r.finish()
}
