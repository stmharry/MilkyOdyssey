import * as T from 'three'
import { MeshBuilder, type Point } from '../../art/mesh.ts'
import { decay, random, smooth, TAU, turn } from '../../engine/math.ts'
import type { Land } from '../valley.ts'

type Species = 'butterfly' | 'dragonfly' | 'moth' | 'heron'
const { sin, cos }=Math

// In rest space the nose is +Z. Wings are painted from the hinge outwards,
// with a second contour for the dark margin and pale apical spots.
function insect(b:MeshBuilder,kind:Species,i:number){
  const dragon=kind==='dragonfly',moth=kind==='moth'
  const ink=moth?0x977bce:0x242349
  const jewel=moth?0xfff6fc:dragon?0x49eddd:[0x41dcff,0xffb326,0xff6d69,0x42edbe][i%4]
  const n=b.positions.length/3
  b.vertex(0,0,dragon?-.222:-.082,ink)
  b.vertex(-.016,0,.033,ink)
  b.vertex(.016,0,.033,ink)
  b.vertex(0,.023,.018,dragon?0x00aaba:ink)
  b.vertex(0,0,.086,dragon?0x6ff9ff:ink)
  b.indices.push(n,n+1,n+3,n,n+3,n+2,n+1,n+4,n+3,n+3,n+4,n+2)
  const wing=b.positions.length/3
  for(const side of [-1,1])for(const front of [-1,1]){
    const start=b.positions.length/3
    const span=dragon?.23:front===1?.181:.139
    const length=dragon?.046:front===1?.128:.115
    const hinge=front===1?.025:.007
    b.vertex(0,0,hinge,ink)
    for(const [j,[u,v]] of [[.26,.59],[.83,1],[1,.74],[.93,.28],[.61,-.06],[.19,-.09]].entries()){
      const x=u*span*side,z=(v*length+(dragon?.052*u:0))*front
      b.vertex(x*.81,.009,hinge+z*.78,j===1||j===4?0xfff7cd:jewel)
      b.vertex(x,0,hinge+z,dragon?0xacf5fc:ink)
      if(j){
        const k=start+2*j
        b.indices.push(start,k-1,k+1)
        b.quad(k-1,k,k+2,k+1)
      }
    }
  }
  return {wing,legs:wing}
}

function heron(b:MeshBuilder) {
  for(const s of [-1,1])b.beam([s*.07,0,.02],[s*.071,-.68,-.05],.017,0x804638,.013,4)
  const endLegs=b.positions.length/3
  b.oval([0,0,0],[.155,.168,.363],(_,y)=>y<0?0xabc7d4:0xf4faf7,undefined,7)
  b.beam([0,.02,.21],[0,.22,.095],.106,0xe4eff4,.064,6)
  b.beam([0,.22,.095],[0,.41,.227],.064,0xf4faf7,.049,6)
  b.oval([0,.414,.238],[.083,.074,.132],(_,y)=>y>.463?0x213557:0xf7fbf4,undefined,6)
  b.beam([0,.429,.322],[0,.409,.607],.04,0xf8992f,.002,5)
  for(const s of [-1,1]){
    b.oval([s*.074,.428,.275],[.014,.018,.019],0x172b46,undefined,4)
    b.beam([s*.031,.468,.206],[s*.064,.426,-.037],.02,0x263862,.001,3)
  }
  const wing=b.positions.length/3
  for(const s of [-1,1]){
    for(let j=0;j<=9;j++){
      const d=j/9,x=s*(.088+d*.83),z=.185+.086*sin(d*4)-.195*d
      const length=.48-.23*d**3,n=b.positions.length/3
      b.vertex(x,.066,z,0xf3fcfb)
      b.vertex(x,.099,z-length*.61,0x99b6ce)
      b.vertex(x+s*d*.073,.042,z-length,j>4?0x2b3850:0x6a85a7)
      b.vertex(x+s*.044,.038,z-length-.065,j>3?0x1f3147:0x617f9f)
      if(j){
        b.quad(n-4,n-3,n+1,n)
        b.quad(n-3,n-2,n+2,n+1)
        b.indices.push(n-2,n-1,n+2)
      }
    }
  }
  return {wing,legs:endLegs}
}

function flyer(b:MeshBuilder,home:Point,kind:Species,phase:number,i:number){
  const first=b.positions.length/3,index=b.indices.length
  const {wing,legs}=kind==='heron'?heron(b):insect(b,kind,i)
  return {first,index,wing,legs,end:b.positions.length/3,last:b.indices.length,
    kind,phase,home,position:new T.Vector3(...home),heading:phase,flap:0,lift:0,
    escape:new T.Vector3(),air:0,visible:false}
}
type Flyer=ReturnType<typeof flyer>

function fly(f:Flyer,t:number,dt:number,player:T.Vector3,walking:boolean,land:Land) {
  const [x,y,z]=f.home,dragon=f.kind==='dragonfly'
  const a=t*(dragon?1.43:.98)+f.phase
  const orbit=dragon?a+.47*sin(2*a):a
  const u=x+sin(orbit)*(dragon?.96:.54),w=z+cos(orbit*1.48)*.47
  const dx=f.position.x-player.x,dz=f.position.z-player.z,d=Math.hypot(dx,dz)
  if(walking && d<1.67 && Math.abs(f.position.y-player.y)<2.3 && f.air<=0){
    f.air=1
    f.escape.set(dx/(d+.04),.68,dz/(d+.04)).normalize().multiplyScalar(2.76)
  }
  f.air=Math.max(0,f.air-dt*.47)
  const flee=smooth(1,.83,f.air)*smooth(0,.7,f.air)
  const px=u+f.escape.x*flee,pz=w+f.escape.z*flee
  const floor=Math.max(y,land.water,land.ground(px,pz))
  const py=floor+(dragon?.51:1.04)+.17*sin(a*3.44)+.098*sin(a*1.85)+f.escape.y*flee
  if(Math.hypot(px-f.position.x,pz-f.position.z)>.001)
    f.heading=turn(f.heading,Math.atan2(px-f.position.x,pz-f.position.z),decay(8,dt))
  f.position.set(px,py,pz)
  f.flap=dragon?.14+.33*sin(t*97+f.phase):.49+.84*sin(t*31+f.phase+.68*sin(3*a))
}

function wade(f:Flyer,t:number,dt:number,player:T.Vector3) {
  const [x,y,z]=f.home
  const dx=x-player.x,dz=z-player.z
  if(!f.air&&Math.hypot(dx,dz)<4.1){
    f.air=1
    f.escape.set(dx,0,dz).normalize()
  }
  // A wide banking circuit ends with a glide back to the shallows.
  const a=(1-f.air)*TAU,s=sin(a)*4.5,h=(1-cos(a))*3.5
  const px=x+s*f.escape.x-h*f.escape.z,pz=z+s*f.escape.z+h*f.escape.x
  f.lift=smooth(1,.935,f.air)*smooth(0,.092,f.air)
  if(f.air)f.heading=turn(f.heading,Math.atan2(px-f.position.x,pz-f.position.z),decay(6,dt))
  else f.heading=turn(f.heading,f.phase+sin(t*.57)*.29,decay(2,dt))
  f.position.set(px,y+.556+.014*sin(3*t)+f.lift*(2.51+h*.35+.125*sin(t*9)),pz)
  f.flap=-1.47+f.lift*(1.65+.64*sin(9*t))
  f.air=Math.max(0,f.air-dt*.115)
}

/** One dynamic batch. Only the indices of nearby animals are submitted. */
export class Flight {
  readonly mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  private animals:Flyer[]=[]
  private rest:Float32Array
  private indices:number[]
  private lastPlayer=new T.Vector3()
  private started=false
  constructor(land:Land,pollinators:Point[],skimmers:Point[]) {
    const b=new MeshBuilder(),r=random(land.seed+757)
    pollinators.forEach((home,i)=>this.animals.push(flyer(b,home,land.id===1?'moth':'butterfly',r(0,TAU),i)))
    skimmers.forEach((home,i)=>this.animals.push(flyer(b,home,'dragonfly',r(0,TAU),i)))
    if(land.id===0)for(const i of [1,10]){
      if(!skimmers[i])continue
      const [x,y,z]=skimmers[i]
      // Leave the lotus and its hovering dragonfly a little room.
      for(let j=0;j<8;j++){
        const u=x+cos(j*TAU/8)*1.47,w=z+sin(j*TAU/8)*1.47
        const depth=y-land.ground(u,w)
        if(depth<.09||depth>.88||land.clear(u,w,.42))continue
        this.animals.push(flyer(b,[u,y,w],'heron',r(0,TAU),i))
        break
      }
    }
    const g=b.geometry()
    this.indices=b.indices
    this.rest=new Float32Array(b.positions)
    g.deleteAttribute('normal')
    g.index!.setUsage(T.DynamicDrawUsage)
    if(g.attributes.position instanceof T.BufferAttribute)g.attributes.position.setUsage(T.DynamicDrawUsage)
    this.mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    this.mesh.frustumCulled=false
    this.mesh.visible=false
  }
  update(t:number,dt:number,player:T.Vector3,q:number,land:Land){
    const walking=this.started&&this.lastPlayer.distanceToSquared(player)>1e-6
    this.started=true
    this.lastPlayer.copy(player)
    const g=this.mesh.geometry,positions=g.attributes.position,index=g.index!,rest=this.rest
    let count=0,changed=false
    for(const f of this.animals){
      const [x,,z]=f.home,bird=f.kind==='heron'
      const visible=(player.x-x)**2+(player.z-z)**2<(bird?34:14+6*q)**2
      if(f.visible!==visible)changed=true
      f.visible=visible
      if(!visible)continue
      if(bird)wade(f,t,dt,player)
      else fly(f,t,dt,player,walking,land)
      const c=cos(f.heading),s=sin(f.heading),fold=cos(f.flap),rise=sin(f.flap)
      const legC=cos(f.lift*1.39),legS=sin(f.lift*1.39)
      for(let i=f.first;i<f.end;i++){
        let u=rest[i*3],v=rest[i*3+1],w=rest[i*3+2]
        if(i>=f.wing){
          const hinge=bird?.103:0,span=Math.abs(u)-hinge
          v+=span*rise
          u=Math.sign(u)*(hinge+span*fold)
          if(bird){
            // Fold long primaries back along the resting body.
            const tuck=1-f.lift
            v+=span*tuck*.756
            w-=span*tuck*.47
          }
        }else if(i<f.legs){
          w+=v*legS
          v*=legC
        }
        positions.setXYZ(i,f.position.x+c*u+s*w,f.position.y+v,f.position.z+c*w-s*u)
      }
      if(changed)for(let k=f.index;k<f.last;k++)index.array[count++]=this.indices[k]
      else count+=f.last-f.index
    }
    this.mesh.visible=count>0
    if(count){
      g.setDrawRange(0,count)
      positions.needsUpdate=true
      if(changed)index.needsUpdate=true
    }
  }
}
