import * as T from 'three'

// Roughness, soft edge scattering and polished reflection. Values are
// assigned by surface rather than guessed from the colour of the paint.
const response={
  fur:[.799,.976,.031], cloth:[.823,.628,.019], leather:[.651,.23,.096],
  enamel:[.346,.386,.281], brass:[.338,.21,.857], glass:[.245,.063,.585],
  feather:[.672,.765,.125], shell:[.521,.758,.069], ink:[.482,.023,.044],
} as const
export type Surface=keyof typeof response
type Panel={start:number;end:number;kind:Surface}

export class Finish {
  areas:Panel[]=[]
  carried:[number,number][]=[]
  apply(mesh:T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>){
    const {geometry,material}=mesh
    const data=new Uint8Array(3*geometry.attributes.position.count)
    function dye(start:number,end:number,paint:readonly number[]){
      for(let i=start;i<end;i+=3){
        data[i]=Math.round(255*paint[0])
        data[i+1]=Math.round(255*paint[1])
        data[i+2]=Math.round(255*paint[2])
      }
    }
    dye(0,data.length,[material.roughness,.493,.047])
    for(const area of this.areas)dye(area.start,area.end,response[area.kind])
    geometry.setAttribute('finish',new T.BufferAttribute(data,3,true))
    geometry.userData.carry=this.carried
    const base=material.onBeforeCompile.bind(material)
    const marked=geometry.hasAttribute('mark')
    material.customProgramCacheKey=()=>marked?'traveller-mark':'traveller'
    material.onBeforeCompile=(shader,renderer)=>{
      base(shader,renderer)
      shader.vertexShader='attribute vec3 finish; varying vec3 surface;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nsurface=finish;')
      shader.fragmentShader='varying vec3 surface;\n'+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=surface.x;')
        .replace('#include <opaque_fragment>',`
          vec3 sight=normalize(vViewPosition);
          float silhouette=1.-saturate(dot(normal,sight));
          float rim=silhouette*silhouette;
          float up=saturate(.5+.5*dot(normal,viewMatrix[1].xyz));
          // A soft band of sky moves across the enamel and beaten brass
          // as they turn. Keep the colour of the metal in its reflection.
          vec3 reflected=reflect(-sight,normal);
          float sky=dot(reflected,viewMatrix[1].xyz);
          float streak=smoothstep(.07,.45,sky)*(1.-smoothstep(.51,.83,sky));
          vec3 glaze=mix(vec3(.75,.87,1.),diffuseColor.rgb,clamp(1.32*surface.z-.15,0.,1.));
          float gleam=(.156*streak+.132*rim+.036*up)*surface.z*surface.z;
          outgoingLight+=glaze*gleam;
          // Lift the shadow side without flattening the contact below a chin.
          float bounce=(.047+.143*up*up)*(.41+.81*surface.y);
          outgoingLight+=diffuseColor.rgb*bounce*vec3(1.,.936,.893);
          vec3 wrap=vec3(.076,.072,.068)*up;
          #if NUM_DIR_LIGHTS > 0
            vec3 ray=directionalLights[0].direction;
            float warm=smoothstep(-.47,.67,dot(normal,ray));
            float back=smoothstep(-.377,.91,-dot(sight,ray));
            wrap+=min(vec3(1.13),directionalLights[0].color*.287)*warm*(.106+.386*back);
          #endif
          outgoingLight+=rim*wrap*surface.y*(.38+.62*diffuseColor.rgb);
          // Preserve a readable gradient on a pale shell or sunlit fur
          // before the linear frame buffer clips its brightest channels.
          vec3 shoulder=max(vec3(0.),outgoingLight-.52);
          outgoingLight+=shoulder/(1.+shoulder*2.04)-shoulder;
          #include <opaque_fragment>`)
    }
  }
}
