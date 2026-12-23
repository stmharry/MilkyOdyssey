import * as T from 'three'
import { MeshBuilder } from './mesh.ts'
import { distance, heading, type XZ } from '../engine/math.ts'
import type { Land,Wall } from '../world/valley.ts'
import { glow } from '../game/dew.ts'
import { ScentRoute } from '../game/scent.ts'

/** Flowing pawprints lead around obstructions and above the water.
 * One batched draw covers the next stretch, even on a winding route. */
export class Tracking {
  root=new T.Group()
  private steps:T.InstancedMesh
  private light=glow(0x8effec,2.83)
  private clock=0
  private tick=0
  private step=new T.Object3D()
  private normal=new T.Vector3()
  private up=new T.Vector3(0,1,0)
  private route?:ScentRoute
  private land?:Land
  private last?:XZ
  private start=new T.Vector3()
  private points:XZ[]=[]
  get waypoint(){return this.points[1]}
  constructor(){
    const b=new MeshBuilder()
    b.oval([0,0,-.07],[.163,.016,.128],0xb0fff4,undefined,8)
    for(const i of [-1,0,1])b.oval([i*.142,0,.105-.037*Math.abs(i)],[.057,.025,.075],0xfffdba,undefined,8)
    const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.92,depthWrite:false})
    this.steps=new T.InstancedMesh(b.geometry(),mat,16)
    this.steps.frustumCulled=false
    this.steps.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.root.add(this.steps,this.light)
    this.root.visible=false
  }
  update(dt:number,player:T.Vector3,target:T.Vector3|undefined,land:Land,walls:Wall[]){
    this.root.visible=!!target
    if(!target){this.last=undefined;this.points=[];return}
    this.clock+=dt;this.tick-=dt
    this.light.position.copy(target)
    this.light.position.y=Math.max(land.water,land.floor(target.x,target.z))+1.2+.21*Math.sin(this.clock*3.5)
    if(this.last===target&&this.tick>0)return
    this.tick=.045
    if(!this.route||this.land!==land){
      this.land=land;this.route=new ScentRoute(land,walls);this.last=undefined
    }
    if(this.last!==target||this.start.distanceToSquared(player)>.23){
      this.points=this.route.path(player,target)
      this.start.copy(player);this.last=target
    }
    const f=(x:number,z:number)=>Math.max(land.water,land.floor(x,z))
    const step=this.step,path=this.points
    let j=1,count=0,a:XZ=player,b=path[j],span=b?distance(a,b):0
    let along=1.01+this.clock*.81%1.58
    for(let i=0;i<16;i++,along+=.79){
      while(b&&span<along+.04){
        along-=span
        a=b;b=path[++j]
        span=b?distance(a,b):0
      }
      if(!b||span<.01)break
      const side=.145*(i%2?1:-1),angle=heading(a,b)
      const x=a.x+Math.sin(angle)*along+Math.cos(angle)*side
      const z=a.z+Math.cos(angle)*along-Math.sin(angle)*side
      if(Math.hypot(x-target.x,z-target.z)<.52)break
      step.position.set(x,f(x,z)+.132,z)
      const n=this.normal.set(f(x-.15,z)-f(x+.15,z),.30,f(x,z-.15)-f(x,z+.15)).normalize()
      step.quaternion.setFromUnitVectors(this.up,n)
      step.rotateY(angle)
      step.scale.setScalar((1-Math.pow(i/17,3))*(1+Math.sin(i*.64-this.clock*5)*.086))
      step.updateMatrix()
      this.steps.setMatrixAt(count++,step.matrix)
    }
    this.steps.count=count
    this.steps.instanceMatrix.needsUpdate=true
  }
}
