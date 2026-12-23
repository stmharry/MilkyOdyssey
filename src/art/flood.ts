import * as T from 'three'
import { MeshBuilder } from './mesh.ts'
import { TAU } from '../engine/math.ts'

/** Curved line with its middle slack, in the same world coordinates as
 * the two mooring pins. */
export function towline(){
  const root=new T.Group(),cable=new T.InstancedMesh(new T.CylinderGeometry(.024,.024,1,5),
    new T.MeshStandardMaterial({color:0xffcf70}),20)
  const last=new T.Vector3(),next=new T.Vector3(),delta=new T.Vector3(),node=new T.Object3D()
  const up=new T.Vector3(0,1,0)
  cable.frustumCulled=false
  root.add(cable)
  return {root,run:(a:T.Vector3,b:T.Vector3)=>{
    last.copy(a);last.y+=1.18
    for(let i=0;i<cable.count;i++){
      const part=(i+1)/cable.count
      next.lerpVectors(a,b,part)
      next.y+=1.18-.56*Math.sin(part*Math.PI)
      const len=delta.subVectors(next,last).length()
      node.position.lerpVectors(last,next,.5)
      node.scale.y=len+.008;node.quaternion.setFromUnitVectors(up,delta.normalize())
      node.updateMatrix();cable.setMatrixAt(i,node.matrix)
      last.copy(next)
    }
    cable.instanceMatrix.needsUpdate=true
  }}
}
export function surge(){
  const root=new T.Group()
  const crest=new T.Mesh(new T.PlaneGeometry(6.5,1.36,44,7),new T.ShaderMaterial({
    vertexShader:`varying vec2 v; uniform float clock;
      void main(){
        v=uv;
        vec3 p=position;
        p.z=.3*sin(v.y*4.)+.126*sin(v.x*10.+clock*3.);
        p.y+=v.y*(.14*cos(v.x*36.+clock*2.)+.12*sin(clock+v.x*17.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec2 v; uniform float clock;
      void main(){
        float lace=sin(33.*v.x+clock*3.)+cos(18.*v.y+21.*v.x-clock);
        float a=smoothstep(.53,1.,v.y+.121*lace);
        vec3 color=mix(vec3(.056,.54,.682),vec3(.94,1.,1.),a);
        gl_FragColor=vec4(color,.432+.42*a);
      }`,
    uniforms:{clock:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
  }))
  const foam=new MeshBuilder()
  for(let i=0;i<28;i++){
    const h=.8+.17*Math.sin(2*i)+.112*Math.cos(3*i)
    foam.oval([i*.23-3.1,h,-.12],[.13,.07,.11],i%3?0xf3ffff:0x94eeff,[0,0,i*TAU/8],6)
  }
  root.add(crest,foam.mesh(new T.MeshBasicMaterial({vertexColors:true}),false))
  return {root,update(t:number){crest.material.uniforms.clock.value=t}}
}
