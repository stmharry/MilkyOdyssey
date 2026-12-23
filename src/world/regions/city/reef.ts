import * as T from 'three'
import { Craft, around, cos, finish, random, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import type { Prop } from '../../../art/contracts.ts'
import { tint } from '../../../art/mesh.ts'
import { ScenicMaterial } from '../../../engine/lens.ts'
import { noiseAtlas } from '../../sky.ts'
import { lotus } from './waterfront.ts'
import { arcadeFeet, harbourLights } from './stone.ts'
import type { Land, Wall } from '../../valley.ts'

const gardens=[
  [-7,11.6,1.74],[-4.8,3.1,1.3],[3.4,10.7,1.88],[3.4,.6,1.36],[8.7,6.7,2.08],[-5,-5,1.67],
  [1.4,-6.6,1.33],[6.3,-3.7,2.25],[-10.2,-3.2,1.91],[9,14.2,1.62],
  [-6.6,16.9,1.6],[5.3,17.7,1.74],[-17.1,13.9,1.44],[19,8.7,1.88],[-11.4,-9,2.42],
  [-18.7,5,1.23],[-23.4,5.5,1.6],[17.4,-9.8,1.34],[22,2.9,1.65],
]
const floats=[[-7.3,15.4],[-13.6,16.4],[4.8,14.5],[9,11],[-6.2,-2.1],[4.7,-4.6],
  [-11.6,-6.8],[-17.9,3.2],[20,5.3],[8.3,-10.2]]

// Warm glass and a caged flame in the shape of a lotus bud.
function lanterns(walls:Wall[]){
  const b=new Craft(),l=new Craft()
  for(const [x,z] of floats){
    b.stack(x,z,[[-.38,.12,0x225971],[-.09,.39,0x247879],[.13,.39,0xb04b37],[.21,.36,0xffbc60],
      [.24,.21,0x5e363c],[.27,.001,0x433345]],8)
    b.stack(x,z,[[.78,.001,0x442840],[.79,.31,0xed9c4c],[.854,.29,0x225663],
      [.97,.13,0x298a86],[1.18,.012,0xffbf62]],8)
    for(let j=0;j<4;j++){
      const a=j*TAU/4
      b.rings(1,4,(t,_,theta)=>{
        const [u,y,v]=around(a,.26-.08*t,.21+.61*t,x,z)
        return around(theta,.025-.006*t,y,u,v)
      },(_,__,___,t)=>t?0x863d39:0xe79742)
    }
    l.oval([x,.54,z],[.234,.346,.234],0xffd07b,undefined,8)
    walls.push({x,z,y:.35,width:.65,depth:.65,height:1.21,round:true})
  }
  return finish(b,l)
}

function grasses(land:Land,time:{value:number}){
  const blades=new Craft(),flex:number[]=[],r=random(313)
  for(const [x,z,h] of gardens){
    for(let i=0;i<21;i++){
      const a=i*2.4,d=r(.25,1.46)
      const [u,,v]=around(a,d,0,x,z)
      const y=land.ground(u,v)-.09
      const size=h*r(.23,.78),width=r(.05,.116)
      const k=blades.positions.length/3
      for(let j=0;j<=3;j++){
        const t=j/3,w=width*(.61+.68*sin(t*3.5)-.34*t)
        const twist=a+sin(5*t+i)*.86
        const arc=size*t*(.46*t+.14*sin(t*6+a))
        for(const s of [-1,1]){
          const c=tint(i%4?0x49cbb3:0xc2df8a,(.14+.94*t)*(1+.29*s*sin(t*4+a)))
          blades.vertex(u+arc*sin(a)+s*w*cos(twist),y+size*t,v+arc*cos(a)-s*w*sin(twist),c)
          flex.push(t*t)
        }
        if(j)blades.quad(k+j*2-2,k+j*2-1,k+j*2+1,k+j*2)
      }
    }
  }
  // Strands caught on the tide gauges trail down into the current.
  // Their tips share the grass draw and flex, with the holdfast fixed.
  for(const [x,z] of arcadeFeet){
    if(land.ground(x,z)>=-1)continue
    for(let i=0;i<9;i++){
      const a=(i<6?1.12:2.9)*-Math.sign(x)+r(-.49,.49)
      const len=r(.44,1.19),h=r(.13,.36)
      const k=blades.positions.length/3
      for(let j=0;j<=4;j++){
        const t=j/4,w=.066*(1-.95*t**3)
        const [u,y,v]=around(a,.413+.23*t+.076*sin(7*t),h-t*len,x,z)
        for(const s of [-1,1]){
          blades.vertex(u+s*w*cos(a),y,v-s*w*sin(a),
            tint(i%3?0x34ac92:0x9fbc63,(.53+.22*s)*(1-.39*t)))
          flex.push(.65*t*t)
        }
        if(j)blades.quad(k+j*2-2,k+j*2-1,k+j*2+1,k+j*2)
      }
    }
  }
  lotus(blades,flex)
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.tideTime=time
    shader.vertexShader='attribute float flex; uniform float tideTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float swell=position.x+.72*position.z+tideTime*1.27;
      if(flex<0.){
        transformed.xz+=.062*vec2(sin(flex+tideTime*.82),cos(flex+tideTime*.61));
        transformed.y+=.018*sin(1.8*transformed.x+3.*transformed.z-1.1*tideTime)
                      +.009*cos(3.*transformed.x+2.2*transformed.z+tideTime);
      }else transformed.xz+=flex*vec2(.19*sin(swell),.09*cos(swell+position.y*2.));`)
  }
  const mesh=blades.mesh(mat,false)
  mesh.geometry.setAttribute('flex',new T.Float32BufferAttribute(flex,1))
  return mesh
}

// Expand each sprite in view space so its size follows perspective on
// both portrait and landscape displays. The vents trail tiny rising rings.
function particles(land:Land,time:{value:number}){
  const pos:number[]=[],uv:number[]=[],phase:number[]=[],index:number[]=[],rng=random(368)
  function sprite(x:number,y:number,z:number,seed:number){
    const k=pos.length/3
    for(let j=0;j<4;j++){
      pos.push(x,y,z)
      uv.push(j%2*2-1,j<2?-1:1)
      phase.push(seed)
    }
    index.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  for(const [x,z] of floats)sprite(x,.54,z,-1)
  for(const p of harbourLights)sprite(...p,-2)
  sprite(-1,9.93,-9.92,-3)
  for(const [x,z] of gardens){
    const y=land.ground(x,z)
    if(y>-.84)continue
    for(let k=0;k<10;k++)sprite(x+rng(-.42,.42),y+.12,z+rng(-.42,.42),rng())
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('phase',new T.Float32BufferAttribute(phase,1))
  geo.computeBoundingSphere()
  geo.boundingSphere!.radius+=6
  return new T.Mesh(geo,new ScenicMaterial({
    uniforms:{tideTime:time},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute float phase;
      uniform float tideTime;
      varying vec2 corner;
      varying float bright,pearl;
      void main(){
        corner=uv;
        pearl=step(2.5,-phase);
        vec3 p=position;
        float size=1.24;
        bright=-.43-.05*sin(3.*p.x+tideTime*2.2);
        if(phase>=0.){
          float t=fract(phase+tideTime*(.136+.05*phase));
          p.y*=1.-t;
          p.xz+=vec2(.23,.09)*sin(12.*t+phase*45.);
          size=(.037+.058*phase)*(.62+t);
          bright=smoothstep(0.,.18,t)*(1.-smoothstep(.89,1.,t));
        }else if(phase< -2.5){
          size=3.9;
          bright=-.57*smoothstep(.05,.46,normalize(cameraPosition-position).z);
        }else if(phase< -1.5){
          size=1.75;
          bright=-.55*mix(.32,1.,smoothstep(-1.4,.25,cameraPosition.y));
        }else p.y+=.068*sin(tideTime*1.79);
        vec4 v=modelViewMatrix*vec4(p,1.);
        if(phase< -1.5)bright*=smoothstep(2.,7.,-v.z)*(1.-smoothstep(42.,64.,-v.z));
        else bright*=1.-smoothstep(20.,49.,-v.z);
        v.xy+=corner*size;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 corner;
      varying float bright,pearl;
      void main(){
        float d=length(corner);
        if(bright<0.){
          vec3 glow=mix(vec3(1.,.43,.086),vec3(.29,.95,1.),pearl);
          gl_FragColor=vec4(glow,-bright*pow(max(0.,1.-d),2.4));
        }else{
          float ring=1.-smoothstep(.02,.19,abs(d-.78));
          float shine=1.-smoothstep(.08,.29,length(corner-vec2(-.36,.41)));
          gl_FragColor=vec4(.63,1.,.99,bright*(ring*.36+shine*.72));
        }
      }`,
  }))
}

export function reef(land:Land,walls:Wall[]):Prop{
  const b=new Craft(),l=new Craft(),r=random(3033)
  const colors=[0xff566d,0xff9744,0xd462dc,0xff7973]
  for(const [j,[x,z,h]] of gardens.entries()){
    const y=land.ground(x,z)-.14,a=r(-1,1)
    const point=(u:number,v:number,w:number):Point=>[x+h*(u*cos(a)+w*sin(a)),y+h*v,z+h*(w*cos(a)-u*sin(a))]
    const coral=colors[j%4]
    for(let i=-3;i<=3;i++){
      const u=i*.175,v=r(.83,1.14)-u*u,w=r(-.17,.17)
      const base=point(u*.12,0,0),elbow=point(u*.68,v*.44,w),tip=point(u,v,w)
      b.sweep([[...base,.074*h],[...elbow,.042*h],[...point(u,v*.67,w),.034*h],[...tip,.019*h]],
        tint(coral,.51),0xffa05e,4,1)
      const fork=u+(i>0?.118:-.118)
      b.sweep([[...elbow,.035*h],[...point(fork,v*.63,w+.067),.026*h],
        [...point(fork,v*.83,w+.09),.009*h]],coral,0xff9e87,4,1)
      if(!(i%2))l.oval(tip,[.05,.075,.05],0xffdfac,undefined,5)
    }
  }
  const time={value:0}
  const prop=finish(b,l),buoys=lanterns(walls)
  prop.root.traverse(o=>{
    if(!(o instanceof T.Mesh&&o.material instanceof T.MeshStandardMaterial))return
    // The polyps have a dim fluorescence of their own below the surface.
    o.material.onBeforeCompile=(shader:T.WebGLProgramParametersWithUniforms)=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.29,.14,.22);`)
    }
  })
  prop.root.add(grasses(land,time),particles(land,time),caustics(land,time),buoys.root)
  prop.update=t=>{
    time.value=t
    buoys.root.position.y=.068*sin(t*1.79)
  }
  return prop
}

// Refract two crossing wave fronts onto the bed of the central lagoon.
// Match the terrain grid exactly and taper the light at the outer reef.
function caustics(land:Land,time:{value:number}){
  const b=new Craft(),step=124/172
  for(let j=0;j<=28;j++)for(let i=0;i<=28;i++){
    const x=(i-14)*step,z=(19-j)*step
    b.vertex(x,land.ground(x,z),z,0xffffff)
    const k=j*29+i
    if(i&&j)b.quad(k-30,k-29,k,k-1)
  }
  const material=new ScenicMaterial({
    uniforms:{tideTime:time,atlas:{value:noiseAtlas()}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      varying vec2 bed;
      varying float fade;
      void main(){
        bed=position.xz;
        vec4 p=modelViewMatrix*vec4(position,1.);
        fade=smoothstep(.05,1.,-cameraPosition.y)*(1.-smoothstep(7.,19.,-p.z));
        gl_Position=cameraPosition.y<0.?projectionMatrix*p:vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform float tideTime;
      varying vec2 bed;
      varying float fade;
      void main(){
        vec2 p=bed*vec2(.064,.082);
        vec2 drift=tideTime*vec2(.012,.006);
        vec2 ripple=texture2D(atlas,p*.54-drift).gb-.5;
        vec2 wave=texture2D(atlas,p+drift+.041*ripple).gb;
        float bend=texture2D(atlas,p.yx*.91-drift+.031*wave).g;
        vec2 arc=abs(vec2(wave.x,bend)-.5+.117*ripple+.072*(wave.y-.5));
        float focus=1.-smoothstep(.002,.064,min(arc.x,arc.y));
        focus+=.38*(1.-smoothstep(.015,.16,max(arc.x,arc.y)));
        float pool=smoothstep(-.22,.48,ripple.x+.22*wave.y);
        vec2 edge=smoothstep(vec2(6.3),vec2(10.),abs(bed-vec2(0.,3.6)));
        float light=fade*(1.-edge.x)*(1.-edge.y)*(.17+.83*pool);
        gl_FragColor=vec4(.23,.94,.93,light*(.145+.27*focus));
      }`,
  })
  return b.mesh(material,false)
}
