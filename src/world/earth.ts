import { CanopyShade } from './canopyShade.ts'
import { sunward } from './skyline.ts'
import { drawPatches } from './visibility.ts'
import { terrainPatches } from './terrain-detail.ts'
import * as T from 'three'
import { pigment, relief, type GroundContacts } from './pigment.ts'
import { MeshBuilder } from '../art/mesh.ts'
import { clamp, fbm, mix, noise, smooth } from '../engine/math.ts'
import { noiseAtlas, type Climate } from './sky.ts'
import { roadsNear, trail, type Land } from './valley.ts'

type Palette=Record<'grass'|'grassTip'|'stone'|'road',T.ColorRepresentation>
const paint = new T.Color(), path = new T.Color(), ember = new T.Color()
export function groundColor(land:Land, climate:Climate,x:number,y:number,z:number) {
  return colorAt(land,climate,x,y,z,trail(land.roads,x,z))
}
function colorAt(land:Land,climate:Palette,x:number,y:number,z:number,t:number) {
  const warmth=clamp(.27+.34*fbm(.175*x+12,.175*z)+.19*noise(.72*x,.72*z)+.11*smooth(1,4,y))
  const stone=clamp(.65*smooth(5.7,11.5,y)+.75*(1-smooth(0,1.16,land.bank(x,z))))
  paint.set(climate.grass).lerp(ember.set(climate.grassTip),warmth*.83)
  paint.multiplyScalar(.8+.23*noise(.142*x+7.3,.142*z)+.1*noise(.78*x,.78*z))
  paint.lerp(ember.set(climate.stone),stone)
  const ring=land.id===0?Math.hypot(x+17,z+29):Infinity
  const road=1-smooth(-.62,.76,t)
  if(road||ring<9.6){
    path.set(climate.road).multiplyScalar(.93+.11*noise(.5*x,.5*z)+.084*noise(2*x,2*z))
    paint.lerp(path,road)
  }
  if(y<=land.water+.65) paint.lerp(path.set(0xd4be8f),.4*(1-smooth(.02,.65,y-land.water)))
  for(const lot of land.lots) {
    if(!lot.radius || Math.abs(lot.x-x)>lot.radius+1.7||Math.abs(lot.z-z)>lot.radius+1.7)continue
    const d=Math.hypot(lot.x-x,lot.z-z)
    paint.multiplyScalar(.56+.44*smooth(lot.radius*.53,lot.radius*1.15,d))
  }
  if(ring<9.6)paint.lerp(path,.73*(1-smooth(6.5,9.66,ring)))
  return paint
}
export function earth(land:Land,c:Climate,contacts:GroundContacts,quality:()=>number,clock:T.IUniform<number>,evening:T.IUniform<number>) {
  const builder=new MeshBuilder()
  const count=172, range=62, roadLimit=2.66
  // Convert these sRGB swatches once for the whole grid.
  const palette={grass:new T.Color(c.grass),grassTip:new T.Color(c.grassTip),
    stone:new T.Color(c.stone),road:new T.Color(c.road)}
  const layers=new Float32Array(2*(count+1)**2)
  for(let j=0;j<=count;j++){
    const z=mix(range,-range,j/count),z32=Math.fround(z)
    const roads=roadsNear(land.roads,0,z,range,0,roadLimit)
    for(let i=0;i<=count;i++) {
      const k=j*(count+1)+i,x=mix(-range,range,i/count),y=land.ground(x,z)
      const t=roads.length?trail(roads,x,z):roadLimit
      builder.vertex(x,y,z,colorAt(land,palette,x,y,z,t))
      // The layers sample the uploaded Float32 positions, unlike the paint.
      const x32=Math.fround(x)
      layers[2*k]=roads.length?clamp(trail(roads,x32,z32),-1.78,roadLimit):roadLimit
      layers[2*k+1]=clamp(land.bank(x32,z32),-3,5)
      if(i&&j)builder.quad(k-count-2,k-count-1,k,k-1)
    }
  }
  const geo=builder.geometry(),shade=new CanopyShade(geo,count,range,sunward)
  // Outside the moving shadow map, keep the eaves and mill grounded.
  // Stack occluders up the walls so the long morning shadows meet the sill.
  if(land.id===0)for(const lot of land.lots){
    if(lot.radius<3.5)continue
    const r=lot.type==='mill'?2.65:3.07
    for(let h=1;h<(lot.type==='mill'?8:5);h+=1.7)
      shade.crown(lot.x,lot.base+h,lot.z,r,.61)
  }
  geo.setAttribute('layer',new T.BufferAttribute(layers,2))
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  const valley=land.id===0||land.id===1
  if(valley)mat.customProgramCacheKey=()=>'river-valley'
  if(land.id===4)mat.customProgramCacheKey=()=>'snowfield'
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      table:{value:noiseAtlas()},soilMap:{value:pigment.loam},leafMap:{value:pigment.grass},cliffMap:{value:pigment.slate},
      occlusion:{value:contacts.map},clock,evening,
    })
    shader.vertexShader='varying vec3 soil,soilN;attribute vec2 layer,cover; varying vec2 surfaceLayer,treeShadow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      soil=position;soilN=normal;surfaceLayer=layer;treeShadow=cover;`)
    shader.fragmentShader=(valley?'#define RIVER_VALLEY\n':'')+relief+`
      uniform sampler2D table,soilMap,leafMap,occlusion,cliffMap;
      uniform float clock,evening;
      varying vec3 soil,soilN;varying vec2 surfaceLayer,treeShadow;
    `+shader.fragmentShader
      .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 groundUV=soil.xz;
      vec4 low=texture2D(table,groundUV*.024);
      vec4 grit=texture2D(table,groundUV*.104+soil.yy*.041);
      float warp=(low.r-.5)*.62+(grit.g-.5)*.18;
      vec2 tile=groundUV*.252+vec2(warp,-warp)*.084;
      vec3 loam=texture2D(soilMap,tile).rgb;
      vec3 grass=texture2D(leafMap,mat2(.803,-.596,.596,.803)*tile*.813).rgb;
      float grassDetail=tone(grass)-.518;
      float sandDetail=tone(loam)-.406;
      float edge=surfaceLayer.x+warp+grit.b*.196-.063;
      float road=(1.-smoothstep(-.63,.55,edge));
      #ifdef RIVER_VALLEY
        // Leaf tips overlap the beaten edge. Let a pocket of exposed
        // loam cut back into the grass on the outside of the same bend.
        float scuff=edge+.41*(grit.g-.5)+.29*(low.b-.5)+.56*grassDetail-.57*sandDetail;
        road=1.-smoothstep(-.34,.22,scuff);
      #endif
      float pebbles=max(road,1.-smoothstep(.16,1.46,surfaceLayer.y));
      float textureValue=mix(grassDetail*3.07,sandDetail*3.22,pebbles);
      float highlight=smoothstep(.547,.65,loam.r);
      float gap=texture2D(occlusion,groundUV/112.+.5).r;
      vec3 moss=mix(vec3(.95,.974,.915),vec3(1.04,1.,.84),low.b);
      vec3 terrain=diffuseColor.rgb*moss;
      terrain=mix(terrain,vec3(.48,.326,.184),.26*road);
      terrain=mix(terrain,vec3(.456,.403,.317),highlight*pebbles*.548);
      terrain*=clamp(1.+textureValue+warp*.56,.41,1.705);
      terrain*=mix(vec3(.568,.625,.72),vec3(1.),smoothstep(-.66,.68,surfaceLayer.y));
      terrain*=vec3(pow(gap,1.115),gap,pow(gap,.68));
      #ifdef RIVER_VALLEY
        float verge=road-(1.-smoothstep(-.62,.76,surfaceLayer.x));
        terrain*=vec3(1.)+vec3(.74,.16,-.13)*verge;
        // Broad changes of hue and value must still read after the
        // individual grass blades drop out of the distance budget.
        float gold=smoothstep(.21,.81,low.g+.27*(grit.r-.5));
        vec3 turf=mix(vec3(.51,.73,.86),vec3(1.56,1.31,.76),gold);
        terrain*=mix(turf,vec3(1.),pebbles);
        float damp=1.-smoothstep(.035,.62,soil.y+.21*(grit.g-.5));
        terrain*=mix(vec3(1.),vec3(.39,.54,.62),damp);
      #endif
      float facets=mix(grassDetail*.027,sandDetail*.058,pebbles);
      float gradient=1.-abs(soilN.y)+.11*(low.b-.5)+.07*(grit.g-.5);
      float outcrop=smoothstep(.127,.296,gradient)*(1.-.83*road);
      if(outcrop>.001){
        vec3 stoneUV=soil*.224;
        float k=smoothstep(.26,.816,abs(soilN.x));
        vec3 granite=mix(texture2D(cliffMap,stoneUV.xy).rgb,texture2D(cliffMap,stoneUV.zy).rgb,k);
        float lines=tone(granite)-.432;
        float terrace=smoothstep(.49,.69,low.g+lines*.97);
        vec3 mineral=mix(vec3(.099,.126,.141),vec3(.248,.217,.182),low.r);
        mineral*=clamp(.937+lines*4.16,.387,1.708)*gap;
        terrain=mix(terrain,mineral,outcrop*(1.-terrace*.607));
        facets=mix(facets,lines*.103,outcrop);
      }
      // The same broad shade follows the slopes past the depth map edge.
      // Ripples of direct light pass through the windward side of a canopy.
      float sunShade=treeShadow.y*(1.-.81*evening);
      float mottled=0.;
      if(sunShade>.002){
        float wind=sin(groundUV.x*.79+groundUV.y*.3-clock*1.77);
        float spray=texture2D(table,groundUV*.184+.037*low.rb-vec2(.0081,.003)*wind).g;
        mottled=smoothstep(.32,.679,spray+.46*(grit.b-.5));
      }
      float shade=.44*treeShadow.x+sunShade*(.26+.36*mottled);
      terrain*=mix(vec3(1.),vec3(.194,.369,.627),min(shade,.946));
      #ifdef RIVER_VALLEY
        // A low sun catches the crowns of the grass above cool soil.
        float light=(1.-evening)*(1.-shade)*(.33+.67*gold);
        terrain*=mix(vec3(.74,.84,.97),vec3(1.57,1.26,1.),light);
      #endif
      diffuseColor.rgb=terrain;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=emboss(normal,-vViewPosition,facets);
      `)
    if(land.id===4){
      shader.fragmentShader=shader.fragmentShader.replace('diffuseColor.rgb=terrain;',`
        // Soft ripples across fresh powder. Compression brings blue ice to
        // the surface along the road and around lanterns and rocks.
        float field=texture2D(table,soil.xz*vec2(.029,.143)+.047*low.rb).b;
        float crystal=smoothstep(.67,.938,grit.b+.29*sandDetail);
        float wind=.91+.174*(field-.4)+.13*(grit.a-.38)+sandDetail*.16;
        float track=smoothstep(-.89,.37,-edge-.18*field);
        vec3 powder=mix(vec3(.68,.817,1.),vec3(.987,1.,1.),low.g)*wind;
        vec3 packed=mix(vec3(.357,.457,.579),vec3(.589,.686,.783),grit.g);
        powder=mix(powder,packed,track*.89);
        powder+=vec3(.35,.43,.48)*crystal;
        float crust=(1.-smoothstep(.093,.414,gradient+(.075*(low.g-.5)+.13*(grit.a-.5))))*(1.-.29*(1.-gap));
        vec3 bare=terrain*vec3(.85,1.07,1.46);
        diffuseColor.rgb=mix(bare,powder*vec3(gap,gap,.116+.884*gap),crust);
        facets=mix(facets,(field-.5)*.07+sandDetail*.019+grit.a*.01,crust);
      `)
    }
  }
  const mesh=new T.Mesh(geo,mat)
  mesh.name='White River terraces'
  mesh.receiveShadow=true
  return {ground:drawPatches(mesh,terrainPatches(geo,count),()=>14+quality()*7),shade}
}
