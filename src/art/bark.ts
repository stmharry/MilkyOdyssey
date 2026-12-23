import * as T from 'three'
import { locale } from '../i18n/core.ts'
import { t } from '../i18n/artforest.ts'
import { MeshBuilder,dropShadow,type Point } from './mesh.ts'
import { grain,label,pigment,shine,type Pen } from './keepsakes/leaf.ts'
import { random,TAU } from '../engine/math.ts'
import { wood } from './peck.ts'

const walnut='#472319'
const grove=['hollow','creek','treetop'] as const
const half=.566
const {sin,cos}=Math

function carve(p:Pen,written:number,heard:number){
  grain(p)
  for(const y of [52,456]){
    p.lineWidth=6;p.strokeStyle='#714326'
    p.beginPath();p.moveTo(72,y);p.lineTo(952,y);p.stroke()
    for(const x of [56,968])shine(p,x,y,19,'#704328')
  }
  for(const [i,turn] of wood.turns.entries()){
    if(i>=written)break
    const hit=!!(heard&(1<<i))
    const x=512+turn*512/half
    p.save()
    p.translate(x,245)
    const salt=random(258+i)
    const angle=(i-1)*.036
    p.rotate(angle)
    p.beginPath()
    for(let j=0;j<60;j++){
      const a=j*TAU/60
      p.lineTo((142+salt(-5,4))*cos(a),(177+salt(-11,9))*sin(a))
    }
    p.closePath()
    p.lineWidth=12
    p.strokeStyle='#f6d394'
    p.stroke()
    p.translate(-2,-5)
    p.lineWidth=9
    p.strokeStyle=hit?'#402a15':walnut
    p.stroke()
    p.fillStyle=hit?'#ffe292':'#60321926'
    p.fill()
    const text=t(grove[i])
    // The camera looks across the sloping bark. Compensate for the
    // foreshortening of lowercase letters inside each narrow oval.
    p.save()
    if(locale()==='en')p.scale(1,1.65)
    label(p,text,0,8,161,hit?'#fffad3':'#efc586',247)
    label(p,text,0,3,161,hit?'#762111':walnut,247)
    p.restore()
    if(hit){
      p.fillStyle='#bf391e'
      p.beginPath();p.arc(0,-130,17,0,TAU);p.fill()
      shine(p,0,124,28,'#ae331e')
    }else{
      p.fillStyle=walnut
      p.beginPath();p.ellipse(0,-128,14,8,.05,0,TAU);p.fill()
    }
    p.restore()
  }
}

const sides=54
function top(turn:number,s:number,h=0):Point{
  const {radius,surface,tilt}=wood
  const d=radius+cos(tilt)*s-sin(tilt)*h
  return [d*sin(turn),surface+sin(tilt)*s+cos(tilt)*h,d*cos(turn)]
}

/** A slice of a fallen branch. Its writing surface is a shallow cone
 * coaxial with the torso pivot, leaving space for the moving breast. */
export function bark(){
  const root=new T.Group()
  const shadow=dropShadow()
  shadow.scale.set(.963,.59,1)
  shadow.position.set(0,.03,1.067)
  const texture=pigment(()=>{},1024,384)
  const rim=wood.width/2
  const edge=(i:number)=>half*(2*i/sides-1)
  const face=new MeshBuilder(),uv:number[]=[]
  for(let i=0;i<=sides;i++){
    for(const s of [-rim,rim]){
      face.vertex(...top(edge(i),s),0xffffff)
      uv.push(i/sides,s<0?1:0)
    }
    const a=2*i
    if(i)face.quad(a-2,a-1,a+1,a)
  }
  const skin=face.mesh(new T.MeshStandardMaterial({map:texture,roughness:1,emissiveMap:texture,emissive:0x838076}))
  skin.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  skin.castShadow=false
  skin.material.addEventListener('dispose',()=>texture.dispose())
  const m=new MeshBuilder()
  const woodcut=(a:Point,b:Point,c:Point,d:Point,color:number)=>{
    const n=m.positions.length/3
    for(const at of [a,b,c,d])m.vertex(...at,color)
    m.quad(n,n+1,n+2,n+3)
  }
  const rimAt=(i:number,side:number,h:number)=>top(edge(i),rim*side,h)
  for(let i=1;i<=sides;i++){
    for(const s of [-1,1]){
      const a=rimAt(i-1,s,0),b=rimAt(i,s,0)
      const c=rimAt(i,s,-.073),d=rimAt(i-1,s,-.073)
      woodcut(a,b,c,d,0xa85c27)
      const f=rimAt(i,s,-.116),e=rimAt(i-1,s,-.116)
      woodcut(c,d,e,f,[0x64351f,0x402721,0x58301c][i%3])
    }
    woodcut(rimAt(i-1,1,-.116),rimAt(i,1,-.116),rimAt(i,-1,-.116),rimAt(i-1,-1,-.116),0x703e29)
  }
  for(const i of [0,sides])woodcut(rimAt(i,1,0),rimAt(i,-1,0),rimAt(i,-1,-.116),rimAt(i,1,-.116),0xa86834)
  for(const s of [-1,1]){
    m.beam([s*.351,-.176,1.107],[s*.41,.463,1.058],.158,0x79412a,.11,12)
    m.beam([s*.374,.184,1.093],[s*.39,.238,1.085],.148,0xbc842e,.141,12)
    m.oval([s*.347,.099,1.11],[.246,.171,.271],0x645036)
    for(let k=0;k<8;k++){
      const a=k*.74
      m.oval([s*.361+.116*sin(a),.177+.04*sin(3.5*a),1.135+.131*cos(a)],
        [.13,.083,.113],k%2?0x6e8b27:0x405928,undefined,8)
    }
  }
  const slab=m.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide}))
  root.add(slab,skin,shadow)
  let last=-1,language=locale()
  function set(marks:number,heard:number){
    const key=(marks<<3)|heard
    if(key===last&&language===locale())return
    language=locale()
    last=key
    const p=(texture.image as HTMLCanvasElement).getContext('2d')!
    p.save();p.scale(1,.75);carve(p,marks,heard);p.restore()
    texture.needsUpdate=true
  }
  set(0,0)
  return {root,set,shadow}
}
