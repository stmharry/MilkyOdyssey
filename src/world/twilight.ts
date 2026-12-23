import * as T from 'three'
import { mix,clamp } from '../engine/math.ts'
import type { Landscape } from './world.ts'

const blue=new T.Color(0x92bdff),violet=new T.Color(0xa57592),sky=new T.Color(0x92adfd)
const amber=new T.Color(0xff9354),haze=new T.Color(0x556891)
const foliage=new T.Color(.208,.288,.472)

/** Work in scene light, with a much cooler sky bounce, a warm local pool
 * moving with the visitor and another on the bridge. Allocate these lights
 * only in a completed village. Keep them in the same shader variant whether
 * the player is at the bridge, gathering letters or waiting for daylight. */
export class Twilight {
  private torch=new T.PointLight(0xff993e,0,6.6,1.58)
  private bridge=new T.PointLight(0xffac51,0,9.7,1.63)
  private leaves=new Map<T.MeshBasicMaterial,T.Color>()
  private position=new T.Vector3()
  private last=-1
  constructor(private scene:T.Scene,private land:Landscape){
    this.bridge.position.set(.3,4.196,3)
    land.root.add(this.torch,this.bridge)
    land.root.traverse(obj=>{
      if(!(obj instanceof T.Mesh))return
      const m=obj.material
      if(m instanceof T.MeshBasicMaterial&&m.customProgramCacheKey()==='grove-leaves')
        this.leaves.set(m,m.color.clone())
    })
  }
  set(amount:number){
    const v=clamp(amount)
    if(Math.abs(this.last-v)<.001)return
    this.last=v
    const {air,water}=this.land
    const {c,light,hemisphere,fill}=air
    air.evening.value=v
    water.material.uniforms.evening.value=v
    light.color.set(c.sun).lerp(blue,v)
    light.intensity=mix(c.intensity,1.14,v)
    hemisphere.color.set(c.zenith).lerp(sky,v)
    hemisphere.groundColor.set(c.bounce).lerp(violet,v)
    hemisphere.intensity=mix(c.ambient,.753,v)
    fill.color.set(0xfff6de).lerp(amber,v)
    fill.intensity=mix(.91,.224,v)
    this.bridge.intensity=v*8.97
    if(this.scene.fog instanceof T.FogExp2){
      this.scene.fog.color.set(c.fog).lerp(haze,v)
      this.scene.fog.density=mix(.0146,.0196,v)
    }
    for(const [mat,original] of this.leaves)mat.color.copy(original).lerp(foliage,v)
  }
  update(player:T.Vector3,yaw:number,t:number,festival:boolean){
    this.position.copy(player)
    this.position.x+=1.177*Math.cos(yaw)+.311*Math.sin(yaw)
    this.position.z-=1.177*Math.sin(yaw)-.311*Math.cos(yaw)
    this.position.y+=1.839+.036*Math.sin(t*2.43)
    if(festival)this.position.set(2.754,3.737,3.44)
    this.torch.position.copy(this.position)
    this.torch.intensity=this.last*(festival?8.32:3.165)*(.964+.031*Math.sin(t*5.45)+.029*Math.cos(t*7.77))
  }
}
