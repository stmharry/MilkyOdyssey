import * as T from 'three'
import type { MeshBuilder } from '../art/mesh.ts'

type Elements=Uint16Array|Uint32Array
export type Patch={box:T.Box3,ids:Elements,visible:number,coarse?:Elements,distant?:number}

/** Keep one draw per painted batch while clipping patches behind the camera.
 * Vertex data and normals never change. The main and shadow views have
 * separate ranges so a tree behind the player can still cast a shadow.
 * Upload only after visibility or the selected detail level changes. */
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
  const cells:Patch[]=Array.from(bins.values(),({ids,box})=>({
    box:box.expandByScalar(padding),ids:new Index(ids),visible:0,
  }))
  return drawPatches(mesh,cells)
}

/** Main and shadow passes can share the full-resolution data. The optional
 * distance test uses the player camera for both views, in mesh-local metres. */
export function drawPatches<M extends T.Mesh>(mesh:M,cells:Patch[],reach?:()=>number):M{
  const geometry=mesh.geometry,index=geometry.index!.array
  const Index=index instanceof Uint32Array?Uint32Array:Uint16Array
  const eye=new T.Vector3()
  const buffer=new T.BufferAttribute(new Index(index.length*(mesh.castShadow?2:1)),1)
  buffer.setUsage(T.DynamicDrawUsage)
  geometry.setIndex(buffer)
  const matrix=new T.Matrix4(), frustum=new T.Frustum(),counts=[-1,-1]
  function select(cam:T.Camera,pass:number,observer=cam){
    const mask=1<<pass, start=pass*index.length
    const near=reach?.()??0
    if(near)eye.setFromMatrixPosition(observer.matrixWorld).applyMatrix4(matrix.copy(mesh.matrixWorld).invert())
    matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(mesh.matrixWorld)
    frustum.setFromProjectionMatrix(matrix)
    let changed=counts[pass]<0
    for(const cell of cells){
      const visible=frustum.intersectsBox(cell.box)
      if(visible&&near&&cell.coarse){
        const before=!!((cell.distant??0)&mask)
        const far=cell.box.distanceToPoint(eye)>near+(before?-1.35:1.35)
        if(far!==before){
          cell.distant=(cell.distant??0)^mask
          changed=true
        }
      }
      if(visible===!!(cell.visible&mask))continue
      cell.visible^=mask
      changed=true
    }
    if(changed){
      let cursor=start
      for(const cell of cells)if(cell.visible&mask){
        const ids=(cell.distant??0)&mask?cell.coarse!:cell.ids
        buffer.array.set(ids,cursor)
        cursor+=ids.length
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
  if(mesh.castShadow)mesh.onBeforeShadow=(_r,_s,cam,sun)=>select(sun,1,cam)
  return mesh
}

/** Bin whole objects together before culling. Cutting a tree or a pebble
 * across two independent distance thresholds can leave a hole in it. */
export class PatchBuilder {
  private bins=new Map<number,{ids:number[],coarse:number[]}>()
  private first=0
  constructor(private m:MeshBuilder,private width:number){}
  add(x:number,z:number,far?:number[]){
    const all=this.m.indices
    if(this.first===all.length)return
    const key=Math.floor(x/this.width)*65536+Math.floor(z/this.width)
    let bin=this.bins.get(key)
    if(!bin){bin={ids:[],coarse:[]};this.bins.set(key,bin)}
    if(far)for(const index of far)bin.coarse.push(index)
    for(;this.first<all.length;this.first++){
      const index=all[this.first]
      bin.ids.push(index)
      if(!far)bin.coarse.push(index)
    }
  }
  finish<M extends T.Mesh>(mesh:M,reach:()=>number){
    const p=mesh.geometry.getAttribute('position')
    const Index=mesh.geometry.index!.array instanceof Uint32Array?Uint32Array:Uint16Array
    const cells:Patch[]=[],point=new T.Vector3()
    if(this.first!==this.m.indices.length)throw new Error('Incomplete scenery batch')
    for(const {ids,coarse} of this.bins.values()){
      const box=new T.Box3()
      for(const id of ids)box.expandByPoint(point.fromBufferAttribute(p,id))
      cells.push({box:box.expandByScalar(.21),ids:new Index(ids),
        coarse:coarse.length<ids.length?new Index(coarse):undefined,visible:0})
    }
    return drawPatches(mesh,cells,reach)
  }
}
