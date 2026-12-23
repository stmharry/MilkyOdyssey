import * as T from 'three'
import { Hero, type Pose } from '../src/art/hero.ts'
import { companionArt } from '../src/art/companions.ts'
import { dropShadow, disposeTree } from '../src/art/mesh.ts'
import { roles, names, type Role } from '../src/game/roster.ts'
import { spring } from '../src/world/sky.ts'
import { sunward } from '../src/world/skyline.ts'

export { roles, names }
export const actor = (role:Role) => role==='frog'||role==='powder'?new Hero(role==='powder'):companionArt(role)

// Use the same meshes, skeletons and light colors as the game, with a plain
// cyclorama so profile problems can be seen without the background.
const width=226,height=256
/** A diagnostic view with the detachable props, weapons and tracking
 * straps removed. Keep authored clothing, anatomy and joint transforms. */
function undress(role:Role,mesh:T.SkinnedMesh) {
  const g=mesh.geometry
  const ranges:[number,number][]=g.userData.carry??[]
  if(!ranges.length)return 0
  const indices=g.index!.array
  const keep:number[]=[]
  const stop=g.drawRange.start+Math.min(g.drawRange.count,indices.length)
  for(let i=g.drawRange.start;i<stop;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(ranges.some(([lo,hi])=>a>=lo&&a<hi))continue
    keep.push(a,b,c)
  }
  if(role==='dog')g.getAttribute('mark').array.fill(1)
  g.setIndex(keep)
  g.setDrawRange(0,keep.length)
  return (stop-keep.length)/3
}
export function studio(clean=false){
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false})
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.setSize(width*4,height*2)
  renderer.autoClear=false
  renderer.info.autoReset=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,width/height,.05,30)
  const sun=new T.DirectionalLight(spring.sun,spring.intensity)
  const sky=new T.HemisphereLight(spring.zenith,spring.bounce,spring.ambient)
  const fill=new T.DirectionalLight(0xfff6de,.91)
  sun.position.copy(sunward).multiplyScalar(62)
  fill.position.set(-10,6,11)
  const shadow=dropShadow()
  shadow.position.y=.009
  scene.add(sun,sky,fill,shadow)
  renderer.setScissorTest(true)
  return function sheet(role:Role) {
    const model=actor(role)
    const name=names[role]
    scene.add(model.root)
    let vertices=0,triangles=0,bones=0,removed=0
    model.root.traverse(o=>{
      if(o instanceof T.SkinnedMesh){
        if(clean)removed+=undress(role,o)
        bones+=o.skeleton.bones.length
      }
      if(o instanceof T.Mesh){
        vertices+=o.geometry.attributes.position.count
        triangles+=Math.min(o.geometry.drawRange.count,o.geometry.index?.count??o.geometry.attributes.position.count)/3
      }
    })
    renderer.info.reset()
    function pose(index:number,angle:number,action:Pose={},steps=0,distance=4.37,tilt=.105){
      for(let i=0;i<steps;i++)model.animate(1/60,action)
      // Leave room above swept ears and around the timepiece. The last
      // cell always retains the fixed physical chase-camera scale.
      if(role==='rabbit'&&index<6)distance*=1.122
      if(role==='sigma'&&index===5)distance*=1.237
      if(role==='sigma'&&index===4)distance*=1.158
      const x=index%4*width,y=(1-Math.floor(index/4))*height
      renderer.setViewport(x,y,width,height)
      renderer.setScissor(x,y,width,height)
      renderer.setClearColor(index%2?0x496166:0x374f56)
      renderer.clear()
      camera.position.set(0,1.152+tilt*distance,distance)
      camera.lookAt(0,1.152,0)
      model.root.rotation.y=angle
      renderer.render(scene,camera)
    }
    pose(0,0,{},26)
    pose(1,-Math.PI/2)
    pose(2,Math.PI)
    pose(3,-.57,{stance:role==='frog'?'ponder':role==='powder'?'proud':'talk'},61)
    pose(4,.89,{speed:5.95},25)
    pose(5,2.44,{speed:6.1,air:.93,stance:'glide'},17,5.74)
    pose(6,-.712,{punch:1,swing:.23},20,6.46)
    // Match a 390-pixel tall gameplay camera with a 51-degree field of view.
    pose(7,Math.PI-.11,{speed:5.35},22,7.36*256/390*Math.tan(51*Math.PI/360)/Math.tan(39*Math.PI/360),.14)
    const data=renderer.domElement.toDataURL('image/png').split(',')[1]
    const draws=renderer.info.render.calls
    disposeTree(model.root)
    return {data,stats:{role,name,vertices,triangles,bones,removed,draws}}
  }
}

/** Clean camera studies with the same bare geometry, independently of the
 * village. A long lens keeps perspective out of the silhouette comparison. */
export function studyCamera() {
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true})
  r.setSize(520,762)
  r.setClearColor(0xffffff,0)
  const scene=new T.Scene(),c=new T.PerspectiveCamera(18,520/762,.1,30)
  const sun=new T.DirectionalLight(0xffeaca,2.44)
  sun.position.set(6,8,-3)
  const sky=new T.HemisphereLight(0xeaf2f5,0xffd097,1.52)
  const key=new T.DirectionalLight(0xfffbec,1.03)
  key.position.set(-4,7,9)
  scene.add(sun,sky,key)
  return function frame(id:'frog'|'powder',view:string){
    const a=new Hero(id==='powder')
    scene.add(a.root)
    const pose:Pose={stance:view==='think'?'ponder':id==='powder'?'proud':'walk'}
    for(let i=0;i<54;i++)a.animate(1/60,pose)
    a.root.rotation.y=view==='front'?0:view==='profile'?-Math.PI/2:view==='back'?Math.PI:view==='think'?-.54:id==='powder'?-.621:-.926
    c.position.set(0,view==='back'?1.93:id==='powder'?1.82:1.52,7.94)
    c.lookAt(0,1.148,0)
    r.render(scene,c)
    scene.remove(a.root)
    return r.domElement.toDataURL('image/png').split(',')[1]
  }
}
