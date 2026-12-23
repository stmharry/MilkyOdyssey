import * as T from 'three'
import { MeshBuilder, tint, type Point, type Paint } from '../mesh.ts'
import { mix, TAU } from '../../engine/math.ts'
import type { Prop } from '../contracts.ts'

export { TAU, random } from '../../engine/math.ts'
export type { Point } from '../mesh.ts'
export const { sin, cos, PI } = Math
export const around = (a:number,r:number,h:number,x=0,z=0):Point => [x+r*sin(a),h,z+r*cos(a)]
const fade = (base:Paint, top:Paint, t:number) => new T.Color(base).lerp(new T.Color(top),t)
type Knot = [x:number,y:number,z:number,radius:number]

export class Craft extends MeshBuilder {
  // Profiles are bottom to top, with a small seam at any sharp change in glaze.
  stack(x:number,z:number,rows:[number,number,Paint][],sides=12) {
    this.rings(rows.length-1,sides,(v,_,a)=>{
      const [h,r] = rows[Math.round(v*(rows.length-1))]
      return around(a,r,h,x,z)
    },(_,y,__,v,u)=>tint(rows[Math.round(v*(rows.length-1))][2],.94+.06*cos(u*TAU*5+y)))
  }

  // Carry a local frame down the spline so that ridges follow the bending wood.
  sweep(knots:Knot[],base:Paint,tip:Paint=base,sides=7,steps=3,flute=0) {
    const path = new T.CatmullRomCurve3(knots.map(([x,y,z])=>new T.Vector3(x,y,z)))
    const n = (knots.length-1)*steps, centers = path.getPoints(n)
    // Match frame and taper to each control point, even on unequal spans.
    const tangent=new T.Vector3(), normal=new T.Vector3(), side=new T.Vector3()
    this.rings(n,sides,(v,_,a)=>{
      const j = Math.round(v*n), k = Math.min(knots.length-2,Math.floor(j/steps))
      if(a===0) {
        tangent.subVectors(centers[Math.min(j+1,n)],centers[Math.max(j-1,0)]).normalize()
        if(!j) normal.set(Math.abs(tangent.x)<.9 ? 1 : 0,0,Math.abs(tangent.x)<.9 ? 0 : 1)
        side.crossVectors(tangent,normal).normalize()
        normal.crossVectors(side,tangent)
      }
      const r = mix(knots[k][3],knots[k+1][3],j/steps-k)*(1+flute*cos(a*5))
      return centers[j].clone().addScaledVector(normal,r*cos(a))
        .addScaledVector(side,r*sin(a)).toArray()
    },(_,y,__,v,u)=>tint(fade(base,tip,v),.88+.12*cos(5*TAU*u+y*.19)))
  }

  jewel([x,y,z]:Point,r:number,h:number,c:Paint,sides=6) {
    this.pillar([x,y-h*.25,z],r,.001,h*.5,tint(c,.72),sides,[PI,0,0])
    this.pillar([x,y+h*.25,z],r,.001,h*.5,c,sides)
  }

  // Voussoirs or dial segments in the facade plane. Angle zero is twelve o'clock.
  arch([x,y,z]:Point,inner:number,outer:number,depth:number,n:number,c:Paint,
       start=-PI/2,end=PI/2,gap=.025) {
    for(let i=0;i<n;i++){
      const step=(end-start)/n, color=tint(c,.88+.12*cos(i*4))
      const point=(j:number):Point=>{
        const a=start+(i+(j&1 ? 1-gap : gap))*step, r=j&2 ? outer : inner
        return [x+r*sin(a),y+r*cos(a),z+(j&4 ? -.5 : .5)*depth]
      }
      for(const [a,b,d,e,shade] of [
        [0,1,3,2,1],[5,4,6,7,1],[2,3,7,6,1.12],[4,5,1,0,.57],[4,0,2,6,.79],[1,5,7,3,.79]
      ]){
        const index=this.positions.length/3
        for(const j of [a,b,d,e]) this.vertex(...point(j),tint(color,shade))
        this.quad(index,index+1,index+2,index+3)
      }
    }
  }

  hoop(center:Point,r:number,w:number,c:Paint,n=32) {
    this.arch(center,r-w/2,r+w/2,w,n,c,0,TAU,0)
  }
}

interface Batch {
  shape: Craft
  glow?: boolean
  motion?: (mesh:T.Mesh,t:number)=>void
  layer?: number
}

export function assemble(...batches:Batch[]):Prop {
  const root=new T.Group(), updates:((t:number)=>void)[]=[]
  for(const {shape,glow,motion,layer} of batches) {
    if(!shape.indices.length) continue
    // Mild baked occlusion at the foot and large irregular patches of weathering.
    if(!glow && !layer) for(let i=0;i<shape.positions.length;i+=3){
      const x=shape.positions[i],y=shape.positions[i+1],z=shape.positions[i+2]
      const m=(.71+.29*Math.min(1,Math.max(0,y)))*(.96+.07*sin(2*x+z)*cos(y*3-z))
      for(let k=i;k<i+3;k++) shape.colors[k]*=m
    }
    const material=glow ? new T.MeshBasicMaterial({vertexColors:true})
      : new T.MeshStandardMaterial({vertexColors:true,roughness:.79})
    if(layer) {
      material.polygonOffset=true
      material.polygonOffsetFactor=material.polygonOffsetUnits=-layer
    }
    const mesh=shape.mesh(material,!glow && !layer)
    if(layer) mesh.renderOrder=layer
    root.add(mesh)
    if(motion) { motion(mesh,0); updates.push(t=>motion(mesh,t)) }
  }
  return updates.length ? {root,update:t=>{for(const f of updates) f(t)}} : {root}
}

export function finish(body:Craft,light:Craft,...extra:Batch[]) {
  return assemble({shape:body},{shape:light,glow:true},...extra)
}
