import * as T from 'three'
import { noiseAtlas } from '../../sky.ts'
import { random, TAU } from '../../../engine/math.ts'
import type { Prop } from '../../../art/contracts.ts'
import type { Point } from '../../../art/mesh.ts'
import type { Land } from '../../valley.ts'

/** Small additive billboards. The centre of each flying light and its soft
 * outer glow share one quad. Fixed lights have zero flight amplitude. */
export function lights(land:Land,lamp:Point,moon:Point):Prop{
  const root=new T.Group(),clock={value:0},rng=random(173)
  const position:number[]=[],params:number[]=[],corners:number[]=[],indices:number[]=[]
  function light(x:number,y:number,z:number,r:number,blue:number,motion:number){
    const k=position.length/3,phase=rng(0,TAU)
    for(let i=0;i<4;i++){
      position.push(x,y,z)
      corners.push(i&1?1:-1,i&2?1:-1)
      params.push(r,blue,motion,phase)
    }
    indices.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  light(...lamp,4.4,0,0)
  light(0,lamp[1]-4.81,16,3.33,0,0)
  light(...moon,5.7,1,0)
  for(const [x,z,r,count,cool] of [
    [0,18,6,64,0],[-2,29,4,28,0],[-20,21,5,30,.27],
    [-5,3,6,36,.85],[11,4,6,31,.66],[25,-16,5,24,.5],
    [13,-25,7,32,.4],[-14,-25,12,68,1],[-29,-10,5,20,.74],
  ]){
    for(let i=0;i<count;i++){
      const a=rng(0,TAU),d=Math.sqrt(rng())*r
      const u=x+Math.sin(a)*d,v=z+Math.cos(a)*d
      const y=Math.max(0,land.ground(u,v))+rng(.54,1.8)+rng()**4*3.5
      light(u,y,v,rng(.123,.28),rng()<cool?1:0,rng(.51,1.21))
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('corner',new T.Float32BufferAttribute(corners,2))
  geo.setAttribute('params',new T.Float32BufferAttribute(params,4))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  geo.boundingSphere!.radius+=6
  const mat=new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec2 corner;
      attribute vec4 params;
      uniform float clock;
      varying vec2 disc;
      varying vec3 hue;
      varying float moving, visibility;
      void main(){
        float t=clock*.72+params.w;
        vec3 p=position+params.z*vec3(.63*sin(t),.36*sin(1.61*t),.51*cos(t*.74));
        vec4 pos=modelViewMatrix*vec4(p,1.);
        disc=corner;
        moving=step(.1,params.z);
        float pulse=.63+.37*sin(t*2.4+params.w);
        // Keep passing motes out of the lens and off the party. Measure
        // in screen heights so the clear area also works in portrait.
        float depth=-pos.z;
        vec2 screen=pos.xy*projectionMatrix[1][1]/max(depth,.01);
        float offAxis=length((screen+vec2(0.,.22))*vec2(.83,1.));
        float drift=smoothstep(4.6,8.2,depth)*mix(smoothstep(.36,.95,offAxis),
          1.,smoothstep(8.2,12.,depth));
        visibility=mix(smoothstep(.6,2.7,depth),drift,moving)*(1.-smoothstep(18.,47.,depth));
        hue=mix(vec3(1.,.49,.067),vec3(.16,.72,1.),params.y)
          *mix(.48+.05*cos(t),pulse,moving);
        pos.xy+=corner*params.x*mix(1.,.83*visibility,moving);
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      varying vec2 disc;
      varying vec3 hue;
      varying float moving, visibility;
      void main(){
        float d=dot(disc,disc);
        float glow=pow(max(0.,1.-d),3.)/(1.+d*7.);
        float core=1.-smoothstep(.003,.034,d);
        gl_FragColor=vec4(hue*(glow*(1.-.47*moving)+moving*core*1.46),visibility);
        #include <colorspace_fragment>
      }`,
  })
  root.add(new T.Mesh(geo,mat),sunbreaks(land,clock),mist(clock))
  return {root,update:t=>{clock.value=t}}
}

// Small pools of honey light on the trail. Reuse the terrain grid spacing
// and diagonals so the light follows the slope all the way to the edge.
function sunbreaks(land:Land,clock:T.IUniform<number>){
  const pos:number[]=[],uv:number[]=[],indices:number[]=[]
  const step=124/172
  for(const [x,z,r] of [[0,23,4.38],[-1,31,2.71],[-19,22,3.36],[12,16,3.13],
    [-8,10,2.26],[10,-20,3.6],[28,-14,3.13],[-26,-8,3.53]]){
    const left=Math.floor((x-r)/step),right=Math.ceil((x+r)/step)
    const top=Math.ceil((z+r)/step),bottom=Math.floor((z-r)/step)
    const stride=right-left+1
    for(let j=top;j>=bottom;j--)for(let i=left;i<=right;i++){
      const u=i*step,v=j*step,k=pos.length/3
      pos.push(u,land.ground(u,v),v)
      uv.push((u-x)/r,(v-z)/r)
      if(i!==left&&j!==top)indices.push(k-stride-1,k-stride,k-1,k-stride,k,k-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const mat=new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      varying vec4 ground;
      varying float fade;
      void main(){
        ground=vec4(uv,position.xz);
        vec4 p=modelViewMatrix*vec4(position,1.);
        fade=1.-smoothstep(18.,42.,-p.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec4 ground;
      varying float fade;
      void main(){
        vec2 p=ground.zw+sin(ground.wz*1.7+clock*.61)*.073;
        float leaf=sin(p.x*3.3+p.y)*cos(p.y*4.1)+.54*sin(dot(p,vec2(7.,4.1)));
        float radius=dot(ground.xy,ground.xy);
        float pool=(1.-smoothstep(.09,1.,radius))*fade;
        float dappling=.13+.87*smoothstep(-.17,.49,leaf-radius*.7);
        gl_FragColor=vec4(vec3(.99,.55,.127),.33*pool*dappling);
        #include <colorspace_fragment>
      }`,
  })
  return new T.Mesh(geo,mat)
}

// Low pockets behind the big roots and over the stream. A single batch
// turns about the vertical axis. Fade before the party can enter a sheet.
function mist(clock:T.IUniform<number>){
  const positions:number[]=[],corners:number[]=[],indices:number[]=[]
  for(const [x,y,z,w,h] of [
    [-14,5,13,12,3.9],[13,5,13,11,3.2],[0,4,8,14,3.3],
    [-24,2,1,15,2.8],[-6,1.2,2,12,2.1],[11,1.7,3,12,2.2],[29,1,3,10,2.7],
    [-22,5,-10,14,4.2],[2,4,-15,19,3.8],[27,5,-19,13,3.9],
    [-13,6,-32,21,5.4],[17,7,-35,16,4.6],[-33,7,25,15,5],[27,6,28,16,4.7],
  ]){
    const k=positions.length/3
    for(const a of [-1,1])for(const b of [-1,1]){
      positions.push(x,y,z)
      corners.push(a,b,w,h)
    }
    indices.push(k,k+2,k+1,k+1,k+2,k+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('pocket',new T.Float32BufferAttribute(corners,4))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  geo.boundingSphere!.radius+=22
  const mat=new T.ShaderMaterial({
    uniforms:{clock,atlas:{value:noiseAtlas()}},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 pocket;
      varying vec2 uvFog,plane;
      varying float fade;
      void main(){
        vec3 lateral=vec3(viewMatrix[0].x,0.,viewMatrix[2].x);
        vec2 offset=pocket.xy*pocket.zw;
        vec3 p=position+lateral*offset.x+vec3(0.,offset.y,0.);
        vec4 view=modelViewMatrix*vec4(p,1.);
        // Collapse invisible sheets at the vertex stage to avoid shading
        // a screen full of transparent mist while walking through a bank.
        float depth=-(modelViewMatrix*vec4(position,1.)).z;
        fade=smoothstep(9.,21.,depth)*(1.-smoothstep(36.,62.,depth));
        uvFog=pocket.xy;
        plane=offset+position.xz;
        gl_Position=fade>0.?projectionMatrix*view:vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      uniform sampler2D atlas;
      varying vec2 uvFog,plane;
      varying float fade;
      void main(){
        vec2 uv=plane*vec2(.017,.061)-clock*vec2(.004,.001);
        vec4 plume=texture2D(atlas,uv);
        float radius=dot(uvFog,uvFog)+.42*(plume.r-.5);
        float thickness=(1.-smoothstep(.02,.98,radius))*(.17+.21*plume.g);
        vec3 haze=mix(vec3(.16,.47,.53),vec3(.73,.91,.66),plume.r*plume.r);
        gl_FragColor=vec4(haze,fade*thickness);
        #include <colorspace_fragment>
      }`,
  })
  return new T.Mesh(geo,mat)
}
