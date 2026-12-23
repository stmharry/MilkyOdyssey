import * as T from 'three'
import { MeshBuilder } from './mesh.ts'
import { clamp, smooth, TAU } from '../engine/math.ts'
import { glow } from '../game/dew.ts'

const up=new T.Vector3(0,1,0)
/** Spun silk with alternating bindings. Each short cylinder follows a
 * segment of the moving catenary. No per-frame geometry allocations. */
export class Lariat {
  root=new T.Group()
  private cord=new T.InstancedMesh(new T.CylinderGeometry(.026,.026,1,6),new T.MeshBasicMaterial({color:0xffffff}),22)
  private point=new T.Object3D()
  private last=new T.Vector3()
  private next=new T.Vector3()
  private delta=new T.Vector3()
  private hook=new T.Group()
  constructor(){
    const b=new MeshBuilder()
    for(let i=0;i<3;i++){
      const a=i*TAU/3,x=Math.sin(a),z=Math.cos(a)
      b.beam([0,0,0],[x*.186,.132,z*.186],.041,0xad4427,.056)
      b.beam([x*.186,.132,z*.186],[x*.111,.31,z*.111],.056,0xffdb73,.008)
    }
    b.oval([0,.11,0],[.086,.14,.086],0xffed9e)
    this.cord.frustumCulled=false
    this.cord.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for(let i=0;i<this.cord.count;i++)this.cord.setColorAt(i,new T.Color(i%3?0xffe697:0xff7b78))
    this.hook.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true})),glow(0xffb170,1))
    this.root.add(this.cord,this.hook)
    this.root.visible=false
  }
  draw(from:T.Vector3,to:T.Vector3,time:number,yaw:number){
    this.root.visible=true
    const {last,next,point,delta,cord}=this
    last.copy(from)
    last.x-=.42*Math.cos(yaw);last.z+=.42*Math.sin(yaw);last.y+=1.17
    const sag=Math.min(1.54,from.distanceTo(to)*.099)*(1-.866*smooth(.03,.25,time))
    const tip=clamp(time/.161)
    for(let i=0;i<cord.count;i++){
      const p=(i+1)/cord.count*tip
      next.lerpVectors(from,to,p)
      next.y+=1.17*(1-p)-4*sag*p*(1-p)
      next.x-=.42*(1-p)*Math.cos(yaw)
      next.z+=.42*(1-p)*Math.sin(yaw)
      point.position.lerpVectors(last,next,.5)
      const len=delta.subVectors(next,last).length()
      point.quaternion.setFromUnitVectors(up,delta.normalize())
      point.scale.set(1,len+.004,1);point.updateMatrix()
      cord.setMatrixAt(i,point.matrix)
      last.copy(next)
    }
    this.hook.position.copy(last)
    this.hook.quaternion.copy(point.quaternion)
    cord.instanceMatrix.needsUpdate=true
  }
}
