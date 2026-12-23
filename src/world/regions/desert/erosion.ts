import type { Material } from 'three'
import { pigment, relief } from '../../pigment.ts'

// The road was quarried in the same valley. Keep beds continuous across
// buttresses, with finer pits on cut stone and clean enamel on the inlay.
export function erode(material:Material,cut=false,reeds=false){
  material.customProgramCacheKey=()=>reeds?'glazed-reeds':cut?'sawn-sandstone':'wind-cut-bluffs'
  material.onBeforeCompile=shader=>{
    if(reeds){
      shader.vertexShader='attribute vec2 reed;varying vec2 flute;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n flute=reed;')
      shader.fragmentShader='varying vec2 flute;\n'+shader.fragmentShader
    }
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
        ${reeds?`
        float h=flute.y;
        float ink=flute.x;
        float softness=.042+min(.23,fwidth(ink)*.5);
        float wearEdge=.11*band+.52*chips;
        float body=smoothstep(1.14,1.24,h);
        float tip=1.-smoothstep(1.28,1.53,h-1.12*ink+wearEdge);
        float point=smoothstep(.48-softness,.48+softness,ink+wearEdge*.48)*body*tip;
        float gouge=smoothstep(.74,.99,ink)*body;
        vec3 glaze=mix(vec3(.016,.09,.12),vec3(.043,.39,.32),ink);
        diffuseColor.rgb=mix(diffuseColor.rgb,glaze*(.84+3.*chips),point*.89);
        diffuseColor.rgb*=1.-.47*gouge;
        ridgeHeight-=.023*gouge;
        `:''}
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=emboss(normal,-vViewPosition,ridgeHeight);
      `)
  }
}
