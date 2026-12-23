import * as T from 'three'
import { clamp, smooth } from '../../engine/math.ts'

export const Brush = {
  Ribbon:0, Star:1, Glow:2, Ray:3,
  Dust:4, Shard:5, Drop:6, Petal:7,
  Plus:8, Flame:9, Ice:10, Shell:11,
  Circle:12, Diamond:13, Bubble:14, Mote:15,
} as const
type Brush = typeof Brush[keyof typeof Brush]

// Paint a small linear mask atlas once. Channels are pigment, warm highlight,
// additive fraction and coverage. Leave gutters around the tiles for filtering.
function atlas() {
  const tile = 64, side = tile * 4
  const data = new Uint8Array(side * side * 4)
  const edge = (distance:number, feather=.055) => 1-smooth(1-feather,1+feather,distance)
  for (let j=0; j<side; j++) for (let i=0; i<side; i++) {
    const x = (i%tile-31.5)/29, y = (j%tile-31.5)/29
    const u = Math.abs(x), v = Math.abs(y), r = Math.sqrt(x*x+y*y)
    const shape = (i>>6)+4*(j>>6)
    let pigment=1, light=0, glow=0, alpha=0
    switch (shape) {
      case Brush.Ribbon: {
        // The hot edge, gap and hairline run the length of the strip.
        const line=Math.abs(y-.38)
        light=.85*edge(line/.135,.28)
        alpha=.85*edge(line/.24,.17)+.64*edge(Math.abs(y-.78)/.055,.5)
          +.55*smooth(-.9,.35,y)*(1-smooth(.28,.6,y))
        glow=.28
        break
      }
      case Brush.Star:
        alpha=edge((u+v+u*v*12)/.94,.09)+.5*clamp(1-r)**3
        light=1-smooth(.04,.52,r)
        glow=.42
        break
      case Brush.Glow:
        alpha=clamp(1-r*r)**3
        glow=.87
        break
      case Brush.Ray: {
        const d=u*(1.65+.9*y)+v*1.08
        alpha=edge(d,.075)+.33*edge(r,.05)*clamp(1-u)
        light=.9*edge(d/.54,.24)
        glow=.28
        break
      }
      case Brush.Dust: {
        const d=Math.min(r/.78, Math.hypot(x+.46,y+.15)/.47,
          Math.hypot(x-.34,y-.24)/.55, Math.hypot(x-.28,y+.35)/.5)
        alpha=edge(d,.16)*(.8-.2*d)
        pigment=.84+.16*y
        light=.24*smooth(.06,.6,y)
        break
      }
      case Brush.Shard:
        alpha=edge(Math.max(1.4*u+.46*y,.89*v-.58*x,.92*y-.65*x,-y*1.4),.06)*edge(r)
        pigment=x>y*.26 ? .52 : 1
        light=.32*smooth(.2,.5,y)
        break
      case Brush.Drop:
        alpha=edge(Math.hypot(x*(1.57+.59*y),y+.08)*1.15)
        light=.9*edge(Math.hypot(x+.21,y+.36)/.17,.18)+.42*smooth(.3,.8,y)
        break
      case Brush.Petal:
        alpha=edge(Math.hypot(1.35*x-.3*y*y,y)*1.08+.23*clamp(1-u*6)*smooth(.4,.8,y))
        pigment=.72+.28*smooth(-.18,.03,x-.16*y*y)
        light=.4*smooth(-.45,.82,y)
        break
      case Brush.Plus:
        alpha=edge(Math.max(Math.min(u,v)/.28,Math.max(u,v)/.86),.09)
        light=.45*edge(r/.43,.3)
        glow=.22
        break
      case Brush.Flame: {
        const d=Math.abs(x-.2*Math.sin(y*5))*(1.45+.93*y)+y*y
        alpha=edge(d,.17)
        light=.78*edge((d+.38*y)/.52,.18)
        glow=.22
        break
      }
      case Brush.Ice:
        alpha=edge(Math.max(u*1.47+.9*v,u*2.1))
        pigment=x>0 ? .55 : 1
        light=Math.max(.44*smooth(-.7,.68,y),.68*edge((u+.32*v)/.26))
        break
      case Brush.Shell:
        alpha=edge(r/.95)*(.065+.57*r**7+.3*edge(Math.abs(r-.916)/.018,.7))
        light=.66*smooth(.7,.96,r)
        glow=.4
        break
      case Brush.Circle:
        alpha=edge(Math.abs(r-.81)/.055,.48)+.36*edge(Math.abs(r-.94)/.02,.8)
        light=.48
        glow=.3
        break
      case Brush.Diamond:
        alpha=edge(Math.abs(u+v-.77)/.076,.42)+edge((u+v)/.3)
        light=.58
        glow=.25
        break
      case Brush.Bubble:
        alpha=edge(r/.88)*(.18+.7*r**4)+edge(Math.hypot(x+.32,y-.44)/.17)
        light=.75*smooth(.2,.62,y)
        break
      case Brush.Mote:
        alpha=edge(r/.54,.24)+.54*clamp(1-r)
        light=.85*edge(r/.31,.24)
        glow=.43
        break
    }
    const n=(i+j*side)*4
    data[n]=255*clamp(pigment)
    data[n+1]=255*clamp(light)
    data[n+2]=255*glow
    data[n+3]=255*clamp(alpha)
  }
  const map=new T.DataTexture(data,side,side)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

export const burstLimit=24
const capacity=burstLimit*512, stride=9

/** A single indexed strip batch. Each pair joins the previous pair in the
 * same stroke. Billboards are simply strokes two pairs long. */
export class BrushBatch {
  private readonly map=atlas()
  private readonly material=new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true, toneMapped:false,
    blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{ brushes:{value:this.map} },
    vertexShader:`
      attribute vec4 ink;
      varying vec4 tint;
      varying vec2 coord;
      void main() {
        coord = uv;
        tint = ink;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D brushes;
      varying vec4 tint;
      varying vec2 coord;
      void main() {
        vec4 mask = texture2D(brushes,coord);
        vec3 rgb = mix(tint.rgb * mask.r, vec3(1.,.992,.93), mask.g);
        gl_FragColor = vec4(rgb, mask.a * tint.a);
        #include <colorspace_fragment>
        gl_FragColor.rgb *= gl_FragColor.a;
        gl_FragColor.a *= 1. - mask.b;
      }`,
  })
  private readonly geometry=new T.BufferGeometry()
  readonly mesh=new T.Mesh(this.geometry,this.material)
  private readonly vertices=new T.InterleavedBuffer(new Float32Array(stride*capacity),stride)
    .setUsage(T.DynamicDrawUsage)
  private readonly indices=new T.BufferAttribute(new Uint16Array(3*capacity),1).setUsage(T.DynamicDrawUsage)
  private readonly right=new T.Vector3()
  private readonly up=new T.Vector3()
  private readonly center=new T.Vector3()
  private origin=new T.Vector3()
  private sin=0
  private cos=1
  private scale=1
  private count=0
  private used=0

  constructor() {
    this.geometry.setAttribute('position',new T.InterleavedBufferAttribute(this.vertices,3,0))
    this.geometry.setAttribute('uv',new T.InterleavedBufferAttribute(this.vertices,2,3))
    this.geometry.setAttribute('ink',new T.InterleavedBufferAttribute(this.vertices,4,5))
    this.geometry.setIndex(this.indices)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=4
    this.mesh.name='Spirit brushwork'
    this.clear()
  }

  clear() {
    this.count=this.used=0
    this.mesh.visible=false
    this.geometry.setDrawRange(0,0)
  }

  begin(camera:T.Camera) {
    this.clear()
    camera.updateWorldMatrix(true,false)
    this.right.setFromMatrixColumn(camera.matrixWorld,0).normalize()
    this.up.setFromMatrixColumn(camera.matrixWorld,1).normalize()
  }

  place(origin:T.Vector3,yaw:number,scale:number) {
    this.origin=origin
    this.scale=scale
    this.sin=Math.sin(yaw)*scale
    this.cos=Math.cos(yaw)*scale
  }

  private move(x:number,y:number,z:number) {
    this.center.set(this.origin.x+x*this.cos+z*this.sin,this.origin.y+y*this.scale,
      this.origin.z+z*this.cos-x*this.sin)
  }

  // Roll a sprite so its long axis follows the projected trajectory.
  roll(x:number,y:number,z:number) {
    const a=x*this.cos+z*this.sin, b=y*this.scale, c=z*this.cos-x*this.sin
    const r=this.right, u=this.up
    return Math.atan2(-(a*r.x+b*r.y+c*r.z),a*u.x+b*u.y+c*u.z)
  }

  private vertex(x:number,y:number,z:number,u:number,v:number,color:T.Color,alpha:number) {
    const a=this.vertices.array
    let i=this.count++*stride
    a[i++]=x; a[i++]=y; a[i++]=z
    a[i++]=u; a[i++]=v
    a[i++]=color.r; a[i++]=color.g; a[i++]=color.b; a[i]=alpha
  }

  private join() {
    const n=this.count, a=this.indices.array
    let i=this.used
    a[i++]=n-4; a[i++]=n-3; a[i++]=n-2
    a[i++]=n-2; a[i++]=n-3; a[i++]=n-1
    this.used=i
  }

  pair(first:boolean,color:T.Color,alpha:number,x:number,y:number,z:number,
       dx:number,dy:number,dz:number) {
    if (this.count+2>capacity) return
    this.move(x,y,z)
    const p=this.center, a=dx*this.cos+dz*this.sin, b=dy*this.scale, c=dz*this.cos-dx*this.sin
    this.vertex(p.x-a,p.y-b,p.z-c,.125,.012,color,alpha)
    this.vertex(p.x+a,p.y+b,p.z+c,.125,.238,color,alpha)
    if (!first) this.join()
  }

  sprite(shape:Brush,color:T.Color,alpha:number,x:number,y:number,z:number,
         width:number,height=width,roll=0,offsetX=0,offsetY=0) {
    if (alpha<=0 || this.count+4>capacity) return
    this.move(x,y,z)
    const p=this.center, r=this.right, u=this.up, s=this.scale
    p.addScaledVector(r,offsetX*s).addScaledVector(u,offsetY*s)
    const sin=Math.sin(roll)*s*.5, cos=Math.cos(roll)*s*.5
    const ax=width*(r.x*cos+u.x*sin), ay=width*(r.y*cos+u.y*sin), az=width*(r.z*cos+u.z*sin)
    const bx=height*(u.x*cos-r.x*sin), by=height*(u.y*cos-r.y*sin), bz=height*(u.z*cos-r.z*sin)
    const l=(shape%4)*.25+.012, b=(shape>>2)*.25+.012, h=.226
    this.vertex(p.x-ax-bx,p.y-ay-by,p.z-az-bz,l,b,color,alpha)
    this.vertex(p.x+ax-bx,p.y+ay-by,p.z+az-bz,l+h,b,color,alpha)
    this.vertex(p.x-ax+bx,p.y-ay+by,p.z-az+bz,l,b+h,color,alpha)
    this.vertex(p.x+ax+bx,p.y+ay+by,p.z+az+bz,l+h,b+h,color,alpha)
    this.join()
  }

  end() {
    if (!this.used) return
    this.geometry.setDrawRange(0,this.used)
    this.mesh.visible=true
    this.vertices.clearUpdateRanges()
    this.vertices.addUpdateRange(0,this.count*stride)
    this.vertices.needsUpdate=true
    this.indices.clearUpdateRanges()
    this.indices.addUpdateRange(0,this.used)
    this.indices.needsUpdate=true
  }

  dispose() {
    this.geometry.dispose()
    this.material.dispose()
    this.map.dispose()
  }
}
