import * as T from 'three'
import { clamp, smooth } from '../engine/math.ts'
import type { Wall } from './valley.ts'
import { paperVertex, paperFragment, windowVaryings } from './paper.ts'

// Unmodified CC0 scans. See the file digest and credits in scripts/materials.json.
// Layers provide fine relief. The broad colors and shapes are authored in the valley.
const sources={
  loam:new URL('./materials/grass_path_3_diff_1k.jpg',import.meta.url).href,
  grass:new URL('./materials/leafy_grass_diff_1k.jpg',import.meta.url).href,
  slate:new URL('./materials/rock_face_03_diff_1k.jpg',import.meta.url).href,
  bark:new URL('./materials/sakura_bark_diff_1k.jpg',import.meta.url).href,
  wood:new URL('./materials/wood_table_001_diff_1k.jpg',import.meta.url).href,
}
type Surface=keyof typeof sources
const mean={loam:.406,grass:.518,slate:.431,bark:.425,wood:.135}
export const pigment={} as Record<Surface,T.Texture>
let loading:Promise<void>|undefined
export function loadSurfaces(ready?:()=>void){
  const loader=new T.TextureLoader()
  return loading??=Promise.all((Object.keys(sources) as Surface[]).map(async k=>{
    let m:T.Texture
    try{
      m=await loader.loadAsync(sources[k])
      // Use the encoded luma for relief. All lighting stays in linear space.
      m.anisotropy=k==='loam'||k==='wood'?4:2
    }catch{
      const l=Math.round(mean[k]*255)
      m=new T.DataTexture(Uint8Array.of(l,l,l,255),1,1)
    }
    m.wrapS=m.wrapT=T.RepeatWrapping;m.needsUpdate=true
    pigment[k]=m;ready?.()
  })).then(()=>undefined)
}

const size=1024,extent=112
/** Local occlusion stamped by footprints in plan view. This remains stable when
 * the mobile shadow camera moves, even past the live shadow frustum. */
export class GroundContacts {
  private data=new Uint8Array(size*size).fill(255)
  map=new T.DataTexture(this.data,size,size,T.RedFormat)
  constructor(){
    this.map.magFilter=T.LinearFilter;this.map.minFilter=T.LinearMipmapLinearFilter
    this.map.generateMipmaps=true;this.map.needsUpdate=true
  }
  stamp(x:number,z:number,width:number,depth:number,yaw:number,soft:number,power:number,round=false){
    if(width<.065)return
    const step=extent/size
    const range=Math.sqrt(width*width+depth*depth)*.5+soft
    const l=clamp(Math.floor((x-range)/step+size*.5),0,size-1)
    const r=clamp(Math.ceil((x+range)/step+size*.5),0,size-1)
    const a=clamp(Math.floor((z-range)/step+size*.5),0,size-1)
    const b=clamp(Math.ceil((z+range)/step+size*.5),0,size-1)
    const cs=Math.cos(yaw),sn=Math.sin(yaw)
    for(let j=a;j<=b;j++)for(let i=l;i<=r;i++){
      const dx=(i+.5-size*.5)*step-x,dz=(j+.5-size*.5)*step-z
      const u=(dx*cs-dz*sn),v=(dx*sn+dz*cs)
      const sx=Math.abs(u)-width*.5,sz=Math.abs(v)-depth*.5
      const gap=round?(Math.sqrt((2*u/width)**2+(2*v/depth)**2)-1)*Math.min(width,depth)*.5:
        Math.sqrt(Math.max(0,sx)**2+Math.max(0,sz)**2)+Math.min(0,Math.max(sx,sz))
      if(gap>=soft)continue
      const k=i+j*size
      const shade=1-power*(1-smooth(-soft*.33,soft,gap))
      this.data[k]=Math.max(39,Math.round(this.data[k]*shade))
    }
  }
  wall(w:Wall) {
    if(w.width>7||w.depth>7||w.height<.8)return
    const scale=Math.min(w.width,w.depth),solid=scale>1.85
    // Walk blockers include eaves. Restrict contact shade to the stone
    // plinths so daylight reaches the ground just past a building's edge.
    const house=!w.round&&w.width>=5.4&&w.depth>=4.5
    const width=house?4.42:w.width,depth=house?3.576:w.depth
    this.stamp(w.x,w.z,width,depth,w.yaw??0,house?.594:solid?1.14:.63,solid?.73:.65,w.round)
    this.stamp(w.x,w.z,width*1.23,depth*1.23,w.yaw??0,solid?2.23:1.26,house?.223:.275,true)
  }
}

export const relief=`
  float tone(vec3 col) {return dot(col,vec3(.30,.58,.12));}
  vec3 emboss(vec3 n, vec3 pos, float h) {
    vec3 sx=dFdx(pos),sy=dFdy(pos);
    vec3 r1=cross(sy,n),r2=cross(n,sx);
    float det=dot(sx,r1);
    vec3 gradient=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
    return normalize(max(abs(det),1.e-7)*n-gradient);
  }
`

type Compiled=Parameters<T.Material['onBeforeCompile']>[0]

function coordinates(shader:Compiled){
  shader.vertexShader='varying vec3 localP; varying vec3 localN;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    localP=position;localN=normal;
  `)
  shader.fragmentShader=relief+'\nvarying vec3 localP;varying vec3 localN;\n'+shader.fragmentShader
}

// The closed shade simulates light through two layers of paper in the
// opaque pass. At grazing angles more of the vermilion dye is visible.
const lanternFragment=`
  vec2 lanternPixel=fwidth(vLantern);
  if(vLantern.y>0.){
    float facing=abs(dot(normal,normalize(vViewPosition)));
    vec3 transmitted=c*mix(vec3(.43,.073,.16),vec3(.95,1.,1.),facing*facing);
    float fibre=clamp(.56*chalk+.062*timberDetail,-.115,.115);

    // Split bamboo hoops with a fine lit edge. Fade the fine work before
    // the spacing falls below two pixels, leaving the broad colour wash.
    float h=vLantern.y;
    float spacing=14.*lanternPixel.y;
    float phase=fract(h*14.+.5)-.5;
    float rib=1.-smoothstep(.025,.103+spacing*.46,abs(phase));
    float glint=1.-smoothstep(.01,.096+spacing*.4,abs(phase-.134));
    float pleat=(.092*glint-.35*rib)*(1.-smoothstep(.16,.48,spacing));
    transmitted*=1.+fibre+pleat;

    // Concentric wave crests in dark ink and shell gold above the hem.
    float arc=length(vec2(.92*vLantern.x,(h-.105)*8.));
    float brush=min(abs(arc-.92),abs(arc-.59));
    float hem=abs(min(h,1.-h)-.105);
    float stroke=min(h>.105?brush:1.,hem*8.);
    float detail=1.-smoothstep(.13,.34,max(lanternPixel.x,8.*lanternPixel.y));
    float ink=(1.-smoothstep(.065,.16,stroke))*detail;
    float gold=(1.-smoothstep(.018,.081,stroke))*detail;
    transmitted=mix(transmitted,vec3(.14,.009,.017),.73*ink);
    transmitted=mix(transmitted,vec3(.96,.468,.104),.91*gold);

    // Bypass the timber's colour-keyed emission and the bridge light pool
    // on the paper itself. Keep a little incident light on the outer skin.
    lamp=0.;
    paperLight=transmitted;
    diffuseColor.rgb=c*.095;
    roughnessFactor=.94;
    smallRelief=fibre*.00073;
  }
`

/** Hand-planed planks, lacquer, painted ceramics and sunlit paper panels. */
export function timber(surface:'plain'|'paper'|'bridge'='plain',lanterns=false) {
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide})
  material.onBeforeCompile=shader=>{
    coordinates(shader)
    if(surface==='paper'){
      shader.vertexShader='attribute vec4 paper;\n'+windowVaryings+shader.vertexShader
        .replace('#include <project_vertex>','#include <project_vertex>\n'+paperVertex)
      shader.fragmentShader=windowVaryings+shader.fragmentShader
    }
    if(lanterns){
      const varying='varying vec2 vLantern;\n'
      shader.vertexShader='attribute vec2 lantern;\n'+varying+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n vLantern=lantern;')
      shader.fragmentShader=varying+shader.fragmentShader
    }
    shader.uniforms.timber={value:pigment.wood}
    shader.uniforms.slate={value:pigment.slate}
    shader.fragmentShader='uniform sampler2D timber,slate;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 c=diffuseColor.rgb;
        vec3 axis=abs(localN);
        vec2 plank=axis.y>.64?localP.zx:axis.x>axis.z?localP.zy:localP.xy;
        float board=tone(texture2D(timber,plank*vec2(.71,.33)+.162*localP.y).rgb);
        float timberDetail=clamp((board-.135)*8.,-.64,.92);
        float chalk=tone(texture2D(slate,plank*.374+localP.z*.147).rgb)-.431;
        float warm=smoothstep(.019,.09,c.r-c.g);
        float wood=warm*(1.-smoothstep(.235,.6,c.g))*(1.-smoothstep(.52,.8,c.r));
        float glazed=step(.04,c.b-c.r)+smoothstep(.2,.45,c.r-c.g);
        float lamp=step(.966,c.r)*step(.294,c.g)*(1.-smoothstep(.29,.512,c.b));
        float trim=mix(1.7*chalk,timberDetail*.82,wood)*(1.-.8*lamp);
        // Very close, the scan resolves individual wood pores. Their
        // contrast and steep normals should not overpower the grain.
        float nearGrain=(1.-smoothstep(2.1,6.4,vViewPosition.z))*wood;
        trim*=1.-.43*nearGrain;
        diffuseColor.rgb*=1.+trim;
        diffuseColor.rgb*=.6+.4*smoothstep(-.03,.69,localP.y+chalk*.51);
        float smallRelief=trim*mix(.0054,.00135,nearGrain);
        ${surface==='paper'?paperFragment:surface==='bridge'?`
          // The lanterns are paired at the ends of the bridge. Sample one
          // light pool in its nearest quadrant and shade the rail bases.
          vec3 lampOffset=abs(localP)-vec3(2.692,2.19,6.84);
          float attenuation=1./(1.+dot(lampOffset,lampOffset)*1.64);
          vec3 paperLight=vec3(.87,.318,.034)*attenuation*sqrt(max(c,vec3(0.)));
          float post=1.-smoothstep(.066,.38,length(vec2(abs(localP.x)-2.026,
            mod(localP.z+.855,1.71)-.855)));
          float deck=step(.7,axis.y)*step(-.1,localP.y)*step(localP.y,.72);
          float wear=1.-smoothstep(.134,1.675,abs(localP.x)+timberDetail*.123);
          diffuseColor.rgb*=1.+deck*(wear*.17-.14-.41*post);
        `:'vec3 paperLight=vec3(0.);'}
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        ${lanterns?lanternFragment:''}
        normal=emboss(normal,-vViewPosition,smallRelief);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-.114*wood-.076*glazed+.08*trim,.635,.96);
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(.45,.23,.061)*lamp+paperLight;
      `)
  }
  material.customProgramCacheKey=()=> 'village-grain-'+surface+(lanterns?'-lantern':'')
  return material
}

export function naturalSurface(kind:'slate'|'bark'|'paving') {
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  const wood=kind==='bark'
  mat.onBeforeCompile=shader=>{
    coordinates(shader)
    shader.uniforms.atlas={value:pigment[wood?'bark':'slate']}
    shader.fragmentShader='uniform sampler2D atlas;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 weights=abs(normalize(localN));
        weights*=weights;weights/=max(.0001,weights.x+weights.y+weights.z);
        vec3 texturePos=localP*${wood?'vec3(.58,.38,.58)':'vec3(.254,.297,.264)'};
        float surface=dot(vec3(
          tone(texture2D(atlas,texturePos.zy).rgb),
          tone(texture2D(atlas,texturePos.xz).rgb),
          tone(texture2D(atlas,texturePos.xy).rgb)
        ),weights)-${wood?'.425':'.431'};
        float pigment=clamp(1.+surface*${wood?'4.21':'3.24'},.46,1.66);
        vec3 rockTint=diffuseColor.rgb;
        diffuseColor.rgb*=pigment;
        ${wood?'':`float moss=smoothstep(.684,.989,localN.y-surface*1.12);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.169,.246,.046)*pigment,${kind==='paving'?'.126':'.607'}*moss*smoothstep(.04,.117,rockTint.b));`}
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=emboss(normal,-vViewPosition,surface*${wood?'.053':'.087'});
      `)
  }
  mat.customProgramCacheKey=()=>'natural-'+kind
  return mat
}
