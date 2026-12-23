import * as T from 'three'
import { clamp, smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'

/** Keep the planted web tangent to the hill, independently on each side.
 * The animator owns travel, toe lift and gait. Sample under the ankle and
 * correct the height of the whole leg, leaving the stride length intact. */
export function footing(root:T.Group,feet:T.Bone[]):NonNullable<Actor['conform']>{
  const up=new T.Vector3(0,1,0)
  const spot=new T.Vector3(),normal=new T.Vector3(),origin=new T.Vector3()
  const turn=new T.Quaternion(),frame=new T.Quaternion()
  const model=feet[0].parent!.parent!.parent!
  return (_dt,{land},below)=>{
    // Tumbles already have their own whole-body contact solver.
    if(below||model.rotation.x||root.scale.y<.1)return
    root.getWorldPosition(origin)
    const ground=land.floor(origin.x,origin.z)
    const hold=smooth(.34,.06,Math.abs(origin.y-ground))
    if(!hold)return
    for(const foot of feet){
      const knee=foot.parent!,leg=knee.parent!
      const {x,z}=foot.getWorldPosition(spot)
      const h=land.floor(x,z)
      const dx=(land.floor(x+.16,z)-land.floor(x-.16,z))/.32
      const dz=(land.floor(x,z+.16)-land.floor(x,z-.16))/.32
      // Don't follow an abrupt drop at the edge of the bridge.
      const contact=hold*smooth(.42,.27,Math.abs(h-ground))
      if(!contact)continue
      const strength=contact*Math.min(1,.66/Math.max(.001,Math.hypot(dx,dz)))
      normal.set(-dx*strength,1,-dz*strength).normalize()
      // The ankle lies .128 above the web along its new normal.
      leg.position.y+=clamp((h-ground)/root.scale.y,-.22,.22)*contact+.128*(1/normal.y-1)
      knee.getWorldQuaternion(frame)
      turn.setFromUnitVectors(up,normal).multiply(frame)
      foot.quaternion.premultiply(frame.invert().multiply(turn))
    }
  }
}
