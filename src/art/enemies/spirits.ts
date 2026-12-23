import { tint } from '../mesh.ts'
import { Rig, PI, sides, sin, cos, stroke, hoop, bud, gold, bronze, ink, ivory, jade, mint, red } from './rig.ts'

export function jellyfish(r:Rig) {
  const sea = 0x264880, pearl = 0xffb6bb
  const head = r.part(r.body,[0,2.854,0],b=>{
    b.oval([0,-.158,0],[1.203,.875,1.19],sea,undefined,20)
    b.oval([0,-.433,1.06],[1.042,.686,.771],sea,undefined,22)
    b.lathe([[-.057,.02],[.043,1.49],[.138,1.856],[.279,1.909],[.617,1.581],
      [1.042,1.164],[1.277,.649],[1.347,.008]],(x,y,z)=>tint(y<.22?pearl:0x26abae,
      .88+.22*cos(12*Math.atan2(x,z))+.21*y),48,3)
    for(let j=0;j<12;j++) {
      const a = j*PI/6, x = sin(a), z = cos(a)
      b.oval([x*1.503,.016,z*1.503],[.423,.287,.465],pearl,[0,a,0])
      b.oval([x*1.739,.006,z*1.739],[.218,.205,.221],ivory)
      stroke(b,[[x*.484,1.302,z*.484,.029],[x*1.187,1.036,z*1.187,.059],
        [x*1.818,.434,z*1.818,.068],[x*1.944,.23,z*1.944,.025]],mint,gold,1,7)
    }
    hoop(b,[0,.297,0],1.891,.068,gold,[PI/2,0,0],PI*2,40)
    for (const s of sides) {
      b.oval([s*.752,-.711,1.51],[.174,.068,.071],pearl,[0,s*.65,.117*s])
    }
  })
  r.eyes(head,[0,-.532,1.742],.431,.306,.156,mint)
  r.core(head,[0,-1.009,1.418],.271)
  // The last roof of the flooded palace travels with the tide.
  const shrine = r.part(head,[0,1.197,0],b=>{
    b.pillar([0,.087,0],.841,.712,.197,bronze,8)
    b.pillar([0,.394,0],.502,.502,.519,ivory,8)
    for(let j=0;j<8;j++) {
      const a = PI*j/4, x = sin(a), z = cos(a)
      b.pillar([x*.534,.391,z*.534],.073,.061,.67,red)
      b.oval([x*.873,.462,z*.873],[.094,.151,.094],gold,undefined,8)
    }
    b.lathe([[.559,.023],[.554,.894],[.641,1.044],[.694,.857],[.917,.453],
      [1.162,.199],[1.317,.007]],(_,y)=>y<.674?gold:sea,8)
    b.rock([0,1.243,0],[.16,.26,.16],mint)
  })
  for(let j=1;j<9;j++) {
    const a = PI*(j+.5)/5,x=sin(a), z=cos(a)
    const tentacle = r.part(head,[x*1.363,.028,z*1.363],b=>{
      stroke(b,[[0,0,0,.21],[x*.175,-.673,z*.175,.165],
        [x*.039+z*.175,-1.32,z*.039-x*.175,.128],
        [x*.275,-1.855,z*.275,.084],[x*.327,-2.258,z*.327,0]],sea,jade)
      b.oval([x*.297,-2.017,z*.297],[.161,.298,.162],j%2?pearl:mint)
      b.pillar([x*.297,-1.817,z*.297],.151,.129,.106,gold)
      for(let i=0;i<3;i++) b.rock([x*.183,-.426-i*.21,z*.183],[.196,.069,.194],i===1?jade:gold)
    })
    r.moves.push(({t,fury,gather,charge,strike,follow,stun})=>{
      const wave = .19+.124*sin(t*3+j)+.47*fury*(1-stun)-.25*gather+.72*charge-.219*stun
      tentacle.rotation.set(-z*wave-.981*strike-.35*follow,0,x*wave)
      tentacle.scale.y = .934+.131*cos(t*3+j)+.17*strike-.06*follow-.11*stun
    })
  }
  r.moves.push(({t,breath,step,gather,charge,strike,follow,fury,stun})=>{
    head.position.y = 2.854+.158*breath-.16*gather+.39*charge-.25*strike-.29*stun
    head.rotation.set(.142*strike,.13*step,.066*sin(t*1.83)-.14*stun)
    head.scale.x = 1+.14*charge-.11*strike+.09*fury
    head.scale.y = 1+.045*breath-.18*charge+.08*follow
    shrine.position.y = 1.197+.385*fury+.21*charge+.25*strike-.18*follow
    shrine.rotation.y = .148*sin(t*3)+1.02*sin(t*.84)*fury
  })
}

export function orchid(r:Rig) {
  const rot = 0x492357, pink = 0xfc5087, vine = 0x294352
  const stalk = r.part(r.body,[0,.223,0],b=>{
    stroke(b,[[0,0,0,.77],[.078,.753,-.21,.516],[-.13,1.624,-.37,.427],[0,2.68,0,.619]],rot,vine,1,16)
    for(let i=0;i<9;i++) {
      const a = i*PI*2/9, x = sin(a), z = cos(a)
      stroke(b,[[0,.571,0,.39],[x*.758,.405,z*.758,.307],
        [x*1.199,.039,z*1.199,.245],[x*1.653+z*.297,-.059,z*1.653-x*.297,.118],
        [x*1.95+z*.393,.296,z*1.95-x*.393,0]],vine,jade)
      b.rock([x*.839,.634,z*.839],[.165,.328,.191],pink,[.778,a,0])
    }
  })
  const head = r.part(stalk,[0,2.892,0],b=>{
    b.oval([0,0,0],[1.164,1.213,1.062],rot,undefined,24)
    b.oval([0,-.449,.819],[.894,.47,.303],ink,undefined,18)
    for(let j=-3;j<=3;j++) {
      const x = j*.214
      b.pillar([x,-.289-.113*x*x,1.104-.25*x*x],.003,.122,.265+.105*(j%2===0?1:0),ivory,8,[.144,0,x*.413])
      b.pillar([x,-.646+.18*x*x,1.075-.25*x*x],.098,.005,.181,pink,8)
    }
    for(const s of sides) {
      stroke(b,[[s*.467,-.082,.935,.051],[s*.886,.04,.685,.106],[s*1.317,.647,.652,0]],pink,ivory)
    }
    hoop(b,[0,.369,1.004],.536,.106,gold)
  })
  r.core(head,[0,-.937,.885],.316)
  const eye = r.part(head,[0,.369,1.021],b=>{
    b.oval([0,0,0],[.52,.529,.231],0xf5eb8e,undefined,18)
    b.oval([0,0,.153],[.311,.423,.162],pink)
    b.oval([0,0,.263],[.106,.365,.074],ink)
    b.oval([-.146,.157,.296],[.084,.102,.04],ivory)
  })
  for(let i=0;i<10;i++) {
    const a = i*PI/5
    const petal = r.part(head,[.727*sin(a),.727*cos(a),-.139],b=>{
      b.lathe([[-.179,.013],[.237,.342,.221,-.052],[.834,.538,.272,-.282],
        [1.234,.47,.185,-.152],[1.549,.222,.105,.146],[1.809,.001,.001,.48]],
        (_,y)=>tint(i%2?0xbd275e:pink,.495+.455*y),14,3)
      stroke(b,[[0,.269,.136,.022],[0,.789,-.012,.071],[0,1.218,.032,.025],
        [0,1.564,.241,0]],gold,ivory)
      b.rock([0,1.167,.107],[.129,.235,.074],i%2?jade:rot)
    })
    petal.rotation.order = 'ZXY'
    r.moves.push(({t,gather,charge,strike,follow,fury,stun})=>{
      // Alternate petals cup the eye while the outer whorl opens.
      // Keep the bottom petal clear of the gem and ground.
      const curl = i%2 ? .32*fury-.17*follow : -.34*fury+.22*follow
      petal.rotation.set(-.417+.195*(i%2)+.12*sin(t*3+i)-.29*gather+(i===5?.42:1.04)*charge-.337*strike
        +.39*fury+curl-.56*stun,.275*fury,-a+.138*sin(t*2))
      petal.scale.y = .879+(i===5?.16:.31)*fury-.21*stun
    })
  }
  for(const s of sides) {
    const whip = r.part(stalk,[s*.339,1.013,0],b=>{
      stroke(b,[[0,0,0,.244],[s*.769,-.125,.478,.219],[s*1.621,.183,.547,.151],
        [s*1.929,.787,.119,.122],[s*1.764,1.353,-.214,0]],vine,pink,1,12)
      for(let j=0;j<5;j++) {
        const a = j*.492
        b.rock([s*(1.159+.77*sin(a)),.619-.657*cos(a),.605-.34*sin(a*.5)],
          [.167,.251,.146],j%2?gold:pink,[0,0,s*a])
      }
    })
    r.moves.push(({t,charge,strike,follow,stun})=>{
      whip.rotation.set(.369*sin(t*2)*(1-strike)+.66*strike,-s*(.974*strike+.42*follow),
        s*(.149*sin(t*4)+.92*charge+.18*strike-.25*stun))
    })
  }
  r.moves.push(({t,step,breath,charge,strike,fury,stun})=>{
    head.position.y = 2.892+.084*breath-.332*charge-.48*strike-.431*stun
    head.position.z = -.42*charge+1.496*strike
    head.rotation.set(-.328*charge+.394*strike,.163*step,.148*sin(t*2)+.496*fury*sin(t*3)*(1-stun)-.44*stun)
    stalk.rotation.x = .109*strike
    stalk.position.y = .223+.091*strike
    eye.scale.y = 1-.685*charge-.808*stun
    eye.rotation.y = .244*sin(t*2.3)
  })
}

export function clock(r:Rig) {
  const violet = 0x453778, dark = 0x252041
  const dial = r.part(r.body,[0,3.158,0],b=>{
    b.pillar([0,0,0],1.575,1.536,.546,dark,32,[PI/2,0,0])
    hoop(b,[0,0,.264],1.399,.068,bronze)
    hoop(b,[0,0,-.267],1.413,.076,gold)
    for(let i=0;i<12;i++) {
      const a = PI*i/6
      b.box([1.186*sin(a),1.186*cos(a),.282],[.104,i%3?.26:.47,.096],ivory,[0,0,-a])
      b.rock([1.124*sin(a),1.124*cos(a),-.274],[.117,.217,.086],jade,[0,0,-a])
    }
    b.oval([0,0,.328],[1.026,1.004,.507],violet,undefined,20)
    for(const s of sides) {
      stroke(b,[[s*.074,.206,.827,.077],[s*.495,.411,.764,.132],
        [s*1.263,.749,.493,0]],gold,ivory)
      stroke(b,[[s*.967,-1.089,-.121,.269],[s*.834,-1.895,-.518,.224],
        [s*1.262,-2.518,-.531,0]],violet,jade)
    }
  })
  r.eyes(dial,[0,.048,.795],.427,.243,.328,mint)
  r.core(dial,[0,-.389,.817],.307)
  const pendulum = r.part(dial,[0,-1.256,-.233],b=>{
    b.pillar([0,-.656,0],.091,.076,1.33,gold)
    hoop(b,[0,-1.277,0],.363,.083,gold)
    b.rock([0,-1.277,0],[.251,.294,.245],jade,undefined,1)
  })
  for(let j=0;j<6;j++) {
    const a = j*PI/3
    const shard = r.part(dial,[0,0,0],b=>{
      // Missing teeth and uneven gaps leave the timepiece visibly broken at rest.
      const arc = j===1?.658:j===4?.713:.966
      for(const z of [-.18,.18]) {
        hoop(b,[0,0,z],1.936,.206,violet,[0,0,0],arc,12)
        hoop(b,[0,0,z],2.124,.062,gold,[0,0,0],arc,12)
        hoop(b,[0,0,z],1.733,.064,bronze,[0,0,0],arc,12)
      }
      for(let i=0;i<4;i++) {
        const t = arc*(i+.5)/4
        b.box([1.909*cos(t),1.909*sin(t),0],[.447,.492,.495],bronze,[0,0,t])
        if ((j+i)%5!==0) b.box([2.18*cos(t),2.18*sin(t),0],[.348,.224,.403],gold,[0,0,t])
        b.rock([1.909*cos(t),1.909*sin(t),.369],[.138,.138,.101],i%2?jade:gold)
      }
    })
    r.moves.push(({t,charge,strike,follow,stun,fury})=>{
      // Wind backwards, ratchet through one tooth, then settle.
      const rot = a+.084*sin(t+j)+fury*.914*sin(t*1.3)*(1-stun)-charge*.39+strike*.52
      const radius = .053+(.46*fury+.43*charge+.15*follow)*(1-stun)-.09*strike
      shard.position.set(radius*cos(rot+.442),radius*sin(rot+.442),(.058+.381*fury)*sin(t*3+j))
      shard.rotation.set(.153*stun,.31*fury*cos(j+t),rot)
    })
  }
  for(const s of sides) {
    const hand = r.part(dial,[0,-.392,1.059],b=>{
      const length = s>0?1.78:1.263
      b.box([0,length*.417,0],[.103,length*.922,.082],s>0?gold:jade)
      b.rock([0,length,0],[.152,.294,.11],ivory)
    })
    const fist = r.part(dial,[s*1.984,-1.269,.66],b=>{
      b.oval([0,0,0],[.524,.578,.489],violet)
      b.pillar([0,.46,-.131],.547,.43,.283,bronze,12)
      hoop(b,[0,.356,-.114],.523,.07,gold,[PI/2,0,0])
      for(let j=-1;j<=1;j++){
        b.oval([j*.27,-.275,.257],[.185,.389,.277],dark)
        b.oval([j*.27,-.21,.458],[.133,.176,.107],gold)
      }
      b.oval([-s*.388,-.026,.343],[.204,.299,.21],bronze,[0,0,s*.4])
      bud(b,[0,.169,.476],.173)
    })
    r.moves.push(({t,gather,charge,strike,follow,stun,fury})=>{
      // Hands lock near twelve before the fists come down.
      const tick = .138*sin(t*(s>0?1.6:1))+fury*1.52*sin(t*2)
      hand.rotation.z = s*(1.237+tick*(1-charge)*(1-stun)-1.08*charge+1.71*strike+.82*follow+1.56*stun)
      fist.position.y = -1.269+.195*sin(t*3+s)-.24*gather+(1.58+.23*s)*charge-.35*strike-.44*stun
      fist.position.z = .66+2.256*strike+.43*follow
      fist.position.x = s*(1.984+.48*fury+.42*charge-.972*strike)
      fist.rotation.set(-.312-1.583*charge-.829*strike+.43*stun,0,s*(.183+.42*charge-.37*stun))
    })
  }
  r.moves.push(({t,breath,step,gather,charge,strike,follow,stun})=>{
    dial.position.y = 3.158+.117*breath-.1*gather+.46*charge-.25*stun
    dial.position.z = -.42*charge+.687*strike
    dial.rotation.set(-.21*charge+.233*strike,.089*step,.078*sin(t*2)-.19*stun)
    pendulum.rotation.z = .624*sin(t*3.8)*(1-stun)*(1-charge)+.92*charge-.71*follow
    pendulum.scale.y = 1-.18*stun
  })
}
