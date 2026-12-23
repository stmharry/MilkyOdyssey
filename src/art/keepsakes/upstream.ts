import * as T from 'three'
import {smooth,TAU} from '../../engine/math.ts'

/** The white current only breaks the surface behind the last flower
 * once the guardian is gone. One strip carries the water, two thinner
 * skeins rise beside it and cross the main stream upstream. */
export function upstream(){
  const positions:number[]=[],uv:number[]=[],indices:number[]=[]
  for(const strand of [0,1,-1]){
    const divisions=84
    for(let j=0;j<=divisions;j++){
      const n=positions.length/3,t=j/divisions
      const v=t*TAU
      const base=smooth(.088,.494,t)
      const x=-1.58*Math.sin(v*1.47+.25)*base+12.7*smooth(.4,.9,t)-24.76*smooth(.718,1.18,t)
      const y=-.494+25.27*t+4.9*Math.sin(t*2.76)
      const z=-1.41-13.61*smooth(0,.538,t)-27*t*t
      const radius=(strand?.267:1.826)*(.716+.288*Math.cos(v*1.89)-.273*t)
      const spin=.34+Math.sin(t*13)*.427+strand*1.11*base
      for(const side of [-1,1]){
        const r=radius*side
        positions.push(x+r*Math.cos(spin)+strand*(1.49+1.36*base)*Math.sin(v*1.673+1.056),
          y+.199*r*Math.sin(v*1.831),
          z+r*Math.sin(spin)+strand*(1+1.74*base)*Math.cos(v*1.673+1.056))
        uv.push(.5+.5*side,t)
      }
      if(j)indices.push(n-2,n-1,n,n,n-1,n+1)
    }
  }
  const water=new T.BufferGeometry()
  water.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  water.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  water.setIndex(indices)
  const time={value:0}
  const river=new T.Mesh(water,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{time},
    vertexShader:`varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 coord;
      uniform float time;
      void main(){
        float t=coord.y*14.-time*1.73,x=coord.x+.024*sin(t*2.+coord.x*4.);
        float edge=min(x,1.-x);
        float ribs=sin(x*38.+2.1*cos(t)+sin(2.*t+x*6.));
        float d=sin(t*6.+8.*x)*.5+.5;
        float f=pow(.5+.5*ribs,3.)*smoothstep(.14,.88,d);
        float glint=pow(.5+.5*sin(t*11.76+x*36.),9.)*(1.-smoothstep(.02,.21,edge));
        vec3 lit=mix(vec3(.96,.59,.45),vec3(.61,.91,1.),smoothstep(.013,.18,edge));
        float veil=smoothstep(-.004,.069,edge)*(1.-smoothstep(.662,.999,coord.y));
        gl_FragColor=vec4(lit+.393+glint+f,veil*(.537+.193*ribs+.21*f+.47*glint));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  return {river,update(seconds:number){time.value=seconds}}
}
