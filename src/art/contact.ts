import * as T from 'three'

// Find extreme points attached to each part of the rig in its bind pose.
// During a tumble, use these sparse samples for support instead of assuming
// a fixed radius shared by every actor. Ignore unskinned add-ons and effects.
type Support={tips:number[];sole:number[]}
const supports=new WeakMap<T.BufferGeometry,Support>()
function samples(geo:T.BufferGeometry){
  const known=supports.get(geo)
  if(known)return known
  const p=geo.getAttribute('position'),joint=geo.getAttribute('skinIndex'),weight=geo.getAttribute('skinWeight')
  const scores:number[]=[],indices:number[]=[]
  const angles=16
  const dy=Array.from({length:angles},(_,i)=>Math.sin(Math.PI*2*i/angles))
  const dz=Array.from({length:angles},(_,i)=>Math.cos(Math.PI*2*i/angles))
  const n=angles+4
  for(let i=0;i<p.count;i++){
    let j=0
    for(let k=1;k<4;k++)if(weight.getComponent(i,k)>weight.getComponent(i,j))j=k
    const base=joint.getComponent(i,j)*n
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    for(let q=0;q<n;q++){
      const score=q<angles?y*dy[q]+z*dz[q]:q===angles?x:q===angles+1?-x:(q===angles+2?x:-x)-y
      if(scores[base+q]===undefined||score>scores[base+q]){
        scores[base+q]=score
        indices[base+q]=i
      }
    }
  }
  const tips=[...new Set(indices.filter(Number.isFinite))]
  const result={tips,sole:tips.filter(i=>p.getY(i)<.213)}
  supports.set(geo,result)
  return result
}

export function contact(root:T.Group,model:T.Group,body:T.SkinnedMesh) {
  const local=new T.Matrix4(),offset=new T.Vector3()
  const {tips,sole}=samples(body.geometry)
  return (lift:number,tumbling=true)=>{
    root.updateWorldMatrix(true,false)
    model.updateMatrixWorld(true)
    local.copy(root.matrixWorld).invert().multiply(body.matrixWorld)
    let floor=Infinity
    for(const i of tumbling?tips:sole){
      body.getVertexPosition(i,offset)
      floor=Math.min(floor,offset.applyMatrix4(local).y)
    }
    if(Number.isFinite(floor))model.position.y+=lift-floor
  }
}
