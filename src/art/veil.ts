import * as T from 'three'
import { MeshBuilder } from './mesh.ts'

/** Paper sails unfold between two needles. A directional lattice moves
 * across the silk but the gold selvedge remains at hitbox height. */
export function screenWall(){
  const root=new T.Group(),b=new MeshBuilder()
  for(const x of [-2.72,2.72]){
    b.beam([x,-.31,0],[x,2.66,0],.064,0xe39742,.028)
    b.rock([x,2.62,0],[.087,.27,.08],0xffe6ba)
  }
  for(const y of [.09,2.37]){
    b.beam([-2.72,y,0],[2.72,y,0],.026,0xffeda3)
    for(let i=-4;i<=4;i++)b.rock([i*.611,y,.011],[.062,.12,.034],0xffac58)
  }
  const cloth=new T.Mesh(new T.PlaneGeometry(5.44,2.32),new T.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 v;
      uniform float time;
      void main(){
        vec2 p=(v-.5)*vec2(10.,4.);
        vec2 weave=abs(fract(vec2(p.x+p.y,p.y-p.x))-.5);
        float f=1.-smoothstep(.008,.044,min(weave.x,weave.y));
        float wave=pow(.5+.5*cos(p.x-time*3.),6.);
        float rim=pow(2.*max(abs(v.x-.5),abs(v.y-.5)),5.);
        vec3 tone=mix(vec3(1.,.55,.31),vec3(1.,.99,.74),f*.5+wave*.33+rim*.17);
        gl_FragColor=vec4(tone,.08+f*.29+wave*.15+rim*.37);
      }`,
    transparent:true,depthWrite:false,side:T.DoubleSide,
  }))
  cloth.position.y=1.23
  root.add(b.mesh(new T.MeshBasicMaterial({vertexColors:true}),false),cloth)
  return {root,update(t:number,life:number){
    cloth.material.uniforms.time.value=t
    root.scale.y=Math.min(1,life*2.83,(5.6-life)*6.9+.01)
  }}
}
