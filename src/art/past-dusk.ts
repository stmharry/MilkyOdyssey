import * as T from 'three'
import { MeshBuilder } from './mesh.ts'
import { random,smooth,TAU } from '../engine/math.ts'
import { ScenicMaterial } from '../engine/lens.ts'

/** A procession across the valley, between the near canopy and the pass.
 * Lanterns rise on slow staggered loops, out of reach of the walkable ground. */
export function skyLanterns(){
  const shade=new MeshBuilder(),rnd=random(17117)
  shade.lathe([[-.471,.231],[-.436,.289],[-.32,.303],[.178,.388],[.373,.319],[.425,.243],[.428,.001]],
    (_,y,__,v,u)=>new T.Color(y<-.433?0xcf4329:y<-.234?0xfffaac:y<.244?0xff992f:0xd53223)
      .multiplyScalar(u*12%3<.5?.66:1),12,1)
  shade.pillar([0,-.46,0],.264,.243,.045,0x83272a,12)
  shade.rock([0,-.46,0],[.171,.13,.183],0xffe66c)
  const lights=Array.from({length:62},(_,i)=>{
    const a=i*2.39996,d=rnd(21,55)
    return {x:Math.sin(a)*d,z:Math.cos(a)*d,r:rnd(.39,1.21),s:rnd(.197,.53),phase:rnd(0,32),sway:rnd(0,TAU)}
  })
  const root=new T.Group(),dummy=new T.Object3D()
  const bodies=new T.InstancedMesh(shade.geometry(),new T.MeshBasicMaterial({vertexColors:true}),lights.length)
  const halos=new T.InstancedMesh(new T.PlaneGeometry(1,1),new ScenicMaterial({
    vertexShader:`
      varying vec2 d;
      void main(){
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,-.112,0.,1.);
        p.xy+=position.xy*length(instanceMatrix[0].xyz)*3.14;
        d=uv-.5;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 d;
      void main(){float x=length(d)*2.;float v=max(.0,1.-x);
        gl_FragColor=vec4(1.,.452,.126,.63*v*v*v);}`,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  }),lights.length)
  for(const part of [halos,bodies]){
    part.instanceMatrix.setUsage(T.DynamicDrawUsage)
    part.frustumCulled=false
    root.add(part)
  }
  return {root,update(t:number,amount:number,q:number){
    root.visible=amount>.005
    if(!root.visible)return
    const n=q===0?34:lights.length
    for(let i=0;i<n;i++){
      const {x,z,r,s,phase,sway}=lights[i]
      const travel=(phase+t*s)%32
      dummy.position.set(x+travel*.197+Math.sin(.31*t+sway),6.794+travel,z+.66*Math.cos(.271*t+sway))
      dummy.rotation.set(.138*Math.sin(.724*t+sway),sway+.3*t,.139*Math.cos(.62*t+phase))
      dummy.scale.setScalar(Math.max(.001,r*amount*Math.min(smooth(0,4,travel),smooth(32,27,travel))))
      dummy.updateMatrix()
      bodies.setMatrixAt(i,dummy.matrix)
      halos.setMatrixAt(i,dummy.matrix)
    }
    bodies.count=halos.count=n
    bodies.instanceMatrix.needsUpdate=halos.instanceMatrix.needsUpdate=true
  }}
}
