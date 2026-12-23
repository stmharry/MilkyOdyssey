import * as T from 'three'
import type { Prop } from '../../../art/contracts.ts'
import { ScenicMaterial } from '../../../engine/lens.ts'
import { random } from '../../../engine/math.ts'

// World-anchored flakes, wrapped outside the view with soft distance
// falloff. Neighbouring crystals respond to the same travelling gust.
export function flurries():Prop{
  const root=new T.Group(),r=random(419),seeds:number[]=[],clock={value:0}
  for(let i=0;i<3200;i++)seeds.push(r(-30,30),r(-16,16),r(-30,30))
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
  const snow=new T.Points(geo,new ScenicMaterial({
    transparent:true,depthWrite:false,uniforms:{clock},
    vertexShader:`
      uniform float clock;
      varying float alpha;
      void main(){
        float seed=fract(dot(position,vec3(2.31,.73,5.77)));
        vec3 p=position+clock*vec3(1.55+seed,-.61-.63*seed,.42);
        float gust=sin(p.x*.23+p.z*.12-clock*1.63);
        p+=vec3(gust*1.5,.42*gust+.22*cos(clock*1.82+position.x),.48*sin(clock+position.y));
        vec3 span=vec3(60.,32.,60.);
        vec3 v=mod(p-cameraPosition+.5*span,span)-.5*span;
        float d=length(v);
        alpha=.78*smoothstep(.8,3.,d)*(1.-smoothstep(14.,28.,d))*(1.-smoothstep(12.,16.,abs(v.y)));
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+v,1.);
        gl_PointSize=clamp((14.+seed*29.)/max(.5,d),1.,8.);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.992,.982,alpha*(1.-smoothstep(.15,.5,r)));
      }`,
  }))
  snow.frustumCulled=false
  root.add(snow)
  return {root,update:t=>{clock.value=t}}
}
