import { CatmullRomCurve3, Vector3 } from 'three'
import { smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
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

/** One ear takes the offer seriously. The smirk arrives a beat late. */
export function mouseArt():Actor {
  const r=new Rig('mouse',.423,.963)
  const fur=0xda985a, rose=0xe89172, plum=0x6c214b
  const coat=r.positions.length
  const body=r.bind!(0,0)[0]
  r.at(r.head)
  const head=r.bind!(0,0)[0]
  // Share the neckline so a deep lean never exposes a separate chin ball.
  r.bind=y=>[body,head,smooth(.827,1.16,y)]
  const cloth=wash(plum,0xb84249,.32,.605),skin=wash(fur,0xffda8c,1.04,.57)
  r.lathe([[.207,.04],[.279,.363,.351],[.51,.478,.439],
    [.743,.469,.429,.012],[.951,.445,.412,.034],
    [1.035,.443,.407,.044],[1.048,.441,.406,.045],
    [1.181,.441,.413,.06],[1.31,.419,.375,.061],
    [1.46,.355,.319,.037],[1.578,.242,.217,.018],[1.65,.001,.001,.012]],
    (x,y)=>y<1.042?cloth(x,y):skin(x,y),24)
  r.coat(coat,'cloth')
  let collar=coat
  while(r.positions[collar+1]<1.042)collar+=3
  r.coat(collar,'fur')
  r.at(r.body)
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

  let listen=0,inspect=0,squint=0,deal=0
  r.motion(({t,step,run,talk,air,action,charge})=>{
    const still=(1-run)*(1-air)*(1-action)*(1-charge)
    const beat=t%3.72
    listen=still*smooth(0,.18,beat)*(1-smooth(.98,1.32,beat))
    inspect=still*smooth(.27,.59,beat)*(1-smooth(1.14,1.55,beat))
    squint=still*smooth(.34,.49,beat)*(1-smooth(1.32,1.46,beat))
    deal=still*smooth(.7,.87,beat)*(1-smooth(1.59,2.01,beat))
    r.body.position.x=.112*inspect+.073*run*sin(step)
    r.body.rotation.z-=.113*inspect+.10*run*sin(step)
    r.body.rotation.x+=.193*inspect
    r.head.rotation.z+=.051+.08*talk-.201*inspect+.097*deal
    r.head.rotation.y+=.195*listen-.085*deal
    r.head.rotation.x+=.123*inspect-.137*deal
  })
  for(const s of sides) {
    const x=s*.235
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
    const elbow=hand.parent!,arm=elbow.parent!
    r.motion(({run,step,talk,action,air})=>{
      const pose=s>0 ? .12+1.11*inspect : 1.63+.32*listen-.26*talk
      const rest=(1-action)*(1-air)*(1-run)
      elbow.rotation.x-=pose*rest
      elbow.rotation.y=-s*(.45*run*(1-s*cos(step))+.18*rest)
      if(s>0) {
        // Angle the lens past the cheek, including on the inward arm swing.
        hand.rotation.x+=(.19+1.21*inspect)*rest
        hand.rotation.z=-.46*rest-.62*run
      } else {
        arm.rotation.x-=.48*rest*(1-talk)
        hand.rotation.x+=1.4*rest
      }
    })
    const ear=mouseEar(r,s,fur,rose)
    const {lid,gaze}=appraisingEye(r,s)
    r.motion(({t,step,run,talk,air,charge,action,climb})=>{
      const beat=s*sin(step)
      const perk=s>0 ? -.71*listen+.36*deal : .44*listen-.49*deal
      ear.rotation.set(-.39*run-.53*air+.21*inspect,
        s*(.21+.39*run+.19*beat*run+.49*charge+(s>0 ? .34 : -.26)*listen),
        s*(perk-.26*action-.31*air+(.34*beat-.31*s)*run*(1-action)+.09*talk+.046*sin(3*t+s)),'ZXY')
      const blink=1-smooth(.028,.109,Math.abs(t%3.72-2.68))
      const narrow=s>0 ? .77*squint : .17*listen
      lid.rotation.set(-.31,s*.51,s*(.065-.18*squint),'YXZ')
      lid.scale.y=(1-.89*blink)*(1-narrow-.12*action+.13*talk)
      gaze.position.set(.031*listen-.027*deal-.013*sin(2*t),
        climb!==undefined ? .017 : -.014*inspect-.008*run+.012*air,0)
    })
  }
  const tail=r.joint('curl',[0,.362,-.245],r.body)
  const start=r.positions.length
  curvedTail(r,[[0,.362,-.245],[-.126,.263,-.593],[-.542,.198,-.788],
    [-.818,.331,-.736],[-.879,.548,-.624],[-.784,.616,-.54],[-.704,.559,-.512]],
    .046,.637,v=>v>.67 ? 0xffbd8f : rose)
  r.motion(({t,step,run})=>{tail.rotation.set(.09,.24*sin(3*t)+run*.15*cos(step),0)})
  r.coat(start,'fur')
  const jaw=r.joint('mouth',[0,1.16,.476])
  const line=r.positions.length
  // Pin both dimples to the cheek as the middle twists and opens.
  const mouth=r.bind!(0,0)[0],rest=jaw.position.y
  r.bind=(_,v)=>[mouth,head,(2*v-1)**2]
  r.rings(12,8,(v,_,a)=>{
    const x=2*v-1,d=.015*(1-x**8)
    return [.139*x,1.16+.022*x*x+.01*x+d*cos(a),.476-.024*x*x+d*sin(a)]
  },ink)
  r.coat(line,'ink')
  r.motion(({talk,action})=>{
    jaw.position.y=rest+.004*deal-.023*talk
    jaw.rotation.z=.329*deal+.148*action
    jaw.scale.y=1+1.24*talk
  })
  return r.finish(.68)
}

/** The lip stops short of the skull. Only the back of the shell extends
 * down the diagonal to form the hinge, even when the ear turns edge on. */
function mouseEar(r:Rig,s:number,fur:number,rose:number) {
  const ear=r.joint('fan.'+s,[s*.356,1.491,.014])
  const fan=r.positions.length
  const bowl=[[0,-.063],[.124,-.039],[.195,.012],[.219,.073],
    [.241,.096],[.262,.067],[.268,.011],[.23,-.077],[.145,-.119],[0,-.137]]
  const lining=wash(rose,0xa34441,1.58,.27)
  r.rings(bowl.length-1,24,(v,_,a)=>{
    const [radius,z]=bowl[Math.round(v*(bowl.length-1))]
    const dx=sin(a)*radius,dy=cos(a)*radius
    const root=smooth(.095,.225,-s*.805*dx-.593*dy)*smooth(.48,.78,v)
    return [s*(.59-.147*root)+dx,1.664+dy-.11*root,.014+z+.055*root]
  },(x,y,_,v)=>v<.36 ? lining(x,y) : v<.5 ? 0xffd58a : fur)
  r.coat(fan,'fur')
  if(s<0) {
    const hoop=r.positions.length
    r.ring([-.647,1.362,.039],.063,.016,gold,[0,-.37,0],12)
    r.coat(hoop,'brass')
    r.prop(hoop)
  }
  return ear
}

/** A flat upper lid cuts across an ink drop. The whole mark can dart
 * sideways along the tangent of the cheek before the head follows. */
function appraisingEye(r:Rig,s:number) {
  const x=s*.219,y=1.329,z=.37
  const lid=r.joint('blink.'+s,[x,y,z])
  const gaze=r.joint('gaze.'+s,[x,y,z],lid)
  const eye=r.positions.length
  const cup=[[0,.022],[.79,.019],[1,.011],[1.04,-.035]]
  r.rings(cup.length-1,16,(v,_,a)=>{
    const [size,d]=cup[Math.round(v*(cup.length-1))]
    return [x+.074*size*sin(a),y+.073*size*Math.min(.43,cos(a)),z+d]
  },ink)
  r.coat(eye,'ink')
  return {lid,gaze}
}

/** One long stare, a paw creeping off the ground, then a very undignified
 * lunge. The wrist and eyes use the same beat even when the frame rate drops. */
function catStalk(r:Rig) {
  const beat={lean:0,reach:0,startle:0,glance:0}
  r.motion(({t,air,action,run,charge,climb,talk})=>{
    const idle=climb===undefined ? (1-air-run)*(1-action)*(1-charge)*smooth(.11,0,talk) : 0
    const phase=t%4
    beat.glance=2*(smooth(1.5,1.61,phase)-smooth(3.23,3.43,phase))-1
    beat.lean=idle*(smooth(1.64,1.99,phase)-smooth(2.53,2.78,phase))
    beat.reach=idle*(smooth(2.04,2.2,phase)-smooth(2.62,3,phase))
    beat.startle=idle*(smooth(2.38,2.49,phase)-smooth(2.66,2.93,phase))
  })
  return beat
}

/** The paw stays in model space for the climbing grip and weapon socket.
 * Bend the elbow out to the side of the sunken chest. */
function catPaw(r:Rig,s:number,front:boolean,beat:ReturnType<typeof catStalk>) {
  const x=s*(front ? .459 : .382), z=front ? .835 : -.563
  const diagonal=front ? s : -s
  const paw=front ? r.joint('hand.'+s,[x,.125,z],r.body.parent!)
    : plantedPaw(r,'boot.'+s,[x,.125,z],.899)
  r.motion(({run,step,action,punch,air,climb,talk})=>{
    if(climb!==undefined){
      const reach=diagonal*sin(climb), lift=max(0,diagonal*cos(climb))
      paw.position.set(x+s*.068*lift,(front ? 1.191 : .346)+(front ? .324 : .192)*reach,
        (front ? .63 : .363)-.199*lift)
      paw.rotation.set(front ? -1.19 : -.75,s*.125,-s*.17*lift)
      return
    }
    const lift=max(0,diagonal*sin(step))*run
    const strike=front&&s*punch>=0 ? action : 0
    const lead=front&&s>0
    const swipe=lead ? beat.reach : 0
    const curl=lead ? .128*beat.lean+.148*talk : 0
    paw.position.set(x+s*(.075*air+.235*strike)-.205*swipe,
      .125+.154*lift+air*(front ? .317 : .206)+.694*strike+curl+.089*swipe,
      z-diagonal*cos(step)*run*.285+air*(front ? .294 : -.241)+1.014*strike
        +.09*diagonal*(1-run)*(1-action)+.836*swipe-.35*curl)
    paw.rotation.set(.245*lift-.161*strike-.24*air+1.72*curl-.39*swipe,
      s*.078-.29*swipe-.21*s*strike,-s*.84*curl)
  })
  const start=r.positions.length
  if(front) {
    const arm=r.joint('foreleg.'+s,[x,.125,z],r.body.parent!)
    const span=new Vector3()
    r.lathe([[.092,.08,.09,z,x],[.204,.135,.147,z-.016,x],
      [.37,.143,.141,z-.078,x+s*.102],[.536,.167,.158,z-.121,x+s*.131],
      [.698,.19,.22,z-.075,x+s*.05],[.841,.17,.188,z,x-s*.024],
      [.929,.015,.018,z,x-s*.081]],wash(0xfbc981,0xcd662e,.19,.56),16)
    r.motion(()=>{
      span.set(s*.331,.174,.312).applyQuaternion(r.body.quaternion).add(r.body.position).sub(paw.position)
      arm.position.copy(paw.position)
      arm.rotation.set(Math.atan2(span.z,span.y),0,-Math.atan2(span.x,Math.hypot(span.y,span.z)))
      arm.scale.y=span.length()/.74
    })
  } else {
    r.lathe([[.082,.066,.079,z,x],[.175,.122,.142,z-.069,x],
      [.298,.134,.166,z-.181,x],[.455,.182,.219,z-.088,x],
      [.667,.25,.302,z+.086,x],[.884,.274,.337,z+.064,x*.91],
      [1.064,.209,.229,z+.026,x*.79],[1.166,.018,.023,z,x*.68]],
      wash(0xa14927,0xfba64c,.16,.88),16)
  }
  r.at(paw)
  const spread=front ? .137 : .093
  r.oval([x,.127,z+.064],front ? [.222,.124,.217] : [.157,.113,.189],
    wash(ivory,0xf3ae57,.075,.18))
  r.coat(start,'fur')
  for(let i=-1;i<=1;i++) {
    const toe=r.positions.length
    const tx=x+spread*i, tz=z+.218-.043*i*i
    r.oval([tx,.098,tz],front ? [.113,.097,.134] : [.081,.093,.092],
      ivory,[0,.19*i,0],10)
    r.coat(toe,'fur')
    if(front) {
      const hooks=r.positions.length
      const claw=r.joint('hook.'+s+'.'+i,[tx,.115,tz+.037],paw)
      r.lathe([[.049,.002,.003,tz+.219,tx],[.119,.024,.034,tz+.193,tx],
        [.157,.03,.056,tz+.142,tx],[.17,.011,.031,tz+.091,tx]],0xffdfa1,12,1)
      r.motion(({air,action,climb,punch})=>{
        const catchHold=climb===undefined ? max(s*punch<0 ? 0 : action,air,s>0 ? beat.reach : 0)
          : .81+.19*s*sin(climb)
        claw.scale.set(1,.49+.51*catchHold,.157+.89*catchHold)
        claw.rotation.x=.15*catchHold
      })
      r.coat(hooks,'enamel')
      r.at(paw)
    }
  }
  r.at(r.body)
}

/** Flat upper lids over a scalloped lower rim. Keep the pupil mobile
 * inside fixed corners as the eye goes from a slit to a startled oval. */
function catEye(r:Rig,s:number,beat:ReturnType<typeof catStalk>) {
  const x=s*.267,y=1.671,z=.546
  const lid=r.joint('blink.'+s,[x,y,z])
  const rim=r.bind!(0,0)[0]
  const gaze=r.joint('gaze.'+s,[x,y,z],lid)
  const pupil=r.bind!(0,0)[0]
  const eye=r.positions.length
  const bands=[[0,0,.035],[.024,.051,.034],[.036,.057,.031],
    [.122,.065,.02],[.136,.072,.016],[.151,.09,.005],[.162,.096,-.061]]
  r.bind=(_,v)=>[pupil,rim,smooth(.29,.64,v)]
  r.rings(bands.length-1,20,(v,_,a)=>{
    const [w,h,d]=bands[Math.round(v*(bands.length-1))]
    const u=sin(a),up=cos(a)
    return [x+w*u,y+h*(up>0 ? .54*up**.55 : up)*(1-.28*u*u),z+d-.018*u*u]
  },(_,py,__,v)=>v<.32||v>.62 ? ink : py>y ? 0x638536 : 0xd2ed78)
  r.at(gaze)
  r.oval([x-.011,y+.012,z+.035],[.011,.013,.005],ivory,undefined,6)
  r.coat(eye,'glass')
  r.motion(({t,air,run,action,climb,talk})=>{
    const blink=1-smooth(.027,.132,Math.abs(t%4-3.13))
    lid.rotation.set(-.21,s*.391,s*.115,'YXZ')
    lid.scale.y=(1-.944*blink)*(1.145-.32*beat.lean+.81*beat.startle-.18*action+.22*talk)
    gaze.position.set(-s*.01+.03*beat.glance,climb!==undefined ? .011 : .006*air-.007*run,-.024*blink)
    gaze.scale.x=1+1.23*beat.startle+.32*talk
  })
  r.at(r.head)
}

/** A folded rim around a recessed ear. The inside and the back share
 * the same triangular outline even in the eight-sided compact cup. */
function catEar(r:Rig,s:number,beat:ReturnType<typeof catStalk>) {
  const ear=r.joint('point.'+s,[s*.344,1.858,.067])
  const start=r.positions.length
  const folds=[[0,.097,0x9d4530],[.51,.132,0xcf5c40],[.74,.161,0xff9263],
    [.8,.183,0xffda92],[1,.142,0xf4a34c],[.92,.008,0xb7552d],[0,-.089,0xc76a34]]
  r.rings(folds.length-1,16,(v,_,a)=>{
    const [size,d]=folds[Math.round(v*(folds.length-1))]
    const up=cos(a), side=sin(a)
    return [s*(.41+.12*size*up)+.187*size*side*(1-.74*up),
      1.963+size*(.264*up+.029*up**2),
      d-(d-.051)*max(0,up*size)**2-s*.065*side*size]
  },(_,y,__,v)=>y>2.121 ? leather : folds[Math.round(v*(folds.length-1))][2])
  r.coat(start,'fur')
  r.motion(({t,action,run,talk})=>{
    ear.rotation.z=s*(.16*sin(t*4+s)**11-.34*action+.14*run-.24*beat.lean+.31*beat.startle-.125*talk)
    ear.rotation.x=-.1*run-.21*action-.26*beat.lean
  })
  r.at(r.head)
}

/** A ginger tabby trying very hard to be invisible. */
export function catArt():Actor {
  const r=new Rig('cat',.656,1.325)
  const beat=catStalk(r)
  const ginger=0xffac4e, tabby=0x9d4228, moss=0x42b693
  const body=r.positions.length
  const coat=wash(0xd16a30,ginger,.34,.76)
  r.lathe([[.29,.001,.001,.133],[.357,.362,.674,.033],[.547,.51,.94,-.089],
    [.805,.55,.914,-.176],[1.051,.508,.829,-.191],[1.236,.435,.677,-.224],
    [1.338,.31,.484,-.349],[1.392,.001,.001,-.435]],
    (x,y,z)=>z>.401&&Math.abs(x)<.331 ? ivory : coat(x,y),24)
  r.coat(body,'fur')
  r.at(r.head)
  const face=r.positions.length
  const cheeks=wash(ivory,ginger,1.448,.163)
  r.lathe([[1.236,.001,.001,.206],[1.305,.314,.303,.209],[1.426,.532,.441,.163],
    [1.546,.629,.487,.119],[1.666,.616,.48,.102],[1.834,.541,.412,.075],
    [1.971,.363,.29,.068],[2.031,.003,.006,.059]],cheeks,32)
  r.coat(face,'fur')
  // Narrow the mask into sweeps from the eye corners and a tabby brow.
  // Carry the same pigment down the arch of the spine.
  r.motif(body,tabby,(x,y,z)=>{
    const u=Math.abs(x)
    const temple=max(.31-u,.093-z,Math.abs(y-1.666-.32*(u-.31))-.066)
    const stripe=max(.437-u,.077-z,Math.abs(y-1.557-.269*(u-.437))-.042)
    const brow=max(1.786+.36*u-y,u-.056-.44*(y-1.787))
    const back=max(y-1.44,z+.146,1.026-y,u-.168+.191*Math.abs(z+.464))
    return Math.min(temple,stripe,brow,back)
  })
  r.at(r.body)
  const sash=r.positions.length
  r.lathe([[.899,.567,.914,-.179],[.982,.556,.887,-.187],[1.046,.534,.852,-.19]],moss,24,1)
  r.oval([.508,.973,-.321],[.112,.111,.128],moss,undefined,10)
  r.lathe([[1.134,.501,.797,-.205],[1.17,.486,.768,-.211],[1.2,.473,.741,-.218]],0xbb4436,24,1)
  r.coat(sash,'cloth')
  const knot=r.positions.length
  r.rock([.58,.951,-.341],[.071,.099,.093],gold,[0,.27,.165])
  r.coat(knot,'brass')
  r.prop(sash)

  const tail=r.joint('balance',[0,.867,-.911],r.body)
  const root=r.bind!(0,0)[0]
  const brush=r.joint('plume',[-1.151,.838,-1.395],tail)
  const tip=r.bind!(0,0)[0]
  r.bind=(_,v)=>[root,tip,smooth(.35,.82,v)]
  const stripe=r.positions.length
  curvedTail(r,[[0,.867,-.911],[-.217,.75,-1.275],[-.669,.662,-1.461],
    [-1.151,.838,-1.395],[-1.375,1.175,-1.293],[-1.327,1.493,-1.19],[-1.102,1.546,-1.164]],
    .099,.436,v=>{
      if(v>.888)return ivory
      return v>.394&&v<.48||v>.567&&v<.644||v>.73&&v<.818 ? tabby : ginger
    })
  r.coat(stripe,'fur')
  r.motion(({t,run,air,action,charge,step,climb})=>{
    const prowl=(1-air)*(1-.79*charge)*(1-.72*action)
    const pitch=.255*prowl-.153*run+.053*beat.lean
    r.body.position.y-=.068*prowl+.087*run*sin(step)**2
    r.body.rotation.x+=pitch
    r.head.position.set(-.083*beat.lean,.576-.424*prowl+.13*run+.092*beat.startle,.264+.271*prowl+.094*beat.lean)
    r.head.rotation.x-=pitch+.059*run+.067+.098*beat.startle
    r.head.rotation.z+=.105-.265*beat.lean+.183*beat.startle
    r.head.rotation.y+=.112*beat.lean
    if(climb!==undefined){
      r.body.rotation.x=-.291
      r.body.rotation.y=.14*cos(climb)
      r.head.rotation.x=-.226
      r.head.rotation.z=.102*sin(climb+.56)
    }
    tail.rotation.set(-.177+.18*air,.103*sin(t*2)+.093*action,.041*cos(t*2.3)-.424*beat.startle+.094*run)
    brush.rotation.set(.116*sin(t*2-.85),.147*sin(t*2-.68),-.11*cos(t*2.3-.61)+.193*run+.79*beat.startle)
  })
  for(const s of sides) {
    catPaw(r,s,false,beat)
    catPaw(r,s,true,beat)
    catEar(r,s,beat)
  }
  r.at(r.head)
  const muzzle=r.positions.length
  for(const s of sides) {
    r.oval([s*.118,1.496,.573],[.182,.099,.086],ivory,[0,s*.246,s*.127])
    for(let j=-1;j<=1;j++)
      r.beam([s*.216,1.503+.024*j,.609],[s*(.84-.045*j*j),1.508+.144*j,.424],.013,ivory,.003,5)
  }
  r.coat(muzzle,'fur')
  for(const s of sides)catEye(r,s,beat)
  const nose=r.positions.length
  r.lathe([[1.507,.003,.004,.646],[1.556,.066,.04,.639],
    [1.576,.046,.029,.634],[1.58,.002,.002,.629]],0x562530,12,1)
  r.coat(nose,'enamel')
  smile(r,1.455,.663,.097,.008)
  return r.finish(.76)
}

/** A courier with long paired kicks and two independently folding ear tips. */
export function rabbitArt():Actor {
  const r=new Rig('rabbit',.677,1.258)
  const snow=0xfff9ed, shade=0xe4c6bb, red=0xd52f26
  // One outline from the seat to the crown. Turn the face above the
  // shoulders without a seam at the neck when the trunk tips into a dash.
  const trunk=r.bind!(0,0)[0]
  r.at(r.head)
  const skull=r.bind!(0,0)[0]
  r.bind=y=>[trunk,skull,smooth(.959,1.403,y)]
  r.lathe([[.161,.001],[.197,.296,.31,-.021],[.279,.472,.442,-.02],
    [.447,.568,.515,-.008],[.628,.58,.542,.016],[.856,.528,.49,.014],
    [1.072,.441,.404,.004],[1.19,.401,.37,.018],[1.303,.446,.411,.05],
    [1.455,.506,.458,.064],[1.611,.481,.438,.058],[1.771,.39,.359,.04],
    [1.891,.233,.218,.026],[1.94,.001,.001,.021]],wash(shade,snow,.201,.561),28)
  const puff=r.joint('puff',[0,.472,-.439],r.body)
  r.oval([0,.511,-.539],[.183,.178,.166],snow,[-.33,0,0],16)
  r.coat(0,'fur')

  // Gather with both feet under the belly, then throw the heels back
  // together. The stare stays level through the whole bound.
  let launch=0,flight=0,gather=0,takeoff=0,last=0,trail=0
  r.motion(({t,step,run,air,charge})=>{
    gather=run*max(0,-cos(step))**2
    launch=run*smooth(.04,.934,-sin(step))
    // The air pose has no jump counter. Bunch the heels once between
    // two pushes, timed from lift-off even if the player jumped at rest.
    if(air<.15)takeoff=t
    const recoil=1-smooth(.018,.149,Math.abs(t-takeoff-.303))
    flight=air*(.97-.475*recoil)
    trail=max(air+run,trail*Math.exp(-6*(t-last)))
    last=t
    const drive=launch+flight
    const lean=.51*run+.48*launch+1.033*flight+.21*charge
    r.body.position.y+=.086*drive-.116*gather-.058*run*sin(step)**2
    r.body.rotation.x+=lean
    r.body.rotation.y+=.165*run*cos(step)
    r.head.rotation.x-=lean+.164*air+.182*charge
    r.head.position.z=.189*drive+.052*run
    r.head.position.y=.581+.131*drive-.085*gather
    puff.rotation.x=.56*drive-.31*gather
  })

  r.at(r.body)
  const scarf=r.positions.length
  r.lathe([[1.089,.438,.411,.01],[1.112,.456,.429,.012],
    [1.188,.44,.408,.019],[1.223,.403,.373,.021]],red,20,1)
  r.coat(scarf,'cloth')
  const bag=r.positions.length
  r.beam([-.211,1.16,.369],[.012,.868,.513],.036,leather)
  r.beam([.012,.868,.513],[.124,.518,.536],.036,leather)
  r.oval([.107,.522,.545],[.198,.146,.079],leather,[0,.32,-.105])
  r.oval([.123,.568,.604],[.179,.092,.048],0xb56836,[0,.32,-.105])
  r.coat(bag,'leather')
  const stamp=r.positions.length
  r.oval([.137,.526,.648],[.051,.053,.019],red,[0,.32,0],10)
  r.coat(stamp,'enamel')
  r.prop(scarf)
  for(const s of sides) {
    const ribbon=r.joint('streamer.'+s,[0,1.154,-.354],r.body)
    const silk=r.positions.length
    r.rings(7,12,(v,_,a)=>{
      const width=.028+.068*sin(Math.PI*v)**.56
      return [s*(.032+.298*v)+width*sin(a),1.154-.222*v+.063*sin(5*v+s)+.025*cos(a),
        -.354-(s>0 ? .82 : .624)*v]
    },s<0 ? red : 0xfd582c)
    r.coat(silk,'cloth')
    r.prop(silk)
    r.motion(({t,air,run,step})=>{
      ribbon.rotation.x=.132*sin(t*4+s)-.61*air-run*(.246+.214*launch-.125*cos(step+s))
      ribbon.rotation.y=.083*sin(t*4+s)-s*.112
    })
    courierHeel(s)
    courierPaw(s)
    courierEar(s)
    courierEye(s)
  }

  // A dry, slightly off-centre smile. The corners stay pinned while
  // speaking. No change of expression when the feet leave the ground.
  const twitch=r.joint('twitch',[0,1.439,.522])
  const jaw=r.joint('mouth',[0,1.439,.522],twitch)
  const lip=r.bind!(0,0)[0]
  const start=r.positions.length
  r.bind=(_,v)=>[lip,skull,(2*v-1)**2]
  r.rings(12,6,(v,_,a)=>{
    const x=2*v-1, d=.014*Math.sqrt(1-x**8)
    return [.139*x,1.439+.021*x*x+.009*x+d*cos(a),.522-.018*x*x+d*sin(a)]
  },ink)
  r.coat(start,'ink')
  r.motion(({t,talk})=>{
    twitch.position.y=.181+.009*sin(18*t)*max(0,sin(2*t))**8
    jaw.scale.y=1+2.43*talk
    jaw.position.y=-.023*talk
  })
  return r.finish(.79)

  function courierHeel(s:number) {
    const x=s*.318
    const foot=plantedPaw(r,'boot.'+s,[x,.092,-.023],.598)
    const leg=r.positions.length
    r.lathe([[.061,.071,.077,-.023,x],[.134,.131,.145,-.056,x],
      [.247,.223,.232,-.063,x*1.08],[.388,.263,.269,-.037,x*1.12],
      [.523,.217,.207,-.044,x*1.08],[.64,.015,.02,-.038,x*.93]],
      wash(shade,snow,.081,.244),16)
    r.at(foot)
    // Paint the pink directly into the underside, inside the rolled edge.
    r.lathe([[.002,.001,.001,.046,x],[.003,.103,.151,.05,x],
      [.014,.145,.203,.05,x],[.026,.162,.224,.049,x],
      [.064,.193,.255,.051,x],[.112,.196,.25,.045,x],
      [.158,.16,.205,.019,x],[.183,.08,.123,-.014,x],[.192,.001,.001,-.022,x]],
      (_,y)=>y<.02?0xf48682:snow,20,1)
    r.coat(leg,'fur')
    r.motion(({step,run,air,charge})=>{
      const kick=launch+flight
      const reach=run*max(0,sin(step))
      foot.position.set(x+s*(.066*charge+.051*air+.054*gather),
        .092+.48*launch+.556*flight+.083*air+.115*reach,
        -.023+.342*reach-.872*launch-1.033*flight+.041*charge+s*.051*air)
      foot.rotation.set(1.511*kick-.299*reach,s*(.252-.18*kick),s*.135*kick)
    })
  }

  function courierPaw(s:number) {
    const arm=r.joint('arm.'+s,[s*.348,1.069,.166],r.body)
    const upper=r.bind!(0,0)[0]
    const elbow=r.joint('elbow.'+s,[s*.416,.876,.403],arm)
    const lower=r.bind!(0,0)[0]
    const hand=r.joint('hand.'+s,[s*.359,.744,.547],elbow)
    const palm=r.bind!(0,0)[0]
    const start=r.positions.length
    r.bind=y=>y>.876 ? [lower,upper,smooth(.876,1.018,y)] : [palm,lower,smooth(.744,.876,y)]
    r.lathe([[.6,.001,.001,.524,s*.322],[.627,.081,.089,.539,s*.341],
      [.722,.119,.124,.548,s*.359],[.809,.123,.132,.492,s*.389],
      [.876,.134,.146,.403,s*.416],[.981,.143,.158,.291,s*.414],
      [1.071,.108,.138,.197,s*.371],[1.139,.021,.025,.146,s*.33]],
      wash(0xe7c7bb,snow,.573,.263),14)
    r.at(hand)
    r.oval([s*.286,.714,.613],[.061,.077,.056],snow,[.37,0,-s*.383],10)
    r.coat(start,'fur')
    r.motion(({t,talk,run,air,action,punch,charge})=>{
      const reach=action*(s*punch<0 ? .19 : 1)
      const stream=(1.086*run+.474*launch+1.666*air)*(1-action)
      arm.rotation.set(stream-1.15*reach-.46*talk+.21*charge,
        s*.145*reach,s*(.044+.03*sin(t*2+s)+.464*stream+.24*talk))
      elbow.rotation.x=-.14*talk-.24*reach-.155*gather+.17*stream
      hand.rotation.set(.121-.38*stream+.33*reach,0,-s*(.131+.21*talk))
    })
  }

  function courierEar(s:number) {
    const ear=r.joint('sail.'+s,[s*.157,1.822,0])
    const base=r.bind!(0,0)[0]
    const fold=r.joint('fold.'+s,[s*.201,2.271,0],ear)
    const tip=r.bind!(0,0)[0]
    const start=r.positions.length
    r.bind=(_,v)=>[base,tip,smooth(.334,.696,v)]
    r.rings(16,20,(v,_,a)=>{
      const width=.183*sin(Math.PI*v)**.484*(.67+.547*v)
      const front=cos(a), cup=front>0 ? .46*front**6 : 0
      return [s*(.148+.109*v)+width*sin(a),1.812+.956*v,
        .069*v*v+width*(.648*front-cup)]
    },(_,__,___,v,u)=>v>.162&&v<.969&&(u<.161||u>.839)
      ? (v>.667 ? 0xf08a83 : 0xffb6a0) : snow)
    r.coat(start,'fur')
    if(s<0){
      r.at(ear)
      const tie=r.positions.length
      r.oval([-.18,2.079,.005],[.156,.043,.096],red,[0,0,.09])
      r.coat(tie,'cloth')
      const stud=r.positions.length
      r.oval([-.33,2.058,.016],[.047,.051,.047],gold,undefined,10)
      r.coat(stud,'brass')
      r.prop(tie)
    }
    r.motion(({t,step,run,air,charge})=>{
      const low=s<0, wind=run+air
      const flick=max(0,sin(3.32*t+s))**10
      const idle=1-wind
      const sweep=1.201*run+.247*launch+1.431*air+.42*charge
      ear.rotation.set((low?-.531:.204)*idle-sweep+.172*wind*s+.064*sin(2*t+s),
        s*.109*sin(2*t+s)-(low?.31*idle:0),-s*((low?.319:.079)+.135*wind+.149*flick))
      fold.rotation.x=-.148-.209*run*sin(step-.89)-.142*air-.36*charge-1.53*(trail-wind)
      fold.rotation.z=-s*((low?1.31-.742*flick:.136+.207*flick)*idle+(low?.555:.091)*wind)
    })
  }

  function courierEye(s:number) {
    const center:Point=[s*.252,1.562,.449]
    const lid=r.joint('blink.'+s,center)
    const eye=r.joint('gaze.'+s,center,lid)
    const start=r.positions.length
    r.oval(center,[.048,.054,.029],ink,undefined,14)
    r.coat(start,'enamel')
    r.motion(({t})=>{
      const blink=1-smooth(.022,.101,Math.abs(t%3.98-2.65))
      lid.rotation.set(-.172,s*.51,0,'YXZ')
      lid.scale.y=1-.918*blink
      eye.position.x=.007*Math.tanh(5*sin(t*1.54))
    })
  }
}
