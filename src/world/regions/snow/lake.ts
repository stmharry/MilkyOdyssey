import * as T from 'three'
import type { Prop } from '../../../art/contracts.ts'
import { MeshBuilder } from '../../../art/mesh.ts'
import { ScenicMaterial } from '../../../engine/lens.ts'
import { noise, random, TAU } from '../../../engine/math.ts'
import { noiseAtlas } from '../../sky.ts'

const level=.15
export function shore(x:number,z:number){
  return Math.hypot((x-1.5)*.77,z-11)-8.55+.71*noise(.19*x,.17*z)
}
export function freeze(x:number,z:number,ground:number){
  return Math.max(level,ground)
}

// A single continuous sheet. Deep blue seams have a narrow lit lip on
// the sunward side, with thinner fractures branching off at the elbows.
export function lake():Prop{
  const root=new T.Group(),veins=new MeshBuilder(),r=random(197)
  root.name='凝乳冰湖'
  function split(x:number,z:number,a:number,w:number,n:number){
    for(let i=0;i<n;i++){
      a+=r(-.6,.6)
      const dx=Math.sin(a),dz=Math.cos(a),d=r(.54,1.47)
      const u=x+dx*d,v=z+dz*d
      if(shore(u,v)>1.9)break
      const k=veins.positions.length/3
      for(const [px,pz,s] of [[x,z,w],[u,v,w*.82]]){
        for(const [f,c] of [[-1,0xa9eafa],[-.34,0xffffff],[0,0x428fb8],[1,0x7cd4e1]]){
          veins.vertex(px+dz*s*f,level+.009,pz-dx*s*f,c)
        }
      }
      for(let j=k;j<k+3;j++)veins.quad(j,j+3,j+4,j+1)
      if(n>4&&i%3===1)split(u,v,a+(i%2?1:-1)*r(.8,1.5),w*.52,3)
      x=u;z=v;w*=.82
    }
  }
  for(let i=0;i<15;i++){
    const a=i*TAU/15
    split(1.5+10.7*Math.sin(a),11+8.3*Math.cos(a),a+Math.PI+r(-.76,.76),r(.045,.109),i%4?6:11)
  }
  const surface=new T.PlaneGeometry(32,29).rotateX(-Math.PI/2)
  const t={value:0}
  const sheet=new T.Mesh(surface,new ScenicMaterial({
    uniforms:{clock:t,atlas:{value:noiseAtlas()}},
    vertexShader:`
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform float clock;
      varying vec3 p;
      void main(){
        vec3 eye=normalize(cameraPosition-p);
        vec4 body=texture2D(atlas,p.xz*.062);
        vec4 grain=texture2D(atlas,p.xz*vec2(.073,.502)+.03*body.rg);
        float frost=smoothstep(.52,.76,body.r+grain.b*.15);
        float rim=pow(1.-max(0.,eye.y),3.);
        vec3 glass=mix(vec3(.126,.427,.65),vec3(.295,.798,.872),body.g);
        glass=mix(glass,vec3(.812,.952,.98),frost*.65+grain.r*.11);
        glass=mix(glass,vec3(.98,.875,.831),rim*.58);
        float glint=pow(max(0.,dot(eye,normalize(vec3(-.5,.286,.94)))),21.);
        glass+=vec3(1.,.93,.85)*glint*(.18+.53*smoothstep(.64,.79,grain.g+body.a*.18+.06*sin(clock+31.*body.r)));
        gl_FragColor=vec4(glass,1.);
      }`,
  }))
  sheet.position.set(1.5,level,11)
  root.add(sheet,veins.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false))
  return {root,update:time=>{t.value=time}}
}
