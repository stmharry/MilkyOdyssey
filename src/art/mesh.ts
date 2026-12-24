import * as T from 'three'
import { clamp, mix, TAU } from '../engine/math.ts'

export type Paint = T.ColorRepresentation
export type Point = [number, number, number]
export type Skin = [number, number?, number?]
export type Profile = [y: number, radiusX: number, radiusZ?: number, z?: number, x?: number]
type PaintFn = (x: number, y: number, z: number, v: number, u: number) => Paint
type Bind = (y: number, v: number) => Skin
const scratch = new T.Color()
const unit = new T.Vector3(0, 1, 0)
const templates = new Map<string, T.BufferGeometry>()
function cache(key: string, make: () => T.BufferGeometry) {
  if (!templates.has(key)) templates.set(key, make())
  return templates.get(key)!
}

/** Assemble indexed, vertex painted surfaces in one material batch. */
export class MeshBuilder {
  positions: number[] = []
  colors: number[] = []
  indices: number[] = []
  bones: number[] = []
  weights: number[] = []
  bind?: Bind

  vertex(x: number, y: number, z: number, color: Paint, v = 0) {
    this.positions.push(x, y, z)
    scratch.set(color)
    this.colors.push(scratch.r, scratch.g, scratch.b)
    if (this.bind) {
      const [first, second = 0, t = 0] = this.bind(y, v)
      this.bones.push(first, second, 0, 0)
      this.weights.push(1 - t, t, 0, 0)
    }
  }

  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a,b,d, b,c,d)
  }

  geometry() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setIndex(this.indices)
    if (this.bones.length) {
      geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.bones, 4))
      geo.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4))
    }
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }

  rings(rows: number, sides: number, point: (v: number, u: number, angle: number) => Point,
    color: Paint | PaintFn) {
    const offset = this.positions.length / 3
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      for (let i = 0; i < sides; i++) {
        const u = i / sides
        const [x,y,z] = point(v, u, u * TAU)
        this.vertex(x,y,z, typeof color === 'function' ? color(x,y,z,v,u) : color, v)
        if (j) {
          const a = offset+(j-1)*sides+i, b = offset+(j-1)*sides+(i+1)%sides
          this.quad(a,b,b+sides,a+sides)
        }
      }
    }
  }

  /** Cubic interpolation along a sculpted, asymmetric stack of cross sections. */
  lathe(profile: Profile[], color: Paint | PaintFn, sides = 16, samples = 2) {
    const sections = profile.map(([y,rx,rz=rx,z=0,x=0])=>[y,rx,rz,z,x])
    const last = sections.length-1
    this.rings(samples*last, sides, (v,_,a)=>{
      const j = Math.min(last-1, Math.floor(v*last)), t = v*last - j
      const dim = (k: number) => {
        const p = sections[Math.max(0,j-1)][k], q = sections[j][k]
        const r = sections[j+1][k], s = sections[Math.min(last,j+2)][k]
        return samples === 1 ? mix(q,r,t) : q+.5*t*(r-p + t*(2*p-5*q+4*r-s+t*(3*(q-r)+s-p)))
      }
      return [dim(4)+Math.sin(a)*Math.max(.0001,dim(1)),dim(0),dim(3)+Math.cos(a)*Math.max(.0001,dim(2))]
    },color)
  }

  append(geo: T.BufferGeometry, position: Point, scale: Point, color: Paint | PaintFn,
    rotation?: Point | T.Quaternion) {
    const offset = this.positions.length/3, p = new T.Vector3()
    const q = Array.isArray(rotation) ? new T.Quaternion().setFromEuler(new T.Euler(...rotation,'YXZ')) : rotation
    const attr = geo.getAttribute('position')
    for (let i=0; i<attr.count; i++) {
      p.fromBufferAttribute(attr,i)
      p.x*=scale[0]; p.y*=scale[1]; p.z*=scale[2]
      if (q) p.applyQuaternion(q)
      const x = p.x+position[0], y = p.y+position[1], z = p.z+position[2]
      this.vertex(x,y,z, typeof color === 'function' ? color(x,y,z,i/attr.count,0) : color)
    }
    const idx = geo.index
    for (let i=0; i<(idx ? idx.count : attr.count); i++) this.indices.push(offset + (idx ? idx.getX(i) : i))
  }
  box(pos: Point, size: Point, color: Paint, rot?: Point | T.Quaternion) {
    this.append(cache('box',()=>new T.BoxGeometry()),pos,size,color,rot)
  }
  oval(pos: Point, size: Point, color: Paint | PaintFn, rot?: Point | T.Quaternion, sides = 12) {
    this.append(cache('ball'+sides,()=>new T.SphereGeometry(1,sides,Math.max(4,sides>>1))),pos,size,color,rot)
  }
  rock(pos: Point, size: Point, color: Paint | PaintFn, rot?: Point | T.Quaternion, detail = 0) {
    this.append(cache('rock'+detail,()=>new T.DodecahedronGeometry(1,detail)),pos,size,color,rot)
  }
  pillar(pos: Point, base: number, top: number, h: number, color: Paint | PaintFn,
    sides = 10, rot?: Point | T.Quaternion) {
    const ratio = clamp(Math.round(top / base * 100) / 100,0,20)
    this.append(cache(`cylinder-${ratio}-${sides}`,()=>new T.CylinderGeometry(ratio,1,1,sides)),pos,[base,h,base],color,rot)
  }
  beam(from: Point, to: Point, width: number, color: Paint, end = width, sides = 6) {
    const dir = new T.Vector3(...to).sub(new T.Vector3(...from)), h = dir.length()
    if (h < .00001) return
    this.pillar([mix(from[0],to[0],.5),mix(from[1],to[1],.5),mix(from[2],to[2],.5)],
      width,end,h,color,sides,new T.Quaternion().setFromUnitVectors(unit,dir.normalize()))
  }
  mesh(material: T.Material, shadows = true) {
    const mesh = new T.Mesh(this.geometry(),material)
    mesh.castShadow = mesh.receiveShadow = shadows
    return mesh
  }
}

export function tint(base: Paint, light: number) {
  return new T.Color(base).multiplyScalar(light)
}

export function dropShadow() {
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2,
    vertexShader: `varying vec2 vUv;
      void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv;
      void main(){ float d=distance(vUv,vec2(.5))*2.;gl_FragColor=vec4(.075,.09,.115,.52*pow(max(0.,1.-d*d),3.)); }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2.3,1.85),mat)
  mesh.rotation.x = -Math.PI/2
  mesh.renderOrder = 1
  return mesh
}

export function disposeTree(root: T.Object3D) {
  releaseResources(root)
  root.removeFromParent()
}

// Three can upload the same meshes again after the browser replaces the
// graphics context. Release GPU bindings without dismantling the scene.
export function releaseResources(root: T.Object3D) {
  const material = new Set<T.Material>(), geometries = new Set<T.BufferGeometry>()
  root.traverse(o=>{
    const m = o as T.Mesh
    if (m.geometry) geometries.add(m.geometry)
    if (m.material) for(const entry of [m.material].flat()) material.add(entry)
    if ((m as T.SkinnedMesh).isSkinnedMesh) (m as T.SkinnedMesh).skeleton.dispose()
    if ((m as T.InstancedMesh).isInstancedMesh) (m as T.InstancedMesh).dispose()
  })
  for(const g of geometries) g.dispose()
  for(const m of material) m.dispose()
}
