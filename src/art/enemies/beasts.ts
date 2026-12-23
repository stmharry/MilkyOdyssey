import { tint, type Point } from '../mesh.ts'
import { Rig, PI, sides, sin, cos, stroke, hoop, bud, gold, bronze, ink, ivory, jade, mint, red } from './rig.ts'

// The two mountain-sized quadrupeds share a diagonal gait. Keep the paws planted
// under the shoulders when the neck rears up during a windup.
function paws(r:Rig, coat:number, hoof=false) {
  for (const s of sides) for (const front of sides) {
    const foot = r.part(r.model,[s*(front>0?1.06:.93),1.62,front*.81],b=>{
      b.lathe([[-1.62,.006],[-1.58,.491,.57,.05],[-1.36,.543,.64,.09],
        [-1.06,.392],[-.68,.41],[-.05,.562],[.34,.47],[.56,.002]],(_,y)=>y< -1.05?ink:coat)
      b.pillar([0,-.92,0],.487,.465,.342,bronze,14)
      for (const y of [-1.079,-.766]) hoop(b,[0,y,0],.463,.047,gold,[PI/2,0,0])
      bud(b,[0,-.928,.46],.171)
      if (hoof) {
        for (const i of sides) b.oval([i*.196,-1.392,.32],[.258,.22,.417],0x4c4260)
      } else {
        for(let j=-1;j<=1;j++) b.oval([.281*j,-1.418,.537-.074*j*j],[.152,.19,.317],ivory)
      }
    })
    r.moves.push(({step,charge,strike,follow})=>{
      const phase = step*s*front
      // The yak braces to drive its horns forward. Only the bell beast rears.
      const lift = front>0 && !hoof ? charge : 0
      const reach = front>0 ? strike : 0
      foot.position.y = 1.62+.41*Math.max(0,phase)+.87*lift
      foot.position.z = front*.81+.44*phase+.17*lift+.81*reach
      foot.position.x = s*(front>0?1.06+.17*charge+.11*follow:.93)
      foot.rotation.x = -.125*phase-.59*lift
    })
  }
}

export function bellBeast(r:Rig) {
  const river = 0x18606a, patina = 0x33877e, brass = 0xca813f
  paws(r,river)
  const back = r.part(r.body,[0,1.914,-.18],b=>{
    b.oval([0,0,0],[1.526,1.216,1.494],river,undefined,24)
    b.oval([0,.396,-.23],[1.654,.806,1.553],red,undefined,20)
    for(const s of sides) {
      b.oval([s*1.34,.266,.596],[.586,.67,.537],patina)
      bud(b,[s*1.44,.231,1.04],.343)
      stroke(b,[[s*1.29,.816,-.94,.107],[s*1.59,.297,-.38,.11],[s*1.284,-.324,.747,.098]],bronze,gold)
    }
  })
  const bell = r.part(back,[0,.71,-.363],b=>{
    // Outward flare, turned lip and darker recessed inner vault.
    b.lathe([[.55,.004],[.49,1.231],[.04,1.51],[-.032,1.612],[.025,1.717],[.184,1.672],
      [.324,1.521],[.715,1.406],[1.642,1.274],[1.973,1.175],[2.247,.934],
      [2.377,.506],[2.394,.004]],(x,y,z,v)=>{
      const weathering = .85+.12*sin(7*x+4*y)*sin(9*z-6*y)+.09*sin(5*x-7*z)
      return tint(v<.224?0x66402c:y<.267?brass:y<1.71?0xa56037:patina,weathering)
    },36,3)
    for(const [y,rad,w] of [[.108,1.672,.068],[.353,1.506,.056],[.624,1.431,.039],
      [1.69,1.273,.065],[1.862,1.23,.042],[2.303,.809,.063]]) {
      hoop(b,[0,y,0],rad,w,gold,[PI/2,0,0],PI*2,36)
    }
    for(let i=0;i<12;i++) {
      const a = i*PI/6, x = sin(a), z = cos(a)
      b.box([1.33*x,1.13,1.33*z],[.075,1.113,.105],brass,[-.141,a,0])
      b.oval([1.411*x,.485,1.411*z],[.108,.108,.098],gold)
      const t = a+PI/12
      b.box([1.342*sin(t),1.136,1.342*cos(t)],[.428,.428,.111],gold,[-.12,t,PI/4])
      b.box([1.396*sin(t),1.136,1.396*cos(t)],[.308,.308,.087],river,[-.12,t,PI/4])
      b.oval([1.436*sin(t),1.136,1.436*cos(t)],[.101,.139,.082],mint)
    }
    hoop(b,[0,2.572,0],.427,.136,brass)
    for(const s of sides) {
      stroke(b,[[s*.81,2.22,0,.127],[s*.52,2.468,0,.153],[s*.401,2.746,0,.096]],patina,gold)
      b.oval([s*.365,2.757,0],[.166,.113,.177],gold)
    }
    b.oval([0,2.337,0],[.435,.27,.432],bronze)
    bud(b,[0,2.323,.367],.22)
  })
  const face = r.part(back,[0,.155,1.145],b=>{
    for(let i=0;i<12;i++) {
      const a = PI*i/6
      b.oval([1.036*cos(a),.692*sin(a),.003],[.5,.48,.467],i%2?jade:patina)
      b.oval([1.106*cos(a),.785*sin(a),.235],[.279,.28,.283],patina)
    }
    b.oval([0,.08,.115],[1.19,.889,.807],river,undefined,22)
    b.oval([0,-.337,.671],[.79,.37,.291],ink)
    for(const s of sides) {
      b.oval([s*.31,-.156,.733],[.45,.293,.309],ivory)
      b.oval([s*.165,-.049,.986],[.112,.087,.065],ink)
      stroke(b,[[s*.55,-.294,.846,.12],[s*.572,-.466,.928,.081],[s*.514,-.659,.98,0]],ivory)
      stroke(b,[[s*.138,.348,.884,.054],[s*.532,.572,.714,.164],
        [s*.954,.579,.512,.125],[s*1.217,.845,.39,0]],gold,ivory)
      hoop(b,[s*1.25,-.301,.277],.25,.057,gold)
    }
    bud(b,[0,.687,.718],.217)
  })
  r.eyes(face,[0,.217,.791],.509,.311,.32)
  const jaw = r.part(face,[0,-.443,.418],b=>{
    b.oval([0,-.154,.116],[.749,.293,.519],river)
    b.oval([0,-.056,.254],[.565,.141,.36],red)
    for(const s of sides) b.oval([s*.385,-.296,.31],[.286,.257,.221],ivory)
  })
  r.core(jaw,[0,-.339,.552],.31)
  for(const s of sides) {
    const fin = r.part(face,[s*1.044,.31,0],b=>{
      for(let i=0;i<3;i++) {
        stroke(b,[[0,0,0,.125],[s*.436,.28-i*.29,-.08,.216],
          [s*(.916-i*.07),.757-i*.477,-.411,0]],jade,mint)
      }
      stroke(b,[[-s*.55,-.504,.872,.067],[s*.274,-.586,.778,.054],
        [s*.754,-.291,.662,.039],[s*.66,-.094,.621,.021],[s*.537,-.167,.62,.009]],gold,ivory)
    })
    r.moves.push(({t,fury,charge,strike,stun})=>{
      fin.rotation.z = s*(.094*sin(t*4)+.46*charge-.26*strike-.68*stun)
      fin.scale.x = .74+fury*.88
      fin.scale.y = .79+fury*.52
    })
  }
  r.moves.push(({t,step,breath,gather,charge,strike,follow,stun,fury})=>{
    back.position.set(0,1.914+.065*breath+.117*Math.abs(step)-.21*gather+.38*charge-.29*strike-.22*stun,
      -.18+.67*strike-.32*charge)
    back.rotation.set(-.24*charge+.203*strike,.086*step,-.076*step)
    bell.rotation.set(.062*breath+.285*charge-.54*strike+.41*follow+.2*stun,
      .04*sin(t*2),.137*step+.178*fury*sin(t*5)-.25*stun)
    bell.position.y = .71+.229*fury+.14*follow
    face.rotation.set(-.093*stun-.295*charge-.095*strike,-.113*step,.048*breath+.23*stun)
    jaw.rotation.x = .05+.062*breath+.56*charge+.21*strike+.12*stun
  })
}

export function yak(r:Rig) {
  const snow = 0xe9f9ff, blue = 0x597ba6, ice = 0x62cdf1
  paws(r,blue,true)
  const back = r.part(r.body,[0,2.12,-.25],b=>{
    b.oval([0,.173,0],[1.656,1.45,1.642],blue,undefined,24)
    b.oval([0,.713,-.133],[1.623,1.231,1.636],snow,undefined,20)
    for(let i=0;i<16;i++) {
      const a = PI*i/8, x = sin(a), z = cos(a)
      stroke(b,[[x*.795,1.414,z*.795,.282],[x*1.33,.772,z*1.33,.46],
        [x*1.493,.175,z*1.493,.334],[x*1.64,-.69+.148*cos(i*3),z*1.64,0]],snow,ice,1,11)
    }
  })
  const peak = r.part(back,[0,1.164,-.467],b=>{
    for(let i=-3;i<=3;i++) {
      const h = 2.28-.371*Math.abs(i), p:Point = [i*.417,h*.5,i%2*.41]
      const rot:Point = [-.13,i*.06,-i*.175]
      b.rock(p,[.525,h*.522,.483],i%2?ice:0x96edfa,rot)
      b.pillar([p[0],p[1]+h*.26,p[2]-.06],.384,.006,h*.677,snow,6,rot)
    }
  })
  const face = r.part(back,[0,.32,1.239],b=>{
    b.oval([0,0,0],[1.159,1.153,.865],blue,undefined,22)
    b.oval([0,-.439,.728],[.758,.458,.492],0x47415d,undefined,18)
    hoop(b,[0,-.723,1.158],.244,.06,gold)
    for(const s of sides) {
      b.oval([s*.254,-.345,1.157],[.146,.094,.061],ink,[0,s*.17,s*.24])
      b.oval([s*1.029,.043,.154],[.459,.189,.283],0x8faccb,[0,.33*s,.245*s])
      for(let i=0;i<3;i++) stroke(b,[[s*(.415+i*.267),.019,.407,.265],
        [s*(.605+i*.187),-.54,.518,.244],[s*(.438+i*.281),-1.41+.24*i,.464,0]],snow,ice)
      stroke(b,[[s*.082,.301,.829,.1],[s*.516,.473,.773,.253],
        [s*1.052,.694,.454,.206],[s*1.28,.906,.223,0]],snow,ice)
    }
    for(let j=-2;j<=2;j++) {
      stroke(b,[[j*.256,1.023,.113,.193],[j*.314,.864,.502,.283],
        [j*.318,.423+.121*Math.abs(j),.943,0]],snow,0xb7d6ef)
    }
  })
  r.eyes(face,[0,.127,.791],.522,.248,.39)
  r.core(face,[0,.753,.862],.301)
  for(const s of sides) {
    const horn = r.part(face,[s*.91,.46,.021],b=>{
      stroke(b,[[0,0,0,.419],[s*.682,.072,-.231,.37],[s*1.181,.522,-.39,.312],
        [s*1.255,1.031,-.314,.223],[s*.942,1.522,.019,.118],[s*.621,1.659,.41,0]],ink,ice,1,14)
      for(const x of [.321,.503]) b.pillar([x*s,.017,-x*.3],.424,.424,.081,gold,16,[0,s*.3,PI/2])
      hoop(b,[s*.631,-.368,-.214],.21,.052,gold)
      b.rock([s*.631,-.657,-.209],[.136,.227,.165],jade)
    })
    r.moves.push(({fury,charge,follow,stun})=>{
      horn.rotation.set(.74*charge-.37*fury+.24*follow,0,-s*(.24*fury+.32*stun))
      horn.scale.setScalar(1+.22*fury)
    })
  }
  r.moves.push(({breath,step,gather,charge,strike,follow,stun,fury})=>{
    back.position.y = 2.12+.089*breath+.121*Math.abs(step)+.14*gather-.27*charge+.17*strike-.24*stun
    back.position.z = -.25-.33*charge+.86*strike
    back.rotation.set(.123*charge-.151*strike,.113*step,.058*step)
    face.rotation.set(.557*charge-.37*strike+.22*follow+.29*stun,-.15*step,.059*breath-.22*stun)
    peak.scale.y = .829+.411*fury+.128*charge
    peak.position.y = 1.164+.149*fury
  })
}
