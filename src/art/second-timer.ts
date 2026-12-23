import * as T from 'three'
import { Craft, cos, sin, TAU, PI, type Point } from './landmarks/craft.ts'
import { tint } from './mesh.ts'
import { smooth } from '../engine/math.ts'

const ink=0x132739,jade=0x05777b,bronze=0x994621,brass=0xe99639,gilt=0xffd579
const red=0xf12f21,cream=0xfff3cf,steel=0x568091,silver=0xe1f5f7
const face:Point=[PI/2,0,0]
const dialX=-.01,dialY=.288,post=.042,hinge=.622

// The tiny runner gets its own starting block, with twelve inset divisions.
// The crown is wide enough for the wind-up key to clear the grass.
export const daisHeight=.58
export function startingBlock(){
  const b=new Craft()
  const indigo=0x364064,slate=0x4f5473,stone=0x998c91
  b.stack(0,0,[[-.28,.58,indigo],[.058,.58,slate],[.11,.555,stone],[.115,.53,brass],
    [.157,.53,bronze],[.187,.431,ink],[.371,.405,indigo],[.393,.438,gilt],
    [.447,.504,slate],[.497,.514,stone],[.512,.526,brass],[.534,.526,gilt],
    [.538,.479,jade],[.559,.461,jade],[.561,.413,gilt],[daisHeight,.39,slate],[daisHeight,.001,ink]],36)
  for(let i=0;i<12;i++){
    const a=i*TAU/12,x=sin(a),z=cos(a),main=i%3===0
    b.box([.42*x,.277,.42*z],[main?.094:.042,main?.151:.089,.022],main?brass:jade,[0,a,0])
    b.box([.47*x,.551,.47*z],[main?.046:.021,.019,.072],main?gilt:cream,[0,a,0])
  }
  return b.mesh(new T.MeshStandardMaterial({vertexColors:true,metalness:.25,roughness:.53}))
}

// A plump grain with a bowed back and a clipped germ at the bottom.
function grain(){
  const b=new Craft()
  b.lathe([
    [0,.002,.002,0,.052],[.012,.059,.055,0,.057],[.058,.121,.11,0,.04],
    [.148,.163,.14,0,.014],[.26,.19,.16,0,-.012],[.347,.189,.158,0,-.019],
    [.44,.174,.14,0,-.004],[.516,.129,.106,0,.02],[.557,.068,.06,0,.046],
    [.564,.002,.002,0,.056],
  ],(x,y)=>tint(0xfff7e1,.76+.42*smooth(0,.18,y)-.24*smooth(.09,.19,x)*smooth(.1,.36,y)),20,2)

  // Narrow vents on the reverse, below the winding post.
  for(let i=-1;i<=1;i++){
    const w=i?.065:.088
    const y=.302+i*.039
    b.oval([-.013,y,-.155],[w,.01,.016],ink,undefined,10)
  }
  for(const y of [.142,.456]){
    b.pillar([0,y,-.134],.023,.023,.026,brass,10,face)
    b.box([0,y,-.148],[.029,.006,.004],bronze,[0,0,y*5])
  }

  // A stepped bezel sinks into the curved hull. Leave the middle dark
  // so the spoon can pass the hour markers without disappearing.
  const x=dialX,y=dialY
  const lip=[
    [0,.177,ink],[.12,.177,ink],[.137,.177,jade],[.14,.184,brass],
    [.153,.185,gilt],[.16,.177,brass],[.16,.168,bronze],[.166,.161,jade],
    [.166,.048,ink],
  ]
  b.rings(lip.length-1,32,(v,_,a)=>{
    const [r,z]=lip[Math.round(v*(lip.length-1))]
    return [x+r*sin(a),y+r*cos(a),z]
  },(_,__,___,v)=>lip[Math.round(v*(lip.length-1))][2])
  for(let j=0;j<12;j++){
    const a=j*TAU/12,major=j%3===0
    b.box([x+.111*sin(a),y+.111*cos(a),.18],
      major?[.021,.035,.008]:[.012,.019,.008],j===0?red:major?gilt:cream,[0,0,-a])
  }
  b.pillar([x,y,.19],.024,.021,.044,bronze,10,face)
  b.stack(post,0,[[.53,.074,bronze],[.557,.083,jade],[.571,.077,jade],
    [.574,.072,gilt],[.582,.069,brass],[.583,.042,bronze],[.627,.042,brass]],16)
  b.beam([post-.054,hinge,0],[post+.054,hinge,0],.038,bronze,.038,12)
  for(const s of [-1,1])b.oval([post+s*.054,hinge,0],[.009,.027,.027],gilt,undefined,8)
  return b
}

// Two pierced enamel wings with rolled brass edges. The entire bow
// hinges at the axle, leaving the post attached when the spring gives out.
function bow(){
  const b=new Craft()
  b.pillar([0,.024,0],.025,.019,.054,brass,10)
  b.oval([0,.085,0],[.074,.065,.036],red,undefined,10)
  const section=[
    [.079,.051,-.017,bronze],[.079,.051,.017,bronze],[.087,.058,.024,gilt],
    [.097,.065,.026,red],[.132,.091,.027,red],[.141,.1,.022,0xff9a4b],
    [.145,.104,.014,brass],[.145,.104,-.014,brass],[.14,.099,-.022,red],
    [.091,.062,-.023,red],[.079,.051,-.017,bronze],
  ]
  for(const s of [-1,1]){
    b.rings(section.length-1,20,(v,_,a)=>{
      const [w,h,z]=section[Math.round(v*(section.length-1))]
      return [s*.176+w*sin(a),.091+h*cos(a)+s*.009*sin(a),z]
    },(_,__,___,v)=>section[Math.round(v*(section.length-1))][3])
  }
  b.pillar([0,.087,.033],.032,.029,.016,gilt,10,face)
  b.box([0,.087,.042],[.038,.008,.004],bronze,[0,0,-.53])
  return b
}

function spoon(){
  const b=new Craft()
  b.beam([0,-.065,0],[0,.11,0],.02,silver,.011,8)
  b.oval([0,-.063,0],[.026,.033,.014],brass,undefined,8)
  b.pillar([0,0,.016],.037,.034,.024,gilt,16,face)
  b.oval([0,0,.029],[.024,.024,.014],red,undefined,10)
  // Flare the tip and dish the bowl, including the back and a bright lip.
  const bowl=[
    [0,.013,steel],[.46,.018,0x78a8bc],[.84,.034,silver],[1,.042,0xffffff],
    [1,.034,steel],[.77,.014,steel],[0,.004,silver],
  ]
  b.rings(bowl.length-1,16,(v,_,a)=>{
    const [r,z]=bowl[Math.round(v*(bowl.length-1))]
    return [.053*r*sin(a)*(1+.19*cos(a)),.194+.074*r*cos(a),z]
  },(_,__,___,v)=>bowl[Math.round(v*(bowl.length-1))][2])
  b.beam([0,.101,0],[0,.133,.036],.011,silver,.015,8)
  return b
}

function shoe(side:number){
  const b=new Craft()
  b.beam([0,.049,0],[-side*.067,.214,-.022],.023,brass,.017,8)
  b.lathe([[0,.062,.079,.02],[.016,.072,.094,.02],[.029,.072,.097,.022],
    [.053,.064,.085,.021],[.072,.043,.051,0],[.074,.001,.001,0]],
    (_,y)=>y<.017?ink:y<.031?brass:jade,12,1)
  return b
}

/** One second on the loose. The caller owns the floor position and yaw.
 * Wind and caught are absolute fractions, so replay and still poses can seek. */
export function secondTimer(){
  const root=new T.Group()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.14})
  const body=grain().mesh(material),key=bow().mesh(material),hand=spoon().mesh(material)
  const feet=[-1,1].map(s=>({s,foot:shoe(s).mesh(material)}))
  root.add(body)
  for(const {foot} of feet)root.add(foot)
  body.add(key,hand)
  hand.position.set(dialX,dialY,.211)
  key.position.set(post,hinge,0)

  function animate(time:number,wind:number,caught:number){
    // Rush through three pairs of steps, then wait for the same second.
    const t=time-Math.floor(time)
    const drop=smooth(.06,.7,caught)
    const live=wind*(1-smooth(0,.4,caught))
    const hurry=live*smooth(0,.08,t)*(1-smooth(.54,.7,t))
    const step=t*TAU*5,beat=sin(step)
    const shift=hurry*(.031*sin(t*TAU*1.5)-.011*beat)
    body.position.set(shift,(1-drop)*.099+.018*hurry*beat*beat,0)
    body.rotation.set(.036*hurry*cos(step*2),.136*hurry*beat,-.089*hurry*cos(step))
    for(const {foot,s} of feet){
      const lift=hurry*Math.max(0,s*beat)
      foot.position.set(s*(.097+.067*drop+.019*lift),.05*lift,.11*lift*s*cos(step))
      foot.rotation.y=s*(.23+.57*drop)
    }
    const click=smooth(.52,.59,t)-smooth(.68,.85,t)
    hand.rotation.z=(-PI/3+live*(.52*click+.037*beat))*(1-smooth(.26,.71,caught))
    key.rotation.set(-1.43*smooth(.4,.94,caught),.43*live*sin(t*TAU)+.055*hurry*beat,0,'YXZ')
  }
  animate(0,0,0)
  return {root,animate}
}
