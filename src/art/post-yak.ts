import * as T from 'three'
import { Craft, cos, sin, TAU } from './landmarks/craft.ts'
import { dropShadow, tint } from './mesh.ts'
import { clamp, mix, smooth } from '../engine/math.ts'

const ink=0x28182b,fur=0x673135,honey=0xbc6141,cream=0xfff0c7,red=0xd22e39,gold=0xffae30,teal=0x006369
const sides=[-1,1]
export const stamps=[-3.1,0,3.1]
export const reach=5

// Each sheet is picked up from the ice and comes to rest on the same animal.
function postage(index:number){
  const b=new Craft(),color=[red,teal,0x753f99][index]
  b.box([0,0,0],[2.08,1.81,.043],cream)
  for(const s of sides)for(let j=-3;j<=3;j++){
    b.pillar([j*.304,s*.905,0],.127,.127,.042,cream,8,[Math.PI/2,0,0])
    b.pillar([s*1.04,j*.257,0],.105,.105,.042,cream,8,[Math.PI/2,0,0])
  }
  b.box([0,0,.026],[1.86,1.585,.022],color)
  b.pillar([.43,.38,.05],.28,.28,.028,gold,16,[Math.PI/2,0,0])
  for(const [x,y,r] of [[.34,-.31,.48],[-.25,-.12,.62]]){
    b.box([x,y,.079],[r,r,.028],cream,[0,0,Math.PI/4])
  }
  b.box([0,-.59,.103],[1.67,.234,.026],color)
  for(let j=0;j<3;j++)b.box([-.47+j*.43,-.57,.13],[.31,.047,.02],gold)
  return b
}

function letter(){
  const b=new Craft()
  b.box([0,0,0],[1.52,.91,.071],cream)
  for(const s of sides){
    b.beam([0,-.09,.04],[.74*s,.44,.04],.026,red)
    b.beam([s*.19,.026,.04],[.74*s,-.43,.04],.015,honey)
  }
  for(let j=0;j<7;j++)b.box([-.57+j*.186,-.31,.05],[.135,.164,.021],j%2?teal:red)
  b.pillar([0,-.083,.074],.151,.155,.068,red,14,[Math.PI/2,0,0])
  b.jewel([0,-.083,.122],.08,.171,gold)
  return b
}

function parcel(table:boolean){
  const b=new Craft()
  if(table){
    for(const s of sides)for(const t of sides)b.beam([.42*s,0,.184*t],[.37*s,.37,.155*t],.045,fur,.067)
    b.box([0,.324,0],[.96,.134,.52],red)
    b.box([0,.405,0],[1.12,.088,.63],gold)
    for(const s of sides){
      b.stack(.29*s,0,[[.45,.092,teal],[.49,.092,teal],[.554,.166,cream],[.615,.181,teal],[.618,.168,cream]])
      b.oval([.29*s,.61,0],[.145,.08,.145],0xffffff)
      for(const t of sides)b.beam([.29*s+t*.066,.62,0],[.29*s+t*.034+.09,.842,-.065],.012,fur)
    }
  }else{
    b.pillar([0,.442,0],.402,.402,.28,red,24,[Math.PI/2,0,0])
    b.pillar([0,.442,.148],.369,.369,.041,cream,24,[Math.PI/2,0,0])
    for(let j=0;j<12;j++){
      const a=j*TAU/12
      b.box([.297*sin(a),.442+.297*cos(a),.178],[.026,j%3?.046:.083,.024],teal,[0,0,-a])
    }
    for(const s of sides){
      b.beam([0,.442,.198],[s*.17,s<0?.552:.645,.198],.025,ink)
      b.beam([s*.2,.22,0],[s*.28,0,0],.045,teal)
      b.beam([s*.16,.681,0],[s*.34,.934,0],.028,ink)
      b.oval([s*.305,.822,0],[.185,.124,.156],gold,[0,0,-s*.62])
    }
    b.hoop([0,.872,0],.121,.039,teal,14)
  }
  return b
}

// A flat, grooved tongue rolled at the end. Its root and tip are solved in
// the same space as the stamps, even while the neck and mandible pivot.
function ribbon(){
  const b=new Craft()
  b.rings(14,12,(v,_,a)=>{
    const r=(.65+.35*sin(v*2))*(1-smooth(.93,1,v))
    return [-.396*sin(a)*r,.144*cos(a)*r-.15*sin(v*3.63)+.08*smooth(.76,1,v),v]
  },(x,y)=>Math.abs(x)<.023?0xc73565:y<-.16?0xe53b69:0xff7895)
  return b
}

export interface Delivery {
  index:number
  load:number
  ring:boolean
  lick:number
  caught:boolean
}

export function postYak(table:boolean){
  const root=new T.Group(),rig=new T.Group()
  root.name='松風驛・掛號'
  const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.82})
  const shadow=dropShadow()
  shadow.scale.set(2.54,2.98,1)
  shadow.position.y=.032
  root.add(shadow,rig)

  const b=new Craft()
  for(const s of sides)for(const t of sides){
    const x=s*.78,z=t*.86
    for(const h of sides)b.oval([x+h*.119,.165,z+.082],[.159,.162,.323],ink,[0,h*.11,0],8)
    b.pillar([x,.654,z],.205,.367,.928,fur,9)
    b.pillar([x,.322,z],.231,.236,.094,red,9)
  }
  b.sweep([[0,1.83,-1,.169],[.32,1.33,-1.742,.108],[.21,.67,-1.775,.184],[-.06,.422,-1.824,.021]],honey,ink)
  rig.add(b.mesh(coat))
  const wool=new Craft()
  wool.oval([0,1.53,-.04],[1.325,1.22,1.637],fur,undefined,16)
  // Two staggered skirts fall into the backs of the knees.
  for(let i=0;i<19;i++){
    const a=i*TAU/19,x=sin(a),z=cos(a)
    wool.sweep([[.87*x,2.26,1.11*z,.32],[1.05*x,1.51,1.244*z,.388],
      [1.13*x+.085,.904,1.38*z,.252],[1.29*x-.12,.463+.123*sin(i*4),1.48*z,.012]],
    tint(fur,1.3+.5*sin(i*5)),ink,6,2)
  }
  for(const s of sides){
    wool.box([s*1.266,1.591,-.331],[.262,1.07,1.43],teal,[0,0,s*.066])
    wool.box([s*1.43,1.89,-.331],[.193,.506,1.513],red)
    wool.box([s*1.536,1.649,-.331],[.044,.215,.31],gold)
    for(let i=0;i<3;i++)wool.box([s*1.188,2.207,-.38+.16*i],[.069,.52,.47],cream,[.27,0,s*.4])
  }
  wool.oval([0,1.454,.795],[1.37,.49,.931],red)
  const mass=wool.mesh(coat)
  rig.add(mass)
  const chime=new Craft()
  chime.stack(0,0,[[-.58,.006,ink],[-.516,.263,gold],[-.463,.244,gold],[-.441,.19,teal],[-.392,.19,gold],[-.223,.157,gold],[-.165,.012,gold]])
  chime.beam([0,-.194,0],[0,0,0],.047,red)
  const bell=chime.mesh(coat)
  bell.position.set(0,1.305,1.72)
  mass.add(bell)

  const face=new Craft()
  face.oval([0,.107,0],[1.069,.989,.89],fur,undefined,18)
  for(const s of sides){
    face.sweep([[.74*s,.56,0,.296],[1.327*s,.478,0,.21],[1.703*s,.762,.055,.135],
      [1.789*s,1.144,.061,.078],[1.676*s,1.488,.044,.004]],0xe29b4d,cream,10)
    face.beam([s*1.02,.514,0],[s*1.187,.484,0],.27,teal,.248,12)
    face.beam([s*1.195,.484,0],[s*1.266,.482,0],.252,gold,.238,12)
    face.oval([s*1.139,.065,.02],[.449,.191,.212],ink,[0,0,-s*.362])
    face.oval([s*1.18,.055,.158],[.259,.102,.08],honey,[0,0,-s*.362])
    face.oval([s*.635,-.188,.425],[.456,.5,.344],0x482532)
    face.oval([s*.564,.221,.666],[.365,.368,.204],ink)
  }
  for(let i=-3;i<=3;i++){
    const x=i*.223,h=1.108-.058*i*i
    face.sweep([[x,h-.18,.066,.209],[x+.085,h,.414,.243],[x+.099,h-.072,.715,.192],
      [x-.104,h-.426,.991-.022*i*i,.008]],i%2?0xa84d35:honey,0x652939,8)
  }
  face.oval([0,-.231,.945],[.872,.43,.588],0xf0a578,undefined,22)
  for(const s of sides){
    face.oval([.321*s,-.21,1.443],[.152,.121,.048],ink,[.018,.32*s,-.2*s])
    for(let j=0;j<3;j++)face.oval([s*(.46+.089*j),-.36+.06*(j%2),1.358-j*.072],[.027,.026,.025],honey,undefined,6)
  }
  const head=face.mesh(coat)
  rig.add(head)
  const white=new Craft(),dots=new Craft()
  for(const s of sides){
    white.oval([s*.564,0,0],[.306,.312,.187],0xfff7e2,undefined,16)
    dots.oval([s*.493,0,.163],[.099,.116,.054],ink)
    dots.oval([s*.493-.023,.051,.21],[.031,.035,.014],0xffffff,undefined,7)
  }
  const eyes=white.mesh(coat,false),pupils=dots.mesh(coat,false)
  eyes.position.set(0,.224,.735);eyes.add(pupils);head.add(eyes)
  const lower=new Craft()
  lower.oval([0,-.034,.44],[.718,.209,.495],0xc56b59)
  lower.oval([0,.072,.42],[.66,.132,.457],ink)
  for(const s of sides)lower.box([s*.127,.124,.85],[.191,.157,.081],cream,[0,0,.081*s])
  lower.sweep([[0,-.102,.308,.325],[0,-.248,.32,.268],[-.119,-.538,.32,.023]],fur,ink)
  const jaw=lower.mesh(coat)
  jaw.position.set(0,-.594,.47);head.add(jaw)
  const mail=letter().mesh(coat)
  mail.position.set(0,-.94,1.423);head.add(mail)

  const tongue=ribbon().mesh(coat)
  const gift=parcel(table).mesh(coat)
  tongue.visible=gift.visible=false
  rig.add(tongue);head.add(gift)
  const paper=stamps.map((_,i)=>postage(i).mesh(coat,false))
  const marker=new Craft()
  for(const s of sides){
    for(const k of sides)marker.beam([s+k*.253,.221,0],[s,0,0],.087,gold,.1)
    marker.beam([s,.062,0],[s,.511,0],.098,gold)
    for(const z of sides)marker.jewel([1.209*s,.093,z*.967],.122,.481,cream)
  }
  const arrow=marker.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  const rim=new Craft()
  rim.hoop([0,0,0],1.43,.11,gold)
  const ring=rim.mesh(arrow.material,false)
  ring.rotation.x=-Math.PI/2
  rig.add(...paper,ring,arrow)
  const tip=new T.Vector3(),pin=new T.Vector3(),rotation=new T.Quaternion()
  function act(t:number,d:Delivery|undefined,show:number,look:number,still:boolean){
    const index=d?.index??0,x=stamps[index],load=d?.load??0
    const lick=d?.lick??-1,good=d?.caught??false
    const extend=smooth(-.29,0,lick)-smooth(.155,.663,lick)
    const pull=smooth(.16,.733,lick),lift=load*(1-smooth(-.33,-.102,lick))
    const wobble=still?0:sin(t*2.45)
    const out=show>=0,drop=smooth(.115,.625,show)
    const snooze=!table&&out?smooth(.918,1.295,show):0
    const shake=!table&&out&&!still?sin(show*59)*drop*(1-snooze):0
    mass.scale.y=1+.018*wobble-.061*lift-.104*extend
    mass.rotation.z=-x*.017*extend
    bell.rotation.z=.142*wobble+lift*.59*sin(t*16)
    head.position.set(.135*x*extend,2.23+.035*wobble+.242*lift-.573*extend-.153*snooze,1.107+.33*extend)
    head.rotation.set(.252*extend-.233*lift+.07*snooze,!d?look:.18*x*(load+extend*.14),
      out?.124*drop-.11*snooze:.049*wobble,'YXZ')
    const chew=d||out?0:Math.max(0,sin(t*4.18))**3
    const open=.137*chew+.181*lift+.607*extend+.316*sin(drop*Math.PI)+.229*snooze
    jaw.rotation.x=open
    mail.visible=!d&&!out
    mail.rotation.z=-.118+.064*chew;mail.position.y=-.939-.089*chew
    const blink=still?0:smooth(.985,1,cos(t*1.442))
    eyes.scale.y=1-.968*Math.max(blink,snooze)
    pupils.position.set(out?0:d?.ring?0:.102*clamp(d?x:look*4,-1,1),out?.034:d?.ring?.107:-.037,0)
    gift.visible=out&&drop>0
    if(gift.visible){
      gift.scale.setScalar(drop)
      gift.position.set(0,.093+sin(drop*Math.PI)*(still?0:.538),1.307)
      gift.rotation.set(0,table?-.166:0,-.109*drop+.119*shake)
    }

    arrow.visible=ring.visible=!!d&&lick<0
    if(arrow.visible){
      arrow.position.set(x,1.043+.103*wobble+(d!.ring?.836:0),reach-.641)
      arrow.rotation.z=d!.ring?Math.PI:0
      ring.position.set(x,.055,reach)
      ring.scale.setScalar(1.18-.251*load)
    }
    tongue.visible=extend>.026
    if(tongue.visible){
      tongue.position.set(0,-.636,1.095).applyQuaternion(head.quaternion).add(head.position)
      tip.set(x,.226+(good||lick<0?0:.819),reach+.243)
      tongue.scale.z=tongue.position.distanceTo(tip)*extend
      tongue.quaternion.setFromUnitVectors(pin.set(0,0,1),tip.sub(tongue.position).normalize())
    }
    for(const [i,p] of paper.entries()){
      p.visible=!!d||out
      if(!p.visible)continue
      const f=out||i<index?1:i===index&&good?pull:0
      const side=stamps[i]/3.1
      pin.set(side*1.507,side?.73:1.326,side?.214:.52).applyQuaternion(head.quaternion).add(head.position)
      p.position.set(stamps[i],.051,reach).lerp(pin,f)
      p.position.y+=sin(f*Math.PI)*.343
      p.rotation.set(-Math.PI/2,0,0)
      rotation.setFromAxisAngle(tip.set(0,0,1),side*.392-.084).premultiply(head.quaternion)
      p.quaternion.slerp(rotation,f)
      p.scale.setScalar(mix(1,.315,f))
    }
  }
  // At the gate one mesh breathes over the hoof shadow. Bake the actual
  // resting pose, so the coat, satchels and letter don't change at the cut.
  act(0,undefined,-1,0,true)
  rig.updateMatrixWorld(true)
  const batch=new Craft(),v=new T.Vector3()
  rig.traverseVisible(part=>{
    if(!(part instanceof T.Mesh))return
    const geo:T.BufferGeometry=part.geometry,attr=geo.getAttribute('position')
    const base=batch.positions.length/3
    for(let i=0;i<attr.count;i++){
      v.fromBufferAttribute(attr,i).applyMatrix4(part.matrixWorld)
      batch.positions.push(v.x,v.y,v.z)
    }
    batch.colors.push(...geo.getAttribute('color').array)
    for(const i of geo.index!.array)batch.indices.push(i+base)
  })
  const idle=batch.mesh(coat,false)
  root.add(idle)
  function pose(t:number,d:Delivery|undefined,show:number,look:number,still:boolean,far:boolean){
    idle.visible=far;rig.visible=!far
    if(far)idle.scale.y=still?1:1+.013*sin(t*2.45)
    else act(t,d,show,look,still)
  }
  return {root,pose}
}
