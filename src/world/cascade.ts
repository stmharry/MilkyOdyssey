import { ScenicMaterial } from '../engine/lens.ts'
import * as T from 'three'
import { MeshBuilder, tint, type Point } from '../art/mesh.ts'
import { mix, random, smooth, TAU } from '../engine/math.ts'
import { naturalSurface } from './pigment.ts'
import { noiseAtlas } from './sky.ts'
import { Sprays } from './leaves.ts'

type Clock={value:number}

// Twilight changes the village fog continuously. Use the same exposure for
// both transparent passes, including when photographing into a linear target.
const moonlight=`
  uniform float fogDensity;
  vec3 light(){
    float dusk=smoothstep(.0146,.0196,fogDensity);
    return mix(vec3(1.),vec3(.32,.49,.67),dusk);
  }
`
function waterUniforms(clock:Clock){
  return {...T.UniformsUtils.clone(T.UniformsLib.fog),atlas:{value:noiseAtlas()},clock}
}

/** The western cataract lies just outside the walkable basin. The two
 * ledges, the talus and their reflected silhouettes all share a waterline. */
export function cascade(clock:Clock,mirror:MeshBuilder){
  const root=new T.Group(),rock=new MeshBuilder(),foam=new MeshBuilder(),needles=new Sprays()
  const r=random(86024),{sin,cos}=Math
  const silk:number[]=[]
  const moss=new T.Color(0x485633),slate=new T.Color(0x283f49),shine=new T.Color(0x95bfbe)
  function stack(x:number,y:number,z:number,dx:number,dz:number,shade:number,recess=0){
    const tilt=r(-.36,.19),rot=r(0,TAU),age=r(.5,1.27)
    const sides=8
    const sidescale=Array.from({length:sides},()=>r(.784,1.073))
    const rim=Array.from({length:sides},()=>r(-.49,.21))
    // A broad broken cap and a recessed joint between two beds of basalt.
    // Vary the fracture height without changing the seeded skyline or pines.
    const joint=y*(.31+.26*age)
    const levels=[[-1.7,1.12],[joint-.19,1.04],[joint,.82],[joint+.14,.91],
      [y-.34,.91],[y,.74],[y+.16,.001]]
    const base=tint(0x58606a,shade)
    rock.rings(levels.length-1,sides,(v,u,a)=>{
      const [h,scale]=levels[Math.round(v*(levels.length-1))],i=Math.round(u*sides)
      const protrusion=sidescale[i]*scale*(i%2?1.1:.94)
      // Cut back the downstream face under each lip so the clifftop
      // cannot pierce the curtain. Keep its footprint in the reflection.
      const face=dx*(tilt*v+sin(rot+a)*protrusion)
      return [x+face-recess*Math.max(0,face),h+(v===1?0:rim[i]*.72),z+dz*cos(rot+a)*protrusion]
    },(px,h,pz,v)=>{
      const bank=1-smooth(3.1,6.3,Math.abs(pz+7))
      const wet=bank*Math.max(1-smooth(.5,3,h),1-smooth(.25,2,Math.abs(h-6.1)))
      const seam=v===2/6?.55:1
      const stone=base.clone().multiplyScalar(age*(.64+.45*v)*seam)
      if(v>.69)stone.lerp(moss,.21*(1-wet))
      // Cool reflected light catches only the bevel above the soaked face.
      const glint=v===5/6?.36+.19*sin(px*3+pz*4):0
      return stone.lerp(slate,wet*.64).lerp(shine,wet*glint)
    })
    if(x< -49 && y>6){
      mirror.pillar([x,y*.41,z],dx,dx*.69,y*1.25,base,6)
      if(r()>.44){
        const size=r(1.72,4.68)
        for(let j=0;j<3;j++)needles.card(x+dx*tilt,y+size*.38,z,rot+j*1.047,size*.35,size*.545,
          new T.Color(0x284b39),size*.03,rot,.38)
      }
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<21;i++){
      const d=r(4.91,12.79),x=r(-60.59,-50.04)
      const h=mix(5.4,15.52,(-50-x)/10.59)+r(0,7.17)+.39*(d-8)
      stack(x,h,-7+side*d,r(1.45,3.12),r(1.3,2.79),r(.723,1.106))
    }
    for(let i=0;i<15;i++)stack(r(-54.6,-48.1),r(1.37,5.67),-7+side*r(3.01,5.9),r(.56,1.48),r(.69,1.73),r(.61,.86))
  }
  stack(-58,13.4,-7,4.15,5.1,.68,.21)
  stack(-53.76,5.6,-7,3.67,6.1,.52,.53)
  // Nest the centre buttress behind the lower lip. From below, exposed
  // stone at this seam appears to hang unsupported in front of the falls.
  stack(-52.68,6.05,-6.54,1.22,1.04,.832,.38)

  // Use flight time down the arc so the folds stretch as they accelerate.
  // A few narrow jets peel forward from the lip. Draw them after the parent
  // sheet in the same batch and let them dissolve before they hit the pool.
  function sheet(x:number,z:number,width:number,start:number,end:number,throwX:number,seed:number,jets:number[]){
    function strip(center:number,span:number,phase:number,jet:boolean){
      const across=jet?2:Math.ceil(width*4),long=jet?8:14
      const offset=foam.positions.length/3
      for(let j=0;j<=long;j++)for(let i=0;i<=across;i++){
        const u=i/across,t=j/long
        const a=center+(u-.5)*span
        const fold=.14*sin(a*3.7+seed)+.062*cos(a*8.3-seed)
        const lift=jet?t*(.52+.17*sin(phase)):0
        const px=x+throwX*t+fold*(.58+1.24*t)+lift
        const py=mix(start,end,t*t)+fold*.41
        const pz=z+a*(.84+.23*t)+.12*sin(seed+t*3.41)+lift*center/width
        foam.vertex(px,py,pz,0xffffff)
        silk.push(u,t,phase,span)
        if(i&&j){
          const k=offset+j*(across+1)+i
          foam.quad(k-across-2,k-across-1,k,k-1)
        }
      }
    }
    strip(0,width,seed,false)
    for(const lane of jets)strip(lane*width,.33+.085*sin(lane*17),seed+lane*3,true)
    for(let j=0;j<4;j++){
      const p=(v:number,s:number):Point=>[x+throwX*v,mix(start,end,v*v),z+s*width*.474]
      const a=j/4,b=(j+1)/4,k=mirror.positions.length/3
      for(const c of [p(a,-1),p(b,-1),p(b,1),p(a,1)])mirror.vertex(...c,0xf3fff2)
      mirror.quad(k,k+1,k+2,k+3)
    }
  }
  sheet(-56.61,-7.36,5.9,13.92,5.73,4.922,1.4,[-.47,-.14,.28,.48])
  sheet(-52.47,-7.97,3.99,6.225,-.258,4.725,.137,[-.39,.08,.47])
  sheet(-52.26,-4.87,2.39,6.313,-.318,4.1,3.217,[-.38,.46])
  sheet(-51.911,-10.13,1.41,5.94,-.21,3.47,4.29,[-.44])
  const mat=new ScenicMaterial({
    uniforms:waterUniforms(clock),fog:true,
    side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
    vertexShader:`
      attribute vec4 sheet;
      uniform float clock;
      varying vec4 st;
      varying float haze;
      varying vec3 tint;
      ${moonlight}
      void main(){
        st=sheet;
        vec3 p=position;
        float fall=st.y*9.-clock*5.8+st.z;
        p.x+=.045*sin(fall+p.z*6.)+.086*sin(1.46*fall+p.z*3.11)*st.y;
        p.z+=.073*sin(2.71*st.z+clock*1.34+st.y*3.32);
        haze=smoothstep(7.,63.,distance(cameraPosition,p))*.71;
        tint=light();
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec4 st;
      varying float haze;
      varying vec3 tint;
      uniform sampler2D atlas;
      uniform float clock;
      void main(){
        // Sample across in metres so the narrow channels keep the same
        // weight of water. The green and blue lattices are two octaves apart.
        float lane=st.x*st.w;
        vec2 uv=vec2(lane*.153+st.z,st.y*.314-.204*clock);
        vec4 swell=texture2D(atlas,uv);
        vec2 curl=vec2(swell.g,swell.r)-.5;
        vec4 froth=texture2D(atlas,uv*vec2(1.97,1.83)+.085*curl+vec2(0.,-.032*clock));
        float crest=1.-smoothstep(.06,.27,st.y+.09*curl.x);
        float impact=smoothstep(.8,1.,st.y+.13*curl.x);
        float milk=smoothstep(.225,.635,.4*swell.g+.34*swell.b+.26*froth.g);
        float lace=smoothstep(.48,.72,.57*froth.b+.43*swell.b);
        float jet=1.-step(1.,st.w);
        vec3 current=mix(vec3(.193,.619,.647),vec3(.844,.958,.938),milk);
        float foam=clamp(.56*lace+.29*crest+.56*impact+.42*jet,0.,1.);
        current=mix(current,vec3(1.,.99,.901),foam);
        float rim=min(st.x,1.-st.x);
        float edge=smoothstep(.0,.105+.35*jet,rim*(.72+.61*froth.g)+.04*(swell.b-1.));
        float density=.67+.25*milk+.08*foam;
        float broken=smoothstep(.34,.69,.57*froth.g+.43*swell.b);
        float trail=smoothstep(.05,.24,st.y)*(1.-smoothstep(.79,1.,st.y));
        density=mix(density,.84*broken*trail,jet);
        gl_FragColor=vec4(tint*mix(current,vec3(.657,.835,.857),haze),edge*density);
      }`,
  })
  const fall=foam.mesh(mat,false)
  fall.geometry.setAttribute('sheet',new T.Float32BufferAttribute(silk,4))
  fall.geometry.boundingSphere!.radius+=.17
  fall.name='Spring cataract'
  const cliff=rock.mesh(naturalSurface('slate'),false)
  cliff.name='Upstream basalt'
  root.add(fall,cliff,needles.finish(true,clock),spray(clock))
  return root
}

function spray(clock:Clock) {
  const geo=new T.BufferGeometry()
  const p:number[]=[],uv:number[]=[],indices:number[]=[],params:number[]=[]
  const r=random(7535)
  // Reserve the large cards for thin mist. Batch the much smaller breaking
  // foam and ballistic droplets after it to keep the impact crisp.
  function burst(layer:number,count:number,min:number,max:number){
    for(let i=0;i<count;i++){
      const upper=i%3===0
      const x=(upper?-51.55:-47.74)+r(-.19,.36),y=upper?6.18:.06
      const z=-7.24+r(-1,1)*(upper?2.65:3.27)
      const size=r(min,max),phase=r(),drift=r(-1,1)
      const k=p.length/3
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        p.push(x,y,z)
        uv.push(u,v);params.push(phase,size,drift,layer)
      }
      indices.push(k,k+1,k+2,k,k+2,k+3)
    }
  }
  burst(0,18,.77,1.32)
  burst(1,24,.32,.67)
  burst(2,42,.038,.089)
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('motion',new T.Float32BufferAttribute(params,4));geo.setIndex(indices)
  geo.computeBoundingSphere();geo.boundingSphere!.radius+=5
  const mat=new ScenicMaterial({
    uniforms:waterUniforms(clock),fog:true,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      attribute vec4 motion;
      varying vec3 v;
      varying vec4 spray;
      ${moonlight}
      void main(){
        float size=motion.y,drift=motion.z;
        bool mist=motion.w<.5,drop=motion.w>1.5;
        float rate=mist ? .46 : (drop ? 1.12 : 1.47);
        float t=fract(clock*rate+motion.x);
        float arc=4.*t*(1.-t);
        vec3 p=position;
        p.x+=t*(mist ? 1.53 : (drop ? 1.87 : .87));
        p.y+=mist ? t*size*1.34 : arc*(drop ? 1.14+.61*drift : size*.79);
        p.z+=drift*t*(drop ? 1.65 : .94);
        vec4 e=viewMatrix*vec4(p,1.);
        float radius=size*(drop ? 1. : .74+.77*t);
        e.xy+=uv*radius;
        gl_Position=projectionMatrix*e;
        v=vec3(uv,motion.x+t*.16);
        // Let the fine drops disappear before they shrink to sparkling pixels.
        float opacity=mist ? .286 : .77;
        if(drop)opacity=.94*(1.-smoothstep(13.,32.,-e.z));
        spray=vec4(light()*vec3(.922,.992,1.),arc*opacity);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec3 v;
      varying vec4 spray;
      void main(){
        vec4 cloud=texture2D(atlas,v.xy*.23+v.z);
        float d=dot(v.xy,v.xy)+.34*(.5-cloud.r);
        float alpha=(1.-smoothstep(.02,.82,d))*smoothstep(.09,.64,.7*cloud.r+.3*cloud.b);
        gl_FragColor=vec4(spray.rgb,spray.a*alpha);
      }`,
  })
  const obj=new T.Mesh(geo,mat)
  obj.name='Drifting spray'
  obj.renderOrder=1
  return obj
}

/** The outflow passes under a wind-worn limestone span on the east rim. */
export function outflow(clock:Clock,mirror:MeshBuilder){
  const m=new MeshBuilder(),pines=new Sprays(),r=random(9862)
  const {cos,sin}=Math
  const rock=0x747776
  for(const side of [-1,1]){
    const z0=10.39+7.94*side
    for(let j=0;j<12;j++){
      const x=r(50.57,59.8),z=z0+side*r(-.68,4.37),w=r(1.6,3.4)
      const h=r(7.02,14.79)+side*.93
      const shade=tint(rock,r(.638,1.054))
      const spin=r(0,TAU),lean=r(-1.661,1.47)
      m.rings(6,9,(v,_,a)=>{
        const height=[-1.559,h*.27,h*.438,h*.81,h,h+.24,h+.331][Math.round(v*6)]
        const dist=w*(.893+.113*sin(a*13+spin*6)+.072*cos(24*v+spin))*(v>.94?.001:1.)
        return [x+dist*sin(a+spin)+lean*v,height+.319*cos(2*a)+.107*sin(8*a),z+dist*cos(a+spin)*1.224]
      },(_,__,___,v)=>shade.clone().multiplyScalar(.536+v*.573))
      if(j%3===0){
        const h1=r(2.9,6.031)
        for(let k=0;k<3;k++)pines.card(x+lean,h+.395*h1,z,k*1.046+j*2.399,h1*.334,h1*.576,new T.Color(0x334f40),h1*.089,spin,.338)
      }
    }
    mirror.pillar([54,4.44,z0],3.9,3.36,11.71,rock,7)
  }
  m.rings(24,14,(v,_,a)=>{
    const z=10.39+16.64*(v-.5),edge=Math.abs(2*v-1)
    const x=54.7-.72*sin(5*v)+.32*cos(11*v)
    const y=9.89-edge*edge*4.+.48*sin(v*11.4)
    const amount=.986+.107*cos(a*7+v*8.2)+.065*sin(47*v)
    return [x-3.87*amount*sin(a),y+(2.86+edge*.82)*amount*cos(a),z]
  },(_,y)=>tint(rock,.28+.7*Math.min(1,y/11.63)))
  mirror.box([54,9.6,10.39],[6.21,4.96,14.61],rock)
  const root=new T.Group()
  const arch=m.mesh(naturalSurface('slate'),false)
  arch.name='Limestone span'
  root.add(arch,pines.finish(true,clock))
  return root
}
