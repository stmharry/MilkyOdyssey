import * as T from 'three'
import { MeshBuilder, tint, type Point } from '../art/mesh.ts'
import { mix, noise, random, TAU } from '../engine/math.ts'
import { naturalSurface } from './pigment.ts'
import { Sprays } from './leaves.ts'

const {cos,sin}=Math
export const ledge=14.11

/** Wind-scoured slate at the north end of the valley. The stone at the top
 * stays level under the figure. Successive beds shear towards the gap. */
export function spire(clock:{value:number}) {
  const root=new T.Group(),r=random(267),rock=new MeshBuilder()
  const detailed=new T.Group()
  root.name='North cliff'
  root.position.set(-3.7,2.2,-48.6)
  function crag(x:number,z:number,h:number,radius:number,peak=false){
    const skew=r(-.946,.946),shear=r(-1.17,1.17)
    const sides=peak?24:12
    const strata=[[-3,1.31],[.39*h,1.163],[h-3.43,1.012],[h-2.64,1.073],
      [h-2.08,.908],[h-.634,.914],[h-.552,1.04],[h-.203,1.036],[h,.957],[h,.64],[h,0]]
    const edge=Array.from({length:sides},()=>r(.796,1.11))
    const color=new T.Color(0x586570).lerp(new T.Color(0x84756a),r(.02,.61))
    const lichen=new T.Color(0x7f943d)
    rock.rings(strata.length-1,sides,(v,u,a)=>{
      const index=Math.round(v*(strata.length-1)),[y,scale]=strata[index]
      const k=scale*edge[Math.round(u*sides)]*radius
      const bend=(1-v)**2
      const j=peak&&index>7?0:noise(x+sin(a)*3.1,z+cos(a)*3.1)*.393
      return [x+sin(a)*k+skew*bend,y+j,z+cos(a)*k*.941+shear*bend]
    },(px,py,pz,t)=>{
      const hue=color.clone().lerp(lichen,(t<.7?0:t<.882?.068:.636)+.12*noise(px,pz))
      return tint(hue,(t>.458&&t<.646?.664:.948)*r(.739,1.19))
    })
  }
  for(let i=0;i<12;i++){
    const a=i*2.4,d=r(2.98,5.6)
    crag(sin(a)*d,cos(a)*d,r(8.2,12.64),r(1.141,2.192))
  }
  crag(-2.38,-.825,13.78,1.573)
  crag(0,0,ledge-.016,2.716,true)
  const shore=new MeshBuilder()
  for(let j=0;j<112;j++){
    const angle=r(0,TAU),rho=r(1.49,2.36),size=r(.044,.313)
    const x=sin(angle)*rho,z=cos(angle)*rho*.914
    shore.rock([x,ledge-.031,z],[size,size*r(.34,.86),size*r(.57,1.29)],
      tint(0x716357,r(.637,1.41)),[r(-.21,.3),angle,r(-.27,.21)])
  }
  const slate=naturalSurface('slate')
  const cliffs=rock.mesh(slate,false)
  cliffs.name='Weathered pillars'
  cliffs.receiveShadow=true
  root.add(cliffs)
  detailed.add(shore.mesh(slate,false))

  // A maple rising from a crevice. Keep the trunk and primary forks in
  // profile, leaving the right side open to the dawn.
  const bough=new MeshBuilder(),leaves=new Sprays()
  const bark=0x5f3c31
  function branch(a:Point,b:Point,w:number,end:number){
    bough.beam(a,b,w,tint(bark,r(.741,1.115)),end,8)
    if(end>.071)bough.oval(b,[end*1.004,end,end],bark,undefined,5)
  }
  const spine:Point[]=[[-2.74,12.67,-1.181],[-2.57,14.216,-1.045],[-2.64,14.826,-.914],
    [-3.13,15.422,-1.088],[-3.39,16.11,-1.104],[-3.24,16.682,-1.57],
    [-2.34,17.14,-1.86],[-1.986,17.56,-1.86]]
  for(let j=1;j<spine.length;j++)branch(spine[j-1],spine[j],.274-.029*j,.245-.029*j)
  for(let j=0;j<9;j++){
    const a=TAU*j/9
    branch(spine[1],[-2.65+cos(a)*.927,13.48,-1.11+sin(a)*.875],.128,.043)
  }
  const forks:Point[]=[[-5.14,16.37,-1.124],[-5.111,16.776,-.184],[-4.82,17.481,-1.93],[-3.78,18.187,-1.762],
    [-2.15,18.272,-1.693],[-1.231,17.978,-2.21],[-1.562,16.89,-2.271],
    [-2.32,16.632,-.16],[-3.943,17.167,.811],[-3.614,16.277,.2]]
  for(const [i,tip] of forks.entries()){
    const base=spine[[3,3,4,5,6,7,5,4,4,3][i]]
    const joint:Point=[mix(base[0],tip[0],.57),mix(base[1],tip[1],.327),mix(base[2],tip[2],.642)]
    branch(base,joint,.119,.073);branch(joint,tip,.079,.029)
    for(let j=0;j<5;j++){
      const ray=j*2.4+i*.84
      const p:Point=[tip[0]+sin(ray)*r(.21,.775),tip[1]+r(.016,.433),tip[2]+cos(ray)*r(.24,.767)]
      branch(tip,p,.038,.006)
      const autumn=new T.Color(0xb6261f).lerp(new T.Color(0xffad28),r(.028,.74))
      autumn.multiplyScalar(r(.647,1.293)+.2*(p[1]-17))
      for(let k=0;k<3;k++){
        const size=r(.424,.927)
        leaves.card(...p,ray+1.05*k,size*1.21,size*.756,autumn,r(-.435,.526),ray,.531)
      }
    }
  }
  root.add(bough.mesh(naturalSurface('bark')),leaves.finish(false,clock))
  detailed.add(wind(clock))
  root.add(detailed)
  return {root,detailed}
}

// Thin reed stems catch a pale glint on the windward side of the ledge.
function wind(clock:{value:number}){
  const m=new MeshBuilder(),r=random(52791),phase:number[]=[]
  const add=(x:number,y:number,z:number,h:number,color:T.ColorRepresentation)=>{
    m.vertex(x,y,z,color)
    phase.push(h)
    return phase.length-1
  }
  for(let j=0;j<776;j++){
    const a=r(0,TAU),s=r(.58,2.049)
    const x=sin(a)*s,z=cos(a)*s*.928
    const y=ledge-.043,tall=j%5===0&&s>1.38
    const h=r(.101,.307)*(tall?2.09:1)*(.87+.31*noise(x*3,z*3))
    const dx=h*r(.227,.741),dz=h*r(-.25,.21)
    const w=tall?.009:r(.012,.029)
    const green=tint(0x729536,r(.372,.95))
    const bend=tint(0xabc153,r(.61,.94))
    const k=add(x-w,y,z,0,green)
    add(x+w,y,z,0,green)
    add(x+.28*dx-w*.68,y+.62*h,z+.49*dz,h*.62,bend)
    add(x+.28*dx+w*.68,y+.62*h,z+.49*dz,h*.62,bend)
    add(x+dx,y+h,z+dz,h,tall?0xd5af62:0xe3d776)
    m.indices.push(k,k+2,k+1,k+2,k+3,k+1,k+2,k+4,k+3)
    if(tall){
      const len=r(.075,.173),high=r(.047,.119)
      for(let n=0;n<4;n++){
        const f=n*.25
        const px=x+dx+f*len,py=y+h+high*f*(2.-f)
        const spike=add(px-.008,py-.014,z+dz,h+f*high,0xb78942)
        add(px+.019,py+.005,z+dz+.012,h+f*high,0xeaa550)
        add(px+len*.425,py+.046-.039*f,z+dz,h+f*high+.036,0xfff0bd)
        m.indices.push(spike,spike+2,spike+1)
      }
    }
  }
  // A handful of leaves from the bent maple drift across the ledge.
  for(let j=0;j<19;j++){
    const x=r(-4.38,-2.028),z=r(-1.292,1.47),y=ledge+r(2.43,3.063)
    const size=r(.023,.072),tone=j%3?0xb03918:0xf69626
    const k=add(x,y,z,-j-1,tone)
    for(let u=0;u<8;u++){
      const a=u*TAU/8,s=u%2?size*.372:size
      add(x+cos(a)*s,y+sin(a)*s,z+.25*cos(a)*s,-j-1,tint(tone,1.57))
      m.indices.push(k,k+u+1,k+(u+1)%8+1)
    }
  }
  const geo=m.geometry()
  geo.setAttribute('height',new T.Float32BufferAttribute(phase,1))
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=s=>{
    s.uniforms.wind=clock
    s.vertexShader='uniform float wind;attribute float height;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(height<0.){
        float t=fract(wind*(.089-.0027*height)+height*.75487);
        float turn=sin(t*24.1+height);
        transformed.x+=t*5.7+turn*.19;
        transformed.z+=sin(13.51*t+height)*.496;
        transformed.y+=-.19*t-3.258*t*t+.147*sin(18.*t+height);
        vColor.rgb*=.844+.425*turn;
      }else{
      float wave=sin(.978*position.x+2.18*position.z-3.18*wind);
      transformed.x+=height*height*(.461*wave+.137*cos(position.z*7.+5.1*wind));
      transformed.y-=height*.072*wave;
      vColor.rgb+=height*vec3(.32,.24,.11);
      }`)
  }
  const obj=new T.Mesh(geo,mat)
  obj.name='Summit reeds'
  return obj
}
