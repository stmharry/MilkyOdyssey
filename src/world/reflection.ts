import * as T from 'three'
import { MeshBuilder, tint } from '../art/mesh.ts'
import type { Prop } from '../art/contracts.ts'
import { clamp } from '../engine/math.ts'
import { river, type Land } from './valley.ts'
import { groundColor } from './earth.ts'
import type { Climate } from './sky.ts'

/** A second, very small scene for the river. Reflect the local banks about
 * the water plane and project with the gameplay camera. Only two batches
 * (the landscape and turning sails), with no shadow or post passes. */
export class BankReflection {
  private scene=new T.Scene()
  private camera=new T.PerspectiveCamera()
  private clip=new T.Matrix4()
  private frustum=new T.Frustum()
  private spans:T.Box3[]=[]
  private pos=new T.Vector3(0,-100,0)
  private dir=new T.Quaternion()
  private clear=new T.Color()
  private target=new T.WebGLRenderTarget(2,2)
  private rotor?:T.Object3D
  private blades?:T.Mesh
  private body:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private t=-10
  image={value:this.target.texture}
  vp={value:new T.Matrix4()}
  visibility={value:0}
  constructor(readonly land:Land,c:Climate,props:Prop[],batch:MeshBuilder) {
    const {water}=land
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,
      uniforms:{tide:{value:water}},
      vertexShader:`
        uniform float tide;
        varying vec3 shade;
        varying float above;
        void main(){
          vec4 world=modelMatrix*vec4(position,1.);
          above=world.y-tide;
          world.y=tide-above;
          vec3 light=sqrt(color)*vec3(.95,.97,.96);
          light*=.682+.318*smoothstep(.15,4.4,above);
          shade=mix(light,vec3(.577,.747,.765),smoothstep(8.,62.,distance(cameraPosition,world.xyz))*.793);
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
      fragmentShader:`
        varying vec3 shade;
        varying float above;
        void main(){
          if(above<0.)discard;
          gl_FragColor=vec4(shade,1.);
        }`,
    })
    for(let i=-60;i<60;i+=8){
      const z=river(i+4)
      this.spans.push(new T.Box3(new T.Vector3(i,water-.1,z-8),new T.Vector3(i+8,water+.1,z+8)))
    }
    const offset=batch.positions.length/3
    for(let i=0;i<=100;i++)for(let j=0;j<=26;j++){
      const x=-60+1.2*i,z=river(x)+(j-13)*1.439
      const y=land.ground(x,z)
      const k=offset+i*27+j
      batch.vertex(x,y,z,tint(groundColor(land,c,x,y,z),.768))
      if(i&&j)batch.quad(k-28,k-1,k,k-27)
    }
    const v=new T.Vector3(),color=new T.Color()
    // Keep large wall, roof, arch, deck and rail faces from the actual meshes.
    // Tiny motifs are below the target's pixel scale. Drop them from this pass.
    const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3()
    for(const prop of props){
      const type=prop.root.name
      if(!type||Math.abs(prop.root.position.z-river(prop.root.position.x))>24)continue
      prop.root.updateMatrixWorld()
      prop.root.traverse(node=>{
        if(!(node instanceof T.Mesh)||node.name==='Distant facade')return
        if(node.name==='sails'){
          this.rotor=node;this.blades=new T.Mesh(node.geometry,mat)
          this.blades.matrixAutoUpdate=false
          this.scene.add(this.blades)
          return
        }
        const geo=node.geometry as T.BufferGeometry
        const {position:p,color:paint}=geo.attributes
        const ids=geo.index?.array
        if(!ids||!paint)return
        const minArea=type==='bridge'?.036:.147
        const map=new Map<number,number>()
        for(let n=0;n<ids.length;n+=3){
          a.fromBufferAttribute(p,ids[n]);b.fromBufferAttribute(p,ids[n+1]);d.fromBufferAttribute(p,ids[n+2])
          if(b.sub(a).cross(d.sub(a)).lengthSq()<minArea*minArea)continue
          for(let t=0;t<3;t++){
            const i=ids[n+t]
            if(!map.has(i)){
              v.fromBufferAttribute(p,i).applyMatrix4(node.matrixWorld)
              map.set(i,batch.positions.length/3)
              batch.vertex(v.x,v.y,v.z,color.fromBufferAttribute(paint as T.BufferAttribute,i))
            }
            batch.indices.push(map.get(i)!)
          }
        }
      })
    }
    const geo=batch.geometry()
    geo.deleteAttribute('normal')
    this.body=new T.Mesh(geo,mat)
    this.scene.add(this.body)
  }
  render(renderer:T.WebGLRenderer,view:T.PerspectiveCamera,quality:number,time:number){
    if(view.position.y<this.land.water+.095){this.visibility.value=0;return}
    view.updateMatrixWorld()
    const cam=this.camera
    const vp=this.clip.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(vp)
    if(!this.spans.some(box=>this.frustum.intersectsBox(box))){
      this.visibility.value=0
      return
    }
    const w=[224,320,512][quality],h=clamp(Math.round(w/view.aspect),96,512)
    const elapsed=time-this.t
    const move=view.position.distanceToSquared(this.pos)
    const spin=1-Math.abs(view.quaternion.dot(this.dir))
    // Project world points with the previous pass while the camera is still,
    // so the cached image never swims when rendering at a lower cadence.
    if(this.visibility.value&&w===this.target.width&&h===this.target.height&&elapsed>=0&&move<.23&&spin<.00145){
      if(elapsed<([.096,.05,.031][quality])||(move<.002&&spin<.000008&&elapsed<.18))return
    }
    this.target.setSize(w,h)
    this.vp.value.copy(vp)
    this.visibility.value=1
    this.dir.copy(view.quaternion);this.pos.copy(view.position)
    this.t=time
    cam.copy(view,false)
    if(this.blades&&this.rotor){
      this.rotor.updateWorldMatrix(true,false)
      this.blades.matrix.copy(this.rotor.matrixWorld)
      this.blades.matrixWorldNeedsUpdate=true
    }
    const before=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
    const shadow=renderer.shadowMap.needsUpdate
    renderer.getClearColor(this.clear)
    renderer.shadowMap.needsUpdate=false
    renderer.setClearColor(0,0)
    renderer.setRenderTarget(this.target)
    renderer.render(this.scene,cam)
    renderer.setRenderTarget(before)
    renderer.setClearColor(this.clear,alpha)
    renderer.shadowMap.needsUpdate=shadow
  }
  dispose(){
    this.target.dispose()
    this.body.geometry.dispose()
    this.body.material.dispose()
  }
}
