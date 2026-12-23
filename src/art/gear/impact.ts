import * as T from 'three'

// These are points on the actual weapon meshes in grip space. The jade
// cap, rolled lip and off-centre crystal guide both the rig and its trail.
const reed={tip:new T.Vector3(0,2,0),color:0x9ce83a}
const ladle={tip:new T.Vector3(0,1.876,-.018),color:0xff7725}
const blade={tip:new T.Vector3(.119,1.593,0),color:0x13e7d5}
export const weaponEnd=(id?:string)=>id==='reed'?reed:id==='ladle'?ladle:id==='blade'?blade:undefined

export const rivalSize=.97
export const rivalGrip:[number,number,number]=[-.032,.009,.044]
