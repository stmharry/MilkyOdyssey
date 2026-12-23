import * as T from 'three'
import {locale} from '../../i18n/core.ts'
import {mix,random,smooth,TAU} from '../../engine/math.ts'
import type { Point } from '../mesh.ts'
import type {Cut} from '../../game/keepsake.ts'

export type Pen=CanvasRenderingContext2D
export type Corner=[number,number]
type Pair=[string,string]
type Paint=(p:Pen)=>void
// Draw in a common coordinate system for a readable inset and for the
// edge of a clipped, folded or broken object. The back is a second face.
export function pigment(draw:Paint,w=1024,h=512){
  const page=document.createElement('canvas')
  page.width=w;page.height=h
  paint(page,draw)
  const map=new T.CanvasTexture(page)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

function paint(page:HTMLCanvasElement,draw:Paint){
  const pen=page.getContext('2d')!,{width:w,height:h}=page
  pen.save();pen.scale(w/1024,h/512)
  draw(pen)
  pen.restore()
}

// Refresh only the ink on an already open keepsake. The postcard's moving
// reveal, for example, must keep its current UVs when the language changes.
export function inscription(draw:Paint,w=1024,h=512){
  const map=pigment(draw,w,h)
  let language=locale()
  return {map,refresh(){
    if(language===locale())return
    language=locale()
    const page=map.image as HTMLCanvasElement
    page.getContext('2d')!.clearRect(0,0,w,h)
    paint(page,draw)
    map.needsUpdate=true
  }}
}

export function ink(p:Pen,text:string,x:number,y:number,size:number,color:string,width=1000,angle=0){
  p.save();p.translate(x,y);p.rotate(angle)
  p.font=size+'px Song, serif'
  p.textAlign='center';p.textBaseline='middle'
  p.fillStyle=color
  p.fillText(text,0,0,width)
  p.restore()
}
// Keep the original Song lettering for Chinese. Fit the actual Latin
// glyphs before drawing, so a long word retains its stroke proportions.
export function label(p:Pen,text:string,x:number,y:number,size:number,color:string,width=1000,angle=0){
  if(locale()!=='en')return ink(p,text,x,y,size,color,width,angle)
  p.save();p.translate(x,y);p.rotate(angle)
  const font=(n:number)=>'bold '+n+'px Georgia, serif'
  p.font=font(size)
  const span=p.measureText(text).width
  if(span>width)p.font=font(size*width/span)
  p.textAlign='center';p.textBaseline='middle'
  p.fillStyle=color
  p.fillText(text,0,0,width)
  p.restore()
}

export function stamp(p:Pen,name:string,x:number,y:number,w:number,tilt=.08){
  p.save();p.translate(x,y);p.rotate(tilt)
  const red='#a93922'
  p.fillStyle=red
  p.fillRect(-w*.5,-w*.5,w,w)
  p.lineWidth=w*.025;p.strokeStyle='#ffdfa3';p.strokeRect(-w*.427,-w*.427,w*.854,w*.854)
  ink(p,name,0,-2,w*(name.length===2?.43:.71),'#ffedbd',w*.756)
  p.restore()
}
export function fibre(p:Pen,tone:Pair,salt=107){
  const rng=random(salt)
  const fade=p.createLinearGradient(0,0,370,620)
  fade.addColorStop(0,tone[0]);fade.addColorStop(1,tone[1])
  p.fillStyle=fade;p.fillRect(0,0,1024,512)
  for(let j=0;j<1430;j++){
    p.fillStyle=j%2?'rgba(65,27,11,.067)':'rgba(255,252,186,.149)'
    p.fillRect(rng(0,1024),rng(0,512),rng(1,31),rng(.42,2.8))
  }
}
export function grain(p:Pen,burnt=false){
  fibre(p,burnt?['#c68141','#523224']:['#edb770','#93502b'])
  const rng=random(burnt?788:288)
  for(let j=0;j<193;j++){
    const y=rng(-12,531),bowl=17*Math.exp(-(((y-150)*.021)**2))
    p.beginPath()
    for(let x=0;x<1040;x+=10){
      const knot=bowl*Math.exp(-(((x-175)*.011)**2))
      const bend=2.1*Math.sin(x*.024+y*.041)+6.5*Math.sin(x*.0079+y*.037)-knot
      p.lineTo(x,y+bend+rng(-2,2))
    }
    p.strokeStyle=j%2?'rgba(82,30,15,.124)':'rgba(255,209,116,.143)'
    p.lineWidth=rng(.41,4.83);p.stroke()
  }
  for(let i=0;i<5;i++){
    p.beginPath();p.ellipse(178,136,59-i*9,12-i*1.7,-.022,0,TAU)
    p.strokeStyle='#602b1929';p.lineWidth=3;p.stroke()
  }
  if(burnt){
    for(const [x,y,r] of [[0,0,353],[1024,0,198],[0,512,185],[936,523,335]]){
      const a=p.createRadialGradient(x,y,0,x,y,r)
      a.addColorStop(0,'#231b1a');a.addColorStop(.55,'#2b2320f3');a.addColorStop(.84,'#652e1c56');a.addColorStop(1,'#582e1500')
      p.fillStyle=a;p.fillRect(0,0,1024,512)
    }
  }
}

export function tablet(w:number,h:number,d:number,edge:number,
  outline:Corner[],front:Paint,back:Paint,bevel=.005,metal=0){
  const item=new T.Group(),hinge=new T.Group(),leaf=new T.Group()
  item.add(hinge);hinge.add(leaf)
  const face=(flip:number)=>new T.Shape(outline.map(([x,y])=>new T.Vector2(w*(x-.5),flip*h*(.5-y))))
  const solid=new T.ExtrudeGeometry(face(1),{depth:d,bevelEnabled:true,bevelThickness:bevel,
    bevelSize:bevel,bevelSegments:2,steps:1})
  solid.translate(0,0,-.5*d)
  const body=new T.Mesh(solid,new T.MeshStandardMaterial({color:edge,roughness:.559,metalness:metal}))
  body.castShadow=body.receiveShadow=true
  leaf.add(body)
  const pages=[front,back].map((draw,i)=>{
    const page=inscription(draw),{map}=page
    const g=new T.ShapeGeometry(face(i?-1:1))
    const {position:p,uv}=g.attributes
    for(let j=0;j<p.count;j++)uv.setXY(j,p.getX(j)/w+.5,p.getY(j)/h+.5)
    const m=new T.MeshStandardMaterial({map,roughness:.553-metal*.24,
      metalness:metal,emissiveMap:map,emissive:0x73706a})
    const card=new T.Mesh(g,m)
    card.position.z=(i?-1:1)*(d*.5+bevel+.0007)
    if(i)card.rotation.x=Math.PI
    leaf.add(card)
    return page
  })
  const grip:Point=[w*.5-.064,0,-.12]
  function turn(shot:number,t:number,still:boolean){
    for(const page of pages)page.refresh()
    // Toss, then catch. Turning a thin page about its centre without
    // the small arc drove its trailing edge through both palms.
    const u=shot===2&&!still?Math.min(1,Math.max(0,(t-.082)/.801)):0
    const flick=shot===2&&!still?
      .047*Math.sin(Math.PI*2.48*Math.min(.405,t))*(1-smooth(.166,.405,t))
      -.043*Math.sin(Math.PI*smooth(.883,1.337,t)):0
    grip[1]=-.2-.5*d-bevel+flick
    hinge.position.y=flick+.314*4*u*(1-u)
    const b=still?0:Math.sin(.817*t)*Math.exp(-t*.993)
    hinge.rotation.set(-1.254+b*.076,Math.PI,-.005+.003*b,'YXZ')
    leaf.rotation.x=Math.PI*opening(shot,t)
  }
  return {item,leaf,grip,turn,dispose:()=>pages.forEach(p=>p.map.dispose())}
}

const opening=(shot:number,t:number)=>shot<=1?0:shot===2?smooth(.082,.883,t):1
export function reading(t:number,reverse=false,angle=37):Cut{
  const drift=Math.exp(-t*.836),side=reverse?-1:1
  const rise=reverse?.215*Math.sin(Math.PI*smooth(.066,.997,t)):0
  return {eye:[side*(.076+drift*.133),2.726+.129*drift+rise,.781+.073*drift],overhead:true,
    at:[side*.011,1.321+rise,.935],angle,marks:[.11,-.317,-.125,.309],blur:.41}
}

export function shine(p:Pen,x:number,y:number,s:number,c:string){
  p.beginPath()
  for(let i=0;i<8;i++){
    const r=s*(i%2?.27:1),a=i*TAU/8
    p.lineTo(x+r*Math.sin(a),y+mix(.94,1.55,Math.abs(Math.cos(a)))*r*Math.cos(a))
  }
  p.closePath();p.fillStyle=c;p.fill()
}
