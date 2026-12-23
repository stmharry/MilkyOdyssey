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
