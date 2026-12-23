import * as T from 'three'
import type { Prop } from '../../../art/contracts.ts'
import { Craft, assemble, cos, sin, PI, TAU, random, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'

const bronze=0xb37246, gold=0xffce7a, ivory=0xfff1bf, ice=0xaffaff, enamel=0x302650

// The axes precess independently. Each planet and its counterweight travel
// in the same local frame as their bronze gimbal.
export function orrery():Prop {
  const sun=new Craft(),frame=new Craft()
  sun.oval([0,0,0],[1.42,1.42,1.42],ivory,undefined,24)
  for(let j=0;j<16;j++) {
    const a=TAU*j/16
    frame.beam([1.3*sin(a),1.3*cos(a),0],[(j%2?2:2.6)*sin(a),(j%2?2:2.6)*cos(a),0],.16,gold,.006,5)
  }
  const rings=[3.14,5.33,7.4].map((r,i)=>{
    const rail=new Craft(),light=new Craft()
    rail.arch([0,0,0],r-.21,r+.21,.34,48,bronze,0,TAU,0)
    rail.hoop([0,0,0],r+.23,.12,gold,48)
    light.hoop([0,0,0],r-.51,.072,i===1?ice:ivory,56)
    for(let j=0;j<24;j++){
      const a=TAU*j/24
      rail.box([r*sin(a),r*cos(a),0],[j%3?.09:.2,j%3?.34:.7,.43],gold,[0,0,-a])
    }
    const moon=.52+.15*i
    rail.oval([0,r,0],[moon,moon,moon],i===1?0x32818c:enamel,undefined,16)
    rail.hoop([0,r,0],moon,.13,gold,24)
    light.jewel([0,r,moon],moon*.24,moon*.92,ice,4)
    rail.jewel([0,-r,0],.46,1.67,gold,5)
    const motion=(m:T.Mesh,t:number)=>m.rotation.set(.43+i*.94+.24*sin(.12*t+i),
      (.18-.046*i)*t+i*2, i*.67+(i===1?-.29:.17)*t,'YXZ')
    return [{shape:rail,motion},{shape:light,glow:true,motion}]
  })
  const prop=assemble({shape:frame,motion:(m,t)=>{m.rotation.z=t*.08}},{shape:sun,glow:true},...rings.flat())
  prop.root.position.set(20,12,-7)
  // The river pass snapshots static props. Keep the moving parts out of it.
  return prop
}

// Broken voussoirs, bookended with exposed bronze ribs. The second dial is
// misaligned where the cliff split and the counterweight fell into the lake.
function meridian(stone:Craft,light:Craft){
  const center:Point=[0,8,-58]
  for(const [from,to,shift] of [[-2,-.72,0],[-.685,-.415,1.3],[-.29,-.185,2.7],
    [.11,.71,.2],[.78,.88,-.4],[1.13,2.04,0]]){
    const n=Math.ceil((to-from)*10)
    const r=23+shift
    stone.arch(center,r,r+2.7,4,n,0x574f72,from,to,.028)
    stone.arch(center,r-.27,r+.25,4.54,n,bronze,from,to,.019)
    stone.arch(center,r+2.55,r+2.99,4.41,n,gold,from,to,.019)
    light.arch([0,8,-55.97],r+.58,r+.75,.11,n,ivory,from,to,.06)
    for(let i=0;i<n;i++){
      const a=from+(i+.5)*(to-from)/n
      const point=(d:number,z=-55.85):Point=>[d*sin(a),8+d*cos(a),z]
      stone.box(point(r+1.65),[1.06,1.06,.43],0x877181,[0,0,PI*.25-a])
      stone.box(point(r+1.65,-55.58),[.62,.62,.22],gold,[0,0,PI*.25-a])
      if(i%3===0)stone.beam(point(r,-58),point(r-2.6,-58),.72,bronze,.04,4)
    }
  }
  for(const s of [-1,1]){
    stone.arch([s*.65,7,-59],17.7,18.3,1.28,26,bronze,s*1.37-1,s*1.37+1,0)
    light.arch([s*.65,7,-59],16.95,17.09,.16,36,ivory,s*1.41-1.18,s*1.41+1.18,0)
    for(const j of [0,1,2]){
      const a=s*(.55+j*.46),d=j===1?29:26
      stone.beam([s*.65+sin(a)*18,7+cos(a)*18,-59],[sin(a)*d,8+cos(a)*d,-58],.35,gold,.68,6)
    }
  }
  stone.jewel([0,32,-58],2.3,10,gold,4)
  stone.jewel([0,32,-56.8],1.62,7.7,enamel,4)
  light.jewel([0,32,-55.76],.8,4.87,ivory,4)
  light.jewel([0,22,-58],.36,2.2,ivory)
}

type Random=ReturnType<typeof random>
// Asymmetric rings give each island a faceted foot, a dark undercut,
// and a weathered cap. Satellites share the motion of their parent crag.
function crag(b:Craft,rand:Random,x:number,y:number,z:number,r:number,h:number){
  const profile=[[0,.04,0x302945],[.42,.51,0x4c4763],[.64,.76,0x665a74],
    [.69,.71,0x393758],[.73,.88,0x977c75],[.91,1,0x71667c],[1,.73,0xb5a2ab],[1.03,.01,0xd5bac2]]
  const n=9,phase=rand(0,TAU),slope=rand(-.31,.31)
  const edges=Array.from({length:n},()=>rand(.72,1.13))
  b.rings(profile.length-1,n,(v,u,a)=>{
    const [level,d]=profile[Math.round(v*(profile.length-1))]
    const w=r*d*edges[Math.round(u*n)]*rand(.93,1.06)
    return [x+w*sin(a+phase)+(1-level)*slope*r,y+h*(level+.068*d*cos(a*3)),z+w*cos(a+phase)*.85]
  },(_x,_y,_z,v,u)=>tint(profile[Math.round(v*(profile.length-1))][2],.82+.23*cos(u*TAU*4)))
}

function islands(rand:Random,phase:number){
  const rock=new Craft()
  for(let i=0;i<5;i++){
    const a=.69+(i*3+phase)*(TAU-1.15)/15
    const d=rand(46,66),x=d*sin(a),z=-d*cos(a)
    const r=rand(2.3,7),h=r*rand(1.5,2.8),y=rand(6,18)
    crag(rock,rand,x,y,z,r,h)
    for(let k=0;k<4;k++){
      const angle=rand(0,TAU),rad=r*rand(.19,.51)
      crag(rock,rand,x+r*.76*sin(angle),y+h*rand(.22,.54),z+r*.76*cos(angle),rad,rad*rand(2,4))
    }
    if(r>4){
      rock.stack(x,z,[[y+h-.6,r*.69,enamel],[y+h+.34,r*.68,bronze],[y+h+.49,r*.58,gold],
        [y+h+.63,r*.56,enamel],[y+h+.64,.001,0x938cb3]],10)
      for(const s of [-1,1])rock.jewel([x+s*r*.33,y+h+r*.44,z],r*.15,r*1.31,gold,4)
    }
  }
  for(let i=0;i<41;i++){
    const a=rand(0,TAU),d=rand(33,60),r=rand(.16,1.18)
    rock.rock([d*sin(a),rand(9,32),d*cos(a)],[r*.68,r*1.19,r],i%9?0x746a88:bronze,[a,d,phase])
  }
  return rock
}

function radiance(shape:Craft,opacity:number){
  return shape.mesh(new T.MeshBasicMaterial({vertexColors:true,fog:false,transparent:true,opacity,
    side:T.DoubleSide,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending}),false)
}
function rays(){
  const b=new Craft()
  for(const [x,z,w,h] of [[0,-58,6,56],[-35,-42,2,39],[43,-33,3,61],[51,6,1.2,32],[-48,22,3,46],[16,52,2,36]]){
    for(const size of [w,w*.34,.14]){
      const k=b.positions.length/3
      for(const level of [0,.26,1]){
        for(const s of [-1,0,1]){
          const d=size*s*(1+level)
          const c=s?0:tint(0xffb05b,(1-level)**2*(size===.14?2.5:.75))
          b.vertex(x-d*z/55,h*level,z+d*x/55,c)
        }
      }
      for(const j of [k,k+1,k+3,k+4])b.quad(j,j+1,j+4,j+3)
    }
  }
  return radiance(b,.52)
}

function starfall(rand:Random){
  const b=new Craft()
  for(let i=0;i<81;i++){
    const a=rand(0,TAU),d=rand(53,84),h=rand(16,51),w=rand(.064,.19)
    const color=i%3?0xffe6bd:0xcefbff
    const k=b.positions.length/3
    for(let j=0;j<=10;j++){
      const f=j/10,angle=a+f*(.077+(i%5)*.068)
      for(const s of [-1,1])b.vertex(d*sin(angle),h+s*w*.53*f,d*cos(angle),tint(color,f*f))
      const p=k+j*2
      if(j)b.quad(p-2,p-1,p+1,p)
    }
    const end=a+.077+(i%5)*.068
    b.jewel([d*sin(end),h,d*cos(end)],w*1.42,w*5,color,4)
  }
  return radiance(b,.62)
}

export function heavens(seed:number):Prop {
  const rand=random(seed),stone=new Craft(),light=new Craft(),root=new T.Group()
  meridian(stone,light)
  // Keep the silhouette legible even from the far side of the lake.
  const rock=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,fog:false})
  const arch=stone.mesh(rock,false)
  const fragments=[0,1,2].map(i=>islands(rand,i).mesh(rock,false))
  const stars=starfall(rand)
  root.add(arch,light.mesh(new T.MeshBasicMaterial({vertexColors:true,fog:false}),false),
    ...fragments,rays(),stars)
  return {root,update(t){
    for(let i=0;i<fragments.length;i++){
      fragments[i].position.y=.83*sin(t*.24+i*2)
      fragments[i].position.x=.62*cos(t*.16+i*2)
    }
    stars.rotation.set(.14,.019*t,-.23,'ZXY')
  }}
}
