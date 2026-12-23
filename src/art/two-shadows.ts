import * as T from 'three'
import type { Actor } from './contracts.ts'

const width=9.28,height=6.18,midX=1.12,midZ=-1.347

/** Leave an imprint of an actual pose as a patch of sunlight crosses
 * the practice ground. The two casts disagree on which side is east.
 * Bake once. No camera render or texture upload in the idle loop. */
export function twoShadows(floor:T.Group,small:Actor,frog:Actor){
  const field=document.createElement('canvas')
  field.width=768;field.height=512
  const ctx=field.getContext('2d')!
  const inv=floor.matrixWorld.clone()
  const local=new T.Matrix4()
  const p=new T.Vector3()
  floor.updateWorldMatrix(true,true)
  inv.copy(floor.matrixWorld).invert()

  function cast(who:Actor,dx:number,dz:number){
    who.root.traverse(o=>{
      if(!(o instanceof T.SkinnedMesh)||!o.visible)return
      local.multiplyMatrices(inv,o.matrixWorld)
      const points=o.geometry.attributes.position.count
      const outline=new Float32Array(points*2)
      for(let i=0;i<points;i++){
        o.getVertexPosition(i,p)
        p.applyMatrix4(local)
        outline[2*i]=field.width*(.5+(p.x+p.y*dx-midX)/width)
        outline[2*i+1]=field.height*(.5+(p.z+p.y*dz-midZ)/height)
      }
      const triangles=o.geometry.index!.array
      ctx.beginPath()
      for(let i=0;i<triangles.length;i+=3){
        const a=2*triangles[i],b=2*triangles[i+1],c=2*triangles[i+2]
        const x=outline[a],y=outline[a+1],u=outline[b],v=outline[b+1]
        const m=outline[c],n=outline[c+1]
        // The top faces alone cover the cast. Preserve the holes
        // below each arm without overlapping alpha at the joins.
        if((u-x)*(n-y)-(v-y)*(m-x)<=0)continue
        ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineTo(m,n);ctx.closePath()
      }
      ctx.fillStyle='rgba(18,29,54,.88)'
      ctx.fill()
    })
  }

  ctx.save()
  ctx.translate(384,245);ctx.scale(1,.67)
  const sun=ctx.createRadialGradient(0,0,2,0,0,384)
  sun.addColorStop(0,'rgba(255,217,107,.39)')
  sun.addColorStop(.76,'rgba(255,228,146,.55)')
  sun.addColorStop(1,'rgba(238,219,164,0)')
  ctx.fillStyle=sun;ctx.fillRect(-384,-385,768,770)
  ctx.restore()
  cast(small,-1.384,-1.553)
  cast(frog,1.027,-1.164)
  const map=new T.CanvasTexture(field)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
  mat.addEventListener('dispose',()=>map.dispose())
  const patch=new T.Mesh(new T.PlaneGeometry(width,height),mat)
  patch.rotation.x=-Math.PI/2
  patch.position.set(midX,.023,midZ)
  patch.name='兩個東方'
  floor.add(patch)
  return patch
}
