import { ScenicMaterial } from '../engine/lens.ts'
import * as T from 'three'
import { MeshBuilder, tint, type Point } from '../art/mesh.ts'
import { mix, random, TAU } from '../engine/math.ts'
import { naturalSurface } from './pigment.ts'
import { noiseAtlas } from './sky.ts'
import { Sprays } from './leaves.ts'

type Clock={value:number}

/** The western cataract lies just outside the walkable basin. The two
 * ledges, the talus and their reflected silhouettes all share a waterline. */
export function cascade(clock:Clock,mirror:MeshBuilder){
  const root=new T.Group(),rock=new MeshBuilder(),foam=new MeshBuilder(),needles=new Sprays()
  const r=random(86024),{sin,cos}=Math
  const silk:number[]=[]
  function stack(x:number,y:number,z:number,dx:number,dz:number,shade:number){
    const tilt=r(-.36,.19),rot=r(0,TAU),age=r(.5,1.27)
    const sides=8
    const sidescale=Array.from({length:sides},()=>r(.784,1.073))
    const rim=Array.from({length:sides},()=>r(-.49,.21))
    const levels=[[-1.7,1.12],[y*.47,1.03],[y*.566,.916],[y*.773,.941],[y-.39,.82],[y,.691],[y+.12,.001]]
    const base=tint(0x58606a,shade)
    rock.rings(levels.length-1,sides,(v,u,a)=>{
      const [h,scale]=levels[Math.round(v*(levels.length-1))],i=Math.round(u*sides)
      const protrusion=sidescale[i]*scale
      return [x+dx*(tilt*v+sin(rot+a)*protrusion),h+rim[i]*scale,z+dz*cos(rot+a)*protrusion]
    },(_,h,__,v)=>base.clone().multiplyScalar(age*(.64+.45*v)).lerp(new T.Color(0x485633),v>.691?.21:0))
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
  stack(-58,13.4,-7,4.15,5.1,.68)
  stack(-53,5.6,-7,3.67,6.1,.52)
  stack(-51.44,6.33,-6.65,1.35,1.04,.832)

  // A smooth lip feeds each sheet. Use time along a ballistic arc for
  // streaks so they lengthen as the sheet gains speed.
  function sheet(x:number,z:number,width:number,start:number,end:number,throwX:number,seed:number){
    const across=18,long=14
    const offset=foam.positions.length/3
    for(let j=0;j<=long;j++)for(let i=0;i<=across;i++){
      const u=i/across,t=j/long
      const a=(u-.5)*width,irregular=.11*sin(a*5.+seed)+.068*cos(a*17.)
      const px=x+throwX*t+irregular*(.71+t)
      const py=mix(start,end,t*t)+irregular*.62
      const pz=z+a*(.84+.23*t)+.12*sin(seed+t*3.41)
      foam.vertex(px,py,pz,0xffffff)
      silk.push(u,t,seed)
      if(i&&j){
        const k=offset+j*(across+1)+i
        foam.quad(k-across-2,k-across-1,k,k-1)
      }
    }
    for(let j=0;j<4;j++){
      const p=(v:number,s:number):Point=>[x+throwX*v,mix(start,end,v*v),z+s*width*.474]
      const a=j/4,b=(j+1)/4,k=mirror.positions.length/3
      for(const c of [p(a,-1),p(b,-1),p(b,1),p(a,1)])mirror.vertex(...c,0xf3fff2)
      mirror.quad(k,k+1,k+2,k+3)
    }
  }
  sheet(-56.61,-7.36,5.9,13.92,5.73,4.922,1.4)
  sheet(-52.47,-7.97,3.99,6.225,-.258,4.725,.137)
  sheet(-52.26,-4.87,2.39,6.313,-.318,4.1,3.217)
  sheet(-51.911,-10.13,1.41,5.94,-.21,3.47,4.29)
  const mat=new ScenicMaterial({
    uniforms:{atlas:{value:noiseAtlas()},clock},
    side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
    vertexShader:`
      attribute vec3 sheet;
      uniform float clock;
      varying vec3 st;
      varying float haze;
      void main(){
        st=sheet;
        vec3 p=position;
        float fall=st.y*9.-clock*4.+st.z;
        p.x+=.057*sin(fall+p.z*8.)+.076*sin(1.46*fall+p.z*3.11)*st.y;
        p.z+=.083*sin(2.71*st.z+clock*1.34+st.y*3.32);
        haze=smoothstep(7.,63.,distance(cameraPosition,p))*.71;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 st;
      varying float haze;
      uniform sampler2D atlas;
      uniform float clock;
      void main(){
        vec2 uv=vec2(st.x*.67+st.z+.021*st.y,st.y*.286-.167*clock);
        vec4 lace=texture2D(atlas,uv);
        vec4 drops=texture2D(atlas,uv*vec2(2.1,1.73)+vec2(.039*lace.r,-.07*clock));
        float cusp=1.-smoothstep(.04,.23,st.y);
        float bubbles=smoothstep(.68,.94,st.y+lace.b*.086);
        float white=smoothstep(.28,.674,.398*lace.r+.43*lace.b+.28*drops.g);
        vec3 current=mix(vec3(.246,.611,.686),vec3(.893,.998,.979),white);
        current=mix(current,vec3(1.,.966,.824),(.81*white+.13)*(bubbles+.57*cusp));
        float edge=smoothstep(.0,.149,min(st.x,1.-st.x)+.167*(drops.r-.49));
        float density=clamp(.65+.292*white+.2*bubbles-.61*st.y*drops.b,.33,1.);
        gl_FragColor=vec4(mix(current,vec3(.657,.835,.857),haze),edge*density);
      }`,
  })
  const fall=foam.mesh(mat,false)
  fall.geometry.setAttribute('sheet',new T.Float32BufferAttribute(silk,3))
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
  for(let i=0;i<32;i++){
    const upper=i>21,base=upper?5.87:.14
    const x=upper?-51.19+r(-.72,.58):-47.65+r(-.92,.62),z=-7+r(-2.8,2.26),s=r(.73,1.62)
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      p.push(x,base,z)
      uv.push(u,v);params.push(i*.287,s,(i%7)*1.328)
    }
    const k=i*4
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('motion',new T.Float32BufferAttribute(params,3));geo.setIndex(indices)
  geo.computeBoundingSphere();geo.boundingSphere!.radius+=4
  const mat=new ScenicMaterial({
    uniforms:{atlas:{value:noiseAtlas()},clock},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      attribute vec3 motion;
      varying vec3 v;
      varying float age;
      void main(){
        float t=fract(clock*.487+motion.x);
        vec3 p=position;
        p.x+=t*motion.y*1.68;
        p.y+=t*motion.y*(1.8-t);
        p.z+=.46*sin(motion.z+clock+t);
        vec4 e=viewMatrix*vec4(p,1.);
        e.xy+=uv*(1.1+.813*t)*motion.y;
        gl_Position=projectionMatrix*e;
        v=vec3(uv,motion.z+t*.17);
        age=sin(t*3.14159);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec3 v;
      varying float age;
      void main(){
        float w=texture2D(atlas,v.xy*.207+v.z).r;
        float alpha=age*(1.-smoothstep(.046,.878,dot(v.xy,v.xy)))*smoothstep(.15,.69,w);
        gl_FragColor=vec4(.856,.969,1.,alpha*.42);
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
