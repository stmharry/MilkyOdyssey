import type { Actor } from '../contracts.ts'
import { gold, ink, ivory, Rig, sides, wash } from './rig.ts'

const { sin, cos, PI }=Math

/** Flight feathers spread like a fan when the caller asks for a glide. */
export function roosterArt():Actor {
  const r=new Rig('rooster',.545,1.209)
  const sea=0x146463, night=0x1f3048, comb=0xdb3523
  r.feet(.186,.604,0xcc6824,gold,.106)
  for (const s of sides) {
    r.at(r.body)
    r.oval([s*.187,.579,.005],[.173,.201,.17],night)
    const wing=r.joint('wing.'+s,[s*.365,1.133,0],r.body)
    r.oval([s*.478,.992,.014],[.186,.295,.293],sea,[0,0,s*.436],14)
    for(let i=0;i<5;i++) {
      const length=.39-i*.032
      r.oval([s*(.587-.011*i),.727+.041*i,.206-.13*i],[.111,length,.094],
        i%2?night:0x285278,[i*.21-.245,0,s*.36])
      r.oval([s*.597,.898+.042*i,.206-.131*i],[.083,.154,.096],
        i%2?0x379891:gold,[i*.21-.245,0,s*.36],10)
    }
    r.motion(({t,step,air,run,action,glide,talk})=>{
      wing.rotation.z=s*(.056*sin(t*3)+.22*run+.35*air+.79*glide+.91*action+.23*talk)
      wing.rotation.x=-1.12*action+.26*run*s*cos(step)+air*.19*sin(t*11)
    })
  }
  r.at(r.body)
  r.oval([0,.943,-.02],[.494,.555,.519],wash(night,sea,.652,.508),undefined,20)
  r.lathe([[.84,.018,.025,.47],[1.043,.356,.359,.161],[1.211,.43,.422,.084],
    [1.382,.301,.301,.095],[1.58,.243,.241,.095]],wash(0xe76521,0xffc13a,.996,.446),18)
  const fan=r.joint('train',[0,.911,-.389],r.body)
  for(let j=-2;j<=2;j++) {
    r.oval([j*.132,1.27-.077*Math.abs(j),-.671],[.116,.59-.051*Math.abs(j),.123],
      j%2?sea:night,[-.722,0,-j*.356])
  }
  r.motion(({t,run,step,air})=>{fan.rotation.set(.16*cos(t*3)+.27*run*sin(step*2)-.5*air,.19*sin(t*2),0)})
  r.at(r.head)
  r.oval([0,1.646,.128],[.353,.432,.362],ivory,undefined,18)
  r.eyes(.179,1.705,.439,.092,0xbd6429,.21)
  const cap=r.joint('comb',[0,1.972,.143])
  for(let i=-1;i<=1;i++) r.oval([0,2.101-i*i*.081,.09+i*.179],[.086,.209,.128],comb,[i*.39,0,.059])
  r.motion(({step,run,t})=>{cap.rotation.x=.13*sin(t*3)+run*.34*sin(step*2)})
  r.at(r.head)
  r.oval([0,1.359,.437],[.094,.191,.088],comb,[-.25,0,.12])
  r.beam([0,1.59,.421],[0,1.54,.731],.148,gold,.005,8)
  const beak=r.joint('beak',[0,1.497,.425])
  r.beam([0,1.481,.441],[0,1.518,.696],.092,0xd9681d,.003,8)
  r.motion(({talk,action})=>{beak.rotation.x=.446*talk+.19*action})
  return r.finish()
}

/** A walking koi diver with a copper porthole, a lamp and paired paddles. */
export function fishArt():Actor {
  const r=new Rig('fish',.54)
  const copper=0xba592e, scale=0x1e979e, fin=0xff8743, teal=0x174659
  r.feet(.212,.537,teal,0xce642f,.158)
  r.lathe([[.297,.014],[.446,.344,.46,-.015],[.734,.499,.642,-.11],
    [1.116,.552,.716,-.069],[1.411,.484,.622,-.08],[1.643,.301,.426,-.084],
    [1.724,.01,.034,-.131]],wash(0xb6f0c4,scale,.75,.58),24)
  r.pillar([0,1.146,.491],.477,.459,.224,copper,24,[PI/2,0,0])
  r.ring([0,1.146,.61],.446,.042,gold)
  r.oval([0,1.146,.603],[.431,.431,.199],teal,undefined,20)
  r.eyes(.182,1.225,.782,.122,ivory)
  r.oval([0,1.036,.799],[.135,.076,.042],fin)
  r.mouth(1.036,.841,.083,ink)
  for(const s of sides){
    r.oval([s*.501,1.135,.011],[.111,.226,.221],copper)
    r.oval([s*.583,1.135,.011],[.052,.143,.138],gold)
    for(let i=0;i<3;i++) {
      r.oval([s*(.494-.048*i),1.178,-.213-.129*i],[.033,.17,.053],teal,[-.22,s*-.37,0],10)
    }
    const finBone=r.joint('paddle.'+s,[s*.41,.934,.115])
    for(let j=0;j<3;j++) {
      r.oval([s*(.597+j*.059),.732+j*.046,.194-j*.154],[.085,.314,.096],
        j===1?gold:fin,[.44*j-.24,0,s*(.71+j*.19)])
    }
    r.motion(({t,step,air,run,action})=>{
      finBone.rotation.set(.31*sin(t*3+s)+run*.72*s*cos(step)-1.13*action,0,s*(.16*sin(t*4)+air*.77))
    })
  }
  const tail=r.joint('fluke',[0,1.024,-.587])
  r.beam([0,1.026,-.567],[0,1.077,-.956],.205,scale,.075,12)
  for(const s of sides) r.oval([0,1.078+s*.187,-1.066],[.081,.355,.15],fin,[s*-.624,0,0],14)
  r.motion(({t,step,run,action})=>{tail.rotation.y=.331*sin(4*t)+.417*run*sin(step)+.54*action})
  r.at(r.head)
  for(let i=0;i<3;i++) r.oval([0,1.705-.066*i,-.119-.174*i],[.081,.224-.022*i,.104],fin,[-.48,0,0])
  r.pillar([0,1.684,.215],.099,.09,.199,copper)
  r.beam([0,1.789,.196],[0,1.789,.411],.115,gold,.138,12)
  r.oval([0,1.789,.414],[.108,.108,.053],0xeaffb7)
  return r.finish(.42)
}
