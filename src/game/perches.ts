import type { Object3D, Vector3 } from 'three'
import type { Role } from './roster.ts'

// Seats in the animated head's frame (body for the one-piece rigs).
// Grip the rabbit by both ear tips, nestle between the mouse's ears,
// follow the leaning pharmacist's parting and catch the teacup by its rim.
const seats:Record<Role,[x:number,y:number,z:number]>={
  frog:[0,.548,.082],powder:[0,.548,.082],egg:[0,1.144,0],dog:[0,.855,-.032],
  rooster:[0,0,0],fish:[.028,1.323,-.048],sigma:[0,.78,.02],trickster:[-.066,1.533,.036],
  veil:[0,.409,.041],mouse:[0,.695,.083],little:[0,.613,-.039],bean:[-.04,1.011,-.083],
  cat:[0,.729,.33],rabbit:[0,1.637,-.082],soy:[.087,.829,-.024],
  tea:[0,1.139,-.612],bottle:[.04,1.16,.142],
}

export function perch(target:Vector3,root:Object3D,id:Role,outfit:string,yaw:number,birdScale:number){
  const head=root.getObjectByName('head')??root.getObjectByName('body')!
  const hat=id!=='rabbit'&&(outfit==='chef'||outfit==='straw')&&head.children.find(o=>o.name==='gear.'+outfit)
  if(hat){
    // Ride the puff as it bobs, or straddle the peak below the feather.
    if(outfit==='chef')hat.children[0].localToWorld(target.set(0,.516,0))
    else hat.localToWorld(target.set(0,.474,0))
  }else head.localToWorld(target.set(...seats[id]))
  // Both toe pads reach forward and hook just below the bird's origin.
  target.x-=Math.sin(yaw)*.26*birdScale
  target.z-=Math.cos(yaw)*.26*birdScale
  target.y+=.062*birdScale
  return target
}
