import * as T from 'three'
import { clamp, random, TAU } from '../engine/math.ts'
import { sunward } from './skyline.ts'

/** Ink each leaf and twig once. The RGB channels hold value, tip and
 * translucency, and the silhouettes provide coverage for the shadow map. */
function paintLeafAtlas(evergreen:boolean){
  const side=512
  const image=document.createElement('canvas')
  image.width=image.height=side*2
  // Thousands of overlapping strokes are painted once and read back for
  // the leaf and shadow maps. Keep their rasterization off the first draw.
  const g=image.getContext('2d',{willReadFrequently:true})!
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
  // Group the strokes by shoot. A shared plane of light survives downsampling
  // even when the little crease along each folded blade has disappeared.
  function shoot(x:number,y:number,a:number,len:number,t:number,flowers:boolean){
    const dx=cos(a),dy=sin(a),u=x+dx*len,v=y+dy*len
    line(x,y,u,v,2.6,.34+t*.1)
    const count=Math.ceil(len/4.8)
    const face=r(.24,.81),value=.36+.13*t+r(-.076,.097)
    const tilt=r(-.27,.27)
    for(let j=0;j<=count;j++){
      const k=j/count,sign=j%2?1:-1
      const b=a+sign*(1.17-.56*k+r(-.23,.24))+tilt
      const l=r(15,31)*(1.18-.26*k),w=r(.35,.66)*l
      const light=value+.245*k+r(-.08,.082)
      const sx=x+dx*len*k,sy=y+dy*len*k
      const vx=cos(b),vy=sin(b)
      const ex=sx+l*vx,ey=sy+l*vy
      const cx=sx+l*.45*vx,cy=sy+l*.45*vy
      g.beginPath()
      g.moveTo(sx,sy)
      g.quadraticCurveTo(cx-w*vy,cy+w*vx,ex,ey)
      g.quadraticCurveTo(cx+w*vy*.91,cy-w*vx*.91,sx,sy)
      g.fillStyle=ink(light,k,face)
      g.fill()
      g.beginPath()
      g.moveTo(sx,sy)
      g.quadraticCurveTo(cx-w*vy,cy+w*vx,ex,ey)
      g.quadraticCurveTo(cx-w*vy*.19,cy+w*vx*.19,sx,sy)
      g.fillStyle=ink(light+.092,k,face+.11)
      g.fill()
    }
    if(!flowers||r()<.28)return
    // Five rounded petals and a darker eye at the end of a plum twig.
    const radius=r(10,17),phase=r(0,TAU)
    for(let j=0;j<5;j++){
      const b=phase+TAU*j/5
      const dx=cos(b)*radius,dy=sin(b)*radius
      g.beginPath()
      g.moveTo(u,v)
      g.bezierCurveTo(u+dx-dy*.92,v+dy+dx*.92,u+dx*1.42+dy*.62,v+dy*1.42-dx*.62,u,v)
      g.fillStyle=ink(value+r(.2,.41),r(.62,1),face+.12)
      g.fill()
    }
    leaf(u-3,v,0,7,7,.43,.3)
  }
  function bough(a:number,len:number,flowers:boolean){
    const bend=r(-.52,.52)
    let x=256,y=264
    for(let j=1;j<=6;j++){
      const t=j/6,angle=a+bend*t
      const u=256+cos(angle)*len*t,v=264+sin(angle)*len*t
      line(x,y,u,v,6.4-4*t,.3+t*.12)
      if(j>1)for(const sign of [-1,1]){
        const lean=sign*(1.17-t*.39+r(-.26,.26))
        const d=j===6?r(23,36):r(38,65)*(1.08-.24*t)
        shoot(u,v,angle+lean,d,t,flowers)
      }
      x=u;y=v
    }
  }

  function pine(){
    // A leaning leader with staggered shelves. Short foreshortened boughs
    // cross the stem, breaking the straight dark stripe on intersecting cards.
    const turn=r(-16,16),axis=(y:number)=>256+turn*sin(y*.0061)
    for(let j=0;j<15;j++){
      const y=503-j*32
      line(axis(y),y,axis(y-32),y-32,2.7+10*y/500,.295)
    }
    const taper=r(.77,1.07)
    for(let j=0;j<18;j++){
      const t=1-j/18
      const base=29+360*t
      for(let side=0;side<3;side++){
        const front=side===2
        const sign=front?(j%2?1:-1):side*2-1
        const h=base+r(-10,10)
        const x=axis(h)-(front?sign*6:0)
        const len=(16+205*pow(t,taper))*(front?r(.16,.48):r(.58,1.02))
        const droop=front?r(.61,.81):r(.2,.46)
        const lift=r(.12,.28)
        let u=x,v=h
        const count=2+Math.round(len/8)
        const shade=r(.38,.63)+.125*(1-t)
        for(let k=1;k<=count;k++){
          const s=k/count,px=x+sign*len*s,py=h+len*(sin(s*1.57)*droop-lift*s*s)
          line(u,v,px,py,1.64+(1-s)*3.31,.28)
          const fan=r(-.82,-.18)-s*.28
          for(let i=0;i<3;i++){
            const a=fan+i*.55+r(-.26,.25)
            const l=r(17,47)*(1-.49*s)*(.57+.55*t)
            const val=shade+r(-.1,.084)-a*.112+s*.18
            const dx=sign*l*cos(a),dy=l*sin(a)
            line(px,py,px+dx,py+dy,2.14,val)
            for(let n=0;n<7;n++){
              const amount=(n+.85)/7
              const angle=(sign>0?a:Math.PI-a)+(n%2?1:-1)*r(.29,1.14)
              leaf(px+dx*amount,py+dy*amount,angle,r(5,15),r(3.4,7.9),val+r(-.083,.073),s)
            }
          }
          u=px;v=py
        }
      }
    }
    for(let j=0;j<32;j++){
      const y=r(27,59)
      leaf(axis(y),y,r(-2.26,-.63),r(9,19),r(3,6),r(.54,.96),.74)
    }
  }
  for(let j=0;j<4;j++){
    g.save()
    g.translate(side*(j%2),side*(j>>1))
    g.beginPath();g.rect(4,4,side-8,side-8);g.clip()
    if(evergreen)pine()
    else {
      for(let i=0;i<13;i++)bough(i*2.399+.46*j,r(102,180),j<2)
      for(let k=0;k<24;k++)shoot(r(190,319),r(201,324),r(0,TAU),r(42,78),r(),j<2)
    }
    g.restore()
  }
  const tex=new T.CanvasTexture(image)
  tex.colorSpace=T.NoColorSpace
  // Let empty texels contribute only to coverage in the mip chain.
  tex.premultiplyAlpha=true
  return tex
}

// Phase belongs to the bough, flutter to the individual tips. Use the same
// deformation in the light's view, independently of the camera dissolve.
function bend(shader:Parameters<T.Material['onBeforeCompile']>[0],clock:{value:number}){
  shader.uniforms.clock=clock
  shader.vertexShader=`
    uniform float clock;
    attribute vec2 sway;
  `+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float wave=sin(sway.x+clock*1.24);
    float flutter=cos(dot(position,vec3(2.13,.97,1.26))+clock*3.47)*(.24+.13*wave);
    transformed+=sway.y*(wave*vec3(.87,0.,.32)+flutter*vec3(.46,.89,-.38));
  `)
}

let needle:T.CanvasTexture,leaf:T.CanvasTexture

// Run the original painter once the browser has had a chance to issue the
// surface requests. Sprays.finish still fills either cache on demand.
export function warmLeaves(){
  leaf??=paintLeafAtlas(false)
  needle??=paintLeafAtlas(true)
}

export class Sprays {
  vertices:number[]=[]
  indices:number[]=[]
  color:number[]=[]
  normals:number[]=[]
  uv:number[]=[]
  private sway:number[]=[]
  card(x:number,y:number,z:number,angle:number,w:number,h:number,c:T.Color,lean:number,out=0,arbor=0){
    const dx=Math.cos(angle),dz=Math.sin(angle)
    const first=this.vertices.length/3
    const index=first/4
    // CanvasTexture flips Y. Select the upper blossom row by linear hue so
    // shading preserves coral and pink while the red maple uses blades.
    const flowering=c.r>c.g&&c.b>c.g*.76
    const row=flowering?.5:0,mirror=index%4<2?1:-1
    const phase=.34*x+.19*y+.23*z,flex=Math.min(.082,h*.049)
    for(const i of [0,1,2,3]){
      const a=i===1||i===2?1:-1,b=i>=2?1:-1
      this.vertices.push(x+dx*w*a-dz*lean*b,y+h*b,z+dz*w*a+dx*lean*b)
      this.normals.push(a*.78*dx+Math.sin(out)*arbor,.36+b*.89,a*.78*dz+Math.cos(out)*arbor)
      this.color.push(c.r*(1+b*.22),c.g*(1+b*.16),c.b*(1+b*.055))
      this.uv.push((a*mirror>0?.497:.003)+.5*(index%2),(b>0?.497:.003)+row)
      this.sway.push(phase,b>0?flex:0)
    }
    this.indices.push(first,first+1,first+2,first+2,first+3,first)
  }
  finish(pine:boolean,clock:{value:number}){
    const geo=new T.BufferGeometry()
    for(const [key,attr]of Object.entries({position:this.vertices,color:this.color,normal:this.normals,uv:this.uv}))
      geo.setAttribute(key,new T.Float32BufferAttribute(attr,key==='uv'?2:3))
    geo.setAttribute('sway',new T.Float32BufferAttribute(this.sway,2))
    // All four evergreen tiles are interchangeable, including snowy pines.
    if(pine){
      const uv=geo.getAttribute('uv')
      for(let i=0;i<uv.count;i+=4){
        const row=(i/4)%4<2?0:.5
        for(let j=0;j<4;j++)uv.setY(i+j,row+(j<2?.003:.497))
      }
    }
    geo.setIndex(this.indices)
    const map=pine?needle??=paintLeafAtlas(true):leaf??=paintLeafAtlas(false)
    // Spherical normals are continuous over the leaf clusters. Lighting both
    // sides equally avoids dark cards when orbiting a tree against the light.
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide,map,alphaTest:pine?.483:.42,vertexColors:true})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.sunward={value:sunward}
      shader.vertexShader=`
        uniform vec3 sunward;
        varying vec3 vein;
        varying vec2 screenPos;
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        // Keep projection affine across the diagonal shared by both triangles.
        vec3 n=normal*.76;
        float transmitted=max(0.,dot(normalize(position-cameraPosition),sunward));
        vein=vec3(dot(n,sunward),transmitted*transmitted,n.y);
      `)
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        screenPos=gl_Position.xy;
      `)
      bend(shader,clock)
      shader.fragmentShader='varying vec3 vein;varying vec2 screenPos;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`
          vec4 cutout=texture2D(map,vMapUv);
          // Card corners several metres from their trunks can cross
          // a free camera. Dissolve the near part in depth, leaving
          // the far canopy whole behind the player.
          float depth=1./max(gl_FragCoord.w,.0001);
          vec2 aim=screenPos*gl_FragCoord.w*vec2(1.76,1.)+vec2(0.,.151);
          float outer=smoothstep(.189,.42,dot(aim,aim));
          float clearance=mix(5.99,2.75,outer);
          float opacity=smoothstep(clearance,clearance+.633,depth);
          if(opacity<1.&&opacity<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
          diffuseColor.a*=cutout.a;
        `)
        .replace('#include <alphatest_fragment>',`
          #include <alphatest_fragment>
          vec3 dye=cutout.rgb/cutout.a;
          float pigment=clamp((dye.r-.62)*1.57+.89,.31,1.34);
          float lit=smoothstep(-.29,.82,vein.x+(dye.b-.5)*.57);
          float glow=vein.y*(.42+.58*lit)*smoothstep(.33,.97,dye.g);
          vec3 dusk=vec3(.285,.495,.666),noon=vec3(1.65,1.27,.79);
          vec3 shade=mix(dusk,noon,lit)*(.838+.247*vein.z);
          vec3 translucent=vec3(1.87,1.27,.61)*glow;
          diffuseColor.rgb*=pigment*(shade+translucent);
          diffuseColor.rgb+=vec3(.006,.018,.024)*(.79-lit*.6);
        `)
    }
    mat.customProgramCacheKey=()=> 'grove-leaves'
    const mesh=new T.Mesh(geo,mat)
    mesh.castShadow=!pine
    if(mesh.castShadow){
      const depth=new T.MeshDepthMaterial({map,alphaTest:mat.alphaTest,side:T.DoubleSide})
      depth.onBeforeCompile=shader=>bend(shader,clock)
      mesh.customDepthMaterial=depth
      mat.addEventListener('dispose',()=>depth.dispose())
    }
    mesh.name=pine?'Hillside pines':'Flowering branches'
    return mesh
  }
}
