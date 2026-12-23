import * as T from 'three'
import type { Prop } from '../../../art/contracts.ts'
import { Craft, assemble, cos, sin, PI, TAU, random, type Point } from '../../../art/landmarks/craft.ts'
import { pigment } from '../../pigment.ts'
import { tint } from '../../../art/mesh.ts'

const bronze=0xb37246, gold=0xffce7a, ivory=0xfff1bf, ice=0xaffaff, enamel=0x302650, patina=0x487c7c

// Turn the whole rail from a single section. The rolled gold edge rises
// just above the bronze track on both sides of the gimbal.
function bezel(b:Craft,r:number){
  const profile=[
    [-.21,.1,patina],[-.14,.17,bronze],[.13,.17,bronze],[.19,.19,gold],
    [.28,.1,gold],[.28,-.1,bronze],[.19,-.19,gold],[.13,-.17,bronze],
    [-.14,-.17,bronze],[-.21,-.1,patina],[-.21,.1,patina],
  ]
  b.rings(profile.length-1,48,(v,_,a)=>{
    const [d,z]=profile[Math.round(v*(profile.length-1))]
    return [(r+d)*sin(a),(r+d)*cos(a),z]
  },(_x,_y,_z,v,u)=>tint(profile[Math.round(v*(profile.length-1))][2],.93+.12*cos(12*u*TAU)))
}

// The axes precess independently. Each planet and its counterweight travel
// in the same local frame as their bronze gimbal.
export function orrery():Prop {
  const sun=new Craft(),frame=new Craft()
  const amber=new T.Color(0xff982e),white=new T.Color(0xfffee7)
  sun.oval([0,0,0],[1.42,1.42,1.42],(_,y,z)=>
    amber.clone().lerp(white,.5+.22*y+.22*z),undefined,24)
  for(let j=0;j<16;j++) {
    const a=TAU*j/16
    frame.beam([1.3*sin(a),1.3*cos(a),0],[(j%2?2:2.6)*sin(a),(j%2?2:2.6)*cos(a),0],.16,gold,.006,5)
  }
  const rings=[3.14,5.33,7.4].map((r,i)=>{
    const rail=new Craft(),light=new Craft()
    bezel(rail,r)
    light.rings(4,56,(v,_,a)=>{
      const d=r-.51+.048*sin(v*TAU)
      return [d*sin(a),d*cos(a),.048*cos(v*TAU)]
    },i===1?ice:ivory)
    for(let j=0;j<24;j++){
      const a=TAU*j/24
      rail.box([r*sin(a),r*cos(a),0],[j%3?.09:.2,j%3?.34:.7,.43],gold,[0,0,-a])
    }
    const moon=.52+.15*i
    rail.oval([0,r,0],[moon,moon,moon],i===1?0x32818c:enamel,undefined,12)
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
    stone.arch(center,r,r+2.7,4,n,0x70657d,from,to,.028)
    stone.arch(center,r-.27,r+.25,4.54,n,bronze,from,to,.019)
    stone.arch(center,r+2.55,r+2.99,4.41,n,gold,from,to,.019)
    // Thin gilding on the inner return stays visible through the gate.
    stone.arch(center,r-.33,r-.24,2.9,n,enamel,from,to,.036)
    stone.arch(center,r-.38,r-.31,.51,n,gold,from,to,.056)
    light.arch([0,8,-55.97],r+.58,r+.75,.11,n,ivory,from,to,.06)
    for(let i=0;i<n;i++){
      const a=from+(i+.5)*(to-from)/n
      const point=(d:number,z=-55.85):Point=>[d*sin(a),8+d*cos(a),z]
      stone.box(point(r+1.65),[1.06,1.06,.43],i%3?0xb39684:patina,[0,0,PI*.25-a])
      stone.box(point(r+1.65,-55.58),[.62,.62,.22],gold,[0,0,PI*.25-a])
      if(i%3===0){
        stone.box(point(r+1.65,-55.42),[.34,.34,.17],enamel,[0,0,PI*.25-a])
        stone.beam(point(r,-58),point(r-1.54,-58),.71,bronze,.24,4)
        stone.beam(point(r-1.48,-58),point(r-2.6,-58),.35,gold,.04,4)
      }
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
// The ledges follow one tilted bedding plane. Chip the fractured faces much
// more deeply than the pale cut lip so the shadow line stays continuous.
function crag(b:Craft,rand:Random,x:number,y:number,z:number,r:number,h:number){
  const phase=rand(0,TAU),slope=rand(-.31,.31)
  const foot=.19+.11*sin(phase*3)
  const profile=[
    [0,foot,0x354265],[.19,foot+.2,0x405677],[.5,.71,0x63647e],
    [.55,.69,0x243651],[.59,.9,0xce995b],[.85,1,0x727e95],[.98,.83,0xe5ceb4],[1,.001,0xffdfbe],
  ]
  const edges=Array.from({length:9},()=>rand(.72,1.13))
  const start=b.positions.length/3
  b.rings(7,9,(v,u,a)=>{
    const [level,d]=profile[Math.round(v*7)]
    const chip=rand(-1,1)*(1-level)
    const w=r*d*edges[Math.round(u*9)]*(1+.23*chip)
    const cut=.12*cos(a+phase)+.074*sin(a*3)
    return [x+w*sin(a+phase)+(1-level)*slope*r,
      y+h*(level+d*cut+.062*chip),z+w*cos(a+phase)*.85]
  },(_x,_y,_z,v,u)=>tint(profile[Math.round(v*7)][2],.88+.21*cos(u*TAU*4+phase)))
  // Close the exposed, sheared underside.
  const end=b.positions.length/3
  b.vertex(x+slope*r,y-h*.08,z,0x2e3655)
  for(let j=0;j<9;j++)b.indices.push(end,start+(j+1)%9,start+j)
}

// Broken bearings on the larger islands. Their short arcs face the valley,
// with a single pin still spanning the gap on the least damaged ones.
function bearing(b:Craft,x:number,y:number,z:number,r:number,broken:boolean){
  b.stack(x,z,[[y-.35*r,.001,enamel],[y-.35*r,.61*r,enamel],[y,.69*r,bronze],
    [y+.05*r,.7*r,gold],[y+.09*r,.6*r,patina],[y+.1*r,.001,0xb3a1a2]],10)
  const start=b.positions.length,top=y+.49*r
  const from=-2.63,to=broken?.56:2.63
  b.arch([0,top,0],r*.41,r*.57,r*.27,9,0xd5ad8a,from,to,.018)
  b.arch([0,top,0],r*.35,r*.41,r*.31,9,bronze,from,to,0)
  b.box([0,y+.99*r,0],[r*.16,r*.26,r*.38],gold)
  if(broken)b.box([r*.42,y+.28*r,0],[r*.21,r*.52,r*.27],0x718081,[0,0,-.31])
  else{
    b.beam([0,y+.91*r,0],[0,top,0],r*.028,bronze,r*.037,4)
    b.jewel([0,top,0],r*.128,r*.43,gold,4)
  }
  const yaw=Math.atan2(-x,-z)
  for(let i=start;i<b.positions.length;i+=3){
    const u=b.positions[i],v=b.positions[i+2]
    b.positions[i]=x+u*cos(yaw)+v*sin(yaw)
    b.positions[i+2]=z+v*cos(yaw)-u*sin(yaw)
  }
}

function islands(rand:Random,phase:number){
  const rock=new Craft()
  for(let i=0;i<5;i++){
    // Lift the first shelf above the orrery and leave its eastern rim clear.
    const a=.69+(i*3+phase)*(TAU-1.15)/15+(i===0&&phase===1?.09:0)
    const d=rand(46,66),x=d*sin(a),z=-d*cos(a)
    const r=rand(2.3,7),h=r*rand(1.5,2.8),y=rand(6,18)+(i===0&&phase===0?40:0)
    crag(rock,rand,x,y,z,r,h)
    for(let k=0;k<4;k++){
      const angle=rand(0,TAU),rad=r*rand(.19,.51)
      const base=y+h*rand(.16,.52),rise=Math.min(y+h-base,rad*rand(1.6,3.6))
      crag(rock,rand,x+r*.76*sin(angle),base,z+r*.76*cos(angle),rad,rise)
    }
    if(r>4)bearing(rock,x,y+h,z,r,(phase+i)%2===1)
  }
  // A few-sided shard is enough at this distance. Keep a variety of
  // orientations and reserve the detailed silhouettes for the large crags.
  for(let i=0;i<41;i++){
    const a=rand(0,TAU),d=rand(33,60),r=rand(.09,.67),h=rand(9,32)
    // Leave clear air inside the broken dial. Keep the random stream
    // for the other groups and star trails independent of this cull.
    if(cos(a)<-.85||i%3===0)continue
    const k=rock.positions.length/3
    rock.rings(1,5,(v,_,angle)=>{
      const w=r*(.71+.19*cos(angle*2+d)+.18*v)
      return [d*sin(a)+w*sin(angle+a)+r*(v-.5)*cos(d),
        h+r*(v-.5)*(1.27+.38*sin(d))+.43*w*sin(angle),d*cos(a)+w*cos(angle+a)]
    },(_x,_y,_z,v)=>tint(i%9?0x867b93:bronze,.48+.7*v))
    for(let j=1;j<4;j++)rock.indices.push(k,k+j+1,k+j,k+5,k+5+j,k+6+j)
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
          const c=s?0:tint(0xffb05b,(1-level)**2*(size===.14?2.1:.59))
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
    // Two-sided flat glints, tangent to the trail.
    const j=b.positions.length/3
    for(const [dx,dy] of [[0,2.5],[1.42,0],[0,-2.5],[-1.42,0]])
      b.vertex(d*sin(end)+w*dx*cos(end),h+dy*w,d*cos(end)-w*dx*sin(end),color)
    b.quad(j,j+1,j+2,j+3)
  }
  return radiance(b,.62)
}

export function heavens(seed:number):Prop {
  const rand=random(seed),stone=new Craft(),light=new Craft(),root=new T.Group()
  meridian(stone,light)
  const rock=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,fog:false})
  // The arch spans almost the entire fog range. Use a longer falloff
  // than the ground haze to keep the hour marks visible on arrival.
  rock.onBeforeCompile=shader=>{
    shader.uniforms.slate={value:pigment.slate}
    const varyings='varying vec2 faceUV; varying float mist;\n'
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      mist=.325*smoothstep(16.,104.,length(mvPosition.xyz));
      faceUV=vec2(.092*position.x+.068*position.z,.128*position.y+.055*position.z);
    `)
    shader.fragmentShader=varyings+'uniform sampler2D slate;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float grain=texture2D(slate,faceUV).g-.43;
        diffuseColor.rgb*=clamp(1.+grain*2.56,.49,1.54);
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight=mix(outgoingLight,vec3(.48,.46,.66),mist);
        #include <opaque_fragment>
      `)
  }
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
