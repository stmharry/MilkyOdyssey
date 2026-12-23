import * as T from 'three'
import { around, random, TAU, type Craft, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import { Sprays } from '../../leaves.ts'
import { clipPatches } from '../../visibility.ts'

// Use the same painted leaf atlas, moving tips and shadow cutouts as the
// smaller trees. Give the lower limbs a second tier of drooping shoots.
export function canopy(seed:number,wood:Craft){
  const sprays=new Sprays(),rng=random(seed+691),clock={value:0}
  function tuft(p:Point,r:number,color:number,low=false){
    const phase=rng(0,TAU)
    const count=low?5:4
    for(let i=0;i<=count;i++){
      const a=phase+i*TAU/count+rng(-.24,.24)
      const d=i?r*rng(.44,.76):0
      const lift=i?r*rng(-.24,.15):.21*r
      const q=around(a,d,p[1]+lift,p[0],p[2])
      const w=i?r*rng(.51,.79):r*.94
      const c=tint(color,rng(.73,1.12)+lift/r)
      // The broad face follows the rim. Steeply tilted pairs carry the
      // pattern under the limb, where it is seen from the trail below.
      const faces=i===0?3:low?2:1
      for(let j=0;j<faces;j++){
        const angle=-a+j*Math.PI/faces
        sprays.card(...q,angle,w,w*rng(.52,.81),c,w*rng(-.82,.23),a,.74)
      }
      if(low&&i%2){
        const tip=around(a,d+.28*r,q[1]-.17*r,p[0],p[2])
        const joint=around(a-.24,d*.77,q[1]-.09*r,p[0],p[2])
        wood.sweep([[...p,.048*r],[...joint,.023*r],[...tip,.005]],0x442b32,0x59703a,3,1)
        sprays.card(...tip,-a+.54,w*.63,w*.47,tint(0x448e56,rng(.61,.97)),-w*.23,a,.92)
      }
    }
  }

  function spray(p:Point,r:number,color:number){
    const a=rng(0,TAU)
    for(const angle of [a,a+1.47]){
      sprays.card(...p,angle,r*1.17,r*.67,tint(color,rng(.72,1.1)),r*rng(-.64,.71))
    }
  }

  function finish(){
    // The atlas is painted on a canvas. Keep the identical indexed cards
    // available to geometry consumers in environments without a DOM.
    function cards(){
      if(typeof document!=='undefined')return sprays.finish(false,clock)
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(sprays.vertices,3))
      g.setIndex(sprays.indices)
      const mesh=new T.Mesh(g,new T.MeshBasicMaterial())
      mesh.castShadow=true
      return mesh
    }
    const root=new T.Group()
    root.add(clipPatches(cards(),10,.7))
    return {root,update:(t:number)=>{clock.value=t}}
  }
  return {tuft,spray,finish}
}
