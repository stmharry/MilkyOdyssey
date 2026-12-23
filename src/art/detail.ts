import * as T from 'three'
import { MeshBuilder } from './mesh.ts'

/** A reduced triangle list for the same painted and skinned vertices.
 * Leave custom silhouettes, caps and neck seams intact. Only round surfaces
 * whose construction is known to the builder can have a lower detail level. */
export class DetailBuilder extends MeshBuilder {
  private sections:{start:number,end:number,base:number,rows:number,sides:number,sphere:boolean}[]=[]
  override rings(...args:Parameters<MeshBuilder['rings']>){
    const [rows,sides]=args,start=this.indices.length,base=this.positions.length/3
    super.rings(...args)
    if(sides>=12)this.sections.push({start,end:this.indices.length,base,rows,sides,sphere:false})
  }
  override oval(...args:Parameters<MeshBuilder['oval']>){
    const sides=args[4]??12,start=this.indices.length,base=this.positions.length/3
    super.oval(...args)
    if(sides>=10)this.sections.push({start,end:this.indices.length,base,rows:Math.max(4,sides>>1),sides,sphere:true})
  }
  levels(geometry:T.BufferGeometry){
    const source=geometry.index!.array
    const far:number[]=[]
    let cursor=0
    for(const {start,end,base,rows,sides,sphere} of this.sections){
      for(;cursor<start;cursor++)far.push(source[cursor])
      if(sphere){
        // Keep the equator when the original sphere has one. Its duplicate
        // last column and pole triangles follow Three's SphereGeometry.
        const width=sides+1
        const height=Math.max(4,Math.ceil(rows/4)*2)
        for(let j=0;j<height;j++){
          const v=base+Math.round(rows*j/height)*width
          const w=base+Math.round(rows*(j+1)/height)*width
          for(let i=0;i<sides;i+=2){
            const x=Math.min(i+2,sides)
            if(j)far.push(v+x,v+i,w+x)
            if(j+1<height)far.push(v+i,w+i,w+x)
          }
        }
      }else{
        // Keep each hand-sculpted cross section, including the colour
        // bands and abrupt changes of radius on the rim of a shield.
        for(let j=0;j<rows;j++)for(let i=0;i<sides;i+=2){
          const a=base+j*sides+i,b=base+j*sides+(i+2<sides?i+2:0)
          far.push(a,b,a+sides, b,b+sides,a+sides)
        }
      }
      cursor=end
    }
    for(;cursor<source.length;cursor++)far.push(source[cursor])
    const Index=source instanceof Uint32Array?Uint32Array:Uint16Array
    const combined=new Index(source.length+far.length)
    combined.set(source);combined.set(far,source.length)
    const full=source.length,reduced=far.length
    geometry.setIndex(new T.BufferAttribute(combined,1))
    geometry.setDrawRange(0,full)
    return (compact:boolean)=>geometry.setDrawRange(compact?full:0,compact?reduced:full)
  }
}
