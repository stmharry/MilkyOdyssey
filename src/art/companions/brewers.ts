import { smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import type { Point } from '../mesh.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const {PI,sin,cos,max}=Math

// Tapered strokes follow the curve of the face, including at the temples.
function arc(r:Rig,[x,y,z]:Point,width:number,thickness:number,rise:number,slope:number,color:number) {
  r.rings(10,8,(v,_,a)=>{
    const k=2*v-1, d=thickness*Math.sqrt(1-k*k)
    return [x+width*k,y+rise*k*k-d*sin(a),z-slope*k-width*width*k*k+d*cos(a)]
  },color)
}

// The boot travels in model space. Blend two segments of stocking into it
// so we can roll off the toe without pulling the supporting foot off the floor.
function stepBoot(r:Rig,s:number,careful:boolean,stocking:number,shoe:number) {
  const x=s*(careful?.179:.202), h=careful?.097:.123, hip=careful?.385:.516
  const leg=r.joint('leg.'+s,[x,hip,0],r.body.parent!)
  const upper=r.bind!(0,0)[0]
  const knee=r.joint('knee.'+s,[x,.29,0],leg)
  const lower=r.bind!(0,0)[0]
  const foot=r.joint('boot.'+s,[x,h,0],knee)
  const boot=r.bind!(0,0)[0]
  r.bind=y=>y<.29?[boot,lower,smooth(h,.29,y)]:[lower,upper,smooth(.29,hip,y)]
  r.lathe([[h,.077,.078,0,x],[.29,.092,.097,0,x],[hip,.106,.109,0,x],
    [hip+.056,.041,.046,0,x]],stocking,12)
  r.at(foot)
  const start=r.positions.length
  r.oval([x,h,.054],[h*1.14,h,h*1.67],shoe,[0,s*.19,0],16)
  r.pillar([x,h*1.57,0],h*1.01,h*1.065,h*.45,shoe,12)
  r.coat(start,'leather')
  r.motion(({run,step,air,charge})=>{
    const lift=max(0,-s*sin(step))*run, reach=s*cos(step)*run
    const forward=reach*(careful?.154:.344)+air*(s*.218+.035)
    const up=lift*(careful?.074:.159)+air*(.116-.032*s)
    const bend=(careful?.038:.092)*lift+.072*charge+.088*air
    knee.position.set(0,.29-hip+.5*up,.5*forward+bend)
    foot.position.set(0,h-.29+.5*up,.5*forward-bend)
    foot.rotation.x=(careful?.29:.64)*lift*(-reach+.26)+.4*air
    foot.rotation.y=s*(.13*charge+(careful?.17:.05)*lift)
  })
  r.at(r.body)
}

function mortar(r:Rig,mint:number,jade:number,plum:number) {
  const x=.814,y=.59,z=.548
  const shoulder:Point=[.354,.936,.028], crook:Point=[.61,.435,.101]
  const sleeve=r.positions.length
  const arm=r.joint('arm.1',shoulder,r.body)
  r.oval(shoulder,[.131,.135,.133],mint)
  r.beam(shoulder,crook,.13,mint,.081,12)
  const elbow=r.joint('elbow.1',crook,arm)
  r.oval(crook,[.086,.092,.089],mint)
  r.beam(crook,[x,y,z],.091,mint,.071,12)
  r.beam([.746,.538,.398],[.775,.56,.464],.099,jade,.108,12)
  r.coat(sleeve,'cloth')

  // The thumb stands proud of the heel. The fingers turn up around
  // the foot of the mortar, leaving a shallow cup even when it's gone.
  const hand=r.joint('hand.1',[x,y,z],elbow)
  const glove=r.positions.length
  r.oval([x,y,z],[.154,.074,.146],plum,[0,.53,0])
  r.oval([x-.116,y+.067,z+.052],[.054,.104,.053],plum,[-.49,0,.31],10)
  for(const k of [-1,0,1]){
    r.oval([x+.109+k*.06,y+.041,z+.118-k*.056],[.049,.045,.118],plum,
      [-.39,.73+k*.12,0],10)
  }
  r.coat(glove,'leather')
  const undo=arm.quaternion.clone()
  r.motion(({t,run,step,charge,action,air})=>{
    // The shoulder drops towards the ground. Swing the upper arm out
    // from under it, keeping a positive rise from crook to palm.
    arm.rotation.set(.027*sin(3*t)-.03*run*cos(2*step),.13*action,
      .063+.11*run+.62*action+.26*air)
    elbow.rotation.set(.026*run*cos(2*step)-.16*charge,.21*action+.39*run*(1-action),-.047*air)
    // Convert model-space rotations to local ones, wrist first so each
    // parent still holds its intended orientation when the child reads it.
    hand.quaternion.copy(elbow.quaternion).invert()
    elbow.quaternion.premultiply(undo.copy(arm.quaternion).invert())
    arm.quaternion.premultiply(undo.copy(r.body.quaternion).invert())
  })

  const tray=r.positions.length
  r.lathe([[.652,.052,.052,z,x],[.697,.161,.161,z,x],[.781,.257,.257,z,x],
    [.813,.269,.269,z,x],[.818,.226,.226,z,x],[.776,.202,.202,z,x],[.765,.004,.004,z,x]],
    wash(jade,0x73ebc8,.692,.127),20)
  r.coat(tray,'enamel')
  const rim=r.positions.length
  r.ring([x,.812,z],.251,.019,gold,[PI/2,0,0],20)
  r.coat(rim,'brass')
  r.pillar([x,.788,z],.21,.218,.016,0xacfde1,18)
  for(const k of sides) {
    const cx=x+k*.117, color=k>0?0xff5126:0x00cfff
    const mote=r.joint('essence.'+k,[x,.793,z],hand)
    const glass=r.positions.length
    r.lathe([[.792,.022,.022,z,cx],[.822,.076,.076,z,cx],[.904,.084,.084,z,cx],
      [.973,.043,.043,z,cx],[1.01,.042,.042,z,cx],[1.023,.052,.052,z,cx],
      [1.033,.004,.004,z,cx]],wash(color,k>0?0xff9b53:0x8defff,.896,.128),12)
    r.oval([cx-.03,.918,z+.07],[.016,.026,.011],ivory,undefined,8)
    r.coat(glass,'glass')
    r.pillar([cx,1.047,z],.031,.039,.042,leather,10)
    r.motion(({t,charge,action})=>{
      mote.rotation.y=.43*sin(t*2.4)+charge*1.19+action*PI
      mote.position.y=.793-y+.012*(1+sin(t*4+k))+.066*action
      mote.rotation.z=k*.14*action
    })
  }
  r.prop(tray)
}

/** The herbalist leans into the delivery while keeping a level gaze and bowl. */
export function soyArt():Actor {
  const r=new Rig('soy',.531,1.134)
  const jade=0x125659, mint=0x49b596, honey=0xffbd53, plum=0x331c33
  for(const s of sides) stepBoot(r,s,false,honey,plum)
  const level=r.body.quaternion.clone()
  r.motion(({run,step,action,charge,air,climb})=>{
    const tip=.16+.14*run+.18*air+.69*action-.25*charge
    r.body.position.x=.036+.052*run*sin(step)+.111*action
    // A slam would otherwise drive the round flank through the floor.
    r.body.position.y=max(r.body.position.y,.38+.23*action+.045*run*action)
    r.body.rotation.z=.46*r.body.rotation.z-tip
    r.body.rotation.y*=.46
    if(climb===undefined)r.body.rotation.x*=.61
    // Hold the stare as the shoulders bank. The feet are independent
    // of this pivot, so the head travels right past the supporting boot.
    r.head.rotation.x+=.12*run+.04*action
    r.head.rotation.y+=.14*action
    r.head.rotation.z=.49*r.head.rotation.z-.13*tip
    r.head.quaternion.premultiply(level.copy(r.body.quaternion).invert())
  })

  // Round low belly under a short wrap. Cut the pale front into the
  // cloth itself so the curved seam can't clip during the deep lean.
  const coat=r.positions.length
  r.lathe([[.215,.004],[.242,.278,.243,.039],[.352,.475,.414,.052],
    [.544,.572,.497,.063],[.699,.557,.476,.058],[.896,.456,.384,.033],
    [1.067,.312,.279],[1.144,.189,.178]],wash(jade,mint,.28,.69),28)
  r.motif(coat,ivory,(x,y,z)=>max(.13-z,Math.hypot((x-.045*(y-.6))/.439,(y-.636)/.406)-1))
  r.oval([0,1.073,0],[.342,.087,.314],jade)
  // Let the two ends of the wrap lie flat against the curve of the back.
  for(const s of sides){
    r.lathe([[.637+s*.064,.037,.019,-.406,s*.217],[.752,.083,.027,-.388,s*.153],
      [.908,.081,.034,-.36,s*.065],[1.013,.04,.026,-.298,0]],jade,12)
  }
  r.oval([0,.976,-.323],[.104,.081,.058],jade,undefined,10)
  r.coat(coat,'cloth')
  r.pillar([0,1.137,0],.169,.187,.19,honey,16)

  const sleeve=r.positions.length
  const free=r.arm(-1,[-.364,.938,.038],[-.661,.439,.032],.114,mint,plum)
  const shoulder=free.parent!.parent!
  r.oval([-.592,.456,.108],[.056,.08,.054],plum,undefined,10)
  r.coat(sleeve,'cloth')
  r.motion(({run,step,action})=>{
    const swing=-.45*run*cos(step)*(1-action)
    shoulder.rotation.x+=swing-.27*action
    free.rotation.x-=swing
  })
  mortar(r,mint,jade,plum)
  r.at(r.head)
  r.lathe([[1.118,.026,.026,.071],[1.158,.223,.199,.069],[1.258,.386,.32,.079],
    [1.416,.455,.395,.074],[1.597,.433,.391,.055],[1.737,.352,.327,.037],
    [1.839,.159,.174,.015],[1.864,.008]],wash(0xf39541,0xffdb79,1.129,.463),28)

  // One continuous cut from the heavy, slanting fringe over the ears
  // to the blunt nape. A narrow folded-under edge gives it thickness.
  const hair=r.positions.length
  const bob=r.joint('bob',[0,1.784,-.03])
  r.rings(9,48,(v,_,a)=>{
    const side=sin(a),front=cos(a)
    const fringe=smooth(.36,.77,front)
    const hem=1.165+.072*side+fringe*(.573+.067*side-.082*side*side)
    const row=Math.round(v*9)
    const [y,width,depth]=[
      [hem+.053,.32,.276],[hem,.528,.439],[hem+.04-.022*fringe,.544,.457],
      [hem+.39*(1.836-hem),.524,.472],[hem+.74*(1.836-hem),.493,.445],
      [1.836,.428,.383],[1.886,.359,.324],[1.939,.249,.225],[1.964,.143,.123],[1.977,.002,.002],
    ][row]
    const edge=1-smooth(1.47,1.83,y)
    const sweep=.093*v*v-.035*edge
    return [width*side*(1-.12*fringe*(1-v))+sweep,y,
      depth*front*(1-.14*fringe*(1-v))-.024-.029*edge]
  },wash(0x261427,0x663043,1.28,.697))
  r.coat(hair,'fur')
  r.motion(({run,step,t,action})=>{
    bob.rotation.z=.009*sin(t*2)+.048*run*sin(step-.74)+.048*action
    bob.rotation.x=.023*run*cos(2*step)
  })
  r.at(r.head)
  for(const s of sides) {
    r.oval([s*.468,1.39,.139],[.117,.128,.088],honey)
    r.oval([s*.511,1.389,.198],[.054,.067,.034],0xe88539,[0,s*.52,0],10)
    const brow=r.joint('brow.'+s,[s*.177,1.626,.406])
    arc(r,[s*.177,1.626,.406],.078,.018,-.007,s*.032,plum)
    let last=-1
    r.motion(({t,talk,charge,action})=>{
      if(action>.48)last=t
      const lift=smooth(0,.12,t-last)*smooth(.42,.14,t-last)
      const raise=(s>0?.039:.008)*(lift+talk)+s*.007-.012*charge
      brow.position.y=.492+raise
      brow.position.z=.406-.45*raise
      brow.rotation.z=s*(.17*charge-.08*talk)
    })
    r.at(r.head)
  }

  // Round whites, small stationary pupils. A quick sideways check on
  // the dose precedes the cast, then the stare goes straight ahead.
  const eyes=r.positions.length
  for(const s of sides){
    const x=s*.176
    const lid=r.joint('blink.'+s,[x,1.473,.43])
    r.oval([x,1.473,.43],[.119,.119,.062],0xfff9dc,[0,s*.32,0],16)
    const pupil=r.joint('gaze.'+s,[x,1.473,.485],lid)
    r.oval([x,1.473,.485],[.049,.054,.025],ink,[0,s*.26,0])
    r.oval([x-.012,1.49,.507],[.011,.012,.007],ivory,undefined,8)
    r.motion(({t,charge,action})=>{
      lid.scale.y=1-.94*smooth(.095,0,Math.abs(t%4.67-2.7))*(1-action)
      pupil.position.x=.01+.039*charge
      pupil.position.y=-.023*charge
      pupil.position.z=.055-s*.014*charge
    })
  }
  r.coat(eyes,'glass')
  const jaw=r.joint('mouth',[0,1.29,.428])
  arc(r,[0,1.29,.428],.096,.026,.012,0,ink)
  jaw.rotation.z=.077
  r.motion(({talk,charge})=>{jaw.scale.y=.85+1.33*talk-.21*charge})

  // Tuck the sprig into the cut, behind the ear and below the hat seat.
  const sprig=r.positions.length
  const pin=r.joint('sprig',[-.365,1.521,-.342],bob)
  r.oval([-.438,1.601,-.273],[.047,.142,.072],jade,[.34,.6,.58],12)
  r.oval([-.298,1.561,-.413],[.053,.115,.054],mint,[-.68,0,-.78],12)
  r.coat(sprig,'cloth')
  const stud=r.positions.length
  r.oval([-.374,1.501,-.352],[.064,.066,.058],gold)
  r.coat(stud,'brass')
  r.motion(({t,run,step,action})=>{
    pin.rotation.z=.045*sin(t*3)+.11*run*cos(step)+.115*action
  })
  return r.finish(.52)
}

/** A crooked little bow, as if inviting you to guess which cup is real. */
export function teaArt():Actor {
  const r=new Rig('tea',.55)
  const plum=0x371634, berry=0xac204d, amber=0xffae32, tea=0x692435
  for(const s of sides) stepBoot(r,s,true,amber,plum)

  // A low foot and a broad, flared bowl. Paint the diamonds straight onto
  // the sash so its facets can never poke through them at a distance.
  const band=r.positions.length
  r.lathe([[.282,.002],[.282,.314],[.317,.369],[.358,.369],[.392,.43],
    [.475,.476],[.561,.501],[.647,.51],[.68,.512],[.704,.5]],
    wash(plum,berry,.361,.34),32,1)
  r.motif(band,gold,(x,y,z)=>Math.abs(y-.475)+.134*Math.abs(sin(4*Math.atan2(x,z)))-.093)
  r.coat(band,'cloth')
  const bowl=r.positions.length
  const wall=[
    [.49,.673,berry],[.518,.677,gold],[.526,.708,gold],[.513,.726,amber],
    [.518,.78,amber],[.536,.875,0xffce69],[.56,1.034,ivory],[.581,1.266,0xfff7db],
    [.605,1.435,ivory],[.616,1.487,amber],[.631,1.502,berry],[.64,1.553,berry],
    [.677,1.562,amber],[.7,1.58,ivory],[.715,1.624,ivory],[.701,1.666,0xfffbea],
    [.658,1.691,0xfffbea],[.613,1.681,ivory],[.588,1.65,0xe89942],
    [.579,1.594,tea],[.563,1.524,tea],[.001,1.52,tea],
  ]
  const row=(v:number)=>wall[Math.round(v*(wall.length-1))]
  r.rings(wall.length-1,36,(v,_,a)=>{
    const [radius,y]=row(v)
    return [radius*sin(a),y,radius*cos(a)]
  },(_x,_y,_z,v)=>row(v)[2])
  r.coat(bowl,'enamel')

  // A pulled loop, broad under the thumb and pinched back into the heel.
  // Sweep across the back so the raised elbow leaves the hole open.
  const handle=r.positions.length
  const path=[
    [.531,1.435,.105],[.689,1.478,.109],[.827,1.503,.095],[.937,1.491,.088],
    [1.013,1.431,.083],[1.051,1.34,.079],[1.045,1.232,.075],[1.006,1.122,.071],
    [.934,1.018,.067],[.827,.927,.067],[.711,.856,.072],[.604,.811,.089],[.457,.779,.114],
  ]
  r.rings(path.length-1,12,(v,_,a)=>{
    const i=Math.round(v*(path.length-1)),[x,y,d]=path[i]
    const [px,py]=path[max(0,i-1)], [nx,ny]=path[Math.min(i+1,path.length-1)]
    const offset=d*cos(a)/Math.hypot(nx-px,ny-py)
    return [x-(ny-py)*offset,y+(nx-px)*offset,-.084-.28*(x-.53)+d*sin(a)]
  },wash(berry,amber,.92,.54))
  r.coat(handle,'enamel')

  // Keep the meniscus inside the rolled lip. Let the surface bank back
  // a few degrees while the leaves drift around the centre of the brew.
  const liquid=r.positions.length
  const brew=r.joint('brew',[0,1.646,0])
  r.lathe([[1.623,.608],[1.647,.608],[1.643,.548],[1.645,.427],[1.646,.001]],
    (_x,_y,_z,v)=>v<.5?tea:0x923720,36,1)
  for(const s of sides) {
    r.oval([.076+s*.137,1.654,.024],[.093,.028,.211],s>0?0xc1e236:0x6fc436,[0,s*.94,0],12)
    r.oval([s*.439,1.65,-s*.12],[.038,.014,.133],0xffcf7d,[0,-.31,0],10)
  }
  r.coat(liquid,'glass')
  const steam=r.joint('steam',[-.281,1.645,-.15])
  r.lathe([[1.632,.013,.01,-.15,-.281],[1.747,.057,.038,-.17,-.332],
    [1.863,.064,.043,-.18,-.232],[1.969,.048,.031,-.2,-.177],
    [2.058,.026,.02,-.21,-.256],[2.142,.002,.002,-.23,-.215]],
    wash(0xe79e49,0xfff8d8,1.69,.325),10,3)
  r.motion(({t,talk,run,step,action,charge,climb})=>{
    const beat=3.8*t, sway=(1-run)*(1-action)
    r.body.rotation.z+=.093*sin(beat)*sway-.12*charge+.255*action
    r.body.rotation.y=.55*r.body.rotation.y+.208*cos(beat)*sway+.206*action
    if(climb===undefined)r.body.rotation.x+=.143-.21*run+.068*talk+.128*action
    brew.rotation.set(-.04*Math.tanh(4*r.body.rotation.x),.62*t+PI*action,
      -.031*Math.tanh(4*r.body.rotation.z),'XZY')
    steam.rotation.set(-r.body.rotation.x-.42*run,.45*sin(3*t),
      .22*sin(t*4)+.18*run*cos(step)-r.body.rotation.z)
    steam.scale.y=.94+.084*sin(3*t)+.22*action-.39*charge
  })

  // An unimpressed sideways look under one heavy lid. Sink it through
  // the glaze as the second crescent rises for the laugh.
  const eye=r.positions.length
  const lid=r.joint('blink.-1',[-.237,1.343,.537])
  r.oval([-.237,1.343,.537],[.164,.095,.056],0xfffdf3,[0,-.421,-.15],16)
  const pupil=r.joint('gaze.-1',[-.193,1.335,.6],lid)
  r.oval([-.193,1.335,.6],[.063,.06,.023],ink,[0,-.32,0])
  r.coat(eye,'glass')
  const lines=r.positions.length
  r.at(lid)
  arc(r,[-.237,1.386,.577],.163,.036,.006,-.068,plum)
  const laugh=r.joint('laugh',[-.237,1.366,.541])
  arc(r,[-.237,1.366,.541],.156,.041,-.09,-.07,plum)
  r.at(r.body)
  arc(r,[.237,1.379,.54],.157,.04,-.082,.07,plum)
  arc(r,[.382,1.292,.441],.069,.018,.006,.061,plum)
  r.coat(lines,'ink')
  r.motion(({t,action,talk,charge})=>{
    const squeeze=max(smooth(.3,.78,action),smooth(.72,.98,talk),smooth(.14,.04,Math.abs(t%3.8-2)))
    lid.scale.set(1-.55*squeeze,1-.98*squeeze,1-.92*squeeze)
    lid.position.z=.537-.141*smooth(.32,.91,squeeze)
    lid.rotation.z=-.17-.18*charge
    laugh.position.z=.39+.151*smooth(.1,.61,squeeze)
    pupil.position.x=.044+.028*cos(t*3.8)+.023*charge
    pupil.position.z=.046+.34*pupil.position.x
  })

  // Curl a wide, off-centre laugh round the cup. The upper teeth stay
  // tucked under the high corner as the tongue drops with the jaw.
  const mouth=r.positions.length
  const smile=r.joint('mouth',[0,1.195,.57])
  r.rings(18,12,(v,_,a)=>{
    const k=2*v-1, width=Math.sqrt(1-k*k)
    return [.29*k,1.076+.107*k*k+.036*k-.144*width*sin(a),
      .56-.071*k*k+.042*width*cos(a)]
  },ink)
  r.oval([.028,.999,.593],[.127,.05,.022],0xff6152,[0,0,.157])
  arc(r,[-.026,1.188,.596],.17,.029,.008,-.009,ivory)
  r.coat(mouth,'ink')
  r.motion(({talk,action,charge})=>{
    smile.scale.y=.62+.34*talk+.49*action-.29*charge
    smile.scale.x=.95+.083*action
  })

  for(const s of sides) {
    const shoulder:Point=[s*.472,1.019,.193], crook:Point=[s*.638,.729,.493]
    const palm:Point=[s*.122,.786,.724]
    const sleeve=r.positions.length
    const arm=r.joint('arm.'+s,shoulder)
    r.beam(shoulder,crook,.095,amber,.072,12)
    r.oval(shoulder,[.103,.107,.113],amber)
    const elbow=r.joint('elbow.'+s,crook,arm)
    r.oval(crook,[.076,.077,.076],amber,undefined,10)
    r.beam(crook,palm,.073,amber,.064,12)
    r.beam([s*.361,.76,.617],[s*.277,.769,.655],.092,berry,.112,12)
    r.coat(sleeve,'cloth')
    const glove=r.positions.length
    const hand=r.joint('hand.'+s,palm,elbow)
    r.oval(palm,[.162,.081,.099],plum,[0,s*.31,s*.29])
    r.oval([s*.131,.862,.764],[.061,.089,.057],plum,[0,0,-s*.65],10)
    r.coat(glove,'leather')
    r.motion(({t,talk,run,step,charge,action,air})=>{
      // Rub the hands together, then throw one high and the other low.
      // Lead with alternate elbows between bows.
      const beat=sin(3.8*t), reach=s*beat*(1-run)*(1-charge)
      const push=.46*smooth(.34,1,reach)
      const open=(1-charge)*(1-action)*(.09+push+.47*run+.28*talk+.72*air)
      const swing=.27*s*run*cos(step)+.113*reach-.14*talk
      arm.rotation.set(swing*(1-action)+(.53*s-.48)*action,
        s*(.17*open+.45*run*(1-action)+.41*action),-.33*action,'ZXY')
      elbow.rotation.y=s*(open+(1.34+.19*s)*action)
      elbow.rotation.x=.17*reach*(1-action)+(.39*s-.12)*action
      hand.rotation.set(-.26*reach,-s*(.54*open+.78*action),s*(.13*beat+.67*action))
    })

    // Orbit independently of the bow. The twins fan out before climbing,
    // with the high one passing over the lower hand on the handle side.
    const decoy=r.positions.length
    const x=s*.839
    const double=r.joint('double.'+s,[x,1.12,.04],r.body.parent!)
    r.lathe([[.945,.01,.01,.04,x],[.979,.124,.124,.04,x],[1.239,.18,.18,.04,x],
      [1.274,.165,.165,.04,x],[1.27,.009,.009,.04,x]],wash(berry,plum,1,.19),12)
    r.ring([x,1.252,.04],.164,.024,ivory,[PI/2,0,0],12)
    r.ring([x+s*.157,1.131,.04],.077,.021,gold,[0,0,0],10)
    for(const k of sides) r.oval([x+k*.059,1.133,.18],[.027,.043,.023],ivory,undefined,8)
    r.coat(decoy,'enamel')
    r.prop(decoy)
    r.motion(({t,action,charge,run,step})=>{
      const flare=smooth(0,.62,action)
      const aroundHandle=s>0?.285:0
      double.position.set(s*(1.04+.49*flare+aroundHandle-.091*charge),
        .646+.065*sin(3.8*t+s)+.079*run*cos(step+s)+(.804+.123*s)*action,
        -.216+.673*action-.108*charge)
      double.scale.setScalar(.71+.39*action-.25*charge)
      double.rotation.z=-s*(.17*sin(3.8*t+s)+.29*action)
    })
  }
  return r.finish(.33)
}

/** A little pear-shaped spring keeper. The flask rides low in a sling. */
export function bottleArt():Actor {
  const r=new Rig('bottle',.575)
  const blue=0x20578a, deep=0x152e55, aqua=0x38cebf, coral=0xf34447, milk=0xfff7dd
  for(const s of sides) stepBoot(r,s,true,blue,deep)
  r.motion(({run,step})=>{
    // Transfer weight onto the planted side and keep the head quiet.
    const shift=run*sin(step)
    r.body.position.x=.061*shift
    r.body.position.y-=.083*shift*sin(step)
    r.body.rotation.z-=.127*shift
    r.body.rotation.x-=.104*run
  })
  const skin=r.positions.length
  r.lathe([[.172,.001],[.195,.267,.256],[.267,.428,.395],[.411,.542,.49],
    [.581,.567,.517],[.77,.534,.494,.004],[1.069,.409,.411,.026],
    [1.296,.349,.353,.054],[1.482,.322,.327,.069],[1.631,.275,.276,.073],
    [1.738,.174,.181,.071],[1.778,.089,.093,.065],[1.791,.001,.001,.064]],
    wash(0xf09a47,0xffe482,.19,1.16),32)
  r.motif(skin,milk,(x,y,z)=>max(.088-z,Math.hypot(x/(.4-.11*(y-.55)),(y-.631)/.412)-1))
  r.coat(skin,'shell')

  // A narrow kerchief follows the taper, dipping into the heart at front.
  const scarf=r.positions.length
  const folds=[[.409,0,blue],[.457,.09,blue],[.46,.33,blue],[.441,.47,blue],
    [.451,.54,aqua],[.432,.91,aqua],[.392,1,aqua]]
  r.rings(folds.length-1,32,(v,_,a)=>{
    const [rad,h]=folds[Math.round(v*(folds.length-1))]
    const dip=max(0,cos(a))**4*(.124-.044*h)
    const radius=rad+.39*dip
    return [radius*sin(a),1.021+.113*h-dip,.023+radius*cos(a)]
  },(_x,_y,_z,v)=>folds[Math.round(v*(folds.length-1))][2])
  r.coat(scarf,'cloth')
  const pack=r.positions.length
  r.oval([.163,.624,-.467],[.212,.201,.085],deep,[0,0,-.183],16)
  r.beam([.123,1.04,-.382],[.189,.666,-.511],.045,blue,.051,10)
  r.coat(pack,'leather')
  const flask=r.joint('flask',[.161,.821,-.491])
  const bottle=r.positions.length
  r.lathe([[.392,.009,.011,-.543,.161],[.451,.118,.084,-.543,.161],
    [.576,.151,.106,-.543,.161],[.679,.112,.083,-.543,.161],
    [.757,.062,.058,-.543,.161],[.789,.063,.057,-.543,.161]],
    wash(0x12babe,milk,.491,.184),16)
  r.coat(bottle,'glass')
  r.pillar([.161,.78,-.543],.086,.084,.043,gold,14)
  r.pillar([.161,.829,-.543],.057,.067,.069,leather,12)
  r.oval([.161,.575,-.649],[.082,.079,.019],blue)
  r.rock([.161,.575,-.669],[.041,.061,.017],milk)
  r.prop(pack)
  r.motion(({t,step,run,air,action})=>{
    flask.rotation.z=.103+.04*sin(3*t)+.181*run*cos(step-.4)+.129*air
    flask.scale.setScalar(1+.073*action)
  })

  const eyes=r.positions.length
  r.eyes(.145,1.44,.364,.084,blue,-.048,1.22)
  r.coat(eyes,'glass')
  for(const s of sides) {
    r.at(r.body)
    r.oval([s*.235,1.329,.306],[.053,.028,.019],0xf58451,[0,s*.732,0],10)
    const brow=r.joint('brow.'+s,[s*.141,1.579,.341])
    arc(r,[s*.141,1.579,.341],.066,.015,-.016,s*.031,deep)
    r.motion(({talk,action,charge,t})=>{
      const raise=.023*action-.022*charge+(.015+.008*s)*talk+.004*sin(t*2.68)
      brow.position.y=1.004+raise
      brow.position.z=.341-.48*raise
      brow.rotation.z=s*(.07+.29*charge-.22*talk)
    })
  }
  r.at(r.body)
  r.oval([0,1.29,.405],[.124,.071,.026],milk)
  arc(r,[0,1.278,.431],.062,.011,.019,0,deep)
  const jaw=r.joint('mouth',[0,1.284,.432])
  r.oval([0,1.273,.432],[.044,.038,.009],deep)
  r.motion(({talk,action})=>{jaw.scale.y=.096+.9*talk+.45*action})
  const curl=r.joint('crest',[0,1.754,.05])
  r.lathe([[1.74,.048,.047,.058],[1.8,.091,.093,.048],[1.909,.088,.079,-.03],
    [1.948,.061,.064,-.149],[1.91,.004,.004,-.239]],aqua,14)
  r.motion(({t,step,run,talk})=>{curl.rotation.x=.19*cos(3*t)+.38*run*cos(2*step)+.27*talk})

  const heart=r.joint('pulse',[0,.928,.504])
  for(const s of sides) r.oval([s*.051,.94,.504],[.081,.124,.052],coral,[0,0,-s*.616])
  r.oval([-.058,.995,.546],[.029,.017,.011],milk,[0,0,.387],8)
  r.motion(({t,charge,action})=>{
    heart.scale.setScalar(1+.13*Math.max(0,sin(t*5))+.21*charge+.41*action)
  })
  for(const s of sides) {
    r.at(r.body)
    // One sleeve blends into the flank above and the mitten below, so
    // the elbow keeps its round silhouette through the healing fan.
    const body=r.bind!(0,0)[0]
    const arm=r.joint('arm.'+s,[s*.368,.998,.088])
    const upper=r.bind!(0,0)[0]
    const elbow=r.joint('elbow.'+s,[s*.498,.728,.159],arm)
    const lower=r.bind!(0,0)[0]
    const hand=r.joint('hand.'+s,[s*.49,.544,.276],elbow)
    const sleeve=r.positions.length
    r.bind=y=>y>.871?[upper,body,smooth(.871,1.063,y)]:[lower,upper,smooth(.649,.799,y)]
    r.lathe([[.497,.024,.035,.291,s*.464],[.568,.098,.101,.259,s*.493],
      [.713,.104,.131,.169,s*.503],[.857,.109,.132,.114,s*.461],
      [.967,.096,.109,.086,s*.387],[1.016,.019,.025,.064,s*.337]],
      wash(deep,blue,.552,.267),16)
    r.oval([s*.472,.888,.146],[.081,.122,.098],aqua,[-.29,0,s*.45])
    r.coat(sleeve,'cloth')
    r.at(hand)
    r.oval([s*.49,.544,.276],[.104,.129,.104],aqua,[-.47,0,0])
    r.oval([s*.48,.577,.362],[.049,.06,.041],milk,undefined,10)
    const water=r.positions.length
    const drop=r.joint('dew.'+s,[s*.49,.51,.276],hand)
    r.oval([s*.49,.316,.276],[.086,.101,.086],milk,undefined,10)
    r.beam([s*.49,.293,.276],[s*.49,.141,.276],.079,aqua,.005,10)
    r.coat(water,'glass')
    r.prop(water)
    r.motion(({t,run,step,air,glide,action,talk,charge})=>{
      arm.rotation.z=s*(.024+.03*sin(t*3)+.27*talk+.29*air+.87*glide+1.45*action)
      arm.rotation.x=.19*run*s*cos(step)-.22*charge-.186*talk
      elbow.rotation.x=-.073-.36*talk-.44*charge
      hand.rotation.z=s*(.78*action+.44*charge)
      drop.scale.setScalar(.001+action*(.98+.15*sin(t*9+s)))
    })
  }
  return r.finish(.5)
}
