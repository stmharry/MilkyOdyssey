import { CatmullRomCurve3, Vector3 } from 'three'
import { smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import { medallion, seal } from '../medal.ts'
import type { Point } from '../mesh.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const { sin, cos, max } = Math

/** Blend the continuous leg surface between a moving shoulder/hip and a
 * planted paw. The paw stays in model space, including the weapon socket. */
function plantedPaw(r:Rig, name:string, origin:Point, upper:number) {
  r.at(r.body)
  const body = r.bind!(0,0)[0]
  const paw = r.joint(name,origin,r.body.parent!)
  const foot = r.bind!(0,0)[0]
  r.bind = y=>[foot,body,smooth(origin[1],upper,y)]
  return paw
}

/** Opposite fore and hind paws travel together. The cat keeps its weight
 * further back and reaches past its chin to catch a ledge. */
function stride(r:Rig, s:number, front:boolean, cat:boolean, coat:number, toes:number) {
  const x=s*(front ? .34 : cat ? .371 : .307)
  const z=front ? (cat ? .521 : .367) : (cat ? -.456 : -.599)
  const paw=plantedPaw(r,(front?'hand.':'boot.')+s,[x,.123,z],cat ? .75 : .78)
  if(front) {
    r.lathe([[.088,.084,.095,z,x],[.203,.152,.16,z,x],
      [.45,.16,.166,z-.103,x*1.09],[.739,.209,.223,z-.14,x],
      [.92,.171,.18,z-.184,x*.9],[1.036,.012,.012,z-.19,x*.79]],coat)
  } else {
    r.lathe([[.071,.08,.084,z,x],[.229,.155,.158,z-.056,x],
      [.36,.166,.166,z-.092,x],[.555,.225,.267,z+.012,x],
      [.744,cat ? .27 : .222,.287,z+.052,x*.97],[.94,.164,.196,z+.025,x*.83],
      [1.005,.012,.015,z,x*.7]],coat)
  }
  r.at(paw)
  r.oval([x,.124,z+.061],[.184,.124,.215],coat)
  for(let i=-1;i<=1;i++) {
    const tx=x+.097*i, tz=z+.216-.03*i*i
    r.oval([tx,.097,tz],[.081,.094,.097],toes)
    if(cat && front) {
      const claw=r.joint('hook.'+s+'.'+i,[tx,.121,tz+.036],paw)
      r.lathe([[.051,.002,.003,tz+.183,tx],[.108,.025,.045,tz+.139,tx],
        [.14,.034,.064,tz+.081,tx],[.16,.012,.01,tz+.048,tx]],ivory,8)
      r.motion(({air,action})=>{claw.scale.z=.36+.68*max(air,action)})
      r.at(paw)
    }
  }
  const diagonal=front?s:-s
  r.motion(({run,step,action,punch,air,talk,t,climb})=>{
    const lift=max(0,diagonal*sin(step))*run
    const reach=front ? action*(s*punch<0 ? .23 : 1) : 0
    const beg=front && s>0 && !cat ? talk*.24 : 0
    paw.position.set(x+s*(.086*air+.11*reach),.123+lift*(cat ? .14 : .197)
      +air*(front ? .325 : .228)+reach*(cat ? .776 : .607)+beg,
      z-diagonal*cos(step)*run*.286+air*(front ? .283 : -.27)+.573*reach+beg)
    paw.rotation.set(.38*lift-.914*reach-beg-.26*air,s*.08,.05*lift*sin(t*4))
    if(climb!==undefined){
      paw.position.y=.23+.13*diagonal*cos(climb)
      paw.position.z=z+diagonal*.25*sin(climb)+(front?.29:0)
      paw.rotation.x=-.59
    }
  })
  r.at(r.body)
}

/** Lay out the head rings around the patch so its edge stays on the coat
 * even in the reduced mesh. The cheeks widen just below the eyes. */
function dogHead(r:Rig,fur:number) {
  const coat=wash(fur,0xffca67,1.44,.56), patch=wash(0x72302a,0x9f4a31,1.59,.45)
  const angles=[0,.19,.36,.39,.56,.74,.94,1.15,1.4,1.69,1.98,2.27,2.56,2.85,Math.PI]
  r.at(r.head)
  r.rings(angles.length-1,24,(v,_,a)=>{
    const i=Math.round(v*(angles.length-1))
    const b=angles[i]+(i===2||i===3 ? .038*cos(2*a-.78)+.023*sin(3*a) : 0)
    const x=sin(b)*sin(a), y=sin(b)*cos(a), z=cos(b)
    const up=y*cos(.31)+z*sin(.31), front=z*cos(.31)-y*sin(.31)
    return [(.522-.052*up)*(x*cos(.46)+front*sin(.46)),1.65+.45*up,
      .144-.045*up+.48*(front*cos(.46)-x*sin(.46))]
  },(x,y,_,v)=>(v*(angles.length-1)<2.5?patch:coat)(x,y))
}

/** A shallow eye cup. The lid and iris share their edge, with the mobile
 * pupil blended into the fixed corners so a glance never slips off the face. */
function dogEye(r:Rig,s:number) {
  const x=s*.214,y=1.754,z=.557
  const eye=r.positions.length
  const lid=r.joint('blink.'+s,[x,y,z])
  const rim=r.bind!(0,0)[0]
  const gaze=r.joint('gaze.'+s,[x,y,z],lid)
  const pupil=r.bind!(0,0)[0]
  // Half width, height, relief, lower iris colour. The upper lid casts a
  // dark crescent over the amber at the foot of the eye.
  const cup=[
    [0,0,.041,ink],[.057,.069,.034,ink],[.067,.078,.028,0x9d4b28],
    [.077,.088,.021,0xe09a48],[.085,.096,.014,0x4a2220],
    [.094,.102,.009,0x381b21],[.102,.112,-.004,0x612a21],[.112,.122,-.052,0xb15a30],
  ]
  r.bind=(_,v)=>[pupil,rim,smooth(.14,.67,v)]
  r.rings(cup.length-1,16,(v,_,a)=>{
    const [w,h,d]=cup[Math.round(v*(cup.length-1))]
    const side=sin(a), up=cos(a)
    return [x+w*side,y+h*(up-.09*s*side-.075*side*side),z+d]
  },(_,py,__,v)=>py>y-.006?ink:cup[Math.round(v*(cup.length-1))][3])
  r.at(gaze)
  r.oval([x-.024,y+.032,z+.038],[.022,.024,.009],0xfffdee,undefined,8)
  r.oval([x+.027,y-.031,z+.037],[.009,.009,.005],0xffdda1,undefined,6)
  r.coat(eye,'glass')
  r.at(r.head)
  r.oval([s*.211,1.909,.437],[.073,.032,.024],0xffdc8c,[-.76,s*.6,-s*.21],10)
  r.motion(({t,run,action})=>{
    const blink=1-smooth(.017,.126,Math.abs(t%3.98-2.65))
    const dip=max(0,r.head.rotation.x)
    lid.rotation.set(-.34,s*.414,0,'YXZ')
    lid.scale.set(1-.04*blink,(1-.93*blink)*(1-.32*dip-.11*action),1-.32*blink)
    gaze.position.set(-s*.009+.018*sin(2*r.head.rotation.y),.006-.038*dip-.006*run,-.033*blink)
  })
}

/** A scent hound with a high brush, a pine-green tracking harness and a brass name tag. */
export function dogArt():Actor {
  const r=new Rig('dog',.64,1.27)
  const fur=0xe99039, vest=0x23615b
  const bodyStart=r.positions.length
  r.lathe([[.361,.014,.021,-.159],[.421,.324,.593,-.192],[.645,.498,.846,-.24],
    [.872,.52,.872,-.231],[1.041,.513,.774,-.182],
    [1.179,.482,.555,.011],[1.356,.419,.398,.103],[1.47,.184,.146,.128]],
    wash(0xc86b31,0xffc055,.38,.97),24)
  r.oval([0,.842,.497],[.337,.398,.171],ivory,undefined,16)
  r.coat(bodyStart,'fur')
  // Fit a continuous harness over the fur instead of intersecting the chest.
  r.motif(bodyStart,vest,(_,y,z)=>Math.max(Math.abs(z+.217-(y-.87)*.465)-.157,.54-y))
  const clasp=r.positions.length
  for(const s of sides){
    r.oval([s*.52,.902,-.202],[.033,.115,.121],leather,undefined,10)
    r.oval([s*.545,.902,-.202],[.025,.079,.081],gold,undefined,10)
  }
  // The collar narrows with the shoulders. Its lip reaches the front
  // of the breast at both ends, keeping the brass ring sewn to the band.
  r.lathe([[1.113,.462,.539,-.09],[1.121,.531,.689,-.091],
    [1.138,.527,.684,-.076],[1.211,.503,.556,.021],
    [1.24,.493,.525,.042],[1.249,.429,.453,.055]],(_x,y)=>y<1.126?0x7b3023:
      y<1.14?0xe28342:y<1.222?0xb43124:0xde5232,22,1)
  r.oval([0,1.17,.581],[.072,.067,.017],leather,undefined,10)
  r.oval([0,1.175,.601],[.044,.04,.017],gold,undefined,10)
  r.coat(clasp,'leather')
  const brasswork=r.positions.length
  const bell=r.joint('bell',[0,1.197,.546],r.body)
  r.ring([0,1.109,.606],.099,.022,gold,[-.49,0,0],12)
  // The ring and the name plate swing as one piece. From the side,
  // the lower edge angles away from the breast while the loop stays sewn in.
  const plate=r.positions.length
  medallion(r,[0,.86,.704],.552,false)
  r.pillar([0,.86,.717],.109,.109,.008,0xec9c3b,18,[Math.PI/2,0,0])
  r.ring([0,.86,.723],.11,.01,0xffd267,undefined,16)
  seal(r,[0,.835,.723],.772,false)
  for(let i=plate;i<r.positions.length;i+=3){
    const y=r.positions[i+1]-.86,z=r.positions[i+2]-.704
    r.positions[i+1]=.86+y*.9689+z*.2474
    r.positions[i+2]=.704+z*.9689-y*.2474
  }
  r.coat(brasswork,'brass')
  r.prop(clasp)
  const furStart=r.positions.length
  const tail=r.joint('wag',[0,.876,-.897],r.body)
  const base=r.bind!(0,0)[0]
  const brush=r.joint('brush',[0,1.19,-1.182],tail)
  const tip=r.bind!(0,0)[0]
  r.bind=y=>[base,tip,smooth(1.07,1.43,y)]
  r.lathe([[.797,.049,.052,-.863],[.952,.124,.156,-1.057],[1.17,.153,.156,-1.182],
    [1.343,.125,.135,-1.153],[1.501,.064,.085,-1.046],[1.56,.005,.007,-.941]],
    wash(fur,ivory,1.232,.092),14)
  let sniff=0,inhale=0
  r.motion(({t,step,run,talk,charge,air,action})=>{
    sniff=(.5+.5*sin(t*2.4))**5*(1-talk)*(1-air)*(1-action)
    inhale=sniff*(.5+.5*cos(t*19.2))
    // Keep a little chin clearance above the clasp even when a sniff
    // coincides with a nod or a running stride.
    const pitch=r.head.rotation.x+.201*sniff+.04*inhale+.14*run+.14*charge
    r.head.rotation.x=Math.min(.235,pitch)
    r.head.rotation.y+=.14*sniff*cos(4.8*t)
    bell.rotation.x=-.031+.044*sin(t*4)+run*.089*cos(step*2)+.024*sniff
    bell.rotation.y=.093*sin(t*2.2)+.153*run*cos(step)
    const beat=t*6, wag=.33+.19*run+.19*talk+.25*sniff+.15*action
    tail.rotation.set(.088*cos(beat*2)+.12*sniff,.36*sin(beat),wag*sin(beat))
    brush.rotation.z=.48*wag*sin(beat-.95)
  })
  for(const s of sides) {
    const start=r.positions.length
    stride(r,s,false,false,fur,ivory)
    stride(r,s,true,false,fur,ivory)
    // Dip each paw in cream, fading to chestnut on the underside.
    const sock=wash(ivory,fur,.18,.108),pad=wash(leather,ivory,.029,.062)
    for(let i=start;i<r.positions.length;i+=3) {
      const y=r.positions[i+1]
      if(y>=.29)continue
      const color=y<.1?pad(0,y):sock(0,y)
      color.toArray(r.colors,i)
    }
    const ear=r.joint('ear.'+s,[s*.363,1.896,.082])
    const fold=wash(0x50232b,0xa64c30,1.34,.63)
    r.lathe([[1.304,.008,.01,-.041,s*.652],[1.374,.126,.144,-.023,s*.663],
      [1.534,.171,.219,.009,s*.633],[1.737,.139,.204,.034,s*.568],
      [1.9,.133,.174,.064,s*.499],[1.975,.117,.132,.066,s*.416],
      [2.005,.002,.003,.058,s*.399]],
      (x,y,_,v,u)=>fold(x,y).multiplyScalar(1-.37*max(0,cos(2*Math.PI*u-s*(.84-.55*v)))**10),12)
    r.motion(({step,run,air,talk})=>{
      ear.rotation.set(.11*sniff+run*(.47+.24*cos(step*2+s))+.51*air,0,
        s*(.035+.126*run+.08*talk-.065*sniff))
    })
  }
  dogHead(r,fur)
  r.coat(furStart,'fur')
  for(const s of sides)dogEye(r,s)
  r.at(r.head)
  r.oval([0,1.441,.609],[.245,.111,.132],0x491d28,undefined,14)
  // Twin whisker pads with a shallow centre seam under the nose.
  for(const s of sides) {
    r.oval([s*.119,1.526,.608],[.197,.138,.192],wash(0xe5ad76,ivory,1.38,.106),[0,s*.17,s*.12],14)
    // Taper each whisker root into the pad through both levels of detail.
    for(const [x,y,z] of [[.155,1.533,.793],[.217,1.507,.772],[.178,1.474,.774]])
      r.rings(2,6,(v,_,a)=>{
        const d=v===0?0:.012
        return [s*x+d*sin(a),y+d*cos(a),z-.046*v**4]
      },0xb56a3e)
  }
  const noseStart=r.positions.length
  const nose=r.joint('nose',[0,1.61,.759])
  r.lathe([[1.507,.001,.001,.811],[1.551,.088,.075,.809],[1.613,.146,.098,.79],
    [1.669,.126,.076,.775],[1.686,.001,.001,.772]],wash(0x351b24,0x754135,1.551,.133),16)
  for(const s of sides)
    r.oval([s*.078,1.596,.866],[.036,.022,.014],0x21121b,[.18,s*.46,s*.29],8)
  r.oval([-.034,1.653,.862],[.04,.012,.009],0xe6a882,[-.55,-.19,.07],8)
  r.coat(noseStart,'enamel')
  const tongue=r.joint('tongue',[0,1.434,.701])
  r.lathe([[1.256,.001,.001,.773],[1.299,.077,.036,.771],[1.39,.094,.048,.739],
    [1.444,.071,.038,.694]],(x,y,z)=>Math.abs(x)<.01&&z>.76&&y>1.299?0xc44151:0xf87578,12)
  r.motion(({run,talk,action})=>{
    nose.scale.set(1+.082*inhale,1-.047*inhale,1+.065*inhale)
    nose.position.y=.34+.014*inhale
    tongue.scale.y=(.76+.53*talk+.34*run+.17*action-.56*sniff)*(1-.26*smooth(.1,.235,r.head.rotation.x))
    tongue.scale.z=1-.63*sniff
  })
  return r.finish(.73)
}

/** Continuous tapered tails, with markings following the bend. */
function curvedTail(r:Rig, path:Point[], width:number, taper:number, color:(v:number)=>number) {
  const spline=new CatmullRomCurve3(path.map(p=>new Vector3(...p)))
  const rows=24
  const centers=spline.getSpacedPoints(rows)
  const {normals,binormals}=spline.computeFrenetFrames(rows,false)
  const p=new Vector3()
  r.rings(rows,10,(v,_,a)=>{
    const i=Math.round(v*rows), radius=width*(1-taper*v)
    p.copy(centers[i]).addScaledVector(normals[i],radius*cos(a))
      .addScaledVector(binormals[i],radius*sin(a))
    return [p.x,p.y,p.z]
  },(_,__,___,v)=>color(v))
  const tip=width*(1-taper)
  r.oval(path[path.length-1],[tip,tip,tip],color(1))
}

/** A sharp-eyed appraiser with cupped ears and a contract roll. */
export function mouseArt():Actor {
  const r=new Rig('mouse',.423,.963)
  const fur=0xd79454, rose=0xee9777, plum=0x6c214b
  r.lathe([[.215,.04],[.284,.343,.344],[.53,.459,.421],
    [.746,.436,.397],[.934,.356,.333],[1.091,.305],[1.122,.035]],
    wash(plum,0xb84249,.32,.605),20)
  r.lathe([[.456,.459,.422],[.548,.468,.434],[.58,.462,.429]],leather,20)
  r.ring([0,.521,.435],.083,.024,gold,[0,0,0],14)
  r.oval([0,.731,-.342],[.354,.324,.245],0x995031,undefined,16)
  r.oval([0,.797,-.485],[.327,.177,.121],0xc87637)
  r.oval([0,.725,-.602],[.059,.058,.024],gold)
  r.pillar([0,.983,-.434],.101,.101,.855,ivory,14,[0,0,Math.PI/2])
  for(const s of sides) {
    const x=s*.193
    const foot=plantedPaw(r,'boot.'+s,[x,.097,0],.372)
    r.lathe([[.064,.083,.083,0,x],[.162,.121,.11,0,x],
      [.324,.141,.149,0,x],[.41,.043,.05,0,x]],fur,12)
    r.at(foot)
    r.oval([x,.098,.049],[.153,.098,.219],leather,[0,s*.193,0])
    r.motion(({step,run,air})=>{
      const lift=run*max(0,s*sin(step))
      foot.position.set(x+s*.05*air,.098+.097*lift+.094*air,-s*(.145*run*cos(step)+.106*air))
      foot.rotation.x=.297*lift+.224*air
    })
    r.at(r.body)
    r.pillar([s*.233,.983,-.434],.111,.111,.061,leather,12,[0,0,Math.PI/2])
    const hand=r.arm(s,[s*.341,.862,.049],[s*.494,.58,.243],.109,plum,fur)
    r.oval([s*.442,.619,.322],[.055,.061,.056],fur)
    if(s>0) {
      r.beam([.49,.474,.246],[.524,.85,.274],.034,leather)
      r.ring([.541,.973,.272],.141,.029,gold,[0,.23,0],16)
      r.beam([.437,1.047,.297],[.483,1.087,.287],.013,ivory)
    }
    const elbow=hand.parent!
    r.motion(({t,talk,action})=>{
      // Offer with the free hand, keep the lens cocked towards the viewer.
      elbow.rotation.x-=(s>0 ? .42 : .79+.39*talk+.16*sin(3*t))*(1-action)
      hand.rotation.x+=s>0 ? .24 : .51
    })
    const ear=r.joint('fan.'+s,[s*.273,1.39,.008])
    // Sweep from the recessed bowl through a rolled rim to a domed back.
    const bowl=[[.001,-.047],[.137,-.04],[.241,.008],[.283,.079],
      [.308,.114],[.333,.081],[.337,.017],[.296,-.084],[.19,-.148],[.001,-.176]]
    r.rings(bowl.length-1,24,(v,_,a)=>{
      const [radius,depth]=bowl[Math.round(v*(bowl.length-1))]
      const dx=sin(a)*radius
      return [s*.476+.936*dx+s*.352*depth,1.577+cos(a)*radius,.033+.936*depth-s*.352*dx]
    },(_,y,__,v)=>v<.36 ? (y>1.58?0xc26050:rose) : v<.6 ? 0xffcf77 : fur)
    if(s<0) r.ring([-.744,1.376,.038],.074,.022,gold,[0,-.37,0],14)
    r.motion(({t,run,step,talk})=>{
      ear.rotation.y=s*(.11*sin(t*2+s)+run*.29*cos(step)+talk*.21)
      ear.rotation.z=s*.14*sin(t*3+s)**9
    })
  }
  const tail=r.joint('curl',[0,.362,-.245],r.body)
  curvedTail(r,[[0,.362,-.245],[-.126,.263,-.593],[-.542,.198,-.788],
    [-.818,.331,-.736],[-.879,.548,-.624],[-.784,.616,-.54],[-.704,.559,-.512]],
    .047,.651,v=>v>.67?0xffbd8f:rose)
  r.motion(({t,step,run,talk})=>{
    tail.rotation.y=.28*sin(3*t)+run*.19*cos(step)
    r.head.rotation.z+=.102+.075*talk
    r.head.rotation.y+=.14*sin(1.8*t)
  })
  r.at(r.head)
  r.lathe([[.947,.276,.266],[1.072,.365,.353,.041],[1.22,.391,.391,.075],
    [1.426,.357,.316,.038],[1.586,.245,.232,.025],[1.661,.021,.017,.014]],
    wash(fur,0xffcf79,1.14,.493),22)
  r.eyes(.183,1.336,.376,.1,0x98bb89,.21,.82)
  r.oval([0,1.188,.407],[.215,.142,.168],ivory,undefined,16)
  r.oval([0,1.226,.565],[.069,.052,.049],0x913847)
  r.mouth(1.144,.561,.076)
  r.beam([.041,1.143,.56],[.114,1.181,.539],.015,ink,.008)
  for(const s of sides) {
    r.oval([s*.026,1.106,.552],[.028,.046,.017],0xfff9df)
    for(const k of sides)
      r.beam([s*.131,1.188,.523],[s*.489,1.191+k*.084,.442],.012,leather,.004)
  }
  return r.finish(.68)
}

/** A low-slung climber. Indigo mantle over a tawny mask and striped tail. */
export function catArt():Actor {
  const r=new Rig('cat',.656,1.325)
  const fur=0xf1ad58, dark=0x262642, indigo=0x504c79, moss=0x42b693, coral=0xff7151
  r.lathe([[.322,.016,.023,-.114],[.405,.406,.636,-.165],[.636,.55,.837,-.164],
    [.91,.542,.784,-.157],[1.139,.461,.615,-.088],[1.277,.398,.387,.014],
    [1.385,.21,.198,.054]],wash(dark,indigo,.401,.799),24)
  // The sash wraps the sloping trunk and ties at one flank.
  r.lathe([[.919,.554,.793,-.155],[.974,.553,.769,-.14],[1.06,.521,.715,-.118]],moss,24)
  r.oval([.49,.973,-.321],[.112,.111,.128],moss)
  r.rock([.556,.951,-.341],[.071,.099,.093],gold,[0,.27,.165])
  r.oval([0,1.248,.049],[.47,.15,.435],coral,undefined,18)
  const tail=r.joint('balance',[0,.727,-.806],r.body)
  curvedTail(r,[[0,.727,-.806],[-.104,.707,-1.073],[-.513,.79,-1.211],
    [-.804,1.084,-1.061],[-.829,1.488,-.867],[-.669,1.643,-.732],
    [-.524,1.556,-.697]],.108,.182,
    v=>v>.84 ? ivory : (v<.25 || v>.4 && v<.51 || v>.65 && v<.74) ? dark : fur)
  r.motion(({t,run,air,action,charge,step})=>{
    const gather=.125*(1-air)*(1-.59*charge)+.041*run*sin(step)**2
    r.body.position.y-=gather
    r.body.rotation.x+=.178+.114*run-.113*charge
    r.head.rotation.x-=.174+.091*run-.102*charge
    r.head.rotation.z+=.079*sin(t*1.47)
    tail.rotation.set(.17*run+.32*air,.23*sin(t*2)+.48*action,.112*cos(t*2.3))
  })
  for(const s of sides) {
    stride(r,s,false,true,indigo,dark)
    stride(r,s,true,true,dark,fur)
    const ear=r.joint('point.'+s,[s*.27,1.861,.041])
    r.lathe([[1.768,.167,.144,.05,s*.276],[1.946,.186,.138,.044,s*.302],
      [2.131,.093,.077,.016,s*.411],[2.217,.008,.011,.006,s*.478]],
      wash(fur,leather,2.035,.143),14)
    r.lathe([[1.887,.051,.02,.176,s*.322],[1.951,.113,.03,.156,s*.339],
      [2.125,.01,.009,.084,s*.421]],coral,12)
    r.motion(({t,talk,action})=>{ear.rotation.z=s*(.18*sin(t*4+s)**9-.49*action-.17*talk)})
  }
  r.at(r.head)
  r.lathe([[1.29,.195,.213,.067],[1.421,.451,.382,.089],[1.592,.54,.458,.094],
    [1.824,.471,.427,.068],[2.003,.294,.269,.047],[2.061,.018,.022,.041]],
    wash(0xb6633b,fur,1.306,.475),24)
  for(const s of sides) {
    r.oval([s*.241,1.733,.436],[.232,.143,.072],dark,[-.21,s*.478,s*.246],16)
    r.oval([s*.112,1.531,.507],[.14,.088,.067],ivory,[0,s*.25,s*.1])
    for(const j of sides)
      r.beam([s*.191,1.537,.543],[s*.617,1.541+j*.083,.416],.013,ivory,.003)
    r.oval([s*.138,1.958,.363],[.047,.113,.033],leather,[.69,s*.286,-s*.36])
  }
  r.eyes(.22,1.725,.494,.116,0x98ed93,.27,.783)
  r.oval([0,1.578,.569],[.059,.034,.029],0x713342)
  r.mouth(1.493,.557,.058)
  return r.finish(.76)
}

/** A courier with sprung haunches, swept ears and a split dispatch scarf. */
export function rabbitArt():Actor {
  const r=new Rig('rabbit',.677,1.258)
  const snow=0xffefce, honey=0xffcc79, rose=0xed8869, red=0xd4312b, blue=0x377d9b
  r.lathe([[.341,.021],[.407,.321,.327,-.023],[.625,.449,.414,-.042],
    [.872,.403,.357],[1.117,.341,.312],[1.33,.242],[1.371,.022]],
    wash(0x25456a,blue,.49,.652),20)
  r.oval([0,1.214,0],[.397,.134,.368],red,undefined,18)
  const puff=r.joint('puff',[0,.555,-.341],r.body)
  r.oval([0,.576,-.488],[.206,.21,.216],snow,[-.43,0,0],16)
  r.oval([0,.688,-.531],[.146,.161,.151],snow,[-.43,0,0])
  r.motion(({run,step,air,charge})=>{
    const bound=run*sin(step)
    r.body.position.y+=.076*bound-.06*charge
    r.body.rotation.x+=.159*run+.126*air
    r.head.rotation.x-=.136*run+.121*air
    puff.rotation.x=.31*bound+.411*air
  })
  r.at(r.body)
  r.beam([-.219,1.193,.236],[.217,.719,.377],.045,leather)
  r.oval([.224,.7,.346],[.239,.182,.099],leather,[0,.38,-.12])
  r.oval([.237,.757,.411],[.212,.112,.056],0xb56836,[0,.38,-.12])
  r.oval([.251,.718,.459],[.057,.059,.021],red,[0,.38,0])
  r.oval([.258,.726,.476],[.024,.025,.013],gold,undefined,8)
  for(const s of sides) {
    const x=s*.249
    const foot=plantedPaw(r,'boot.'+s,[x,.118,-.063],.671)
    r.lathe([[.09,.067,.098,-.082,x],[.214,.132,.137,-.147,x],
      [.334,.166,.202,-.127,x],[.525,.227,.27,-.051,x*1.089],
      [.72,.177,.203,-.058,x*1.13],[.809,.014,.018,-.072,x]],
      wash(honey,snow,.15,.44),16)
    r.at(foot)
    r.oval([x,.115,.044],[.176,.115,.331],snow,[0,s*.104,0],16)
    r.oval([x,.056,.047],[.161,.055,.319],red,[0,s*.104,0],16)
    for(const k of sides) r.oval([x+k*.061,.098,.276],[.079,.084,.104],honey)
    r.motion(({run,step,air,charge,t})=>{
      const phase=step+s*.223
      const kick=air*(.62+.31*sin(t*8+s*.55))
      foot.position.set(x+s*(.081*charge+.06*air),.118+.16*run*max(0,sin(phase))+.292*kick,
        -.063-.237*run*cos(phase)-.337*kick+.051*charge)
      foot.rotation.x=.35*run*max(0,sin(phase))+.94*kick
    })
    const hand=r.arm(s,[s*.329,1.085,.009],[s*.453,.743,.167],.129,blue,snow)
    const shoulder=hand.parent!.parent!
    r.motion(({air,run,action})=>{shoulder.rotation.x-=(.63*air+.32*run)*(1-action)})
    const ear=r.joint('sail.'+s,[s*.15,1.799,0])
    // Concave inner surface with a narrow heel and a rolled, rounded tip.
    const length=s>0 ? .786 : .731
    r.rings(20,20,(v,_,a)=>{
      const width=.162*sin(Math.PI*v)**.52*(.69+.51*v)
      const dx=sin(a), front=cos(a)
      const cup=front>0 ? .39*front**6 : 0
      return [s*(.131+.158*v+(s>0 ? .137 : .023)*v*v)+width*dx,
        1.786+length*v,-.133*v*v+width*(.707*front-cup)]
    },(_,__,___,v,u)=>v>.229 && v<.947 && (u<.161 || u>.839)
      ? (v>.67?rose:0xffb289) : v<.28?honey:snow)
    if(s<0) {
      r.oval([-.236,2.233,-.049],[.169,.062,.115],red,[-.218,0,.288])
      r.oval([-.387,2.211,-.026],[.066,.069,.058],gold)
    }
    r.motion(({t,step,run,air,charge})=>{
      ear.rotation.set(-.074*sin(t*2+s)-run*(.824+.168*sin(step+s))-.414*air+.16*charge,
        s*.136*sin(2*t+s),.083*cos(3*t+s)-s*(.106*air+.113*charge))
    })
    const ribbon=r.joint('streamer.'+s,[0,1.236,-.281],r.body)
    r.rings(12,8,(v,_,a)=>{
      const width=.028+.071*sin(Math.PI*v)**.56
      return [s*(.032+.278*v)+width*sin(a),1.236-.245*v+.067*sin(5*v+s)+.025*cos(a),
        -.263-(s>0 ? .927 : .733)*v]
    },s<0?red:0xfd582c)
    r.motion(({t,air,run,step})=>{
      ribbon.rotation.x=.132*sin(t*4+s)+.194*air+run*(.313+.125*cos(step+s))
      ribbon.rotation.y=.083*sin(t*4+s)-s*.112
    })
  }
  r.at(r.head)
  r.lathe([[1.217,.181,.159],[1.312,.36,.329,.048],[1.494,.458,.415,.067],
    [1.718,.413,.37,.032],[1.897,.268,.261,.021],[1.957,.016,.019,.018]],
    wash(honey,snow,1.314,.469),24)
  r.eyes(.181,1.611,.398,.088,0x924153,0,1.24)
  for(const s of sides) r.oval([s*.267,1.496,.395],[.072,.043,.023],rose,[0,s*.59,0])
  const nose=r.joint('twitch',[0,1.524,.477])
  r.oval([0,1.524,.477],[.056,.037,.034],0xb45849)
  r.motion(({t})=>{nose.position.y=.266+.014*sin(t*16)*sin(t*2)**4})
  r.mouth(1.448,.469,.059)
  return r.finish(.79)
}
