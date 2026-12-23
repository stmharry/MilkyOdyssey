import * as T from 'three'
import type { Prop } from '../../../art/contracts.ts'
import { MeshBuilder } from '../../../art/mesh.ts'
import { smooth } from '../../../engine/math.ts'
import type { Garden } from './garden.ts'

// A skin of wine pigment filters the river, including its live bank reflections,
// foam and wake. A single grid prevents double filtering where the arms meet.
// Leave the springs clear for the mirror puzzle.
export function wineStream(g:Garden):Prop{
  const b=new MeshBuilder(),root=new T.Group()
  const dark=new T.Color(0xcb3158),edge=new T.Color(0xff9677),color=new T.Color()
  const step=1.12
  for(let z=-56;z<10;z+=step)for(let x=-56;x<56;x+=step){
    if(z<-3&&(x<8||x>20))continue
    if(g.land.bank(x+.56,z+.56)>2.5)continue
    if(Math.hypot(x+.56-36,z+.56-12)<5.42)continue
    const i=b.positions.length/3
    for(const [u,v] of [[x,z],[x,z+step],[x+step,z+step],[x+step,z]]){
      const f=smooth(-1.76,.97,g.land.bank(u,v))
      b.vertex(u,g.land.water+.036,v,color.copy(dark).lerp(edge,f))
    }
    b.quad(i,i+1,i+2,i+3)
  }
  const mesh=b.mesh(new T.MeshBasicMaterial({
    transparent:true,premultipliedAlpha:true,blending:T.MultiplyBlending,depthWrite:false,vertexColors:true,fog:false,
  }),false)
  mesh.renderOrder=2
  root.name='桑血溪'
  root.add(mesh)
  return {root}
}

// Each blossom ejects a short burst, then the seeds curl upwards on the wind.
// The vertex shader only moves the little folded diamonds, without alpha cards.
export function spores(g:Garden):Prop{
  const b=new MeshBuilder(),params:number[]=[],elapsed={value:0}
  for(const origin of g.bursts){
    const offset=g.rng()
    for(let j=0;j<27;j++){
      const a=g.rng(0,Math.PI*2),start=offset+j*.006,speed=g.rng(.59,1.39)
      // Reserve the seed sequence for a spent flower so distant blooms keep their timing.
      if(!origin)continue
      const i=b.positions.length/3
      for(const [u,v] of [[0,-1],[.49,0],[0,1],[-.49,0]]){
        b.vertex(...origin,j%4===0?0xff7275:0xffdb72)
        params.push(a,start,speed,u,v)
      }
      b.quad(i,i+1,i+2,i+3)
    }
  }
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.elapsed=elapsed
    shader.vertexShader=`
      attribute vec3 burst;
      attribute vec2 wing;
      uniform float elapsed;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      float t=fract(.197*elapsed+burst.y);
      float phase=burst.x+2.39*t;
      float spread=(1.-exp(-8.*t))*burst.z;
      vec3 transformed=position+vec3(sin(phase)*spread+2.1*t*t,
        burst.z*(spread+2.2*t),cos(phase)*spread-.64*t);
      vec3 axis=vec3(cos(phase),.19,sin(phase));
      vec3 roll=vec3(-axis.z,.84*sin(phase+t*9.),axis.x);
      transformed+=.085*(1.-t)*smoothstep(0.,.061,t)*(axis*wing.x+roll*wing.y);
    `)
  }
  const mesh=b.mesh(mat,false),root=new T.Group(),geo=mesh.geometry
  const data=new T.InterleavedBuffer(new Float32Array(params),5)
  geo.setAttribute('burst',new T.InterleavedBufferAttribute(data,3,0))
  geo.setAttribute('wing',new T.InterleavedBufferAttribute(data,2,3))
  geo.boundingSphere!.radius+=7
  root.name='飛散花粉'
  root.add(mesh)
  return {root,update(time){elapsed.value=time}}
}
