import * as T from 'three'
import type { Role } from '../game/roster.ts'
import type { Land } from './valley.ts'

import type { Footing as Surface } from '../engine/sound/footfalls.ts'
type Pad=[x:number,z:number,width:number,length:number,splay?:number]
const web:Pad[]=[[0,.025,.135,.172],[-.108,.224,.056,.088,-.29],[0,.251,.055,.1],[.108,.224,.056,.088,.29]]
const paw:Pad[]=[[0,0,.154,.132],[-.125,.158,.061,.076,-.32],[0,.207,.067,.085],[.125,.158,.061,.076,.32]]
const talon:Pad[]=[[0,-.015,.09,.103],[-.084,.162,.038,.136,-.46],[0,.199,.039,.159],[.084,.162,.038,.136,.46]]
const fin:Pad[]=[[0,0,.104,.14],[-.115,.214,.061,.16,-.43],[0,.244,.055,.169],[.115,.214,.061,.16,.43]]
const boot:Pad[]=[[0,-.066,.112,.086],[0,.142,.14,.127]]
const roller:Pad[]=[[0,-.093,.116,.041],[0,.11,.116,.041]]

const sole:Partial<Record<Role,Pad[]>>={
  frog:web,little:web,sigma:web,fish:fin,rooster:talon,bean:roller,egg:[[0,0,.289,.289]],
  dog:paw,cat:paw,mouse:paw,rabbit:paw,
}
const sizes:Partial<Record<Role,number>>={little:.75,mouse:.75,cat:.9,sigma:1.12,bottle:.8}

const maxPads=28*4, sides=10, vertices=1+3*sides, indicesPerPad=sides*15, stride=9
const profile=Array.from({length:vertices},(_,i)=>{
  const ring=Math.ceil(i/sides),t=(i-1)*Math.PI*2/sides
  const radius=[0,.74,1,1.28][ring]
  return {ring,u:Math.sin(t)*radius,v:Math.cos(t)*radius}
})
const snow=new T.Color(0x416096),frost=new T.Color(0xedfbff)
const sand=new T.Color(0x682f19),dust=new T.Color(0xffda92)
const wet=new T.Color(0x19232b)
const cell=124/172

/** Sample the same diagonal as earth's a,b,d / b,c,d quads. A whole sole
 * extends less than one cell from its centre, but the leading toes may
 * travel over half a cell. Include both neighbouring cells on each axis. */
class Patch {
  private heights=new Float64Array(16)
  private x=0
  private z=0

  sample(land:Land,x:number,z:number){
    this.x=(Math.floor(x/cell)-1)*cell
    this.z=(Math.floor(z/cell)-1)*cell
    for(let j=0;j<4;j++)for(let i=0;i<4;i++)
      this.heights[4*j+i]=land.ground(this.x+i*cell,this.z+j*cell)
  }
  height(x:number,z:number){
    const u=(x-this.x)/cell,v=(z-this.z)/cell
    const i=Math.floor(u),j=Math.floor(v),k=i+4*j,h=this.heights
    const a=u-i,b=v-j
    return (1-Math.max(a,b))*h[k]+Math.min(a,b)*h[k+5]+Math.abs(a-b)*h[k+(a>b?1:4)]
  }
}

/** One circular buffer of impressions. Each pad has a pressed centre, a
 * narrow bank of displaced material and an outer skirt fading to zero. */
export class Footprints {
  private readonly clock={value:0}
  private readonly patch=new Patch()
  private readonly data=new T.InterleavedBuffer(new Float32Array(maxPads*vertices*stride),stride)
    .setUsage(T.DynamicDrawUsage)
  private cursor=0
  private until=0
  private waterTime=-10
  private drySteps=0
  readonly root:T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>

  constructor(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.InterleavedBufferAttribute(this.data,3,0))
    geo.setAttribute('color',new T.InterleavedBufferAttribute(this.data,4,3))
    geo.setAttribute('stamp',new T.InterleavedBufferAttribute(this.data,2,7))
    const indices:number[]=[]
    for(let base=0;base<this.data.count;base+=vertices){
      for(let i=0;i<sides;i++){
        const a=base+1+i,b=base+1+(i+1)%sides
        indices.push(base,a,b)
        for(let r=0;r<2*sides;r+=sides)
          indices.push(a+r,a+r+sides,b+r, b+r,a+r+sides,b+r+sides)
      }
    }
    geo.setIndex(indices)
    geo.boundingSphere=new T.Sphere(new T.Vector3(),16)
    const mat=new T.MeshLambertMaterial({
      vertexColors:true,flatShading:true,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    })
    mat.onBeforeCompile=shader=>{
      shader.uniforms.printTime=this.clock
      // Fade out before the distant terrain switches to a coarser mesh.
      shader.vertexShader='attribute vec2 stamp; uniform float printTime;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',`
          #include <project_vertex>
          vColor.a*=1.-smoothstep(.14,1.,(printTime-stamp.x)*stamp.y);
          vColor.a*=1.-smoothstep(9.,12.5,length(mvPosition.xyz));
        `)
    }
    this.root=new T.Mesh(geo,mat)
    this.root.name='Footprints'
    this.root.frustumCulled=false
    this.root.receiveShadow=true
    this.clear()
  }

  step(land:Land,position:T.Vector3,yaw:number,side:number,surface:Surface,role:Role,landing:boolean){
    const now=this.clock.value
    if(surface==='water'){
      this.waterTime=now
      this.drySteps=0
      return
    }
    const moisture=1-(now-this.waterTime)/6-this.drySteps/7
    this.drySteps++
    const powder=surface==='snow',dune=surface==='sand'
    if(!powder&&!dune&&moisture<.08)return

    const pads=sole[role]??boot
    const scale=(landing?1.09:1)*(sizes[role]??1)
    const offset=role==='egg'?0:side*(pads===paw ? .3 : pads===web ? .242 : .21)*scale
    const x=position.x+offset*Math.cos(yaw),z=position.z-offset*Math.sin(yaw)
    const y=land.floor(x,z)
    if(y<=land.water||Math.abs(y-position.y)>.33)return
    // Bridge planks, the frozen lake and the ford stand above the soil.
    const raised=surface==='wood'||y>land.ground(x,z)+.001
    if(!raised)this.patch.sample(land,x,z)

    const life=powder?6:dune?4.8:2.6
    const depth=(landing?1.2:1)*(powder ? .019 : dune ? .014 : .002)
    const opacity=(landing?1.12:1)*(powder ? .57 : dune ? .5 : .37*moisture)
    const rimOpacity=powder||dune ? .58 : .38
    const base=powder?snow:dune?sand:wet,rim=powder?frost:dune?dust:wet
    const angle=yaw+side*(landing?.26:.12),c=Math.cos(angle)*scale,s=Math.sin(angle)*scale
    const geo=this.root.geometry
    if(this.cursor+pads.length>maxPads){
      geo.setDrawRange(0,this.cursor*indicesPerPad)
      this.cursor=0
    }
    const data=this.data.array,start=this.cursor*vertices*stride
    let k=start
    for(let p=0;p<pads.length;p++){
      const pad=pads[p],a=angle+(pad[4]??0),cs=Math.cos(a)*scale,sn=Math.sin(a)*scale
      const cx=x+c*pad[0]+s*pad[1],cz=z-s*pad[0]+c*pad[1]
      const end=k+vertices*stride
      for(let i=0;i<vertices;i++){
        const point=profile[i],ring=point.ring
        const u=point.u*pad[2],v=point.v*pad[3]
        const px=cx+cs*u+sn*v,pz=cz-sn*u+cs*v
        const h=raised?land.floor(px,pz):this.patch.height(px,pz)
        // Never stretch a toe down the side of a stepping stone or bridge.
        if(raised&&Math.abs(h-y)>.3){
          data.fill(0,end-vertices*stride,end)
          k=end
          break
        }
        const color=ring===2?rim:base
        const alpha=ring===3||h<=land.water?0:ring===2?rimOpacity:ring===1 ? .95 : 1
        data[k++]=px
        data[k++]=h+.004+(ring===2?depth:0)
        data[k++]=pz
        data[k++]=color.r
        data[k++]=color.g
        data[k++]=color.b
        data[k++]=opacity*alpha
        data[k++]=now
        data[k++]=1/life
      }
    }
    geo.boundingSphere!.center.copy(position)
    this.data.addUpdateRange(start,k-start)
    this.data.needsUpdate=true
    this.cursor+=pads.length
    geo.setDrawRange(0,Math.max(geo.drawRange.count,this.cursor*indicesPerPad))
    this.until=Math.max(this.until,now+life)
    this.root.visible=true
  }

  update(dt:number){
    this.clock.value+=dt
    if(this.root.visible&&this.clock.value+1e-8>=this.until){
      this.root.visible=false
      this.root.geometry.setDrawRange(0,0)
      this.cursor=0
    }
  }

  clear(){
    this.clock.value=this.until=this.cursor=0
    this.waterTime=-10
    this.drySteps=0
    this.data.clearUpdateRanges()
    this.root.visible=false
    this.root.geometry.setDrawRange(0,0)
  }

  dispose(){
    this.clear()
    this.root.removeFromParent()
    this.root.geometry.dispose()
    this.root.material.dispose()
  }
}
