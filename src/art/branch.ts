import * as T from 'three'
import { TAU,random } from '../engine/math.ts'
import { MeshBuilder,tint,type Point } from './mesh.ts'
import { flowerbeds } from '../game/throw.ts'
import { glow } from '../game/dew.ts'

const {sin,cos}=Math
const soft=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.84})

/** The mailman's fourth letter. Two forked ends, bark stripped by two
 * front teeth, and the delivery ribbon with a live bud behind the knot. */
export function branch(reply=false){
  const m=new MeshBuilder()
  const coat=0x995022,cut=0xffd891
  m.beam([-.53,.028,0],[-.23,0,0],.042,coat,.054,9)
  m.beam([-.232,0,0],[.374,0,0],.054,0xa55723,.047,10)
  m.beam([.36,0,0],[.712,.097,-.017],.048,coat,.026,8)
  m.beam([.482,.034,-.009],[.613,.214,.026],.033,coat,.017,8)
  m.beam([-.507,.025,0],[-.718,-.048,.063],.045,0x834020,.058,9)
  m.beam([-.349,.013,0],[-.531,.182,.062],.039,coat,.019,7)
  m.oval([-.718,-.048,.063],[.009,.05,.05],cut,[.08,.24,.33])
  m.oval([.711,.097,-.017],[.006,.024,.023],cut,[0,.073,.29])
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    m.beam([-.423,.019+.044*sin(a),.044*cos(a)],[.433,.016+.04*sin(a+.08),.04*cos(a+.08)],
      .006,i%2?0x824023:0xd28745,.003,4)
  }
  for(const s of [-1,1]){
    const x=.073*s
    m.oval([x,.046,.024],[.037,.009,.024],cut,[.49,0,-.07*s])
    m.oval([x,.045,.026],[.028,.01,.018],0x784326,[.49,0,-.07*s])
    m.oval([.617+s*.074,.239,.03],[.119,.046,.027],s>0?0xa9c541:0x5f952e,[.32,.17,s*.41],9)
  }
  if(reply)for(let i=0;i<3;i++){
    const x=.167+.071*i
    m.oval([x,.041,.021],[.027,.01,.021],cut,[.43,0,.054*i])
    m.oval([x,.04,.024],[.019,.01,.014],0x784326,[.43,0,.054*i])
  }
  for(let i=0;i<4;i++){
    const x=-.508+i*.033,y=.022-i*.003
    m.beam([x,y,0],[x+.035,y-.003,0],.062,i===1?0xffbb4b:0xd93124,.064,12)
  }
  m.oval([-.455,.074,.028],[.069,.067,.06],0xf45331)
  for(const s of [-1,1]){
    const q=new T.TorusGeometry(.108,.027,6,16)
    m.append(q,[-.455+s*.082,.125,.031],[.96,.51,1],0xeb331f,[.16,.12,s*.71])
    q.dispose()
  }
  m.box([-.552,-.073,.059],[.074,.259,.019],0xd52b1b,[-.38,.18,-.59])
  m.box([-.416,-.052,.052],[.069,.217,.019],0xf55028,[-.28,.036,.28])
  const stick=m.mesh(soft())
  stick.name='第四封信'
  return stick
}

// A stem for each successful throw. The same flowers stay by the two
// teacups after the handover and can be revisited in daylight or at night.
export function bouquet(){
  const m=new MeshBuilder()
  for(const [i,x,y,z] of [[0,-.102,.376,.164],[1,.035,.503,-.071],[2,.096,.317,-.247]]){
    m.beam([0,-.143,.015],[x,y,z],.018,0x56903a,.013,7)
    const petals=i===1?9:11
    for(let j=0;j<petals;j++){
      const t=j*TAU/petals+.35*i
      const dy=.106*sin(t),dx=.106*cos(t)
      m.oval([x+.429*dx,y+dy,z+.903*dx],[.095,.046,.036],
        tint(flowerbeds[i].color,.94+.1*sin(t*2)),[0,-1.127,t],10)
    }
    m.oval([x-.018,y,z+.012],[.061,.064,.065],0xffb630)
    m.oval([x*.6-.049,y*.57,z*.61],[.146,.032,.068],0x79a737,[.06,-1,.79],9)
  }
  const sprig=m.mesh(soft())
  sprig.name='三種花'
  return sprig
}

function stamp(b:MeshBuilder,x:number,y:number,z:number,r:number,col:number){
  b.oval([x,y,z],[.42*r,.009,.32*r],col)
  for(let j=0;j<4;j++){
    const a=(j-1.5)*.745
    b.oval([x+sin(a)*.57*r,y,z-cos(a)*.62*r],[.131*r,.01,.186*r],col,[0,-a*.356,0])
  }
}

export function postbox(){
  const b=new MeshBuilder()
  const rand=random(5351)
  b.pillar([0,.251,0],.612,.49,.692,0x784832,17)
  for(let i=0;i<17;i++){
    const t=(i+.5)*TAU/17
    const r=rand(.61,.87)
    b.beam([cos(t)*r,-.04,sin(t)*r],[cos(t)*.465,.549,sin(t)*.465],
      .15,tint(0x8c4d30,rand(.6,1.32)),.089,7)
    if(i%3===1)b.rock([cos(t)*.63,.145,sin(t)*.63],[.193,.144,.205],tint(0x688638,rand(.72,1.12)))
  }
  for(let j=0;j<6;j++){
    const r=.484-j*.079
    b.pillar([0,.593+.004*j,0],r,r,.019,j%2?0xe1aa6e:0xf3c27e,22)
  }
  stamp(b,.059,.626,.294,.207,0x8c462c)
  // Two cups with handles facing one another.
  for(const s of [-1,1]){
    const x=s*.243,z=-.274,y=.637
    const col=s<0?0x1b8379:0xf3ae32
    b.pillar([x,y+.087,z],.081,.116,.178,col,14)
    b.pillar([x,y+.177,z],.121,.121,.017,0xfff3cc,16)
    b.pillar([x,y+.187,z],.102,.102,.005,0x783c2c,14)
    const q=new T.TorusGeometry(.06,.016,5,12)
    b.append(q,[x-s*.113,y+.091,z],[.95,1,1],col)
    q.dispose()
  }
  const root=new T.Group()
  const shade=b.mesh(soft())
  shade.name='等你的地方'
  const light=glow(0xffd782,1.94)
  light.position.y=.98
  root.add(shade,light)
  return {root,light}
}

// The petal beds stand on the actual slope, so the outer stems neither
// hover on the downslope nor vanish into the hill on the upslope.
export function cosmos(color:number,ground:(x:number,z:number)=>number,seed:number){
  const root=new T.Group(),stems=new MeshBuilder(),flowers=new MeshBuilder()
  const r=random(2043+seed)
  for(let i=0;i<15;i++){
    const a=i*TAU/15,radius=r(.613,.83)
    const x=radius*cos(a),z=radius*sin(a),h=ground(x,z),y=h+r(.397,.598)
    const bend=r(-.1,.1)
    const tip:Point=[x+bend,y,z]
    stems.beam([x,h-.053,z],tip,.018,0x678a2f,.012,4)
    stems.oval([x+bend*.48,y-.154,z],[.156,.032,.051],0x80a331,[a*.13,a,1.1],6)
    const petals=i%3===1?6:8
    for(let j=0;j<petals;j++){
      const t=j*TAU/petals
      flowers.oval([x+bend+.1*cos(t),y+.065*sin(t),z+.073*sin(t)],[.092,.034,.058],
        tint(color,r(.87,1.1)),[-.692,-t,.26],6)
    }
    flowers.oval(tip,[.07,.064,.069],0xd9861c,undefined,7)
    flowers.oval([x+bend,y+.035,z+.033],[.054,.039,.05],0xffda59,undefined,7)
  }
  const heads=flowers.mesh(soft(),false)
  const leaves=stems.mesh(soft(),false)
  root.add(leaves,heads)
  return root
}

/** A single dynamic batch for the projected toss, with a stem-and-petal
 * silhouette at the end. All bearings also read without colour. */
export function guideArc(){
  const root=new T.Group()
  const tips=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xfffaad}),13)
  tips.frustumCulled=false
  const m=new MeshBuilder()
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    m.oval([.496*sin(a),0,.496*cos(a)],[.047,.024,.102],0xfff6b5,[0,a,0],6)
  }
  const b=m.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  const flare=glow(0xffd47a,1.63)
  const marker=new T.Group()
  marker.add(b,flare)
  root.add(tips,marker)
  const temp=new T.Matrix4()
  function dot(index:number,p:T.Vector3,r:number){
    tips.setMatrixAt(index,temp.makeScale(r,r,r).setPosition(p))
    if(index===tips.count-1)tips.instanceMatrix.needsUpdate=true
  }
  return {root,tips,marker,dot}
}
