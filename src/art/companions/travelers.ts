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
  const rows=28
  const centers=spline.getSpacedPoints(rows)
  const {normals,binormals}=spline.computeFrenetFrames(rows,false)
  const p=new Vector3()
  r.rings(rows,12,(v,_,a)=>{
    const i=Math.round(v*rows)
    const radius=width*(1-taper*v*v)*Math.sqrt(1-v**22)
    p.copy(centers[i]).addScaledVector(normals[i],radius*cos(a))
      .addScaledVector(binormals[i],radius*sin(a))
    return [p.x,p.y,p.z]
  },(_,__,___,v)=>color(v))
}

// A bowed smile. Only the middle opens, so the dimples stay against the cheeks.
function smile(r:Rig,y:number,z:number,width:number,tilt=0) {
  const jaw=r.joint('mouth',[0,y,z])
  const mouth=r.bind!(0,0)[0], rest=jaw.position.y
  r.at(r.head)
  const head=r.bind!(0,0)[0]
  r.bind=(_,v)=>[mouth,head,(2*v-1)**2]
  const start=r.positions.length
  r.rings(10,8,(v,_,a)=>{
    const x=2*v-1,d=.016*(1-x**6)
    return [width*x,y+.031*x*x+tilt*x+d*cos(a),z-.01*x*x+d*sin(a)]
  },ink)
  r.coat(start,'ink')
  r.motion(({talk,action})=>{
    jaw.scale.y=1+1.98*talk+action
    jaw.position.y=rest-.019*talk
  })
  r.at(r.head)
}

/** Shallow inset eyes. The pupil moves within the iris and the outer ring
 * stays sewn to the lid. Local axes follow the slope of the cheek. */
function brightEye(r:Rig,s:number,role:'mouse'|'rabbit'|'cat',center:Point) {
  const [x,y,z]=center, cat=role==='cat', mouse=role==='mouse'
  const width=cat ? .131 : .089, height=cat ? .108 : mouse ? .103 : .12
  const rim=cat ? 0x99ed9f : mouse ? 0xd9994a : 0xc05a56
  const top=cat ? 0x319880 : mouse ? 0x552e26 : 0x642834
  const lid=r.joint('blink.'+s,center)
  const socket=r.bind!(0,0)[0]
  const gaze=r.joint('gaze.'+s,center,lid)
  const pupil=r.bind!(0,0)[0]
  const start=r.positions.length
  const slit=cat ? .307 : .69
  const bands=[[0,0,.042],[slit,.716,.036],[slit+.105,.79,.032],
    [.89,.856,.021],[1,1,.006],[1.04,1.03,-.057]]
  r.bind=(_,v)=>[pupil,socket,smooth(.24,.69,v)]
  r.rings(bands.length-1,16,(v,_,a)=>{
    const [w,h,d]=bands[Math.round(v*(bands.length-1))]
    const u=sin(a),up=cos(a)
    return [x+width*w*u,y+height*h*up*(cat ? 1-.34*u*u : 1),z+d]
  },(_,py,__,v)=>v<.39||v>.61 ? ink : py>y ? top : rim)
  r.at(gaze)
  r.oval([x-.023,y+.035,z+.038],[.021,.023,.008],0xfffdf0,undefined,8)
  r.coat(start,'glass')
  r.motion(({t,run,action,talk,air,climb})=>{
    const blink=1-smooth(.022,.127,Math.abs(t%3.98-2.65))
    const glance=cat ? Math.tanh(4*sin(2.21*t)) : .55*sin(t*1.7)
    lid.rotation.set(cat ? -.19 : -.276,s*(cat ? .41 : .449),s*(cat ? .195 : mouse ? -.09 : .054),'YXZ')
    lid.scale.y=(1-.91*blink)*(1-.14*action-(mouse ? .12*talk : 0))
    gaze.position.set(-s*.006+.023*glance,climb!==undefined ? .012 : .007*air-.009*run-.01*talk,-.038*blink)
    if(cat)gaze.scale.x=1+.29*action+.16*cos(2.21*t)
  })
  r.at(r.head)
}

// Rig.arm ends with the wrist bound for the palm. Find the start of
// that final surface so fur and fabric keep their own finish.
function mitten(r:Rig,s:number,shoulder:Point,wrist:Point,width:number,cloth:number,fur:number) {
  const sleeve=r.positions.length
  const hand=r.arm(s,shoulder,wrist,width,cloth,fur)
  r.coat(sleeve,'cloth')
  const palm=r.bind!(0,0)[0]
  let paw=r.positions.length
  while(paw>sleeve && r.bones[(paw/3-1)*4]===palm)paw-=3
  r.oval([wrist[0]-s*.055,wrist[1]+.043,wrist[2]+.079],[.055,.061,.056],fur,undefined,8)
  r.coat(paw,'fur')
  return hand
}

/** A curious appraiser. The ears turn first, then the coat tips over one boot. */
export function mouseArt():Actor {
  const r=new Rig('mouse',.423,.963)
  const fur=0xd79454, rose=0xee9777, plum=0x6c214b
  const coat=r.positions.length
  r.lathe([[.207,.04],[.279,.363,.351],[.51,.478,.439],
    [.743,.446,.411],[.934,.379,.355],[1.091,.311],[1.122,.035]],
    wash(plum,0xb84249,.32,.605),20)
  r.coat(coat,'cloth')
  const pack=r.positions.length
  r.lathe([[.456,.479,.439],[.527,.487,.45],[.558,.485,.448]],leather,20,1)
  r.oval([0,.731,-.342],[.354,.324,.245],0x995031,undefined,14)
  r.oval([0,.797,-.485],[.327,.177,.121],0xc87637)
  for(const s of sides)r.pillar([s*.233,.965,-.432],.111,.111,.061,leather,10,[0,0,Math.PI/2])
  r.coat(pack,'leather')
  const roll=r.positions.length
  r.pillar([0,.965,-.432],.101,.101,.855,ivory,12,[0,0,Math.PI/2])
  r.coat(roll,'cloth')
  const buckle=r.positions.length
  r.ring([0,.51,.45],.071,.021,gold,[0,0,0],12)
  r.oval([0,.725,-.602],[.059,.058,.024],gold,undefined,10)
  r.coat(buckle,'brass')
  r.prop(pack)

  let inspect=0
  r.motion(({t,step,run,talk,air,action,charge})=>{
    const still=(1-run)*(1-air)*(1-action)*(1-charge)
    inspect=still*(.5+.5*sin(2.17*t))**3
    r.body.position.x=.091*inspect+.044*run*sin(step)
    r.body.rotation.z-=.091*inspect
    r.body.rotation.x+=.131*inspect
    r.head.rotation.z+=.071+.09*talk-.135*inspect
    r.head.rotation.y+=.16*sin(2.17*t+.34)*still
    r.head.rotation.x+=.09*inspect
  })
  for(const s of sides) {
    const x=s*.207
    const foot=plantedPaw(r,'boot.'+s,[x,.097,0],.372)
    const leg=r.positions.length
    r.lathe([[.064,.083,.083,0,x],[.162,.121,.11,0,x],
      [.324,.141,.149,0,x],[.41,.043,.05,0,x]],fur,12)
    r.coat(leg,'fur')
    r.at(foot)
    const boot=r.positions.length
    r.oval([x,.098,.058],[.162,.098,.231],leather,[0,s*.193,0])
    r.coat(boot,'leather')
    r.motion(({step,run,air})=>{
      const lift=run*max(0,s*sin(step)), heel=s<0 ? .19*inspect : 0
      foot.position.set(x+s*.05*air,.098+.105*lift+.094*air+.13*heel,
        -s*(.163*run*cos(step)+.106*air)+s*.036)
      foot.rotation.x=.26*lift+.224*air+heel
    })
    const hand=mitten(r,s,[s*.351,.864,.065],[s*.493,.58,.243],.115,plum,fur)
    if(s>0) {
      const handle=r.positions.length
      r.beam([.481,.483,.24],[.531,.774,.245],.033,leather)
      r.coat(handle,'leather')
      const frame=r.positions.length
      r.ring([.549,.879,.241],.118,.023,gold,[0,.23,0],16)
      r.coat(frame,'brass')
      const lens=r.positions.length
      r.beam([.45,.912,.264],[.499,.968,.254],.012,ivory)
      r.coat(lens,'glass')
      r.prop(handle)
    }
    const elbow=hand.parent!
    r.motion(({t,talk,action})=>{
      const offer=.72+.26*talk+.16*sin(3*t)-.45*inspect
      elbow.rotation.x-=(s>0 ? .25+.77*inspect : offer)*(1-action)
      hand.rotation.x+=s>0 ? .15+.44*inspect : .51
    })
    const ear=r.joint('fan.'+s,[s*.273,1.39,.008])
    const fan=r.positions.length
    const bowl=[[.001,-.061],[.156,-.039],[.259,.012],[.293,.083],
      [.324,.121],[.352,.083],[.358,.017],[.309,-.089],[.19,-.154],[.001,-.18]]
    r.rings(bowl.length-1,24,(v,_,a)=>{
      const [radius,depth]=bowl[Math.round(v*(bowl.length-1))]
      const dx=sin(a)*radius
      return [s*.483+.936*dx+s*.352*depth,1.566+cos(a)*radius,.031+.936*depth-s*.352*dx]
    },(_,y,__,v)=>v<.36 ? (y>1.58 ? 0xbc554c : rose) : v<.6 ? 0xffd583 : fur)
    r.coat(fan,'fur')
    if(s<0) {
      const hoop=r.positions.length
      r.ring([-.735,1.252,.031],.064,.018,gold,[0,-.37,0],12)
      r.coat(hoop,'brass')
      r.prop(hoop)
    }
    r.motion(({t,run,step,talk})=>{
      ear.rotation.y=s*(.11*sin(t*2+s)+run*.21*cos(step)+talk*.12+.21*inspect)
      ear.rotation.z=s*.125*sin(t*3+s)**9+.128*(.5+.5*sin(2.17*t+.59))**4
    })
  }
  const tail=r.joint('curl',[0,.362,-.245],r.body)
  const start=r.positions.length
  curvedTail(r,[[0,.362,-.245],[-.126,.263,-.593],[-.542,.198,-.788],
    [-.818,.331,-.736],[-.879,.548,-.624],[-.784,.616,-.54],[-.704,.559,-.512]],
    .046,.637,v=>v>.67 ? 0xffbd8f : rose)
  r.motion(({t,step,run})=>{tail.rotation.set(.09,.24*sin(3*t)+run*.15*cos(step),0)})
  r.at(r.head)
  r.lathe([[.926,.277,.268],[1.065,.391,.364,.047],[1.216,.427,.407,.072],
    [1.403,.389,.354,.041],[1.585,.271,.249,.025],[1.659,.001,.001,.014]],
    wash(fur,0xffd884,1.06,.513),24)
  r.coat(start,'fur')
  for(const s of sides)brightEye(r,s,'mouse',[s*.193,1.331,.394])
  const snout=r.positions.length
  r.oval([0,1.186,.431],[.194,.117,.089],ivory,undefined,14)
  r.coat(snout,'fur')
  const nose=r.positions.length
  r.oval([0,1.232,.514],[.064,.047,.043],0xa13d47)
  r.oval([.012,1.12,.509],[.036,.035,.019],0xfffbe4,undefined,10)
  r.coat(nose,'enamel')
  smile(r,1.15,.517,.107,.009)
  return r.finish(.68)
}

/** The forearm folds back under the chest. Keep the palm in model space
 * so the climbing grip and the equipped weapon follow the same target. */
function catPaw(r:Rig,s:number,front:boolean) {
  const x=s*(front ? .405 : .39), z=front ? .731 : -.515
  const start=r.positions.length, midnight=0x272540
  const diagonal=front ? s : -s
  const paw=front ? r.joint('hand.'+s,[x,.12,z],r.body.parent!)
    : plantedPaw(r,'boot.'+s,[x,.12,z],.797)
  r.motion(({run,step,action,punch,air,climb,t,talk})=>{
    if(climb!==undefined){
      const reach=diagonal*sin(climb), lift=max(0,diagonal*cos(climb))
      paw.position.set(x+s*.068*lift,(front ? 1.191 : .346)+(front ? .324 : .192)*reach,
        (front ? .551 : .363)-.199*lift)
      paw.rotation.set(front ? -1.19 : -.75,s*.125,-s*.17*lift)
      return
    }
    const lift=max(0,diagonal*sin(step))*run
    const reach=front ? action*(s*punch<0 ? .23 : 1) : 0
    const hook=front&&s>0 ? (1-run)*(1-action)*(1-air)*(.142*talk+.091*(.5+.5*sin(t*2.21-1))**6) : 0
    paw.position.set(x+s*(.075*air+.119*reach),.12+.137*lift+air*(front ? .317 : .206)+.776*reach+hook,
      z-diagonal*cos(step)*run*.293+air*(front ? .294 : -.241)+.561*reach+.072*diagonal*(1-run)+hook)
    paw.rotation.set(.286*lift-.916*reach-.24*air+hook*1.93,s*.092,-s*.84*hook)
  })
  if(front) {
    // A lifted palm can pass above the shoulder. Aim the bent sleeve
    // along that span instead of inverting the planted skin at the elbow.
    const arm=r.joint('foreleg.'+s,[x,.12,z],r.body.parent!)
    const span=new Vector3()
    r.lathe([[.089,.068,.071,z,x],[.202,.139,.146,z-.017,x],
      [.386,.146,.154,z-.079,x+s*.064],[.538,.17,.182,z-.088,x+s*.071],
      [.711,.201,.227,z-.053,x+s*.029],[.88,.192,.184,z,x],
      [1.007,.012,.014,z,x]],wash(midnight,0x45416e,.24,.637),16)
    r.motion(()=>{
      span.set(x,.147,.334).applyQuaternion(r.body.quaternion).add(r.body.position).sub(paw.position)
      arm.position.copy(paw.position)
      arm.rotation.set(Math.atan2(span.z,span.y),0,-Math.atan2(span.x,Math.hypot(span.y,span.z)))
      arm.scale.y=span.length()/.76
    })
  } else {
    r.lathe([[.078,.068,.082,z,x],[.193,.153,.164,z-.064,x],
      [.312,.158,.19,z-.122,x],[.51,.232,.276,z+.017,x],
      [.741,.257,.296,z+.062,x*.97],[.935,.177,.228,z+.03,x*.77],
      [1.016,.019,.021,z,x*.71]],wash(midnight,0x625889,.16,.73),16)
  }
  r.at(paw)
  r.oval([x,.117,z+.054],[.191,.117,.211],front ? 0xc66b37 : midnight)
  for(let i=-1;i<=1;i++) {
    const tx=x+.11*i, tz=z+.199-.034*i*i
    r.oval([tx,.102,tz],[.094,.101,.115],front ? 0xffbe65 : 0x42375d,undefined,10)
  }
  r.coat(start,'fur')
  if(front) {
    const hooks=r.positions.length
    for(let i=-1;i<=1;i++) {
      const tx=x+.11*i, tz=z+.199-.034*i*i
      const claw=r.joint('hook.'+s+'.'+i,[tx,.143,tz+.048],paw)
      r.lathe([[.043,.002,.003,tz+.169,tx],[.107,.027,.027,tz+.162,tx],
        [.154,.037,.055,tz+.117,tx],[.177,.016,.029,tz+.075,tx]],ivory,8)
      r.motion(({air,action,climb})=>{
        const catchHold=climb===undefined ? max(action,air) : .81+.19*s*sin(climb)
        claw.scale.z=.281+.81*catchHold
        claw.rotation.x=.23*catchHold
      })
    }
    r.coat(hooks,'enamel')
  }
  r.at(r.body)
}

/** A low-slung climber with a broad striped counterweight. */
export function catArt():Actor {
  const r=new Rig('cat',.656,1.325)
  const fur=0xf1ad58, dark=0x262642, indigo=0x504c79, moss=0x42b693, coral=0xff7151
  const body=r.positions.length
  r.lathe([[.354,.016,.023,-.147],[.425,.411,.655,-.194],[.652,.557,.875,-.184],
    [.92,.55,.809,-.183],[1.114,.492,.666,-.111],[1.276,.411,.435,.014],
    [1.398,.23,.221,.078]],wash(dark,indigo,.401,.799),24)
  r.coat(body,'fur')
  const sash=r.positions.length
  r.lathe([[.892,.57,.85,-.181],[.98,.557,.797,-.164],[1.037,.542,.76,-.14]],moss,24,1)
  r.oval([.49,.973,-.321],[.112,.111,.128],moss,undefined,10)
  r.lathe([[1.145,.497,.652,-.089],[1.192,.484,.589,-.047],[1.221,.46,.55,-.023]],0xbb4436,24,1)
  r.coat(sash,'cloth')
  const knot=r.positions.length
  r.rock([.556,.951,-.341],[.071,.099,.093],gold,[0,.27,.165])
  r.coat(knot,'brass')
  r.prop(sash)

  const tail=r.joint('balance',[0,.725,-.82],r.body)
  const root=r.bind!(0,0)[0]
  const brush=r.joint('plume',[-.909,.855,-1.133],tail)
  const tip=r.bind!(0,0)[0]
  r.bind=(_,v)=>[root,tip,smooth(.35,.84,v)]
  const stripe=r.positions.length
  curvedTail(r,[[0,.725,-.82],[-.156,.687,-1.143],[-.546,.673,-1.279],
    [-.914,.878,-1.119],[-1.021,1.188,-.937],[-.94,1.374,-.865],[-.766,1.397,-.821]],
    .147,.579,v=>v>.871 ? ivory : v<.227||v>.347&&v<.469||v>.604&&v<.723 ? dark : fur)
  r.coat(stripe,'fur')
  r.motion(({t,run,air,action,charge,step,climb})=>{
    const prowl=(1-air)*(1-.79*charge)*(1-.86*action)
    const pitch=.251*prowl+.033*run
    r.body.position.y-=.109*prowl+.07*run*sin(step)**2
    r.body.rotation.x+=pitch
    r.head.position.set(0,.669-.179*prowl,.189*prowl)
    r.head.rotation.x-=pitch+.056*run
    r.head.rotation.z+=.11*sin(t*2.21+.78)
    if(climb!==undefined){
      r.body.rotation.x=-.291
      r.body.rotation.y=.14*cos(climb)
      r.head.rotation.x=-.226
      r.head.rotation.z=.102*sin(climb+.56)
    }
    tail.rotation.set(-.095+.18*air,.124*sin(t*2)+.093*action,.104*cos(t*2.3))
    brush.rotation.set(.14*sin(t*2-.85),.24*sin(t*2-.68),-.13*cos(t*2.3-.61)-.21*run)
  })
  for(const s of sides) {
    catPaw(r,s,false)
    catPaw(r,s,true)
    const ear=r.joint('point.'+s,[s*.299,1.851,.047])
    const start=r.positions.length
    r.lathe([[1.771,.183,.159,.047,s*.292],[1.93,.198,.147,.052,s*.329],
      [2.103,.108,.091,.024,s*.423],[2.182,.036,.043,.021,s*.482],
      [2.193,.004,.006,.021,s*.489]],wash(fur,leather,2.016,.146),14)
    r.lathe([[1.862,.044,.027,.184,s*.333],[1.949,.117,.035,.165,s*.368],
      [2.124,.011,.015,.095,s*.451]],coral,12)
    r.coat(start,'fur')
    r.motion(({t,talk,action,run})=>{
      ear.rotation.z=s*(.21*sin(t*4+s)**9-.39*action-.137*talk-.16*run)
      ear.rotation.x=-.23*run-.12*action
    })
  }
  r.at(r.head)
  const face=r.positions.length
  r.lathe([[1.266,.116,.158,.091],[1.372,.431,.367,.11],[1.534,.566,.468,.11],
    [1.703,.542,.466,.098],[1.866,.449,.391,.071],[2.003,.289,.271,.051],
    [2.066,.001,.001,.048]],wash(0xc16c39,fur,1.306,.437),32)
  // A continuous indigo marking sweeps up at the temples. The cheek
  // remains a single surface through a blink or sideways glance.
  r.motif(face,dark,(x,y,z)=>{
    const u=Math.abs(x)
    return max(.186-z,Math.hypot((u-.249)*.68,y-1.706-.188*(u-.249))-.173)
  })
  for(const s of sides) {
    r.oval([s*.106,1.505,.534],[.156,.094,.073],ivory,[0,s*.243,s*.13])
    for(const j of sides)
      r.beam([s*.19,1.509,.56],[s*.614,1.518+j*.065,.452],.011,ivory,.002)
  }
  r.coat(face,'fur')
  for(const s of sides)brightEye(r,s,'cat',[s*.232,1.704,.524])
  const nose=r.positions.length
  r.lathe([[1.508,.003,.004,.605],[1.559,.064,.037,.597],
    [1.577,.043,.024,.594],[1.582,.002,.002,.591]],0x743344,12,1)
  r.coat(nose,'enamel')
  smile(r,1.47,.607,.095)
  return r.finish(.76)
}

/** A courier with long paired kicks and two independently folding ear tips. */
export function rabbitArt():Actor {
  const r=new Rig('rabbit',.677,1.258)
  const snow=0xffefce, honey=0xffcc79, rose=0xed8869, red=0xd4312b, blue=0x377d9b
  const jacket=r.positions.length
  r.lathe([[.316,.021],[.397,.353,.344,-.023],[.614,.478,.428,-.034],
    [.866,.445,.377],[1.117,.372,.342],[1.326,.293],[1.371,.022]],
    wash(0x25456a,blue,.49,.652),20)
  r.coat(jacket,'cloth')
  const scarf=r.positions.length
  r.lathe([[1.118,.376,.35],[1.148,.395,.369],[1.206,.383,.352],[1.242,.338,.309]],red,20,1)
  r.coat(scarf,'cloth')
  r.prop(scarf)
  const puff=r.joint('puff',[0,.555,-.341],r.body)
  const tail=r.positions.length
  r.oval([0,.581,-.502],[.217,.235,.223],snow,[-.43,0,0],16)
  r.coat(tail,'fur')
  let kick=0
  r.motion(({run,step,air,charge,t})=>{
    const spring=run*sin(step)
    kick=air*(.74+.24*sin(t*7.6))
    r.body.position.y+=.104*spring-.069*run*sin(step)**2-.039*charge
    r.body.rotation.x+=.191*run+.29*kick-.079*spring
    r.body.rotation.y+=.132*run*cos(step)
    r.head.rotation.x-=.179*run+.27*kick
    puff.rotation.x=.31*spring+.46*air
  })
  r.at(r.body)
  const bag=r.positions.length
  r.beam([-.219,1.179,.265],[.217,.719,.397],.044,leather)
  r.oval([.224,.7,.365],[.218,.169,.099],leather,[0,.38,-.12])
  r.oval([.237,.757,.432],[.198,.106,.056],0xb56836,[0,.38,-.12])
  r.coat(bag,'leather')
  const seal=r.positions.length
  r.oval([.251,.718,.478],[.057,.059,.021],red,[0,.38,0],10)
  r.coat(seal,'enamel')
  r.prop(bag)
  for(const s of sides) {
    const x=s*.256
    const foot=plantedPaw(r,'boot.'+s,[x,.118,-.063],.671)
    const leg=r.positions.length
    r.lathe([[.09,.067,.098,-.082,x],[.214,.138,.151,-.147,x],
      [.334,.18,.209,-.127,x],[.506,.244,.293,-.051,x*1.089],
      [.707,.194,.206,-.058,x*1.13],[.797,.014,.018,-.072,x]],
      wash(honey,snow,.15,.44),16)
    r.at(foot)
    r.oval([x,.126,.047],[.189,.123,.368],snow,[0,s*.132,0],16)
    for(const k of sides)r.oval([x+k*.074,.105,.317],[.089,.093,.111],honey,undefined,10)
    r.coat(leg,'fur')
    const sole=r.positions.length
    r.oval([x,.058,.071],[.164,.057,.326],0xcf5c48,[0,s*.132,0],14)
    r.coat(sole,'leather')
    r.motion(({run,step,air,charge})=>{
      const phase=step+s*.112
      const lift=run*max(0,sin(phase))
      foot.position.set(x+s*(.076*charge+.051*air),.118+.218*lift+.477*kick+.09*air,
        -.063-.274*run*cos(phase)-.675*kick+.051*charge+s*.068*air)
      foot.rotation.set(.493*lift+1.623*kick,s*.089*air,s*.163*kick)
    })
    const hand=mitten(r,s,[s*.34,1.069,.033],[s*.414,.791,.237],.132,blue,snow)
    const elbow=hand.parent!, shoulder=elbow.parent!
    r.motion(({air,run,action,talk})=>{
      shoulder.rotation.x-=(.739*air+.323*run)*(1-action)
      shoulder.rotation.z-=s*(.158+.26*air)*(1-action)
      elbow.rotation.x-=(.38+.197*talk)*(1-action)
      hand.rotation.z=-s*.263
    })

    const ear=r.joint('sail.'+s,[s*.15,1.799,0])
    const base=r.bind!(0,0)[0]
    const length=s>0 ? .828 : .767
    const fold=r.joint('fold.'+s,[s*.235,1.786+length*.57,s>0 ? .051 : -.125],ear)
    const tip=r.bind!(0,0)[0]
    r.bind=(_,v)=>[base,tip,smooth(.39,.82,v)]
    const start=r.positions.length
    r.rings(16,20,(v,_,a)=>{
      const width=.17*sin(Math.PI*v)**.51*(.649+.565*v)
      const dx=sin(a), front=cos(a)
      const cup=front>0 ? .419*front**6 : 0
      return [s*(.131+.156*v+(s>0 ? .087 : .143)*v*v)+width*dx,
        1.786+length*v,(s>0 ? .161 : -.391)*v*v+width*(.707*front-cup)]
    },(_,__,___,v,u)=>v>.218&&v<.959&&(u<.161||u>.839)
      ? (v>.67 ? rose : 0xffb289) : v<.28 ? honey : snow)
    r.coat(start,'fur')
    if(s<0) {
      r.at(ear)
      const tie=r.positions.length
      r.oval([-.217,2.101,-.053],[.159,.049,.102],red,[-.301,0,.282])
      r.coat(tie,'cloth')
      const stud=r.positions.length
      r.oval([-.363,2.065,-.037],[.057,.061,.051],gold,undefined,10)
      r.coat(stud,'brass')
      r.prop(tie)
    }
    r.motion(({t,step,run,air,charge})=>{
      const droop=.5+.5*sin(2.48*t+s)
      ear.rotation.set(-.064*sin(2*t+s)-run*(1.032+.14*sin(step+s*.38))-1.055*air-.424*charge,
        s*.12*sin(2*t+s),.069*cos(3*t+s)-s*(.233*air+.211*run+.14*charge))
      // The heel sweeps back on push-off. The soft tip trails through
      // takeoff and springs forward later in the bound.
      fold.rotation.x=-.23*droop-.37*run*sin(step-.89)-.47*smooth(.02,.54,air)+.22*kick-.51*charge
      fold.rotation.z=-s*(.083+.272*droop**4+.144*run)
    })
    const ribbon=r.joint('streamer.'+s,[0,1.184,-.281],r.body)
    const silk=r.positions.length
    r.rings(10,8,(v,_,a)=>{
      const width=.028+.068*sin(Math.PI*v)**.56
      return [s*(.032+.298*v)+width*sin(a),1.184-.222*v+.063*sin(5*v+s)+.025*cos(a),
        -.263-(s>0 ? .9 : .697)*v]
    },s<0 ? red : 0xfd582c)
    r.coat(silk,'cloth')
    r.prop(silk)
    r.motion(({t,air,run,step})=>{
      ribbon.rotation.x=.132*sin(t*4+s)+.194*air+run*(.313+.125*cos(step+s))
      ribbon.rotation.y=.083*sin(t*4+s)-s*.112
    })
  }
  r.at(r.head)
  const face=r.positions.length
  r.lathe([[1.179,.166,.161],[1.302,.399,.349,.048],[1.472,.487,.431,.067],
    [1.704,.435,.386,.032],[1.894,.275,.262,.021],[1.957,.001,.001,.018]],
    wash(honey,snow,1.278,.384),24)
  for(const s of sides) {
    r.oval([s*.279,1.473,.406],[.078,.039,.026],rose,[0,s*.597,0],10)
    r.oval([s*.071,1.454,.466],[.118,.084,.059],0xfff7df,[0,s*.177,s*.092],12)
  }
  r.coat(face,'fur')
  for(const s of sides)brightEye(r,s,'rabbit',[s*.209,1.621,.412])
  const nose=r.joint('twitch',[0,1.517,.505])
  const start=r.positions.length
  r.lathe([[1.472,.002,.003,.524],[1.514,.059,.036,.519],
    [1.542,.048,.026,.51],[1.549,.003,.004,.506]],0xa94c4a,12,1)
  r.coat(start,'enamel')
  r.motion(({t})=>{nose.position.y=.259+.013*sin(t*16)*sin(t*2)**4})
  smile(r,1.42,.522,.09)
  return r.finish(.79)
}
