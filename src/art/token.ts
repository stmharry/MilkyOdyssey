import * as T from 'three'
import {locale,type Language} from '../i18n/core.ts'
import {t} from '../i18n/artvillage.ts'
import { MeshBuilder, tint, type Point } from './mesh.ts'
import { medallion, seal } from './medal.ts'
import { TAU } from '../engine/math.ts'

const {sin,cos,PI}=Math
const brass=0xdd8c39,gilt=0xffca69,light=0xffe9a4,ink=0x462228,verdigris=0x116665,clay=0xb23b21
const brasswork=()=>new T.MeshStandardMaterial({vertexColors:true,metalness:.21,roughness:.47})
const ring=(b:MeshBuilder,p:Point,r:number,wire:number,paint:number,rot:Point=[0,0,0],segments=36)=>{
  const g=new T.TorusGeometry(r,wire,6,segments)
  b.append(g,p,[1,1,1],paint,rot);g.dispose()
}

/** The wooden striker of the missing bell. The centre, worn smooth by
 * years of use, sits across the hound's bite. */
export function striker(){
  const b=new MeshBuilder()
  b.beam([-.575,0,0],[.503,0,0],.052,0x97482a,.045,14)
  for(let i=0;i<9;i++){
    const t=i*TAU/9
    b.beam([-.446,.051*sin(t),.051*cos(t)],[.343,.047*sin(t+.27),.047*cos(t+.27)],.004,
      i%2?0xffb257:0x6c3421,.003)
  }
  b.oval([-.539,0,0],[.16,.148,.148],0x753b26,undefined,22)
  for(const [x,r,w,col] of [[-.547,.147,.011,brass],[-.432,.104,.022,gilt],[-.382,.059,.023,brass],
    [-.326,.052,.015,verdigris],[.368,.047,.013,clay],[.411,.046,.015,clay],[.454,.052,.018,gilt]]){
    ring(b,[x,0,0],r,w,col,[0,PI/2,0],16)
  }
  ring(b,[.531,0,0],.073,.018,brass,[.12,0,0],16)
  b.oval([-.686,0,0],[.031,.076,.076],gilt)
  const model=b.mesh(brasswork())
  model.name='鐘擺'
  // The small tag swings freely from the end ring and comes to rest
  // face up on the stone. Its die also stamps the two-sided insert.
  const pendant=new MeshBuilder()
  ring(pendant,[0,-.034,0],.043,.008,clay,[0,PI/2,0],12)
  medallion(pendant,[0,-.198,0],.462,false)
  seal(pendant,[0,-.198,.013],.462,false)
  const charm=pendant.mesh(brasswork())
  charm.name='鐘牌'
  charm.position.set(.538,-.04,0)
  model.add(charm)
  return model
}

type Path=readonly [number,number][]
function etch(b:MeshBuilder,trace:Path,z=.029,r=.005,color=ink){
  for(let k=1;k<trace.length;k++){
    const [x,y]=trace[k-1],[u,v]=trace[k]
    b.beam([x,y,z],[u,v,z],r,color,r,6)
  }
}
function front(b:MeshBuilder){
  // An enamel paw above two lines of worn lettering. Keep the fine
  // cuts asymmetrical, including paired tooth marks along the edge.
  seal(b,[0,0,.029],1,true)
  for(const [x,y] of [[.158,.099],[.177,.066],[.147,-.125],[-.17,.043]]){
    etch(b,[[x,y],[x*.72,y-.032]],.028,.0033,0x9d582d)
    etch(b,[[x+.004,y],[x*.72+.003,y-.032]],.029,.0017,light)
  }
}
function reverse(b:MeshBuilder){
  // Seven notches, a breakfast bowl and a clock hand pointing to seven.
  ring(b,[0,0,.028],.168,.006,0x8c4724)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    b.box([sin(a)*.149,cos(a)*.149,.031],[i%3?.007:.013,.024,.009],ink,[0,0,-a])
  }
  etch(b,[[0,0],[0,.136]],.036,.006,ink)
  etch(b,[[0,0],[-.046,-.08]],.038,.009,ink)
  b.oval([0,0,.042],[.021,.021,.013],verdigris)
  b.oval([0,0,.056],[.011,.011,.004],light)
  for(let i=0;i<7;i++){
    const x=(i-3)*.034
    b.box([x,.252-.0012*(i-3)**2,.017],[.011,.025,.008],clay,[0,0,-.17])
  }
  const bowl:Path=[[-.055,-.257],[-.043,-.281],[-.018,-.286],[.018,-.286],[.043,-.281],[.055,-.257],[-.055,-.257]]
  etch(b,bowl,.02,.0048,verdigris)
  for(const x of [-.021,.006,.032])etch(b,[[x,-.248],[x-.005,-.239],[x+.003,-.229]],.02,.0035,ink)
}

/** A close-up of the small brass record under the bell. Its back is
 * struck like a clock. Both faces are modeled and catch the same sun. */
export function brassTag(){
  const group=new T.Group()
  group.name='銅牌'
  const plate=new MeshBuilder()
  const rot:Point=[PI/2,0,0]
  medallion(plate,[0,0,0],1,true)
  for(let side=0;side<=1;side++){
    const b=new MeshBuilder()
    ring(b,[0,0,.021],.208,.015,gilt)
    ring(b,[0,0,.026],.19,.006,clay)
    b.pillar([0,0,.021],.185,.185,.012,(x,y)=>tint(0xffc364,1+.075*sin(y*54)*cos(x*45)),44,rot)
    for(let k=0;k<20;k++){
      const a=k*TAU/20,x=.21*sin(a),y=.21*cos(a)
      b.oval([x,y,.034],[.008,.009,.006],light,undefined,8)
    }
    if(!side)front(b)
    else reverse(b)
    const face=b.mesh(brasswork())
    face.rotation.y=side*PI
    group.add(face)
  }
  ring(plate,[0,.319,-.009],.051,.011,0x874128,[0,0,0],24)
  ring(plate,[0,.379,0],.046,.01,brass,[0,1.29,0],24)
  for(const s of [-1,1])plate.beam([0,.403,0],[s*.075,.817,-.065],.014,clay,.018,10)
  for(let k=0;k<3;k++)ring(plate,[0,.424+k*.019,0],.024,.011,k===1?brass:0x7d2823,[PI/2,0,0],12)
  group.add(plate.mesh(brasswork()))
  if(typeof document!=='undefined'){
    const paper=document.createElement('canvas')
    paper.width=576;paper.height=224
    const p=paper.getContext('2d')
    if(p){
      const map=new T.CanvasTexture(paper)
      map.colorSpace=T.SRGBColorSpace
      const material=new T.MeshBasicMaterial({map,alphaTest:.25})
      material.addEventListener('dispose',()=>map.dispose())
      const words=new T.Mesh(new T.PlaneGeometry(.306,.12),material)
      let language:Language|undefined,loading=false
      const write=()=>{
        const next=locale()
        if(language===next&&(!loading||document.fonts.status==='loading'))return
        language=next
        p.clearRect(0,0,paper.width,paper.height)
        p.font=next==='en'?'bold 72px Georgia,serif':'600 72px Song, serif'
        p.textAlign='center'
        for(const [i,text] of [t('dogTag'),t('frogTag')].entries()){
          p.fillStyle='#ffda82';p.fillText(text,290,88+i*95,520)
          p.fillStyle='#492a21';p.fillText(text,288,84+i*95,520)
        }
        // A language switch may also start loading the supplemental font.
        loading=document.fonts?.status==='loading'
        map.needsUpdate=true
      }
      write()
      words.onBeforeRender=write
      words.position.set(0,-.069,.0285)
      group.add(words)
    }
  }
  return group
}

/** The lead bows under its own weight between a live jaw and wrist.
 * Keep the same instanced links even when a shot is held for a long time. */
export class Lead {
  readonly root=new T.Group()
  private braid=new T.InstancedMesh(new T.CylinderGeometry(.022,.022,1,8),
    new T.MeshStandardMaterial({roughness:.8}),28)
  private up=new T.Vector3(0,1,0)
  private edge=new T.Object3D()
  private a=new T.Vector3()
  private b=new T.Vector3()
  private d=new T.Vector3()
  private loop:T.Mesh
  constructor(){
    const cuff=new MeshBuilder()
    ring(cuff,[0,0,0],.129,.024,clay,[PI/2,0,0])
    ring(cuff,[0,.021,0],.133,.013,brass,[PI/2,0,0])
    cuff.oval([-.129,-.014,0],[.041,.048,.039],brass)
    this.loop=cuff.mesh(brasswork())
    const cord=this.braid
    cord.frustumCulled=false
    cord.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for(let i=0;i<cord.count;i++)cord.setColorAt(i,new T.Color(i%6===2?gilt:i%2?0xb33328:0xcf4b2b))
    this.root.add(cord,this.loop)
  }
  frame(jaw:T.Vector3,wrist:T.Vector3,age:number){
    const {a,b,d,edge,braid}=this
    this.loop.position.copy(wrist)
    this.loop.rotation.set(-.3,.24,.48)
    a.copy(jaw)
    for(let i=1;i<=braid.count;i++){
      const t=i/braid.count
      const f=t*(1-t)*4
      b.lerpVectors(jaw,wrist,t)
      b.y-=(.326+.041*cos(4.35*age))*f
      b.z+=f*(.317+.047*sin(age*2))
      d.subVectors(b,a)
      edge.position.lerpVectors(a,b,.5)
      edge.scale.y=d.length()+.004
      edge.quaternion.setFromUnitVectors(this.up,d.normalize())
      edge.updateMatrix()
      braid.setMatrixAt(i-1,edge.matrix)
      a.copy(b)
    }
    braid.instanceMatrix.needsUpdate=true
  }
}
