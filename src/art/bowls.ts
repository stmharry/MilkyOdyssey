import * as T from 'three'
import {MeshBuilder, tint, type Point} from './mesh.ts'
import {mix, smooth, TAU} from '../engine/math.ts'
import {plant} from './springs.ts'
import {glow} from '../game/dew.ts'
import {seeds} from '../game/seeds.ts'

const {sin,cos}=Math
const gold=0xfaca73, leaf=0x68834a, clay=0xaf6338
const glaze=[0x296576,0x9e4131,0xe58753,0x157881,0x5488aa,0x587448,0x474976]
const dot=(i:number)=>.303*(i-3.5)

function foot(m:MeshBuilder){
  // A deep, stepped foot follows the slope even on the uphill side.
  m.pillar([0,-.181,0],.571,.526,.79,0x546058,10)
  m.pillar([0,.225,0],.59,.614,.091,0x919487,12)
  m.pillar([0,.293,0],.52,.534,.086,0x544844,12)
  m.pillar([0,.361,0],.598,.61,.071,0x8e5233,12)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    const x=.509*sin(a),z=.509*cos(a)
    m.rock([x,.06+.061*sin(i*4),z],[.196,.115,.132],tint(leaf,1+.22*sin(i)),[.245,a,.6*sin(a)])
  }
}
function pottery(i:number){
  const m=new MeshBuilder(),tone=glaze[i]
  foot(m)
  m.lathe([[.392,.212],[.454,.213],[.518,.355],[.679,.516],[.832,.597],
    [.913,.596],[.934,.61],[.961,.576],[.889,.547],[.836,.522],[.765,.45]],
    (_x,y,_z,u)=>u>.68?0xffedbf:tint(tone,.49+Math.max(0,(y-.38)*1.29)),28,1)
  m.pillar([0,.421,0],.236,.236,.056,gold,20)
  m.lathe([[.837,.594],[.84,.605],[.875,.608],[.878,.594]],0xffedc0,28,1)
  m.pillar([0,.633,0],.492,.517,.03,gold,28)
  m.pillar([0,.817,0],.522,.522,.021,i===3||i===6?0x388f92:0x57392c,26)
  for(let j=0;j<19;j++){
    const a=j*2.4,r=.465-.063*(j%4)
    m.rock([r*sin(a),.833,r*cos(a)],[.059,.036,.061],
      i===3||i===6?j%2?0x94e4d7:0xc1e6b4:j%2?0x7a4d34:0x8b984c,[.22,a,0])
  }
  for(let j=0;j<8;j++){
    const a=dot(j)
    m.oval([.551*sin(a),.746,.551*cos(a)],[.079,.082,.026],gold,[-.53,a,0],8)
    m.oval([.569*sin(a),.752,.569*cos(a)],[.065,.066,.023],0x403333,[-.53,a,0],7)
  }
  for(let j=-3;j<=3;j++){
    const a=Math.PI+j*.345
    m.box([.566*sin(a),.759,.566*cos(a)],[.082,.084,.033],gold,[-.48,a,.78])
  }
  return m.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.511}))
}

// Seven glazed, rice-shaped spoons lead around the trees. This path is
// laid only after breakfast so the arrival view of the shrine stays wild.
export function spoonTrail(floor:(x:number,z:number)=>number){
  const m=new MeshBuilder()
  const points=[[16.22,25.94],[17.74,28.07],[20.23,29.49],[23.32,29.43],
    [26.384,28.73],[29.54,27.47],[30.793,25.252],[29.94,23.696]]
  for(let i=0;i<7;i++){
    const [a,b]=points[i],[x,z]=points[i+1]
    const yaw=Math.atan2(x-a,z-b),dx=sin(yaw),dz=cos(yaw)
    const s=(i%2?.61:-.61)
    const sx=a+dz*s,sz=b-dx*s,h=floor(sx,sz)
    const top:Point=[sx+dx*.194,h+.638,sz+dz*.194]
    m.rock([sx,h-.04,sz],[.33,.219,.275],0x808459,[.12,yaw,0])
    m.beam([sx,h-.06,sz],top,.055,0xd1995d,.05,8)
    m.oval(top,[.151,.221,.062],0xfff4cf,[-.172,yaw,0],10)
    m.oval(top,[.124,.179,.072],glaze[i],[-.172,yaw,0],10)
    m.oval(top,[.061,.097,.082],seeds[i].color,[-.172,yaw,0],8)
    for(let j=0;j<4;j++){
      const t=.25*j,hash=2.411*(i*4+j)
      const offset=.119*sin(hash)
      const px=mix(a,x,t)+dz*offset,pz=mix(b,z,t)-dx*offset
      const rise=(u:number,v:number)=>Math.atan((floor(px+.18*u,pz+.18*v)-floor(px-.18*u,pz-.18*v))/.36)
      const size=.271+.072*cos(hash)
      m.rock([px,floor(px,pz)-.035,pz],[size*1.27,.085,size],j===0?0xd4b087:j===2?0xc0ad89:0xab9877,
        [-rise(dx,dz),yaw,rise(dz,-dx)])
    }
  }
  return m.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.82}),false)
}

export function teacup(i:number){
  const root=new T.Group(),living=plant(i)
  living.position.y=.823
  const ready=glow(0xffed9e,1.28)
  const marker=new MeshBuilder()
  for(let j=0;j<8;j++){
    const a=dot(j)
    marker.oval([.591*sin(a),.763,.591*cos(a)],[.052,.053,.031],0xffe796,[-.53,a,0],7)
  }
  const pearls=marker.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  const stride=marker.indices.length/8
  ready.position.set(0,2.052,.052)
  root.add(pottery(i),living,ready,pearls)
  return {root,living,ready,update(t:number,n:number,sun:number,moving:boolean){
    living.visible=n>0
    pearls.visible=n>0
    if(!n){ready.visible=false;return}
    pearls.geometry.setDrawRange(0,n*stride)
    ready.visible=n===8&&sun===0
    const wind=moving?.82*sin(t*1.79-i*2)+.55*sin(t*2.94+i):0
    if(ready.visible)ready.scale.setScalar(.603+.137*wind)
    const k=.274+.058*n
    living.scale.setScalar(mix(k,1,sun)+.052*sin(sun*Math.PI))
    living.rotation.z=.036*wind*(i===2||i===1?.29:1)
    living.morphTargetInfluences![0]=1-sun
  }}
}

export function waterDrops(){
  const root=new T.Group()
  const m=new MeshBuilder()
  m.lathe([[-.096,.001],[-.06,.067],[0,.079],[.071,.043],[.15,.001]],
    (_x,y)=>new T.Color(0x50adeb).lerp(new T.Color(0xfffee7),(y+.1)*5),9,1)
  m.oval([-.029,.041,.05],[.018,.027,.016],0xfffcdd,undefined,6)
  const base=m.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.14,emissive:0x225667}),false)
  const pearls=Array.from({length:8},()=>base.clone())
  const light=glow(0xffd776,1.58)
  root.add(...pearls,light)
  root.visible=false
  function update(age:number){
    root.visible=age>0&&age<1.11
    if(!root.visible)return
    for(const [i,drop] of pearls.entries()){
      const a=dot(i)
      const u=smooth(0,.615,age-i*.031)
      const r=.593*(1-u)+.34*sin(Math.PI*u)
      const fall=smooth(.805,1.064,age)
      const y=.761+1.472*u+.041*sin(i*7)*sin(u*Math.PI)-1.4*fall
      drop.position.set(r*sin(a+.26*u),y,r*cos(a+.26*u))
      const size=smooth(.016,.123,age-i*.031)*(1+.782*u)*(1-fall**4)
      drop.scale.set(size,size*(1+fall*.7),size)
    }
    light.position.copy(pearls[3].position)
    light.scale.setScalar(smooth(.14,.74,age)*(1-smooth(.842,1.09,age)))
  }
  return {root,update}
}

// One last place setting. The base floats just under the water line
// and the chopsticks balance across the rim, clear of the bamboo pivot.
function supper(){
  const m=new MeshBuilder()
  m.lathe([[-.072,.112],[-.014,.114],[.004,.145],[.072,.217],[.137,.238],
    [.151,.239],[.153,.216],[.114,.209],[.035,.136],[.008,.016]],
    (_,y,_z,v)=>v>.55?0xfff8df:y>.131?gold:0xc7643a,24,1)
  m.pillar([0,.104,0],.197,.198,.018,0xefcf96,24)
  m.oval([0,.116,0],[.176,.064,.176],0xfff9db,undefined,12)
  for(let i=0;i<21;i++){
    const a=i*2.4,r=.024*Math.sqrt(i)*1.46
    m.oval([r*cos(a),.176-1.82*r*r,r*sin(a)],[.018,.012,.01],i%2?0xfff2b6:0xfffee6,[.172,a,.07],5)
  }
  for(const s of [.098,.151]){
    m.beam([-.308,.164,s],[.36,.177,s],.01,0x7a3526,.019,9)
    m.beam([.199,.173,s],[.221,.174,s],.019,0xf9cb6b,.019,9)
  }
  for(let i=0;i<15;i++){
    const a=i*TAU/15
    m.oval([.224*sin(a),.094,.224*cos(a)],[.028,.023,.013],0xffe999,[0,a,.785],5)
  }
  return m.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.36,emissive:0x533519}),false)
}

/** A bamboo tipping tube. Its pivot sits above two cross-lashed legs.
 * The weighted closed end falls back onto a flat stone as it drains. */
export function spring(){
  const root=new T.Group(),m=new MeshBuilder()
  m.pillar([0,-.094,0],.973,.814,.716,0x646753,10)
  m.lathe([[.17,.791],[.29,.936],[.46,.855],[.54,.795],[.52,.715],[.39,.633]],0x9f9e82,14,1)
  m.pillar([0,.436,0],.72,.728,.02,0x3b9193,20)
  for(let j=0;j<12;j++){
    const a=j*TAU/12
    m.rock([.84*sin(a),.166,.84*cos(a)],[.23,.174,.158],j%2?0x5f803e:0x9f9f5a,[.1,a,.26])
  }
  for(const d of [-1,1]){
    const a:Point=[-.074,.31,.46*d],b:Point=[.048,1.36,.251*d]
    m.beam(a,b,.061,0x8c622d,.052,10)
    for(const z of [1.12,1.19,1.26])m.oval([.027,z,.278*d],[.077,.037,.084],0xd4a050,undefined,7)
  }
  m.beam([.032,1.153,-.412],[.032,1.153,.412],.05,0x643a21)
  m.beam([-.627,.03,-.465],[-.627,1.792,-.465],.096,0x527238,.09,10)
  m.beam([-.627,1.717,-.47],[-.32,1.628,-.02],.067,0xb8b15b)
  for(let j=0;j<5;j++)m.pillar([-.627,.361+j*.34,-.465],.104,.107,.05,0x879041,10)
  m.rock([-.638,.487,0],[.245,.268,.27],0x867565)
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.58})
  const spout=new MeshBuilder()
  spout.beam([-.671,0,0],[.76,0,0],.137,0x929644,.141,14)
  for(const k of [-.611,-.188,.436,.749])spout.beam([k-.017,0,0],[k+.017,0,0],.151,k>.66?gold:0xbeb158,.149,14)
  spout.beam([.766,0,0],[.772,0,0],.118,0x56482c,.116,14)
  for(let i=-1;i<=1;i++)spout.beam([i*.036-.007,0,0],[i*.036+.007,0,0],.151,clay,.151,14)
  const tip=spout.mesh(material)
  tip.position.set(.032,1.153,0)
  const stream=new T.Mesh(new T.CylinderGeometry(.019,.027,1,6),new T.MeshBasicMaterial({color:0xc0f6ed}))
  const arc=stream.clone(),ripple=new T.Mesh(new T.TorusGeometry(.225,.018,4,24),stream.material)
  ripple.rotation.x=Math.PI/2
  root.add(m.mesh(material),tip,stream,arc,ripple)
  const lids=new MeshBuilder()
  for(let i=0;i<7;i++){
    const a=.363*(i-3)
    lids.oval([.816*sin(a),.436,.816*cos(a)],[.085,.084,.039],seeds[i].color,[0,a,0],7)
  }
  const studs=new T.MeshStandardMaterial({vertexColors:true})
  const row=lids.mesh(studs,false)
  const bowl=supper(),shine=glow(0xffde72,.98)
  root.add(row,bowl,shine)
  return {root,bowl,update(t:number,full:boolean,meal=0){
    const u=t%4.38
    const a=.129-.635*smooth(3.06,3.51,u)+.635*smooth(3.71,4.18,u)
    tip.rotation.z=a
    const low=1.25-.32*sin(a)
    stream.scale.y=1.632-low;stream.position.set(-.32,(1.632+low)*.5,-.023)
    const end=1.14+.763*sin(a)
    const q=smooth(3.19,3.5,u)*(1-smooth(3.67,3.984,u))
    arc.visible=q>.02
    arc.scale.set(q,end-.44,q)
    arc.position.set(.032+.771*cos(a),(end+.44)*.5,0)
    const w=smooth(3.38,4.349,u)
    ripple.visible=w>0&&w<.999
    ripple.position.set(.52-.15*w,.453,0)
    ripple.scale.setScalar(.16+1.22*w)
    studs.emissive.setHex(full?0x976124:0)
    bowl.visible=meal>0
    shine.visible=meal>0&&meal<1
    if(meal>0){
      bowl.position.set(.406,.47+.011*sin(t*3)-.239*(1-meal),.139)
      bowl.rotation.set(.047*sin(t*3),.064+.093*sin(t*.894),.031*cos(t*3))
      shine.position.copy(bowl.position);shine.position.y+=.18
      shine.scale.setScalar(1.64*sin(meal*Math.PI))
    }
    return u
  }}
}
