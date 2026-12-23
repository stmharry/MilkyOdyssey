import * as T from 'three'
import { Craft } from '../../../art/landmarks/craft.ts'
import { ScenicMaterial } from '../../../engine/lens.ts'
import type { Land } from '../../valley.ts'

// Negative radius marks a patch of warm snow. Positive radii expand
// into a soft halo facing the eye. Both share a single depth-tested draw.
export function halo(b:Craft,x:number,y:number,z:number,radius:number){
  const k=b.positions.length/3
  for(const v of [-1,1])for(const u of [-1,1])b.vertex(x,y,z,new T.Color(u,v,radius))
  b.quad(k,k+1,k+3,k+2)
}

export function lamplight(b:Craft,land:Land,x:number,y:number,z:number){
  halo(b,x,y,z,1.54)
  const step=124/172
  // Match the terrain diagonals across the uneven snowbank.
  for(let j=-2;j<=3;j++)for(let i=-2;i<=3;i++){
    const u=step*(Math.floor(x/step)+i),v=step*(Math.floor(z/step)+1-j)
    const h=land.ground(u,v),k=b.positions.length/3
    b.vertex(u,h,v,new T.Color((u-x)/1.52,(v-z)/1.52,Math.min(-.01,h-y)))
    if(i> -2&&j> -2)b.quad(k-7,k-6,k,k-1)
  }
}

export function glowMesh(b:Craft){
  return b.mesh(new ScenicMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute vec3 color;
      varying vec2 corner;
      varying float flame;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        corner=color.xy;
        if(color.z>0.){
          p.xy+=corner*color.z;
          p.z+=.34;
          flame=.54*smoothstep(1.2,4.2,-p.z);
        }else{
          flame=-.45*smoothstep(-2.3,-1.,color.z);
        }
        flame*=1.-smoothstep(18.,42.,-p.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 corner;
      varying float flame;
      void main(){
        float r=length(corner);
        float air=pow(max(0.,1.-r),2.9);
        float snow=1.-smoothstep(.13,1.,r);
        gl_FragColor=vec4(1.,.46,.097,abs(flame)*(flame>0.?air:snow));
      }`,
  }),false)
}
