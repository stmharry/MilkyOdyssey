import * as T from 'three'
import { clamp } from '../engine/math.ts'

export const lensHeight=1.37

// Yaw zero looks north (−Z). Turning right increases yaw. Positive
// pitch tilts the lens down, as in the chase camera.
export function bearing(from:T.Vector3,to:T.Vector3){
  const x=to.x-from.x,z=to.z-from.z
  return {yaw:Math.atan2(x,-z),pitch:Math.atan2(from.y-to.y,Math.hypot(x,z))}
}

export function direction(yaw:number,pitch:number){
  const scale=Math.cos(pitch)
  return new T.Vector3(Math.sin(yaw)*scale,-Math.sin(pitch),-Math.cos(yaw)*scale)
}

export function sight(camera:T.PerspectiveCamera,target:T.Vector3){
  camera.updateMatrixWorld(true)
  const local=camera.worldToLocal(target.clone())
  const front=local.z<-camera.near
  // Keep steering toward the shortest turn even after the player has
  // rotated past the horizon or put the landmark behind the lens.
  const image=target.clone().project(camera)
  const inside=front&&Math.abs(image.x)<=.22&&Math.abs(image.y)<=.31&&image.z<=1
  if(!front)return {inside:false,x:local.x<0?-.66:.66,y:0,edge:true}
  const scale=Math.max(1,Math.abs(image.x)/.66,Math.abs(image.y)/.55)
  return {inside,x:image.x/scale,y:-image.y/scale,edge:scale>1}
}

export function field(zoom:number){
  return T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(24))/clamp(zoom,.7,3)))
}
