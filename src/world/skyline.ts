import { ScenicMaterial } from '../engine/lens.ts'
import { clipPatches } from './visibility.ts'
import * as T from 'three'
import { fbm, mix, noise, random, smooth, TAU } from '../engine/math.ts'
import { MeshBuilder } from '../art/mesh.ts'
import { pigment } from './pigment.ts'

export const sunward=new T.Vector3(.498,.286,-.938).normalize()
const {sin,cos,abs}=Math
const wind=new T.Vector2(.67,.21)

// Bearing, rise/run. Keep the main horns fixed across regions. Long dipping
// beds alternate with short scarps, down to the low pass under the sun.
const divide=[
  [-Math.PI,.291],[-3.07,.284],[-2.96,.216],[-2.93,.171],[-2.843,.238],[-2.78,.214],[-2.71,.135],
  [-2.62,.163],[-2.55,.275],[-2.51,.282],[-2.445,.386],[-2.39,.409],[-2.35,.349],[-2.29,.357],
  [-2.24,.259],[-2.12,.178],[-2.038,.228],[-1.99,.208],[-1.936,.253],[-1.83,.184],[-1.77,.146],
  [-1.695,.229],[-1.61,.345],[-1.555,.334],[-1.518,.387],[-1.441,.333],[-1.36,.284],[-1.31,.249],
  [-1.277,.264],[-1.17,.133],[-1.092,.155],[-.986,.252],[-.93,.212],[-.827,.193],
  // West of the mill, a long shoulder, a horn and a saddle above the falls.
  [-.783,.277],[-.748,.293],[-.705,.361],[-.674,.295],[-.633,.304],[-.563,.244],[-.496,.185],
  [-.443,.233],[-.403,.22],[-.356,.304],[-.301,.266],[-.251,.351],[-.216,.359],[-.192,.394],
  [-.153,.329],[-.127,.355],[-.077,.289],[-.033,.275],[.013,.211],[.071,.224],[.158,.143],
  [.261,.156],[.331,.123],[.406,.149],[.464,.18],[.524,.15],[.593,.209],[.669,.271],
  // The east face catches the moon above the lantern route.
  [.727,.234],[.766,.19],[.865,.301],[.934,.372],[.973,.307],[1.031,.274],[1.08,.286],[1.153,.232],
  [1.231,.346],[1.289,.363],[1.374,.446],[1.413,.388],[1.465,.416],[1.508,.395],[1.55,.321],
  [1.637,.296],[1.733,.184],[1.826,.27],[1.919,.187],[2.027,.28],[2.076,.277],[2.15,.337],
  [2.199,.26],[2.258,.242],[2.355,.179],[2.419,.283],[2.508,.344],[2.56,.306],[2.614,.368],
  [2.709,.254],[2.79,.198],[2.83,.121],[2.96,.16],[3.01,.232],[3.074,.246],[Math.PI,.291],
]
function crown(a:number) {
  let i=1
  while(a>divide[i][0])i++
  const [left,h]=divide[i-1],[right,k]=divide[i]
  return mix(h,k,(a-left)/(right-left))
}
export function ranges(seed:number,map:T.Texture,evening={value:0}) {
  const stone=new ScenicMaterial({
    uniforms:{evening,wind:{value:wind},atlas:{value:map},granite:{value:pigment.slate},sunward:{value:sunward},clock:{value:0}},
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
      uniform vec2 wind;
      uniform sampler2D atlas,granite;
      uniform float clock,evening;
      void main(){
        vec3 d=normalize(p-cameraPosition);
        vec3 normal=normalize(mix(face,normalize(cross(dFdx(p),dFdy(p))),.31));
        // Long downhill fractures cross the tilted beds of the slate.
        vec2 cliff=vec2(p.x+.61*p.z,p.y-.24*p.x+.17*p.z);
        vec4 geo=texture2D(atlas,cliff*vec2(.009,.005));
        vec4 veins=texture2D(atlas,(cliff+vec2(.23*p.y,-.45*p.z))*vec2(.043,.009)+.029*geo.r);
        float seam=texture2D(granite,cliff*vec2(.019,.068)+.034*geo.r).g-.432;
        float cut=veins.g-.5;
        float grit=.31*cut+.22*(geo.r-.5)+.93*seam;
        float warmth=max(0.,dot(d,sunward));
        float afternoon=pow(warmth,10.);
        // Wrap the low light around the exposed shoulders. The narrow
        // gullies cut into the mesh also hold their shadow in backlight.
        float sun=dot(normal,sunward)+grit+.16*env.y;
        float lit=smoothstep(-.36,.16,sun)*(.71+.29*clamp(sun,0.,1.));
        float exposure=clamp(.85+.27*env.y+.36*normal.y+.53*grit,.47,1.23);
        vec3 dark=mix(vec3(.072,.213,.253),vec3(.205,.28,.403),env.z);
        vec3 glow=mix(vec3(.421,.522,.398),vec3(.899,.62,.392),env.z);
        vec3 rock=mix(dark,glow,lit)*exposure;
        // Leave steep faces bare between snowfields, with ribbons of
        // drift following the broken ledges below the snow line.
        float level=env.x+.053*normal.y+.044*(geo.g-.5)+.034*cut+.08*seam;
        float ice=smoothstep(.235,.277,level)*smoothstep(.105,.422,normal.y+grit);
        vec3 snow=mix(vec3(.566,.716,.86),vec3(1.,.929,.762),lit);
        rock=mix(rock,snow*(.82+.21*exposure),ice);
        float aerial=.186+.236*env.z+.331*(1.-smoothstep(.01,.31,env.x))-.137*ice;
        vec3 haze=mix(vec3(.541,.741,.827),vec3(1.,.816,.614),afternoon*.86);
        vec3 col=mix(rock,haze,aerial);
        // Thin, broken banks at distinct heights between the three ridges.
        vec4 plume=texture2D(atlas,(p.xz+clock*wind+vec2(0.,1.6*p.y))*.0027);
        float drift=p.y-(3.+env.z*(10.+20.*env.z))-plume.g*9.;
        float veil=(1.-smoothstep(0.,5.+6.*env.z,abs(drift)))*smoothstep(.32,.67,plume.r);
        vec3 mist=mix(haze,vec3(.998,.979,.875),.37+afternoon*.27);
        col=mix(col,mist,veil*.78);
        col+=vec3(.26,.146,.055)*pow(warmth,34.);
        vec3 night=col*vec3(.271,.342,.566)+vec3(.036,.041,.109);
        col=mix(col,night+vec3(.045,.064,.084)*ice,evening);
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
      const hill=.078+.088*noise(x*4+seedOffset,z*5)+.047*fbm(x*17,z*17+seedOffset,3)
      const crest=layer===2?crown(a)+.021*fbm(x*28,z*28,3)
        :layer===1?.152+.24*hill+.071*fbm(x*9,z*9+seedOffset,3):.109+hill*.53
      const bend=noise(x*3.66+seedOffset,z*3.4)*.039
      const axis=scale*(1+.124*noise(x*5+seedOffset,z*5))
      const fold=noise(x*12+seedOffset,z*12)
      for(let j=0;j<=count;j++){
        const t=j/count,k=1-t
        // Carry each buttress down the wall. Narrow cuts fork off its
        // flanks, deepening in the middle and opening out into scree.
        const spur=noise(x*17+seedOffset+.58*k,z*17-.76*k)
        const joint=fbm(x*34+seedOffset+k*1.27,z*34+k*1.91,3)
        const cleft=1-smooth(0,.32,abs(joint))
        const relief=.7*spur+.3*fold-.45*cleft
        const wall=t*k
        const angle=a+k*bend
        const radius=axis*(.63+.37*t+.17*wall-(.028+.19*wall)*relief)
        const alt=mix(-.117,crest,t)+wall*(.056*relief+.035*joint)-.008*t*cleft
        const px=radius*sin(angle),pz=-radius*cos(angle)
        const y=radius*alt
        const k0=mesh.positions.length/3
        mesh.vertex(px,y,pz,tempColor.setRGB(alt,relief,layer*.5))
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
    const a=i*2.399,d=r(49,92),h=r(3,7),y=r(6,16),w=r(13,38)
    const clear=r(.35,.86),phase=r(.12,.98)
    // Project the same wind onto each wisp, in texture units per second.
    const drift=.32*(wind.x*cos(a)+wind.y*sin(a))/w
    for(let j=0;j<4;j++){
      const u=j===0||j===3?-1:1,v=j<2?-1:1
      p.push(d*sin(a)+u*w*cos(a),y+v*h,-d*cos(a)+u*w*sin(a))
      uv.push(u,v);colors.push(phase,clear,drift)
    }
    indices.push(i*4,i*4+1,i*4+2,i*4+2,i*4+3,i*4)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  const mat=new ScenicMaterial({
    uniforms:{evening,sunward:{value:sunward},atlas:{value:table},clock:{value:0}},
    vertexShader:`
      attribute vec3 color;
      uniform float clock;
      uniform vec3 sunward;
      varying vec4 co;
      varying vec2 shade;
      void main(){
        co=vec4(uv,uv*vec2(.32,.192)+color.x+vec2(clock*color.z,0.));
        shade=vec2(color.y,.5+.5*dot(normalize(position.xz),sunward.xz));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform float evening;
      varying vec2 shade;
      varying vec4 co;
      void main(){
        vec4 curl=texture2D(atlas,co.zw);
        float lift=co.y+.36*(curl.g-.5);
        float coverage=max(0.,1.-co.x*co.x-1.89*lift*lift);
        float power=.62*smoothstep(.34,.674,curl.r+.094*(curl.b-.5))*coverage*coverage*shade.x;
        vec3 bank=mix(vec3(.813,.923,1.),vec3(1.,.921,.734),shade.y);
        gl_FragColor=vec4(mix(bank,vec3(.298,.351,.585),evening),power);
      }`,
    transparent:true,depthWrite:false,forceSinglePass:true,
  })
  const model=new T.Mesh(geo,mat)
  model.name='Pass mist';model.renderOrder=-7
  return {model,clock:mat.uniforms.clock}
}
