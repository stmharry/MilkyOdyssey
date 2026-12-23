import * as T from 'three'
import { clamp, random, TAU } from '../engine/math.ts'
import { sunward } from './skyline.ts'

/** Ink each leaf and twig once. The RGB channels hold value, tip and
 * translucency, and the silhouettes provide coverage for the shadow map. */
function paintLeafAtlas(evergreen:boolean){
  const side=512
  const image=document.createElement('canvas')
  image.width=image.height=side*2
  const g=image.getContext('2d')!
  const r=random(evergreen?5107:8631),{cos,sin,pow}=Math
  const ink=(v:number,t:number,b:number)=>'rgb('+[v,t,b].map(k=>Math.round(clamp(k)*255)).join(',')+')'
  const line=(x:number,y:number,u:number,v:number,w:number,s:number)=>{
    g.lineWidth=w;g.strokeStyle=ink(s,.2,.25);g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  function leaf(x:number,y:number,a:number,l:number,w:number,val:number,tip:number){
    const dx=cos(a),dy=sin(a)
    g.beginPath()
    g.moveTo(x,y)
    g.quadraticCurveTo(x+l*.27*dx-w*dy,y+l*.27*dy+w*dx,x+l*dx,y+l*dy)
    g.quadraticCurveTo(x+l*.39*dx+w*dy,y+l*.39*dy-w*dx,x,y)
    g.fillStyle=ink(val,tip,r(.18,.93))
    g.fill()
  }
  function spray(x:number,y:number,a:number,len:number,t:number){
    const tx=x+cos(a)*len,ty=y+sin(a)*len
    line(x,y,tx,ty,1.77,.35)
    const count=Math.round(len/r(4.6,6.7))
    const spin=r(-1,1)
    for(let j=0;j<count;j++){
      const k=(j+.5)/count
      for(const sign of [-1,1]){
        const u=x+(tx-x)*k+cos(a+1.57)*r(-2.8,2.8)
        const v=y+(ty-y)*k+sin(a+1.57)*r(-2.8,2.8)
        const bearing=a+sign*(.73-.28*k+r(-.3,.46))+spin*.22
        leaf(u,v,bearing,r(9,24),r(4.3,14),.31+t*.14+.31*k+r(-.095,.19),k)
      }
    }
  }
  function branch(a:number,start:number,w:number,mode:number) {
    const x0=255+cos(a)*start,y0=270+sin(a)*start
    const len=r(83,175),bend=r(-.5,.5)
    let x=x0,y=y0
    for(let j=1;j<=6;j++){
      const t=j/6,angle=a+bend*t
      const u=x0+cos(angle)*len*t,v=y0+sin(angle)*len*t
      line(x,y,u,v,w*(1.2-t),.3+t*.12)
      if(j>1)for(const sign of [-1,1]) {
        const lean=sign*(.96-t*.39+r(-.3,.31))
        const d=(j===6?32:r(43,81))*(1.03-.33*t)
        spray(u,v,angle+lean,d,t)
      }
      if(j===4&&mode%2===0)spray(u,v,angle+.39,85,.94)
      x=u;y=v
    }
  }

  function pine(){
    // Open fans break the contour of each cedar. The apex carries the newest shoots.
    const turn=r(-23,23),axis=(y:number)=>252+turn*Math.sin(y*.0057)
    for(let j=0;j<15;j++){
      const y=503-j*32
      line(axis(y),y,axis(y-32),y-32,2.4+12*y/500,.255)
    }
    const taper=r(.78,1.085)
    for(let j=0;j<24;j++){
      const t=1-j/24
      const base=11+398*t
      for(const sign of [-1,1]){
        const h=base+r(-10,10)
        const x=axis(h)
        const len=(15+204*pow(t,taper))*r(.48,1.12)
        const droop=r(.19,.39)
        const d=(k:number)=>len*(Math.sin(k*1.52)*droop-.094*k*k)
        let u=x,v=h
        const count=2+Math.round(len/9)
        const shade=r(.35,.65)+.16*(1-t)
        for(let k=1;k<=count;k++){
          const s=k/count,px=x+sign*len*s,py=h+d(s)
          line(u,v,px,py,1.19+(1-s)*3.22,.24)
          for(let i=0;i<3;i++){
            const a=r(-1.13,.65)+droop-.29*s
            const l=r(11,48)*(1-.47*s)*(.58+.51*t)
            const val=shade+r(-.18,.116)+Math.max(0,-a)*.18+s*.21
            const dx=sign*l*cos(a),dy=l*sin(a)
            line(px,py,px+dx,py+dy,1.51,val)
            for(let n=0;n<7;n++){
              const amount=(n+.85)/7
              const angle=(sign>0?a:Math.PI-a)+(n%2?1:-1)*r(.26,1.17)
              leaf(px+dx*amount,py+dy*amount,angle,r(4.1,14),r(2.4,6.1),val+r(-.094,.081),s)
            }
          }
          u=px;v=py
        }
      }
    }
    for(let j=0;j<32;j++)leaf(axis(23),r(26,61),r(-2.26,-.63),r(8,19),r(2,5),r(.54,.96),.74)
  }
  for(let j=0;j<4;j++){
    g.save()
    g.translate(side*(j%2),side*(j>>1))
    g.beginPath();g.rect(4,4,side-8,side-8);g.clip()
    if(evergreen)pine()
    else {
      for(let i=0;i<17;i++)branch(i*2.399+.4*j,r(4,24),r(2.3,5),i)
      for(let k=0;k<21;k++)spray(r(182,324),r(206,331),r(0,TAU),r(44,84),r())
    }
    g.restore()
  }
  const tex=new T.CanvasTexture(image)
  tex.colorSpace=T.NoColorSpace
  return tex
}

let needle:T.CanvasTexture,leaf:T.CanvasTexture
export class Sprays {
  vertices:number[]=[]
  indices:number[]=[]
  color:number[]=[]
  normals:number[]=[]
  uv:number[]=[]
  private variant=0
  card(x:number,y:number,z:number,angle:number,w:number,h:number,c:T.Color,lean:number,out=0,arbor=0){
    const dx=Math.cos(angle),dz=Math.sin(angle)
    const first=this.vertices.length/3
    const index=this.variant++%4
    for(const i of [0,1,2,3]){
      const a=i===1||i===2?1:-1,b=i>=2?1:-1
      this.vertices.push(x+dx*w*a-dz*lean*b,y+h*b,z+dz*w*a+dx*lean*b)
      this.normals.push(a*.78*dx+Math.sin(out)*arbor,.36+b*.89,a*.78*dz+Math.cos(out)*arbor)
      this.color.push(c.r*(1+b*.22),c.g*(1+b*.16),c.b*(1+b*.055))
      this.uv.push((a>0?.497:.003)+.5*(index%2),(b>0?.497:.003)+.5*(index>>1))
    }
    this.indices.push(first,first+1,first+2,first+2,first+3,first)
  }
  finish(pine:boolean,clock:{value:number}){
    const geo=new T.BufferGeometry()
    for(const [key,attr]of Object.entries({position:this.vertices,color:this.color,normal:this.normals,uv:this.uv}))
      geo.setAttribute(key,new T.Float32BufferAttribute(attr,key==='uv'?2:3))
    geo.setIndex(this.indices)
    const map=pine?needle??=paintLeafAtlas(true):leaf??=paintLeafAtlas(false)
    // Spherical normals are continuous over the leaf clusters. Lighting both
    // sides equally avoids dark cards when orbiting a tree against the light.
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide,map,alphaTest:pine?.483:.42,vertexColors:true})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.clock=clock;shader.uniforms.sunward={value:sunward}
      shader.vertexShader=`
        uniform float clock;
        uniform vec3 sunward;
        varying vec3 vein;
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float tip=fract(uv.y*2.);
        vec2 breeze=vec2(.827,.326);
        float wave=sin(position.x*.71+clock*1.35+position.y*.822+position.z*.467);
        float tremor=cos(position.x*2.3+clock*2.9+position.z);
        transformed.xz+=breeze*(tip*.076*wave+tip*.021*tremor);
        transformed.y+=tip*.025*tremor;
        vec3 n=normalize(normal);
        float transmitted=max(0.,dot(normalize(position-cameraPosition),sunward));
        vein=vec3(dot(n,sunward),transmitted*transmitted,n.y);
      `)
      shader.fragmentShader='varying vec3 vein;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`
          vec4 cutout=texture2D(map,vMapUv);
          // Card corners several metres from their trunks can cross
          // a free camera. Dissolve the near part in depth, leaving
          // the far canopy whole behind the player.
          float depth=1./max(gl_FragCoord.w,.0001);
          float opacity=smoothstep(5.78,6.88,depth);
          if(opacity<1.&&opacity<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
          diffuseColor.a*=cutout.a;
        `)
        .replace('#include <alphatest_fragment>',`
          #include <alphatest_fragment>
          float pigment=clamp((cutout.r-.62)*1.45+.91,.296,1.33);
          float lit=smoothstep(-.31,.79,vein.x+(cutout.b-.5)*.44);
          float glow=vein.y*(.37+.63*lit)*smoothstep(.34,.97,cutout.g);
          vec3 dusk=vec3(.328,.53,.628),noon=vec3(1.63,1.255,.765);
          vec3 shade=mix(dusk,noon,lit)*(.856+.221*vein.z);
          vec3 translucent=vec3(1.88,1.244,.55)*glow;
          diffuseColor.rgb*=pigment*(shade+translucent);
          diffuseColor.rgb+=vec3(.006,.018,.024)*(.79-lit*.6);
        `)
    }
    mat.customProgramCacheKey=()=> 'grove-leaves'
    const mesh=new T.Mesh(geo,mat)
    mesh.castShadow=!pine
    mesh.name=pine?'Hillside pines':'Flowering branches'
    return mesh
  }
}
