import type { Material } from 'three'
import { pigment, relief } from '../../pigment.ts'

// The road was quarried in the same valley. Keep beds continuous across
// buttresses, with finer pits on cut stone and clean enamel on the inlay.
export function erode(material:Material,cut=false){
  material.customProgramCacheKey=()=>cut?'sawn-sandstone':'wind-cut-bluffs'
  material.onBeforeCompile=shader=>{
    shader.uniforms.face={value:pigment.slate}
    shader.vertexShader='varying vec3 bedPos,bedNormal;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        bedPos=position;
        bedNormal=normal;
      `)
    shader.fragmentShader=relief+`
      varying vec3 bedPos,bedNormal;
      uniform sampler2D face;
    `+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 n=normalize(bedNormal);
        vec3 p=bedPos*${cut?'1.4':'.41'};
        // Split the projection across two planes. The two samples on the
        // exposed vertical cut also carry the displaced horizontal bands.
        p.y+=.096*sin(1.7*p.x+.64*p.z)+.124*sin(p.z*1.27-p.x*.28);
        vec2 slope=p.xz*.14+vec2(.09,-.145)*p.y;
        vec2 cutPos=p.xz+n.y*n.y*p.zx*.32;
        float a=tone(texture2D(face,vec2(cutPos.x,p.y)*vec2(.41,.62)+slope).rgb)-.431;
        float b=tone(texture2D(face,vec2(cutPos.y,p.y)*vec2(.46,.61)+slope.yx).rgb)-.431;
        float chips=mix(a,b,n.x*n.x+.5*n.y*n.y);
        float layer=p.y+chips*.16;
        float band=sin(layer*7.+.84*sin(layer*1.84))+.52*sin(layer*21.5+chips*1.2);
        float cutLine=smoothstep(.84,1.36,band)*(1.-.91*n.y*n.y);
        float wear=${cut?'smoothstep(.07,.31,diffuseColor.r-diffuseColor.b)*.62':'1.'};
        float roughnessBed=clamp(4.75*chips-.31*cutLine+.135*band,-.56,.57)*wear;
        diffuseColor.rgb*=1.+roughnessBed;
        diffuseColor.gb*=1.-vec2(.14,.23)*cutLine*wear;
        float ridgeHeight=(chips-cutLine*.061)*wear*${cut?'.061':'.26'};
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=emboss(normal,-vViewPosition,ridgeHeight);
      `)
  }
}
