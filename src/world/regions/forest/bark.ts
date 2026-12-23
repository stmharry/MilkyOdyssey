import * as T from 'three'
import type { Craft } from '../../../art/landmarks/craft.ts'
import { noise, smooth } from '../../../engine/math.ts'
import { pigment, relief } from '../../pigment.ts'
import type { Land } from '../../valley.ts'

// Sample the same damp patches across every overlapping root and trunk.
// Landmark meshes are built at ground level in their own local coordinates.
export function oldWood(wood:Craft,land?:Land){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  const mesh=wood.mesh(mat),p=mesh.geometry.attributes.position
  const damp=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=p.getY(i)-(land?.ground(x,z)??0)
    damp[i]=.72-.69*smooth(-.4,4.5,h)+.33*noise(x*.47,z*.47)
  }
  mesh.geometry.setAttribute('damp',new T.BufferAttribute(damp,1))
  mat.onBeforeCompile=shader=>{
    shader.uniforms.barkMap={value:pigment.bark}
    shader.uniforms.mossMap={value:pigment.grass}
    shader.vertexShader='attribute float damp; varying vec4 woodPos; varying vec3 woodNormal;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        woodPos=vec4(position,damp);
        woodNormal=normal;
      `)
    shader.fragmentShader=relief+`
      uniform sampler2D barkMap,mossMap;
      varying vec4 woodPos;
      varying vec3 woodNormal;
    `+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=woodPos.xyz;
        vec3 n=normalize(woodNormal);
        // Bend the grain around knots. Cross-fade two oblique cuts so the
        // furrows stay long on a trunk but have width on horizontal roots.
        vec2 cut=p.xz+.094*sin(p.y*.97+p.zx*1.8)+.028*sin(p.zx*4.1-p.y*2.74);
        vec2 grain=vec2(
          tone(texture2D(barkMap,vec2(cut.x*1.26,p.y*.24+cut.y*.27)).rgb),
          tone(texture2D(barkMap,vec2(cut.y*1.26,p.y*.24-cut.x*.27)).rgb)
        )-.425;
        float side=n.x*n.x+.5*n.y*n.y;
        float ridge=mix(grain.x,grain.y,side);
        float fleck=tone(texture2D(mossMap,p.xz*.49+vec2(.23,.41)*p.y).rgb)-.518;
        // Carry deep fissures down the roots. Sample on a wider scale than
        // the lifted bark so the ridges remain legible across the path.
        float seam=mix(
          tone(texture2D(barkMap,vec2(cut.x*.34,p.y*.091+cut.y*.087)).rgb),
          tone(texture2D(barkMap,vec2(cut.y*.34,p.y*.091-cut.x*.087)).rgb),side
        )-.425;
        float fissure=smoothstep(.008,.145,-seam-.33*ridge);
        float wet=woodPos.w+.32*n.y+fleck*.97-ridge*.74-seam*1.28;
        float moss=smoothstep(.36,.76,wet);
        vec3 bark=diffuseColor.rgb*clamp(1.+5.6*ridge,.39,1.79);
        vec3 cushion=mix(vec3(.044,.097,.039),vec3(.194,.302,.046),
          smoothstep(.45,.97,wet))*clamp(1.+fleck*2.3,.61,1.38);
        bark*=mix(vec3(.72,.86,.97),vec3(1.84,1.46,1.03),smoothstep(-.04,.15,seam));
        bark*=1.-.49*fissure;
        cushion*=mix(vec3(.56,.72,.85),vec3(1.42,1.17,.98),smoothstep(-.13,.14,fleck-seam));
        diffuseColor.rgb=mix(bark,cushion,moss);
        float grainHeight=mix(ridge*.068-.032*fissure,.017+fleck*.032,moss);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=emboss(normal,-vViewPosition,grainHeight);
      `)
  }
  mat.customProgramCacheKey=()=>'forest-bark'
  return mesh
}
