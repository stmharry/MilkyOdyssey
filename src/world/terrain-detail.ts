import * as T from 'three'
import type { Patch } from './visibility.ts'

// Split only the indicated edges, always preserving the winding of a,b,c.
// One edge can meet a detailed neighbour even when the other two do not.
function triangle(out:number[],a:number,b:number,c:number,ab:number,bc:number,ca:number){
  if(ab>=0&&bc>=0&&ca>=0){
    out.push(a,ab,ca, ab,b,bc, ca,bc,c, ab,bc,ca)
  }else if(ab>=0&&bc>=0)out.push(a,ab,c, ab,b,bc, ab,bc,c)
  else if(bc>=0&&ca>=0)out.push(b,bc,a, bc,c,ca, bc,ca,a)
  else if(ca>=0&&ab>=0)out.push(c,ca,b, ca,a,ab, ca,ab,b)
  else if(ab>=0)out.push(a,ab,c, ab,b,c)
  else if(bc>=0)out.push(b,bc,a, bc,c,a)
  else if(ca>=0)out.push(c,ca,b, ca,a,b)
  else out.push(a,b,c)
}

/** The soil is a regular grid with one vertex per terrain sample. Far tiles
 * use two-cell strides, keeping all samples on tile borders. Adjacent quads
 * make the same decision about their shared edge from its endpoints and
 * midpoint. Preserve the shoreline, road edges, cliffs and terraced fields. */
export function terrainPatches(geometry:T.BufferGeometry,count:number,span=12):Patch[]{
  const n=count+1,p=geometry.getAttribute('position'),layers=geometry.getAttribute('layer')
  if(p.count!==n*n||count%2||span%2||span<2||!geometry.index||geometry.index.count!==count*count*6)
    throw new Error('Expected an even, indexed terrain grid')
  const Index=p.count>65535?Uint32Array:Uint16Array
  const cells:Patch[]=[],v=new T.Vector3(),source=geometry.index.array
  const edge=(a:number,b:number,border=false)=>{
    const mid=(a+b)/2
    if(border)return mid
    const water=Math.abs(layers.getY(mid))
    const yError=Math.abs((p.getY(a)+p.getY(b))*.5-p.getY(mid))
    if(yError>(water<2?.030:.105))return mid
    if(Math.abs((layers.getX(a)+layers.getX(b))*.5-layers.getX(mid))>.208)return mid
    if(water<3&&Math.abs((layers.getY(a)+layers.getY(b))*.5-layers.getY(mid))>.122)return mid
    return -1
  }
  for(let j=0;j<count;j+=span)for(let i=0;i<count;i+=span){
    const x1=Math.min(count,i+span),z1=Math.min(count,j+span)
    const size=(x1-i)*(z1-j)*6
    const ids=new Index(size),coarse:number[]=[],box=new T.Box3()
    for(let z=j;z<=z1;z++){
      for(let x=i;x<=x1;x++)box.expandByPoint(v.fromBufferAttribute(p,z*n+x))
      if(z<z1)ids.set(source.subarray((z*count+i)*6,(z*count+x1)*6),(z-j)*(x1-i)*6)
    }
    for(let z=j;z<z1;z+=2)for(let x=i;x<x1;x+=2){
      const a=z*n+x,b=a+2,c=b+2*n,d=a+2*n
      const m=edge(b,d)
      triangle(coarse,a,b,d,edge(a,b,z===j),m,edge(d,a,x===i))
      triangle(coarse,b,c,d,edge(b,c,x===x1-2),edge(c,d,z===z1-2),m)
    }
    cells.push({ids,coarse:new Index(coarse),box:box.expandByScalar(.22),visible:0})
  }
  return cells
}
