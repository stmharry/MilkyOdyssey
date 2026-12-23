import { ScenicMaterial } from '../engine/lens.ts'
import * as T from 'three'
import { disposeTree } from '../art/mesh.ts'
import type { Climate } from './sky.ts'
import type { Land } from './valley.ts'
import { Flight } from './wildlife/flight.ts'
import { encounter } from './wildlife/fauna.ts'
import { plantBeds } from './wildlife/plants.ts'

function spores(positions:number[],clock:{value:number}){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  return new T.Points(g,new ScenicMaterial({
    uniforms:{clockTime:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clockTime;
      varying float light;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(570./max(.1,-p.z),1.,156.);
        light=(.19+.05*sin(clockTime*1.63+position.x))*(1.-smoothstep(12.,24.,-p.z));
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(.32,.93,1.,light*pow(max(0.,1.-r*r),3.));
      }`,
  }))
}

export class Wildlife {
  readonly root=new T.Group()
  private clock={value:0}
  private batches:ReturnType<typeof plantBeds>['batches']=[]
  private flight?:Flight
  private fauna:ReturnType<typeof encounter>
  private glow?:T.Points
  private mediumGlow=0
  private land:Land

  constructor(land:Land,climate:Climate){
    this.land=land
    this.fauna=encounter(land)
    if(this.fauna)this.root.add(this.fauna.mesh)
    if(land.id!==0&&land.id!==1&&land.id!==3)return
    const {batches,pollinators,skimmers,glow,mediumGlow}=plantBeds(land,climate,this.clock)
    this.batches=batches
    for(const {mesh} of batches)this.root.add(mesh)
    if(glow.length){
      this.mediumGlow=mediumGlow
      this.glow=spores(glow,this.clock)
      this.root.add(this.glow)
    }
    if(pollinators.length||skimmers.length){
      this.flight=new Flight(land,pollinators,skimmers)
      this.root.add(this.flight.mesh)
    }
  }

  update(t:number,dt:number,player:T.Vector3,quality:number){
    const q=Math.max(0,Math.min(2,Math.round(quality)))
    this.clock.value=t
    for(const {mesh,counts} of this.batches){
      const bounds=mesh.geometry.boundingSphere!
      mesh.visible=bounds.distanceToPoint(player)<19+q*9
      mesh.geometry.setDrawRange(0,counts[q])
    }
    if(this.glow){
      this.glow.visible=q>0
      this.glow.geometry.setDrawRange(0,q===2?this.glow.geometry.attributes.position.count:this.mediumGlow)
    }
    this.flight?.update(t,dt,player,q,this.land)
    this.fauna?.update(t,dt,player,q)
  }

  dispose(){
    disposeTree(this.root)
    this.root.clear()
    this.batches=[]
    this.flight=undefined
    this.fauna=undefined
    this.glow=undefined
  }
}
