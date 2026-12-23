import * as T from 'three'
import { clamp, TAU } from '../engine/math.ts'
import { MeshBuilder } from './mesh.ts'
import type { Actor } from './contracts.ts'

/** Translucent echoes retain the chosen rig's expressions and weighting.
 * The shimmer is confined to their silhouette, never the whole screen. */
export function spirit(actor:Actor){
  const stylized=new Set<T.Material>()
  actor.root.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    o.castShadow=false
    for(const mat of [o.material].flat() as T.Material[]){
      if(stylized.has(mat))continue
      stylized.add(mat)
      mat.transparent=true
      mat.depthWrite=false
      mat.opacity=.66
      const compile=mat.onBeforeCompile
      const id=mat.customProgramCacheKey()
      mat.customProgramCacheKey=()=>id+'-ripple'
      mat.onBeforeCompile=(shader,renderer)=>{
        compile.call(mat,shader,renderer)
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          float glint=.5+.5*sin(gl_FragCoord.y*1.053);
          outgoingLight=mix(outgoingLight,vec3(.1,.53,.68),.454)+vec3(.075,.196,.24)*glint;
          diffuseColor.a*=.826+.17*glint;
          #include <opaque_fragment>`)
      }
    }
  })
  return actor
}

export function tonic(){
  const b=new MeshBuilder(),root=new T.Group()
  for(let i=0;i<26;i++){
    const a=TAU*i/26
    const x=Math.sin(a),z=Math.cos(a),h=.13+.34*Math.sin(a*3)**2
    const r=.67+(i%5)*.081
    b.beam([x*r,h,z*r],[x*(r+.1),h+.142,z*(r+.1)],.009,0xd2ffa3,.062,4)
    if(i%2===0)b.oval([x*.78,h*1.64+.27,z*.78],[.056,.062,.065],0xffd825,undefined,5)
  }
  const edges=b.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),false)
  const clock={value:0},strength={value:0}
  const cloud=new T.Mesh(new T.CylinderGeometry(1,.95,1.21,32,4,true),
    new T.ShaderMaterial({
      uniforms:{clock,strength},transparent:true,side:T.DoubleSide,depthWrite:false,
      vertexShader:`varying vec2 v;
        void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float clock,strength;
        varying vec2 v;
        void main(){
          float p=6.283185*v.x,t=clock;
          float fog=.38+.096*sin(7.*p+t*1.6)+.076*cos(4.*p-1.07*t)+.056*sin(13.*p+.6*t);
          float wave=1.-smoothstep(fog-.227,fog+.03,v.y);
          float lace=(1.-smoothstep(.017,.079,abs(fog-v.y)));
          gl_FragColor=vec4(mix(vec3(.19,.87,.7),vec3(.88,1.,.38),v.y+lace*.44),
            (.275*wave+.693*lace)*strength);
        }`,
    }))
  cloud.position.y=.57
  root.add(edges,cloud)
  return {root,update(t:number,life:number,radius:number){
    clock.value=t;strength.value=clamp(life*2.1)
    root.scale.set(radius,2.77,radius)
    edges.rotation.y=-t*.669
    edges.material.opacity=strength.value*.93
  }}
}
