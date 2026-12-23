import { ScenicMaterial } from '../engine/lens.ts'
import { clipPatches } from './visibility.ts'
import * as T from 'three'
import { fbm, mix, noise, random, smooth, TAU } from '../engine/math.ts'
import { MeshBuilder } from '../art/mesh.ts'
import { pigment } from './pigment.ts'

export const sunward=new T.Vector3(.498,.286,-.938).normalize()
const {sin,cos,pow,abs}=Math

// The main pass falls between two high crags. Moving east opens up a second
// range behind the pass, instead of rotating a painted sky with the camera.
const summits=[
  [-3.11,.286,.39],[-2.84,.236,.16],[-2.39,.39,.35],[-1.96,.245,.31],[-1.51,.364,.34],[-1.28,.24,.21],
  [-.97,.235,.26],[-.69,.317,.32],[-.46,.236,.28],[-.33,.296,.212],[-.194,.391,.245],[-.119,.346,.24],
  [-.035,.279,.174],[.084,.221,.132],[.46,.185,.17],[.67,.268,.27],[.923,.36,.268],[1.059,.286,.285],
  [1.4,.44,.37],[1.51,.377,.35],[1.84,.27,.21],[2.13,.305,.35],[2.5,.33,.29],[2.62,.368,.247],
]
function crown(a:number) {
  let top=.137
  for(const [at,limit,w] of summits){
    const d=abs(a-at)
    const dx=Math.min(d,TAU-d)
    if(dx<w)top=Math.max(top,limit*(1-pow(dx/w,1.46)))
  }
  const x=sin(a)*33,z=cos(a)*33
  return top+.048*fbm(x,z,5)+.016*fbm(4*x,4*z,4)
}
export function ranges(seed:number,map:T.Texture,evening={value:0}) {
  const stone=new ScenicMaterial({
    uniforms:{evening,atlas:{value:map},granite:{value:pigment.slate},sunward:{value:sunward},clock:{value:0}},
    vertexShader:`
      varying vec3 p,face,env;
      attribute vec3 color;
      void main(){
        env=color;
        p=position;face=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 p,face,env;
      uniform vec3 sunward;
      uniform sampler2D atlas,granite;
      uniform float clock,evening;
      void main(){
        vec3 d=normalize(p-cameraPosition);
        vec3 normal=normalize(mix(face,normalize(cross(dFdx(p),dFdy(p))),.44));
        vec2 st=vec2(p.x+p.z*.36,p.z*.4+p.y*.71-p.x*.17);
        vec4 geo=texture2D(atlas,st*.018);
        vec4 veins=texture2D(atlas,st*vec2(.076,.021)+.036*geo.r);
        vec2 cliff=vec2(p.x+.73*p.z,p.y-.31*p.x+.2*p.z);
        float seam=texture2D(granite,cliff*vec2(.053,.023)+.046*geo.r).g-.432;
        float warmth=max(0.,dot(d,sunward));
        float afternoon=pow(warmth,10.);
        float sun=dot(normal,sunward)+.42*(veins.r-.5)+.36*(geo.b-.5)+.738*seam;
        float lit=smoothstep(-.05,.31,sun)*(.64+.36*max(0.,sun));
        float level=env.x+env.y*.027+.05*(geo.r-.5)+.043*(veins.g-.5)+.061*normal.y;
        float ice=smoothstep(.237,.263,level+seam*.085)*smoothstep(.046,.36,normal.y+(veins.b-.5)*.6+seam*.964);
        vec3 dark=mix(vec3(.084,.231,.284),vec3(.197,.292,.381),env.z);
        vec3 glow=mix(vec3(.346,.475,.391),vec3(.712,.592,.463),env.z);
        vec3 rock=mix(dark,glow,lit);
        rock*=clamp(.837+.25*veins.r+.18*(geo.r-.5)+.142*(geo.b-.5)+1.538*seam,.42,1.56);
        vec3 snow=mix(vec3(.566,.716,.802),vec3(1.,.931,.784),lit);
        rock=mix(rock,snow,ice);
        float alt=smoothstep(4.,mix(28.,73.,env.z),p.y);
        float aerial=mix(.302,.426,env.z)+.346*(1.-alt)-.168*ice;
        vec3 haze=mix(vec3(.519,.741,.808),vec3(1.,.833,.632),afternoon*.86);
        vec4 plume=texture2D(atlas,(p.xz+vec2(p.y*2.+clock*.67,p.y*2.1))*.0027);
        float veil=(1.-smoothstep(0.,13.,abs(p.y-(8.+18.*env.z)-plume.g*11.)))*smoothstep(.28,.72,plume.r);
        vec3 mist=mix(haze,vec3(.998,.979,.875),.37+afternoon*.27);
        vec3 col=mix(rock,haze,aerial);
        col=mix(col,mist,veil*.74);
        col+=vec3(.267,.154,.056)*pow(warmth,34.);
        col=mix(col,col*vec3(.28,.334,.577)+vec3(.031,.037,.095),evening);
        gl_FragColor=vec4(col,1.);
      }`,
  })
  const mesh=new MeshBuilder()
  // Distance bands model a pine ridge, a hanging valley and the snows above.
  for(let layer=0;layer<3;layer++){
    const n=[276,426,918][layer],count=[6,8,11][layer]
    const offset=mesh.positions.length/3
    const seedOffset=(seed%997)*.023+layer*41
    const scale=[83,139,226][layer]
    const tempColor=new T.Color()
    for(let i=0;i<n;i++){
      const a=TAU*i/n-Math.PI
      const x=sin(a),z=-cos(a)
      const big=crown(a)
      const hill=.078+.088*noise(x*4+seedOffset,z*5)+.047*fbm(x*17,z*17+seedOffset,3)
      const crest=layer===2?big:layer===1?.148+.24*hill+.078*fbm(x*9,z*9+seedOffset,4):.114+hill*.53
      const bend=noise(x*3.66+seedOffset,z*3.4)*.059
      for(let j=0;j<=count;j++){
        const t=j/count,k=1-t
        const scrape=fbm(x*18+seedOffset+t*.71,z*18+t*1.25,4)
        const valley=1-abs(fbm(x*42+k*1.3+seedOffset,z*42-t*2.7,4))
        const angle=a+k*bend
        const axis=scale*(1+.124*noise(x*5+seedOffset,z*5))
        const radius=axis*(.605+.395*t+.128*scrape+.111*valley*k)
        const alt=mix(-.08,crest,pow(t,.83))+sin(Math.PI*t)*(.106*scrape+.072*(valley-.62))
        const px=radius*sin(angle),pz=-radius*cos(angle)
        const y=axis*alt
        const k0=mesh.positions.length/3
        mesh.vertex(px,y,pz,tempColor.setRGB(alt,scrape,layer*.5))
        if(j){
          const k1=offset+((i+1)%n)*(count+1)+j
          mesh.quad(k0-1,k1-1,k1,k0)
        }
      }
    }
  }
  const model=clipPatches(mesh.mesh(stone,false),31)
  model.name='Distant ranges';model.renderOrder=2
  return {model,clock:stone.uniforms.clock}
}

/** Broken wisps lower than the ridges catch the morning light. */
export function mists(seed:number,table:T.Texture,evening={value:0}){
  const r=random(seed)
  const geo=new T.BufferGeometry(),p:number[]=[],uv:number[]=[],indices:number[]=[],colors:number[]=[]
  for(let i=0;i<44;i++){
    const a=i*2.399,d=r(49,92),h=r(3,9),y=r(6,16),w=r(13,38)
    const clear=r(.35,.86),phase=r(.12,.98)
    for(let j=0;j<4;j++){
      const u=j===0||j===3?-1:1,v=j<2?-1:1
      p.push(d*sin(a)+u*w*cos(a),y+v*h,-d*cos(a)+u*w*sin(a))
      uv.push(u,v);colors.push(phase,clear,(cos(a)+1)*.5)
    }
    indices.push(i*4,i*4+1,i*4+2,i*4+2,i*4+3,i*4)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  const mat=new ScenicMaterial({
    uniforms:{evening,atlas:{value:table},clock:{value:0}},
    vertexShader:`
      attribute vec3 color;
      uniform float clock;
      varying vec2 co;
      varying vec3 shade;
      void main(){
        co=uv;shade=color;
        vec3 p=position;
        p.x+=3.1*sin(.057*clock+color.x*21.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform float clock,evening;
      varying vec3 shade;
      varying vec2 co;
      void main(){
        float n=texture2D(atlas,co*vec2(.387,.274)+shade.x-vec2(clock*.00118,0.)).r;
        float coverage=clamp(1.-dot(co,co)*1.06,0.,1.);
        float power=.49*smoothstep(.18,.7,n)*pow(coverage,2.)*shade.y;
        vec3 bank=mix(vec3(.813,.923,1.),vec3(1.,.932,.777),shade.z);
        gl_FragColor=vec4(mix(bank,vec3(.298,.351,.585),evening),power);
      }`,
    transparent:true,depthWrite:false,forceSinglePass:true,
  })
  const model=new T.Mesh(geo,mat)
  model.name='Pass mist';model.renderOrder=-7
  return {model,clock:mat.uniforms.clock}
}
