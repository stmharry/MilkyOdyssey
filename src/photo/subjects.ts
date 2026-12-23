import * as T from 'three'
import {names} from '../game/roster.ts'
import type {photoAwards} from '../game/awards/photo.ts'

type PhotoId=typeof photoAwards[number]['id']
const position=(o:T.Object3D)=>new T.Vector3().setFromMatrixPosition(o.matrixWorld)

// Only at the shutter, after the finder has drawn the frozen pose. Search the
// visible skins so a companion or a villager can photobomb the lead's shot.
export function subjects(scene:T.Scene,camera:T.PerspectiveCamera,jumping?:T.Group){
  const matches=new Set<PhotoId>()
  const meshes:T.Mesh[]=[]
  scene.traverseVisible(o=>{
    if(!(o instanceof T.Mesh)||!camera.layers.test(o.layers))return
    const materials=Array.isArray(o.material)?o.material:[o.material]
    if(materials.some(m=>m.visible&&m.opacity>0&&(!m.transparent||m.opacity>=.9)))meshes.push(o)
  })
  const lens=position(camera),ray=new T.Raycaster()
  ray.layers.mask=camera.layers.mask
  // Probe a patch of the actual skin. A bounding sphere alone would count
  // the back of a companion standing behind the photographer's leader.
  function visible(skin:T.SkinnedMesh,point:T.Vector3,radius:number,min:number){
    const {x,y,z}=point.clone().project(camera)
    const depth=-point.clone().applyMatrix4(camera.matrixWorldInverse).z
    const r=radius*camera.projectionMatrix.elements[5]/depth
    const w=r/camera.aspect
    if(z< -1||z>1||r<min||Math.abs(x)+w>1||Math.abs(y)+r>1)return false
    for(const [u,v] of [[x,y],[x-w,y],[x+w,y],[x,y-r],[x,y+r]]){
      ray.setFromCamera(new T.Vector2(u,v),camera)
      const cos=-ray.ray.direction.clone().transformDirection(camera.matrixWorldInverse).z
      ray.near=camera.near/cos
      ray.far=Math.min(camera.far,depth+radius*3)/cos
      if(ray.intersectObjects(meshes,false)[0]?.object!==skin)return false
    }
    return true
  }
  for(const skin of meshes){
    if(!(skin instanceof T.SkinnedMesh))continue
    const joint=(id:string)=>skin.skeleton.getBoneByName(id)!
    const facing=(bone:T.Bone,point:T.Vector3)=>bone.getWorldDirection(new T.Vector3()).dot(lens.clone().sub(point).normalize())
    if(skin.name===names.egg){
      const body=joint('body')
      // The eye sockets scale with the shell, including on a smaller buddy.
      const span=position(joint('blink.1')).distanceTo(position(joint('blink.-1')))
      const centre=position(body).addScaledVector(new T.Vector3().setFromMatrixColumn(body.matrixWorld,1).normalize(),span*.63)
      if(facing(body,centre)<-.76&&visible(skin,centre,span*.73,.07))matches.add('photo-back')
    }else if(skin.name===names.dog){
      const mouth=position(joint('bite'))
      const width=position(joint('ear.1')).distanceTo(position(joint('ear.-1')))
      if(facing(joint('head'),mouth)>.83&&visible(skin,mouth,width*.2,.083))matches.add('photo-teeth')
    }else if(skin.name===names.veil){
      const shoulders=position(joint('arm.1')).lerp(position(joint('arm.-1')),.5)
      const chin=position(joint('head'))
      if(chin.clone().project(camera).y>1.04&&visible(skin,shoulders,chin.distanceTo(shoulders)*.2,.045))matches.add('photo-neck')
    }else if(jumping?.getObjectByProperty('type','SkinnedMesh')===skin){
      const belly=position(joint('pelvis'))
      if(camera.getWorldDirection(new T.Vector3()).y>.22&&visible(skin,belly,.18,.06))matches.add('photo-fall')
    }
  }
  return [...matches]
}
