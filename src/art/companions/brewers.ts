import type { Actor } from '../contracts.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const {PI,sin,cos}=Math

/** A soy alchemist in a glazed bean crock, mixing two unruly elements. */
export function soyArt():Actor {
  const r=new Rig('soy',.531,1.134)
  const celadon=0x75bf9e, jade=0x255e60, bean=0xf5ce82
  r.feet(.231,.51,leather,jade,.137)
  r.lathe([[.272,.012],[.313,.357],[.411,.388],[.647,.533],[.869,.493],
    [1.067,.316],[1.132,.376],[1.199,.377],[1.224,.241]],
    wash(jade,celadon,.449,.649),24)
  r.pillar([0,.399,0],.401,.424,.061,gold,20)
  r.pillar([0,1.144,0],.394,.393,.076,gold,20)
  r.pillar([0,.755,0],.541,.531,.129,leather,24)
  for(const s of sides) {
    r.at(r.body)
    r.oval([0,.759,s*.544],[.154,.151,.045],gold)
    r.oval([0,.759,s*.568],[.11,.11,.047],jade)
    r.rock([0,.759,s*.605],[.056,.081,.021],celadon)
    const x=s*.68
    const hand=r.arm(s,[s*.416,.989,.012],[x,.669,.261],.113,jade,leather)
    const elixir=s>0?0xfc642c:0x20cddd
    r.lathe([[.524,.019,.018,.374,x],[.574,.138,.14,.374,x],[.745,.161,.159,.374,x],
      [.864,.069,.067,.374,x],[.921,.077,.073,.374,x]],wash(elixir,ivory,.725,.215),14)
    r.pillar([x,.925,.374],.093,.088,.052,gold)
    r.pillar([x,.994,.374],.048,.054,.093,leather)
    const sprite=r.joint('essence.'+s,[x,1.019,.374],hand)
    r.rock([x,1.113,.374],[.064,.091,.049],elixir)
    r.motion(({t,talk,action})=>{
      sprite.rotation.z=sin(t*3+s)*.42
      sprite.scale.y=.861+.338*sin(t*4+s)+.87*action+.33*talk
    })
  }
  r.at(r.head)
  r.oval([0,1.46,0],[.376,.395,.371],bean,undefined,20)
  r.eyes(.166,1.485,.336,.089,ink)
  for(const s of sides) r.ring([s*.166,1.485,.371],.142,.02,leather,[0,s*.31,0],16)
  r.beam([-.043,1.51,.417],[.043,1.51,.417],.017,gold)
  r.mouth(1.34,.358,.062)
  for(const s of sides) r.oval([s*.078,1.337,.383],[.103,.046,.038],ivory,[0,0,s*.277])
  const lid=r.joint('lid',[0,1.717,0])
  r.pillar([0,1.764,0],.444,.421,.061,jade,20)
  r.pillar([0,1.864,0],.424,.114,.16,celadon,20)
  r.oval([0,1.963,0],[.096,.079,.096],gold)
  r.motion(({t,run,step,talk})=>{lid.rotation.z=.089+.061*sin(t*3)+.094*run*cos(step)+.057*talk})
  return r.finish(.45)
}

/** A milk-tea conjurer. A pair of miniature pearl doubles orbit the cup. */
export function teaArt():Actor {
  const r=new Rig('tea',.55)
  const purple=0x48233f, mauve=0x914564, caramel=0xc46935, tea=0xf7b967
  r.feet(.205,.536,caramel,purple,.152)
  r.lathe([[.291,.011],[.335,.328],[.417,.38],[.962,.456],[1.539,.501],[1.601,.504],[1.615,.012]],
    wash(caramel,tea,.55,.94),28)
  r.pillar([0,.66,0],.436,.458,.201,mauve,24)
  r.pillar([0,.736,0],.464,.467,.038,gold,24)
  for(let i=0;i<11;i++) {
    const a=i*PI*2/11
    r.oval([.36*sin(a),.457+.036*cos(5*a),.36*cos(a)],[.102,.098,.102],purple,undefined,10)
  }
  r.pillar([0,1.542,0],.531,.547,.093,purple,24)
  r.pillar([0,1.6,0],.555,.529,.046,gold,24)
  r.oval([0,1.611,0],[.494,.202,.49],ivory,undefined,20)
  const straw=r.joint('straw',[.128,1.738,-.079])
  r.beam([.112,1.7,-.079],[.327,2.178,-.079],.072,mauve,.072,12)
  for(let i=0;i<3;i++) r.pillar([.166+i*.061,1.819+i*.136,-.079],.074,.074,.051,ivory,12,[0,0,-.422])
  r.pillar([.327,2.18,-.079],.05,.05,.009,purple,10,[0,0,-.422])
  r.motion(({t,step,run})=>{straw.rotation.z=.065*sin(t*3)+.202*run*cos(step)})
  r.eyes(.205,1.233,.434,.102,purple,.258,.99)
  r.mouth(1.073,.473,.065)
  for(const s of sides) {
    r.at(r.body)
    r.rock([s*.32,1.102,.342],[.048,.085,.033],ivory,[0,s*.746,0])
    r.arm(s,[s*.423,.972,.018],[s*.637,.798,.233],.126,purple,mauve)
    r.ring([s*.64,.837,.211],.145,.026,gold,[PI/2-.43,0,s*.58],12)
    const pearl=r.joint('double.'+s,[0,1.256,0])
    const rest=pearl.position.y
    r.oval([s*.831,1.256,0],[.154,.157,.149],purple,undefined,14)
    r.pillar([s*.831,1.389,0],.139,.131,.038,gold,12)
    r.oval([s*.831,1.414,0],[.118,.059,.116],ivory,undefined,10)
    for(const k of sides) r.oval([s*.831+k*.054,1.259,.14],[.019,.033,.014],ivory,undefined,8)
    r.motion(({t,run,step,action})=>{
      pearl.rotation.y=.48*sin(t*1.6)+PI*action
      pearl.position.y=rest+.154*sin(t*3+s)+.12*run*cos(step+s)
    })
  }
  return r.finish(.43)
}

/** Milk in a blue ceramic flask, fitted with a cork, a wax seal, and
 * a traveling apothecary's winged spoon. */
export function bottleArt():Actor {
  const r=new Rig('bottle',.575)
  const blue=0x33769e, turquoise=0x65c8c6, wax=0xc33e31, milk=0xfff7de
  r.feet(.195,.563,blue,leather,.128)
  r.lathe([[.322,.012],[.344,.364],[.453,.433],[.601,.452],[1.242,.441],
    [1.434,.407],[1.578,.257],[1.699,.224],[1.827,.224],[1.852,.018]],
    wash(0xb6e0d5,milk,.68,.632),26)
  r.pillar([0,.459,0],.442,.463,.116,blue,24)
  r.pillar([0,.543,0],.468,.471,.039,turquoise,24)
  r.pillar([0,1.783,0],.281,.283,.119,blue,20)
  r.pillar([0,1.829,0],.286,.283,.04,gold,20)
  r.pillar([0,1.926,0],.216,.25,.17,0xb66a3a,16)
  r.pillar([0,2.008,0],.251,.241,.041,0xe89c58,16)
  r.eyes(.17,1.263,.408,.098,blue,0,1.2)
  r.mouth(1.108,.443,.061)
  r.oval([0,.905,0],[.495,.092,.492],turquoise,undefined,20)
  for(const s of sides) {
    r.at(r.body)
    r.oval([0,.844,s*.476],[.154,.163,.052],wax)
    for(let i=0;i<4;i++) {
      const a=i*PI/2
      r.oval([.051*sin(a),.844+.051*cos(a),s*.524],[.027,.056,.019],ivory,[0,0,-a],8)
    }
    const wing=r.joint('wing.'+s,[s*.216,.962,-.334])
    for(let j=0;j<3;j++) r.oval([s*(.447-j*.022),1.201-j*.133,-.388],[.089,.362-.037*j,.081],
      j%2?turquoise:ivory,[-.13,0,-s*(.68+j*.45)])
    r.motion(({t,step,run,air,action})=>{wing.rotation.y=s*(.24+.18*sin(3*t)+.56*run*sin(step)+air*.41*sin(t*12)+action)})
    r.arm(s,[s*.421,.948,.038],[s*.539,.548,.203],.101,blue,turquoise)
    if(s>0) {
      r.beam([.496,.351,.218],[.744,1.057,.274],.029,gold,.021,9)
      r.oval([.745,1.077,.274],[.113,.163,.048],gold,[0,0,-.344])
      r.oval([.745,1.077,.308],[.08,.133,.029],turquoise,[0,0,-.344])
      r.rock([.745,1.099,.332],[.048,.081,.019],milk,[0,0,-.344])
    }
  }
  return r.finish(.34)
}
