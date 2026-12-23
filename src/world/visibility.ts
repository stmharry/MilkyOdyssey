import * as T from 'three'

type Cell={box:T.Box3,ids:Uint16Array|Uint32Array,visible:number}

/** Keep one draw per painted batch while clipping patches behind the camera.
 * Vertex data and normals never change. The main and shadow views have
 * separate ranges so a tree behind the player can still cast a shadow.
 * Only upload when a cell has entered or left a view. */
export function clipPatches<M extends T.Mesh>(mesh:M, width:number, padding=.22):M {
  const geometry=mesh.geometry, source=geometry.index
  if(!source||geometry.groups.length)throw new Error('Expected one indexed landscape batch')
  const p=geometry.getAttribute('position'),index=source.array
  const Index=index instanceof Uint32Array?Uint32Array:Uint16Array
  const bins=new Map<number,{box:T.Box3,ids:number[]}>()
  const v=new T.Vector3()
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2]
    const x=Math.floor((p.getX(a)+p.getX(b)+p.getX(c))/(3*width))
    const z=Math.floor((p.getZ(a)+p.getZ(b)+p.getZ(c))/(3*width))
    const key=x*65536+z
    let bin=bins.get(key)
    if(!bin){bin={box:new T.Box3(),ids:[]};bins.set(key,bin)}
    bin.ids.push(a,b,c)
    // Bounds contain every vertex, including triangles spanning cell borders.
    for(let j=i;j<i+3;j++)bin.box.expandByPoint(v.fromBufferAttribute(p,index[j]))
  }
  const cells:Cell[]=Array.from(bins.values(),({ids,box})=>({
    box:box.expandByScalar(padding),ids:new Index(ids),visible:0,
  }))
  const buffer=new T.BufferAttribute(new Index(index.length*(mesh.castShadow?2:1)),1)
  buffer.setUsage(T.DynamicDrawUsage)
  geometry.setIndex(buffer)
  const matrix=new T.Matrix4(), frustum=new T.Frustum(),counts=[-1,-1]
  function select(cam:T.Camera,pass:number){
    const mask=1<<pass, start=pass*index.length
    matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(mesh.matrixWorld)
    frustum.setFromProjectionMatrix(matrix)
    let changed=counts[pass]<0
    for(const cell of cells){
      const visible=frustum.intersectsBox(cell.box)
      if(visible===!!(cell.visible&mask))continue
      cell.visible^=mask
      changed=true
    }
    if(changed){
      let cursor=start
      for(const cell of cells)if(cell.visible&mask){
        buffer.array.set(cell.ids,cursor)
        cursor+=cell.ids.length
      }
      counts[pass]=cursor-start
      if(counts[pass]){
        buffer.addUpdateRange(start,counts[pass])
        buffer.needsUpdate=true
      }
    }
    geometry.setDrawRange(start,counts[pass])
  }
  mesh.onBeforeRender=(_r,_s,cam)=>select(cam,0)
  if(mesh.castShadow)mesh.onBeforeShadow=(_r,_s,_cam,sun)=>select(sun,1)
  return mesh
}
