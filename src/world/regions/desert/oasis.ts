import * as T from 'three'
import { Craft } from '../../../art/landmarks/craft.ts'
import { noiseAtlas } from '../../sky.ts'
import type { Land } from '../../valley.ts'

// One thin layer for the tea mat, shade under the jars and the blue-green
// depth of the spring. Modulate the existing light, waves and reflections.
export function oasis(land:Land,feet:T.Vector2[],time:T.IUniform<number>){
  const b=new Craft()
  function grid(cols:number,rows:number,step:number,x0:number,z0:number,water:boolean){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const x=x0+i*step,z=z0-j*step
      const k=b.positions.length/3
      const y=water?land.water+.029:land.ground(x,z)
      const value=water?-land.bank(x,z):Math.min(i,j,cols-i,rows-j)
      b.vertex(x,y,z,new T.Color(value,water?1:0,0))
      if(i&&j)b.quad(k-cols-2,k-cols-1,k,k-1)
    }
  }
  // Match the earth's tessellation beneath the shop. The pool overlay
  // clears the tallest wave by 2 mm and ends below the surrounding banks.
  const step=124/172
  grid(12,10,step,-19*step,-20*step,false)
  grid(10,10,1.6,-24,-14,true)
  const material=new T.ShaderMaterial({
    uniforms:{feet:{value:feet},atlas:{value:noiseAtlas()},time},
    blending:T.MultiplyBlending,premultipliedAlpha:true,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute vec3 color;
      varying vec4 site;
      void main(){
        site=vec4(position.xz,color.rg);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform float time;
      uniform vec2 feet[${feet.length}];
      varying vec4 site;
      void main(){
        vec2 p=site.xy;
        vec4 grain=texture2D(atlas,p*.142);
        vec3 filterColor;
        if(site.w>.5){
          vec2 flow=vec2(time*.011,time*.004);
          vec4 swell=texture2D(atlas,p*vec2(.048,.124)+flow+.014*grain.rb);
          float depth=smoothstep(-.1,2.6,site.z+.5*(grain.r-.5));
          float sun=smoothstep(.22,.75,swell.g+.16*grain.r);
          float sparkle=smoothstep(.48,.85,.57*grain.b+.43*swell.b);
          vec3 deep=mix(vec3(.18,.52,.62),vec3(.49,.87,.85),sun);
          vec3 bank=mix(vec3(.45,.64,.56),vec3(.91,.95,.83),sun);
          filterColor=mix(mix(bank,deep,depth),vec3(1.),.9*sparkle);
        }else{
          float distanceToFoot=4.;
          for(int i=0;i<${feet.length};i++){
            vec2 d=p-feet[i];
            distanceToFoot=min(distanceToFoot,dot(d,d));
          }
          float shade=1.-smoothstep(.008,.39,distanceToFoot);
          float stain=1.-smoothstep(.22,1.36,distanceToFoot+.37*(grain.g-.5));
          filterColor=1.-vec3(.62,.71,.73)*(.31*shade+.14*stain);

          // Faded wool, with a worn centre where customers stand.
          vec2 loom=p+vec2(9.25,16.38);
          loom.x+=.084*loom.y;
          vec2 edge=vec2(1.51,1.06)-abs(loom);
          float hem=min(edge.x,edge.y)+.026*(grain.b-.5);
          float line=min(abs(hem-.083),abs(hem-.31));
          float aa=min(.09,fwidth(hem));
          float thread=1.-smoothstep(.012,.026+aa,line);
          float zig=abs(fract((loom.x+loom.y)*2.6)-.5);
          float stitch=1.-smoothstep(.034,.084+aa,abs(hem-.134-zig*.23));
          vec3 rug=mix(vec3(.91,.37,.34),vec3(.13,.6,.76),smoothstep(.015,.05,hem)*step(hem,.29));
          rug=mix(rug,vec3(1.,.89,.56),max(thread,stitch));
          filterColor*=mix(vec3(1.),rug,smoothstep(0.,.036+aa,hem)*(.71+.26*grain.r));
          filterColor=mix(vec3(1.),filterColor,smoothstep(0.,1.3,site.z));
        }
        gl_FragColor=vec4(filterColor,1.);
      }`,
  })
  const mesh=b.mesh(material,false)
  mesh.name='Tea garden'
  return mesh
}
