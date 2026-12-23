import * as T from 'three'
import { MeshBuilder } from './mesh.ts'
import { TAU, smooth } from '../engine/math.ts'
import { dial } from './ritual.ts'

/** The arc at the player's feet disappears in proportion to the time left
 * for the counter. The crystal hands find each hour and hang in the air. */
export function stoppedDial(){
  const root=new T.Group(),hand=new MeshBuilder(),hours=new MeshBuilder()
  const arc=dial(1.65,0x91ffff)
  for(let i=0;i<12;i++){
    const a=i*TAU/12,x=Math.sin(a),z=Math.cos(a)
    const h=.44+.68*Math.sin(.8*i+.1)**2
    const n=i%3===0
    const r=n?.086:.049
    hours.rock([x*1.34,h,z*1.34],[r,h*.25,r],n?0xffe388:0xbafafa,[0,a,.24])
    hours.beam([x*1.54,.145,z*1.54],[x*1.55,h*.66,z*1.55],.018,n?0xffedaa:0x81f4ed,.003,3)
  }
  for(const s of [1,-1])hand.beam([s*.052,.169,.027],[0,.183,1.39],.029,0xffdda2,.007)
  const standing=hours.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  const sweep=hand.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  root.add(arc.root,standing,sweep)
  return {root,frame(t:number,left:number,duration:number){
    const progress=left/duration
    root.scale.setScalar((1+.062*Math.sin(t*4))*smooth(0,.29,left))
    sweep.rotation.y=TAU*progress
    standing.rotation.y=-.6*progress
    standing.position.y=.06*Math.cos(t*5.6)
    arc.set(progress)
  }}
}
