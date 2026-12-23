import type { Object3D, Vector3 } from 'three'
import { stature } from '../game/stature.ts'
import type { Role } from '../game/roster.ts'

// Visual envelope in local metres. Keep enough room for a fan, a fork or
// a reaching paw throughout the walking cycle. Attacks can cross the rim.
// Combat uses its original timers and hurt boxes.
type Fit=[height:number,forward:number,width:number,rise:number,depth:number]
const round:Fit=[1.05,0,1.37,1.37,1.37]
const shape:Partial<Record<Role,Fit>>={
  dog:[1.04,0,1.48,1.56,1.91],
  rooster:[1.33,-.43,1.89,1.75,1.76],
  fish:[1.06,-.6,2.15,1.71,1.96],
  sigma:[1.07,.31,1.87,1.56,1.56],
  trickster:[1.02,0,1.48,1.43,1.4],
  veil:[1.54,-.28,1.64,1.98,1.86],
  mouse:[1.02,-.17,1.49,1.48,1.51],
  cat:[1,.1,1.94,1.56,2.4],
  rabbit:[1.33,0,1.46,1.79,1.54],
  soy:[1.02,.05,1.84,1.43,1.44],
  tea:[1.03,0,1.77,1.44,1.55],
}

export function placeShield(shell:Object3D,role:Role,at:Vector3,yaw:number,time:number,outfit:string){
  const [height,offset,width,rise,depth]=shape[role]??round
  // The frogs and rooster carry hats especially high. Leave clearance
  // for the swaying brim without lifting the lower rim off the feet.
  const high=role==='frog'||role==='powder'||role==='rooster'
  const hat=outfit==='chef'?(high?.43:.26):outfit==='straw'?(high?.27:.15):0
  const scale=stature[role]
  const pulse=1+.011*Math.sin(time*9)
  shell.position.set(offset*Math.sin(yaw),height+hat,offset*Math.cos(yaw)).multiplyScalar(scale).add(at)
  shell.rotation.y=yaw
  shell.scale.set(width,rise+hat,depth).multiplyScalar(pulse*scale*(hat?1.065:1))
}
