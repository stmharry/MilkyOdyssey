import * as T from 'three'
import { Craft, assemble, around, cos, sin, TAU, random, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import type { Land, Wall } from '../../valley.ts'

const ink=0x39375c, basalt=0x625e7c, pearl=0xc9bed0, brass=0xc78548, gold=0xffd787

// Flush stone medallions. Nested lozenges at the compass points open into
// a flower on the outer rim; the centres stay quiet for the cast.
function mosaic(stone:Craft,metal:Craft,x:number,y:number,z:number,r:number){
  const pt=(a:number,d:number)=>around(a,r*d,y,x,z)
  function band(b:Craft,inner:number,outer:number,color:number){
    for(let j=0;j<72;j++){
      const a=j*TAU/72,next=(j+1)*TAU/72
      const k=b.positions.length/3
      const c=tint(color,.95+.05*sin(13*j+inner))
      for(const p of [pt(a,inner),pt(a,outer),pt(next,outer),pt(next,inner)])b.vertex(...p,c)
      if(inner===0)b.indices.push(k,k+1,k+2)
      else b.quad(k,k+1,k+2,k+3)
    }
  }
  band(stone,0,.6,0xa09bb4)
  band(stone,.6,.78,basalt)
  band(stone,.78,.96,ink)
  band(stone,.96,1,pearl)
  for(const d of [.26,.6,.78,.96])band(metal,d-.006,d+.006,gold)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    for(const s of [-1,1]){
      const k=metal.positions.length/3
      for(const [d,delta] of [[.43,0],[.74,.11],[.86,0],[.74,.066]])
        metal.vertex(...pt(a+s*delta,d),gold)
      if(s===1)metal.quad(k+3,k+2,k+1,k)
      else metal.quad(k,k+1,k+2,k+3)
    }
    for(let j=0;j<6;j++){
      const b=a+j*TAU/72,k=metal.positions.length/3
      metal.vertex(...pt(b,j?.83:.77),brass)
      metal.vertex(...pt(b+.028,.88),gold)
      metal.vertex(...pt(b,.949),gold)
      metal.vertex(...pt(b-.028,.88),gold)
      metal.quad(k+3,k+2,k+1,k)
    }
  }
}

function lantern(b:Craft,l:Craft,x:number,y:number,z:number,h:number){
  b.stack(x,z,[[y-1,.62,ink],[y+.16,.62,basalt],[y+.23,.52,gold],[y+.3,.45,ink],
    [y+h*.62,.26,pearl],[y+h*.64,.34,brass],[y+h*.71,.43,ink],
    [y+h*.75,.39,gold],[y+h*.76,.001,brass]],8)
  for(let i=0;i<4;i++){
    const a=TAU*(i+.5)/4
    b.beam(around(a,.39,y+.33,x,z),around(a,.27,y+.61*h,x,z),.047,brass,.036,4)
    b.beam(around(a,.34,y+.7*h,x,z),around(a,.53,y+h,x,z),.082,gold,.003,5)
  }
  l.jewel([x,y+.89*h,z],.195,.39*h,0xffefb7,5)
}

// Each bloom has a folded whorl with a gold throat and two narrow leaves.
function lily(b:Craft,x:number,y:number,z:number,h:number,a:number){
  const dx=.26*h*sin(a),dz=.26*h*cos(a)
  b.beam([x,y-.09,z],[x+dx,y+h,z+dz],.021,0x41635e,.012,3)
  for(const s of [-1,1]){
    const k=b.positions.length/3
    b.vertex(x,y-.06,z,0x394363)
    b.vertex(x-dz*.53,y+h*.46,z+dx*.53,0x5c9894)
    b.vertex(x+dx*s*1.9,y+h*.78,z+dz*s*1.9,0x96d6ca)
    b.vertex(x+dz*.53,y+h*.46,z-dx*.53,0x5c9894)
    b.quad(k,k+1,k+2,k+3)
  }
  const center:Point=[x+dx,y+h,z+dz]
  for(let i=0;i<5;i++){
    const angle=a+i*TAU/5,k=b.positions.length/3
    b.vertex(...center,0xffbb45)
    for(const [da,d,rise] of [[-.61,.24,.14],[0,.43,.24],[.61,.24,.14]])
      b.vertex(...around(angle+da,d*h,y+h*(1+rise),x+dx,z+dz),0xfffaff)
    b.quad(k+3,k+2,k+1,k)
  }
}

// Inclined fracture planes across neighbouring basalt columns. The gilded
// layer remains continuous across each cluster even where the tops broke off.
const ledges=[
  [-29,-13,4.8],[-11,31,2.55],[13,30,3.2],[34,10,4.1],[6,-21,2.25],[27,-24,3.2],[-25,25,2.9],
]
export const ledgeClearings=ledges.map(([x,z]):[number,number,number]=>[x,z,3.4])

function outcrops(land:Land,walls:Wall[]){
  const rand=random(land.seed+96),rock=new Craft()
  for(const [x,z,h] of ledges){
    const base=land.ground(x,z),phase=rand(0,TAU)
    for(let i=0;i<6;i++){
      const a=phase+i*TAU/5
      const [u,,v]=around(a,i?1.66:0,0,x,z)
      const r=i?rand(.61,.93):1.23,top=i?h*rand(.31,.86):h
      const slice=rand(.18,.28)*h
      const profile=[[-2,1.03,ink],[slice-.05,.93,basalt],[slice,.95,gold],
        [slice+.09,.94,brass],[slice+.11,.91,ink],[top-.14,.85,0x797387],[top,.73,0xbab1b5],[top,.001,pearl]]
      const edges=Array.from({length:6},()=>rand(.78,1.19))
      rock.rings(profile.length-1,6,(t,f,angle)=>{
        const [y,w]=profile[Math.round(t*(profile.length-1))]
        const [dx,,dz]=around(a+angle,r*w*edges[Math.round(f*6)],0)
        return [u+dx,base+y+.29*dx*sin(phase)+.34*dz*cos(phase),v+dz]
      },(_x,_y,_z,t,f)=>tint(profile[Math.round(t*(profile.length-1))][2],.87+.17*cos(f*TAU*3)))
      walls.push({x:u,y:base+(top-2)*.5,z:v,width:r*1.72,height:top+2,depth:r*1.72,round:true})
    }
  }
  return rock.mesh(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.87}))
}

export function terrace(land:Land,walls:Wall[]){
  const b=new Craft(),light=new Craft(),stone=new Craft(),metal=new Craft(),petals=new Craft()
  const rand=random(land.seed+7)
  for(const [x,z,r] of [[0,18,4.99],[14,-30,6.28],[33,-6,2.79]]){
    mosaic(stone,metal,x,land.ground(x,z),z,r)
    for(let j=0;j<9;j++){
      const a=rand(0,TAU)
      for(let i=0;i<7;i++){
        const [u,,v]=around(a+rand(-.2,.2),r+rand(.12,1),0,x,z)
        lily(petals,u,land.ground(u,v),v,rand(.21,.51),rand(0,TAU))
      }
    }
  }
  for(const [x,z,h] of [[-4.4,28,2.7],[5.7,28,2.7],[-3.9,12.55,3.4],[3.9,12.55,3.4],
    [-11,19.5,2.3],[-27,1,2.6],[24,6,2.9],[34,-11,2.4],[20,-25,2.3],
    [-22,-17,4.2],[-2,-17,4.2],[-21,-34,5.8],[-5.5,-38.8,5.8]]){
    const y=land.ground(x,z)
    lantern(b,light,x,y,z,h)
    walls.push({x,y:y+h*.5-.5,z,width:1,depth:1,height:h+1,round:true})
    for(let i=0;i<9;i++){
      const [u,,v]=around(rand(0,TAU),rand(.67,1.54),0,x,z)
      lily(petals,u,land.ground(u,v),v,rand(.24,.48),rand(0,TAU))
    }
  }

  // Dark fissures and their much narrower streams of gold follow the relief.
  // Share the endpoints between segments so even sharp bends stay closed.
  const cracks=new Craft(),veins=new Craft()
  function scar(x:number,z:number,a:number,n:number,wide:number){
    const base=cracks.positions.length/3
    const branches:Point[]=[]
    for(let i=0;i<=n;i++){
      const angle=a+rand(-.67,.67)
      const u=x+.49*sin(angle),v=z+.49*cos(angle)
      const w=wide*(1-.93*i/n)
      const k=base+2*i
      for(const s of [-1,1]){
        const dx=s*w*cos(angle),dz=-s*w*sin(angle)
        cracks.vertex(x+dx,land.ground(x+dx,z+dz)+.023,z+dz,ink)
        veins.vertex(x+dx*.25,land.ground(x+dx*.25,z+dz*.25)+.033,z+dz*.25,gold)
      }
      if(i){
        cracks.quad(k-2,k,k+1,k-1)
        veins.quad(k-2,k,k+1,k-1)
      }
      if(i%7===3&&wide>.1)branches.push([x,z,a+(i%2?1:-1)])
      x=u;z=v
    }
    for(const [u,v,angle] of branches)scar(u,v,angle,7,.076)
  }
  for(const [x,z,angle] of [[-5,31,2.04],[-5,18,-1.28],[3,13,2.28],[10,15,1.56],
    [-24,13,-.64],[-16,3,2.59],[-29,-14,.7],[3,-18,1.17],[17,-24,.45],[26,-2,2.34],
    [7,-31,-1.61],[-32,12,1.95]])scar(x,z,angle,21,.16)

  const prop=assemble({shape:b},{shape:light,glow:true},{shape:stone,layer:1},
    {shape:metal,layer:2},{shape:cracks,layer:1},{shape:veins,layer:2,glow:true})
  prop.root.name='曙光花庭'
  prop.root.add(outcrops(land,walls),petals.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),false))
  return prop
}
