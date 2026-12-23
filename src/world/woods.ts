import * as T from 'three'
import { MeshBuilder, tint, type Point } from '../art/mesh.ts'
import { clamp, mix, noise, random, TAU } from '../engine/math.ts'
import type { Climate } from './sky.ts'
import type { Land, Wall } from './valley.ts'

/** Alpha-cut sprays are generated once. Midground trees have real trunks,
 * branching canopies and clusters oriented at varying angles to the light. */
function leafTexture(pine:boolean) {
  const cvs=document.createElement('canvas')
  cvs.width=cvs.height=256
  const g=cvs.getContext('2d')!
  const r=random(pine?713:51)
  function dab(x:number,y:number,rx:number,ry:number,rot:number,v:number) {
    const shade=clamp(v,0,1)*255|0
    g.fillStyle=`rgb(${shade},${shade},${shade})`
    g.beginPath()
    g.ellipse(x,y,rx,ry,rot,0,TAU);g.fill()
  }
  if(pine){
    for(let n=0;n<36;n++){
      const y=19+n*5.95, w=(y+2)*r(.35,.58)
      for(const s of [-1,1]){
        for(let i=0;i<46;i++){
          const k=r()
          const dy=k*k*19+Math.sin(k*Math.PI)*11
          dab(128+s*w*k,y+dy+r(-6,5),r(3,14)*(1-.42*k),r(2,6),s*r(.24,1.24),r(.62,1)-k*.097)
        }
      }
    }
    dab(128,108,3,104,0,.92)
  }else{
    for(let i=0;i<152;i++){
      const theta=r(0,TAU),radius=Math.sqrt(r())*100,ox=128+Math.sin(theta)*radius,oy=128+Math.cos(theta)*radius
      const shade=.985-oy*.00139+r(-.14,.04)
      dab(ox,oy,r(9,18),r(8,18),theta,shade)
      for(let j=0;j<22;j++){
        const a=r(0,TAU), rr=r(1,22)
        dab(ox+Math.sin(a)*rr,oy+Math.cos(a)*rr,r(3,8),r(1.7,4.5),a+r(-.44,.44),shade+r(-.073,.12))
      }
    }
  }
  const tex=new T.CanvasTexture(cvs)
  tex.colorSpace=T.NoColorSpace
  return tex
}
let needle:T.CanvasTexture,leaf:T.CanvasTexture
class Sprays {
  vertices:number[]=[]
  indices:number[]=[]
  color:number[]=[]
  normals:number[]=[]
  uv:number[]=[]
  card(x:number,y:number,z:number,angle:number,w:number,h:number,c:T.Color,lean:number) {
    const dx=Math.cos(angle),dz=Math.sin(angle)
    const first=this.vertices.length/3
    for(const i of [0,1,2,3]){
      const a=i===1||i===2?1:-1,b=i>=2?1:-1
      this.vertices.push(x+dx*w*a-dz*lean*b,y+h*b,z+dz*w*a+dx*lean*b)
      this.normals.push(a*.36*dx,.84+b*.12,a*.36*dz)
      this.color.push(c.r*(1+b*.23),c.g*(1+b*.19),c.b*(1+b*.09))
      this.uv.push(a>0?1:0,b>0?1:0)
    }
    this.indices.push(first,first+1,first+2,first+2,first+3,first)
  }
  finish(pine:boolean,clock:{value:number}){
    const geo=new T.BufferGeometry()
    for(const [key,attr] of Object.entries({position:this.vertices,color:this.color,normal:this.normals,uv:this.uv}))
      geo.setAttribute(key,new T.Float32BufferAttribute(attr,key==='uv'?2:3))
    geo.setIndex(this.indices)
    needle??=leafTexture(true);leaf??=leafTexture(false)
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide,map:pine?needle:leaf,alphaTest:.47,vertexColors:true})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.clock=clock
      shader.vertexShader='uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.x+=.087*uv.y*sin(position.x*1.1+clock*1.9+position.y*.92+position.z*.54);`)
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal*=faceDirection;`)
    }
    const mesh=new T.Mesh(geo,mat)
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
}

export function grove(land:Land,c:Climate,walls:Wall[],clock:{value:number}) {
  const root = new T.Group(),r=random(land.seed+444)
  const branches=new MeshBuilder(),canopy=new Sprays(),conifers=new Sprays()
  const bark = land.id===4?0x504749:0x72533a
  const pineColor=new T.Color(c.low).lerp(new T.Color(c.grass),.18)
  function tree(x:number,z:number,height:number,color:number,lean:number){
    const y=land.ground(x,z), h=height, width=h*.047
    const fork:Point=[x+lean*.38,y+h*.39,z-.19]
    const crotch:Point=[x-lean*.17,y+h*.21,z+.22]
    branches.beam([x,y-.59,z],crotch,width*1.24,bark,width,9)
    branches.beam(crotch,fork,width,bark,width*.73,9)
    branches.oval(crotch,[width*1.06,width*1.05,width*1.06],bark)
    branches.oval(fork,[width*.81,width*.89,width*.81],bark)
    for(let i=0;i<6;i++){
      const a=i/6*TAU
      const dx=Math.cos(a)*width*2.5,dz=Math.sin(a)*width*2.5
      branches.beam([x+dx,y-.2,z+dz],[x,y+width*1.65,z],width*.47,tint(bark,.81),width*.52)
    }
    for(let i=0;i<9;i++){
      const angle=r(0,.7)+i*2.4
      const d=i===8?.044:r(.21,.42)
      const tx=x+Math.sin(angle)*h*d+lean,ty=y+h*(1.03-d*.93+r(-.092,.049)),tz=z+Math.cos(angle)*h*d
      const mid:Point=[mix(fork[0],tx,.56),mix(fork[1],ty,.38),mix(fork[2],tz,.52)]
      branches.beam(fork,mid,width*r(.25,.48),bark,width*.24)
      branches.beam(mid,[tx,ty,tz],width*.27,bark,width*.057)
      for(let k=0;k<3;k++){
        const off=k===0?0:r(.084,.176)*h
        const bx=tx+Math.sin(angle+k*2)*off, bz=tz+Math.cos(angle+k*2)*off
        const by=ty+(k===0?0:r(-.18,.08)*h)
        if(k)branches.beam(mid,[bx,by,bz],width*.14,bark,.024,4)
        const base=tint(color,r(.61,1.08)+.55*((by-y)/h-.6))
        const s=h*r(.16,.244)
        for(let j=0;j<3;j++)canopy.card(bx,by,bz,angle+j*1.047,s*1.32,s*.81,base,s*r(-.46,.4))
      }
    }
    walls.push({x,z,y:y+h*.29,width:width*2.3,depth:width*2.3,height:h*.83,round:true})
  }
  function pine(x:number,z:number,h:number,far=false){
    const y=land.ground(x,z), w=h*r(.15,.25)
    const col=pineColor.clone().multiplyScalar(r(.64,1.25))
    if(land.id===4)col.lerp(new T.Color(0xdefaff),r(.38,.84))
    const a=r(0,TAU)
    for(let j=0;j<(far?2:3);j++)conifers.card(x,y+h*.547,z,a+j*Math.PI/(far?2:3),w,h*.487,col,0)
    if(!far){
      branches.pillar([x,y+h*.24,z],h*.031,h*.009,h*.71,bark,6)
      walls.push({x,z,y:y+h*.37,width:h*.079,height:h*.86,depth:h*.079,round:true})
    }
  }
  if(land.id===0){
    const framed: [number,number,number,number,number][]=[
      [-7.7,25.2,9.5,0x9ebd3f,1.9],[8.65,24.3,7.9,0xf999a4,-.64],
      [-11,11.5,6.5,0xb9cc5c,1.22],[10.7,15.65,6.2,0x8ab840,-1.3],
      [-18,-5.1,8,0xffb2ae,-1.5],[-1,-21.6,7.52,0x8bb036,.48],[21,1,8.61,0x9abd48,1],
      [18,-6.7,6.6,0xeead47,.2],[-7.8,-2.1,5.9,0xf99482,-.61],
      [-22,21,9.64,0x8db64b,.62],[23,25,9.35,0xffc387,1.4],
    ]
    for(const params of framed)tree(...params)
  }
  for(let i=0;i<1080;i++){
    const x=r(-58,58),z=r(-58,58),radius=Math.hypot(x,z)
    if(radius>58 || land.bank(x,z)<1.42 || land.clear(x,z,1.55))continue
    if(land.id===2||land.id===5||land.id===6)continue
    const edge=radius>land.limit-5
    if(!edge && r()>(land.id===1?.51:.11))continue
    if(noise(x*.174,z*.174)<-.38)continue
    if(land.id===0&&!edge&&(Math.abs(x)<21||z>17&&z<31))continue
    const h=r(3.4,9.2)*(land.id===1?1.46:1)
    if(land.id===1&&!edge&&i%4===0)tree(x,z,h*1.25,c.grass,r(-1.6,1.6))
    else pine(x,z,h,edge&&radius>land.limit+1)
  }
  if(branches.positions.length)root.add(branches.mesh(new T.MeshLambertMaterial({vertexColors:true})))
  if(canopy.vertices.length)root.add(canopy.finish(false,clock))
  if(conifers.vertices.length)root.add(conifers.finish(true,clock))
  return root
}
