import * as T from 'three'
import { MeshBuilder, type Point } from '../mesh.ts'
import { TAU } from '../../engine/math.ts'

export const gold=0xffbf43, pale=0xffed99, bronze=0xab5225, dark=0x562541
export const coral=0xf03426, jade=0x0ddab5, ink=0x123552
export const sides=[-1,1]
const {sin,cos}=Math

/** Batch the painted details of each rigid part. */
export class Craft extends MeshBuilder {
  finish(roughness=.55, metalness=0) {
    const mesh=new T.Mesh(this.geometry(),new T.MeshStandardMaterial({vertexColors:true,roughness,metalness}))
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
  ring(p:Point,r:number,wire:number,color:number,rotation:Point=[0,0,0],n=20) {
    const torus=new T.TorusGeometry(r,wire,6,n)
    this.append(torus,p,[1,1,1],color,rotation)
    torus.dispose()
  }
  // A raised, faceted inlay, readable on either face.
  star([x,y,z]:Point,r:number,depth:number,color:number,points=4) {
    const base=this.positions.length/3
    this.vertex(x,y,z-depth,color)
    this.vertex(x,y,z+depth,color)
    const n=2*points
    for(let i=0;i<n;i++){
      const a=i*TAU/n, radius=i%2?r*.43:r
      this.vertex(x+radius*sin(a),y+radius*cos(a),z,color)
      const j=base+2+i,k=base+2+(i+1)%n
      this.indices.push(base,j,k,base+1,k,j)
    }
  }
}
