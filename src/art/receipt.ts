import * as T from 'three'
import { MeshBuilder,dropShadow } from './mesh.ts'
import { fibre,inscription,label,stamp } from './keepsakes/leaf.ts'
import { locale } from '../i18n/core.ts'
import { t } from '../i18n/desert.ts'
import { glow } from '../game/dew.ts'
import { TAU } from '../engine/math.ts'

const gold=0xffbf48,teal=0x138d91,lacquer=0x9b2d24
const {sin,cos}=Math

/** A squat two-spindle till with a ceramic chopstick jar. The four sticks
 * missing from the jar lie across the tray, one long and one short pair. */
export function till(){
  const root=new T.Group(),b=new MeshBuilder(),shade=dropShadow()
  shade.position.y=.055
  shade.scale.set(1.13,1,.91)
  for(const x of [-.55,.55])for(const z of [-.32,.32]){
    b.pillar([x,.28,z],.1,.075,1.12,0x763727,7)
    b.pillar([x,.61,z],.118,.118,.1,gold,7)
  }
  for(const [y,w,h,d,color] of [[.73,1.48,.18,.97,lacquer],[.81,1.6,.042,1.02,gold],[.87,1.61,.098,1.05,0x673528]]){
    b.box([0,y,0],[w,h,d],color)
  }
  b.box([-.16,.636,.51],[.84,.54,.036],teal)
  for(let i=0;i<3;i++)b.box([-.43+i*.27,.63,.54],[.163,.163,.028],gold,[0,0,.785])
  for(const x of [-.65,.23]){
    b.box([x,1.19,-.22],[.09,.64,.17],lacquer)
    b.oval([x,1.53,-.22],[.09,.09,.09],gold,undefined,8)
  }
  for(const y of [1.09,1.38]){
    b.beam([-.645,y,-.22],[.23,y,-.22],.134,0xffedba,.134,12)
    b.beam([-.76,y,-.22],[-.656,y,-.22],.088,gold)
  }
  b.pillar([.525,1.087,-.135],.142,.2,.33,teal,10)
  b.pillar([.525,1.25,-.135],.218,.218,.047,gold,10)
  b.pillar([.525,1.26,-.135],.182,.182,.041,0x452023,10)
  for(let i=0;i<16;i++)for(const gap of [-.016,.016]){
    const a=i*2.4,u=sin(a),v=cos(a),d=Math.sqrt(i/16)*.254,y=1.7+.071*sin(i*13)
    const x=.525+u*d+v*gap,z=-.135+v*d-u*gap
    b.beam([x-u*d*.51,1.23,z-v*d*.51],[x,y,z],.012,i%2?lacquer:0xe28831,.017,4)
  }
  for(const side of [-1,1])for(const z of [.197,.263]){
    b.beam([side*.043,.946,z],[side*(side===1?.52:.712),.946,z],.011,side===1?teal:lacquer,.024,6)
  }
  root.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true})),shade)
  return root
}

function slip(copy:boolean,mark:()=>string){
  const {map,refresh}=inscription(p=>{
    fibre(p,copy?['#fff0e0','#ed9da2']:['#fff9db','#ffdf9b'])
    const dark=copy?'#711e3c':'#05515a'
    p.fillStyle=dark
    for(const y of [22,474])p.fillRect(0,y,1024,15)
    for(const y of [59,445])p.fillRect(0,y,1024,4)
    for(let i=0;i<23;i++){
      p.fillRect(24,12+i*22,8,10)
      p.fillRect(981,12+i*22,8,10)
    }
    label(p,t(copy?'shopCopy':'customerCopy'),240,137,88,dark,374)
    const item=t('slipItem'),count=t('slipCount')
    if(locale()==='en'){
      label(p,item,350,216,74,dark,585)
      label(p,count,350,301,83,dark,560)
      label(p,t('slipNames'),505,394,80,dark,878)
      // A wider seal keeps all four letters upright on the curled sheet.
      p.save();p.translate(812,265);p.rotate(-.12)
      p.save();p.scale(1.42,.72);stamp(p,'',0,0,202,0);p.restore()
      label(p,mark(),0,0,89,'#ffedbd',222)
      p.restore()
    }else{
      label(p,item+'　'+count,389,276,98,dark)
      label(p,t('slipNames'),407,397,65,dark)
      stamp(p,mark(),850,274,202,-.12)
    }
    for(let i=0;i<18;i++)for(const dx of [0,8])p.fillRect(460+i*26+dx,100,5,i===17?35:58)
  },512,256)
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  material.addEventListener('dispose',()=>map.dispose())
  const geometry=new T.PlaneGeometry(2,1,24,4)
  const pos=geometry.attributes.position as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  const sheet=new T.Mesh(geometry,material)
  sheet.frustumCulled=false
  // March along the centre fold at a fixed spacing. Curl changes the
  // projected length of the paper without stretching the lettering.
  function ripple(t:number,wind:number){
    let x=0,y=0
    for(let i=0;i<=24;i++){
      const u=i/24,a=wind*(.63*sin(8*u-t*5)+.28*sin(16*u-t*8))
      if(i){x+=cos(a)/12;y+=sin(a)/12}
      for(let j=0;j<=4;j++){
        const v=j/4-.5
        pos.setXYZ(j*25+i,x-1+v*a*.12,-v+y,.15*wind*sin(11*u-t*4+v)+.17*v*v)
      }
    }
    pos.needsUpdate=true
  }
  return {sheet,ripple,refresh}
}

export function paperwork(mark:()=>string){
  const root=new T.Group(),copies=[slip(false,mark),slip(true,mark)]
  const pin=new T.Group(),b=new MeshBuilder()
  for(let i=0;i<16;i++){
    const a=TAU*i/16,d=a+TAU/16
    b.beam([cos(a)*.253,sin(a)*.253,0],[cos(d)*.253,sin(d)*.253,0],.054,i%4?gold:lacquer)
  }
  b.box([.18,-.205,0],[.25,.19,.112],gold,[0,0,.67])
  const glint=glow(0xffda46,2.46)
  pin.add(b.mesh(new T.MeshBasicMaterial({vertexColors:true}),false),glint)
  root.add(pin,...copies.map(c=>c.sheet))
  root.name='receipt'
  pin.name='eyelet'
  function clear(){
    pin.visible=false
    for(const c of copies)c.sheet.visible=false
  }
  clear()
  return {root,pin,glint,clear,
    refresh(){for(const c of copies)c.refresh()},
    show(i:number,t:number,wind:number){
      const c=copies[i]
      c.ripple(t,wind)
      c.sheet.visible=true
      return c.sheet
    },
  }
}
