import * as T from 'three'
import { relief } from '../../pigment.ts'
import { noiseAtlas } from '../../sky.ts'

// Use the sky's existing mipmapped noise. Warp long fibres with broad wounds,
// then pick out one shoulder of each furrow in the colour of exposed wood.
const heartwood=`
  vec2 fibre=vec2(p.x+.63*p.z,p.y+.21*p.z);
  vec4 stain=texture2D(grain,fibre*vec2(.24,.116));
  vec2 drift=(stain.rg-.5)*vec2(.082,.031);
  vec4 grainX=texture2D(grain,p.xy*vec2(.72,.096)+drift);
  vec4 grainZ=texture2D(grain,p.zy*vec2(.72,.096)-drift.yx);
  vec4 strand=mix(grainX,grainZ,smoothstep(.25,.84,abs(face.x)));
  float ridge=strand.r+.16*(strand.b-.5)+.12*(stain.a-.5);
  float cleft=smoothstep(.52,.73,ridge);
  float lip=smoothstep(.46,.58,ridge)*(1.-cleft);
  float wear=smoothstep(.62,.83,stain.r+.16*(strand.b-.5));
  diffuseColor.rgb*=clamp(1.+1.15*(stain.r-.5)+.6*(strand.b-.5)-.81*cleft,.23,1.53);
  diffuseColor.rgb+=vec3(.047,.013,.009)*lip+vec3(.079,.031,.023)*wear;
  float heightMap=.067*(.36*lip-cleft+.41*strand.r+.22*stain.a);
`

// Bedding planes interrupted by vertical runoff. The same pigment works at
// two scales on the pillars and the brass-bound frames of the medicine stall.
const strata=`
  vec2 bedding=vec2(p.x+.72*p.z,p.y-.13*p.x+.17*p.z);
  vec4 stain=texture2D(grain,bedding*.17);
  vec4 seam=texture2D(grain,bedding*vec2(.066,.39)+.038*stain.rg);
  vec4 run=texture2D(grain,bedding*vec2(.36,.047));
  float chip=smoothstep(.55,.78,seam.r+.17*(stain.b-.5));
  float rust=smoothstep(.6,.84,run.r+.32*(stain.r-.5));
  float ledge=smoothstep(.45,.61,seam.r)*(1.-chip);
  diffuseColor.rgb*=clamp(.95+.79*(stain.r-.5)+.46*(stain.a-.5)+.43*(run.r-.5)+.33*ledge-.48*chip,.33,1.57);
  diffuseColor.rgb+=vec3(.092,.032,.012)*rust;
  float heightMap=.052*(stain.r+.22*stain.a+.35*ledge-.71*chip);
`

export function weather(material:T.Material,wood:boolean){
  material.customProgramCacheKey=()=>wood?'orchard-bark':'orchard-stone'
  material.onBeforeCompile=s=>{
    s.uniforms.grain={value:noiseAtlas()}
    const vary='varying vec3 p,face;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      p=position;face=normal;
    `)
    s.fragmentShader=vary+'uniform sampler2D grain;\n'+relief+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(wood?heartwood:strata))
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=emboss(normal,-vViewPosition,heightMap);
      `)
  }
}

export function sap(material:T.Material,time:{value:number}){
  material.onBeforeCompile=s=>{
    s.uniforms.season=time
    s.vertexShader='uniform float season;\n'+s.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      float beat=sin(season*1.83+position.y*2.4+dot(position.xz,vec2(.58,.39)));
      vColor.rgb*=vec3(.91,.84,.86)+vec3(.12,.24,.16)*beat;
    `)
  }
}

// Only the free hems carry stitch coordinates. Pin the upper edge to the
// copper rail and repeat a three-leaf sprig between two rows of gold thread.
export function silk(mesh:T.Mesh,stitches:number[],time:{value:number}){
  const uv=new Uint8Array(mesh.geometry.attributes.position.count*2)
  uv.set(stitches)
  mesh.geometry.setAttribute('stitch',new T.BufferAttribute(uv,2,true))
  const mat=mesh.material as T.MeshLambertMaterial
  mat.onBeforeCompile=s=>{
    s.uniforms.season=time
    s.vertexShader='attribute vec2 stitch;varying vec2 hem;uniform float season;\n'+
      s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        hem=stitch;
        float wind=sin(1.87*season+position.x*1.36+position.z*.84);
        transformed+=stitch.y*stitch.y*wind*vec3(.091,.029,-.046);
      `)
    s.fragmentShader='varying vec2 hem;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=vec2(abs(hem.x-.5)*4.6,hem.y-.48);
      vec2 leaf=q-vec2(.35,.094);
      float bud=length(q*vec2(1.24,.63));
      float mint=length(mat2(.57,-.68,.42,1.3)*leaf);
      float line=abs(abs(hem.y-.5)-.355);
      float aa=min(.11,.41*fwidth(hem.y));
      float motif=min(min(bud-.146,mint-.148),line-.033);
      float thread=1.-smoothstep(-.018,.024+aa,motif);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.61,.154),thread*.93);
    `)
  }
}

// A continuous midrib and stippled, sunlit rim on the curled orchids.
// Unmarked leaves in the same batch use their original vertex paint.
export function petals(mesh:T.Mesh,stamps:number[]){
  const uv=new Uint8Array(mesh.geometry.attributes.position.count*2)
  uv.set(stamps)
  mesh.geometry.setAttribute('petal',new T.BufferAttribute(uv,2,true))
  const mat=mesh.material as T.MeshLambertMaterial
  mat.onBeforeCompile=s=>{
    s.uniforms.grain={value:noiseAtlas()}
    s.vertexShader='attribute vec2 petal; varying vec2 vein;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvein=petal;')
    s.fragmentShader='varying vec2 vein; uniform sampler2D grain;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float w=abs(2.*vein.x-1.);
        vec4 fleck=texture2D(grain,vein*vec2(.53,.31));
        float side=vein.y-.17*w+.045*fleck.r;
        float wash=smoothstep(.04,.38,vein.y);
        float rib=1.-smoothstep(.016,.069+fwidth(w),w);
        float spots=smoothstep(.71,.91,fleck.b)*smoothstep(.34,.69,side);
        diffuseColor.rgb*=1.+wash*(.67*(fleck.r-.5)-.39*spots);
        diffuseColor.rgb+=vec3(.61,.22,.054)*wash*(.77*rib+.42*smoothstep(.82,1.,w));
      `)
  }
}
