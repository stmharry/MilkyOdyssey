import * as T from 'three'
import { Craft, assemble, around, cos, sin, TAU, random, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import type { Prop } from '../../../art/contracts.ts'
import { pigment, relief } from '../../pigment.ts'
import type { Land, Wall } from '../../valley.ts'

const ink=0x39375c, basalt=0x625e7c, pearl=0xc9bed0, brass=0xc78548, gold=0xffd787

// Keep the grain attached to the rotating metalwork. Choose a projection
// per face so the long facets of the spires never stretch into streaks.
export function patinate(prop:Prop){
  prop.root.traverse(o=>{
    if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return
    o.material.onBeforeCompile=shader=>{
      shader.uniforms.slate={value:pigment.slate}
      shader.vertexShader='varying vec3 stoneP;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        stoneP=.31*position;
      `)
      shader.fragmentShader=relief+'uniform sampler2D slate; varying vec3 stoneP;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 axis=abs(cross(dFdx(stoneP),dFdy(stoneP)));
          vec2 cut=axis.y>max(axis.x,axis.z)?stoneP.xz:axis.x>axis.z?stoneP.zy:stoneP.xy;
          float wear=clamp(tone(texture2D(slate,cut).rgb)-.431,-.26,.28);
          wear*=.59+.41*smoothstep(1.6,5.2,vViewPosition.z);
          vec3 base=diffuseColor.rgb;
          float gilt=smoothstep(.05,.28,base.r-base.b);
          diffuseColor.rgb*=1.+wear*mix(1.95,.86,gilt);
          diffuseColor.rgb+=gilt*vec3(.13,.082,.012);
        `)
        .replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,.55,gilt)+wear*.18;
        `)
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          normal=emboss(normal,-vViewPosition,wear*mix(.031,.007,gilt));
        `)
    }
  })
  return prop
}

// Flush stone medallions. Nested lozenges at the compass points open into
// a flower on the outer rim; the centres stay quiet for the cast.
function mosaic(stone:Craft,metal:Craft,x:number,y:number,z:number,r:number){
  const pt=(a:number,d:number)=>around(a,r*d,y,x,z)
  function band(b:Craft,inner:number,outer:number,color:number){
    for(let j=0;j<72;j++){
      const a=j*TAU/72,next=(j+1)*TAU/72
      const k=b.positions.length/3
      // Broad stone sectors sit a little below the burnished outer lip.
      const tile=stone===b?Math.floor(j/3):j
      const c=tint(color,.95+.11*sin(13*tile+inner*7))
      const shade=tint(c,stone===b?.68:.52)
      b.vertex(...pt(a,inner),shade)
      b.vertex(...pt(a,outer),c)
      b.vertex(...pt(next,outer),c)
      b.vertex(...pt(next,inner),shade)
      if(inner===0)b.indices.push(k,k+1,k+2)
      else b.quad(k,k+1,k+2,k+3)
    }
  }
  band(stone,0,.26,0x696583)
  band(stone,.26,.6,0x989ab2)
  band(stone,.6,.78,0x416377)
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
  const rows=[
    [y-1,.62,ink],[y+.14,.62,basalt],[y+.21,.57,0xe3c9ac],[y+.24,.48,brass],
    [y+.31,.48,gold],[y+.35,.39,ink],[y+.43,.41,0x779697],
    [y+h*.54,.25,0xeee1d4],[y+h*.59,.26,pearl],[y+h*.61,.33,brass],
    [y+h*.63,.34,gold],[y+h*.655,.32,ink],[y+h*.71,.44,0x497679],
    [y+h*.74,.46,gold],[y+h*.76,.001,brass],
  ]
  b.rings(rows.length-1,8,(t,_,a)=>{
    const [height,r]=rows[Math.round(t*(rows.length-1))]
    return around(a,r,height,x,z)
  },(_x,_y,_z,t,u)=>{
    const j=Math.round(t*(rows.length-1))
    if(j>=6&&j<=8&&Math.round(u*8)%2)return ink
    return tint(rows[j][2],j===12?1.71:j===14?1.96:1)
  })
  // Repoussé leaves grow out of the foot. The crease catches the low sun.
  for(let i=0;i<4;i++){
    const a=TAU*i/4,k=b.positions.length/3
    b.vertex(...around(a,.46,y+.31,x,z),brass)
    b.vertex(...around(a-.41,.33,y+.21*h,x,z),0x43827c)
    b.vertex(...around(a,.266,y+.48*h,x,z),gold)
    b.vertex(...around(a+.41,.33,y+.21*h,x,z),0x43827c)
    b.vertex(...around(a,.49,y+.25*h,x,z),gold)
    for(let j=0;j<4;j++)b.indices.push(k+4,k+(j+1)%4,k+j)
    b.beam(around(a,.37,y+.7*h,x,z),around(a,.53,y+h,x,z),.082,gold,.003,5)
  }
  // The light warms the lips of the socket and falls off at the tip.
  const lens=[[.712,.001,0xff922d],[.842,.205,0xffcc66],[.89,.18,0xffffee],[1.085,.001,0xffe3a0]]
  l.rings(3,6,(t,_,a)=>{
    const [level,r]=lens[Math.round(t*3)]
    return around(a,r,y+h*level,x,z)
  },(_,__,___,t)=>lens[Math.round(t*3)][2])
}

// One soft pool of light per lantern, without the four-point flare
// reserved for collectibles. Fade near the lens during a close pass.
function lamplight(centres:Point[]){
  const xyz:number[]=[],offset:number[]=[],indices:number[]=[]
  for(const p of centres){
    const k=xyz.length/3
    for(const corner of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      xyz.push(...p)
      offset.push(...corner)
    }
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(offset,2))
  geo.computeBoundingSphere()
  geo.boundingSphere!.radius+=1.21*Math.SQRT2
  return new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 corner; varying float fade;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        fade=smoothstep(1.,4.,-p.z);
        corner=uv;
        p.xy+=uv*1.21;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec2 corner; varying float fade;
      void main(){
        float beam=max(0.,1.-length(corner));
        gl_FragColor=vec4(1.,.56,.16,fade*.49*beam*beam*beam);
      }`,
  }))
}

// Each bloom has a folded whorl with a gold throat and two narrow leaves.
function lily(b:Craft,x:number,y:number,z:number,h:number,a:number){
  const dx=.26*h*sin(a),dz=.26*h*cos(a)
  b.rings(1,3,(t,_,angle)=>around(angle,t?.012:.021,t?y+h:y-.09,x+t*dx,z+t*dz),0x41635e)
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

// Part of the orrery's old scale still breaks the surface. Each run of
// stones has settled at a different angle. Keep the middle open for sky.
function sunkenDial(b:Craft,water:number){
  const step=TAU/36
  const profile=[
    [.43,-.27,ink],[.43,-.061,0x407677],[.36,0,0xe3c29f],[.28,0,brass],
    [.24,0,gold],[.19,-.009,ink],[-.22,-.009,0x416775],[-.33,0,pearl],[-.4,-.04,basalt],[-.4,-.27,ink],
  ]
  for(const [from,to,r,tilt] of [[2,11,4.94,.022],[14,19,5.2,-.036],[22,30,4.73,.017]]){
    for(let i=from;i<=to;i++){
      const a=i*step,hour=i%3===0
      const y=water+.069+tilt*(i-(from+to)/2)
      const k=b.positions.length/3
      for(const [d,dy,color] of profile){
        for(const s of [-1,1]){
          b.vertex(...around(a+s*step*.476,r+d,y+dy+s*tilt*.48,20,-7),tint(color,.98+.12*sin(i*4)))
        }
      }
      for(let j=k;j<k+2*(profile.length-1);j+=2)b.quad(j,j+1,j+3,j+2)
      for(let j=k+2;j<k+2*(profile.length-1);j+=2){
        b.indices.push(k,j,j+2,k+1,j+3,j+1)
      }
      b.box(around(a,r-.03,y,20,-7),[hour?.14:.063,.055,hour?.66:.21],hour?gold:0xafada2,[0,a,0])
    }
  }
}

// Water lilies collect against the broken edge and in the quieter coves.
function pools(land:Land,petals:Craft){
  const rand=random(land.seed+101)
  for(const [x,z] of [[24.5,-4],[22,-12.25],[14,-8.2],[17,-3.6],[26,-9],[3,4],[-2.8,5],[-1,-4.5]]){
    for(let i=0;i<7;i++){
      const a=i*2.4+rand(-.18,.18),d=.44*Math.sqrt(i)
      const [u,,v]=around(a,d,0,x,z)
      if(land.ground(u,v)>land.water-.14)continue
      const y=land.water+rand(.037,.054),r=i?rand(.14,.31):.43
      const k=petals.positions.length/3
      petals.vertex(u,y,v,0x25475d)
      for(let j=0;j<=9;j++){
        const angle=a+j*(TAU-.48)/9
        petals.vertex(...around(angle,r,y+rand(.006,.046),u,v),j%2?0x438886:0x73b5a6)
        if(j)petals.indices.push(k,k+j,k+j+1)
      }
      if(i===0)lily(petals,u,y-.29,v,.47,a)
    }
  }
}

// Clumps of folded leaves in the damp pockets of the two shores.
// Their roots sink into the bank rather than resting on the water plane.
function rushes(land:Land,b:Craft){
  const rand=random(land.seed+917)
  for(const [x,z,rx,rz] of [[20,-7,8.7,7.1],[0,2,4.49,7.65]]){
    for(let i=0;i<15;i++){
      const bearing=rand(0,TAU),height=rand(.26,.63)
      for(let j=0;j<8;j++){
        const a=bearing+rand(-.17,.17),d=rand(.98,1.32)
        const u=x+rx*d*sin(a),v=z+rz*d*cos(a),y=land.ground(u,v)
        if(y<land.water-.11||y>land.water+.85||land.clear(u,v,.3))continue
        for(let n=0;n<5;n++){
          const k=b.positions.length/3,t=n*2.4+i,h=height*rand(.54,1.18)
          const dx=sin(t)*h,dz=cos(t)*h
          b.vertex(u,y-.12,v,0x162943)
          b.vertex(u+.16*dx-.104*dz,y+.46*h,v+.16*dz+.104*dx,0x3d8584)
          b.vertex(u+.16*dx+.104*dz,y+.46*h,v+.16*dz-.104*dx,0x2d616a)
          b.vertex(u+.53*dx,y+h,v+.53*dz,n?0x97c9ab:0xe4c97d)
          b.indices.push(k,k+1,k+2,k+1,k+3,k+2)
        }
      }
    }
  }
}

export const clockSites=[[-21,7,'monument'],[-34,17,'ruin'],[30,22,'ruin']] as const

// Small drifts in the shelter of the plinths. Leave the approach to
// the western dewdrop open and let the masonry show between clumps.
function clockFlowers(land:Land,petals:Craft){
  const rand=random(land.seed+67)
  for(const [x,z,kind] of clockSites){
    const tower=kind==='monument'
    for(const angle of tower?[0,1,2,3,5,7,9,11,15]:[1,7,12]){
      for(let i=0;i<5;i++){
        const a=angle*TAU/16+rand(-.11,.11)
        const r=(tower?6.13:2.29)+rand(0,.54)
        const [u,,v]=around(a,r,0,x,z)
        lily(petals,u,land.ground(u,v),v,rand(.29,.64),rand(0,TAU))
      }
    }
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
      const seam=Math.min(slice,top-.3)
      const profile=[[-2,1.03,ink],[seam-.17,.94,basalt],[seam-.055,.9,0x497579],
        [seam,.95,gold],[seam+.09,.94,brass],[seam+.11,.87,ink],
        [seam+(top-seam)*.53,.92,0x565e77],
        [top-.13,.85,0x9f8c91],[top-.034,.72,0xd0b7a3],[top,.65,0xdbcec4],[top,.001,pearl]]
      const edges=Array.from({length:6},()=>rand(.78,1.19))
      rock.rings(profile.length-1,6,(t,f,angle)=>{
        const [y,w]=profile[Math.round(t*(profile.length-1))]
        const grain=sin(3*angle+a*7)
        const chip=t>.56?(t-.56)*.45*grain:0
        const [dx,,dz]=around(a+angle,r*w*edges[Math.round(f*6)]*(1+chip),0)
        return [u+dx,base+y+.29*dx*sin(phase)+.34*dz*cos(phase)+chip*w,v+dz]
      },(_x,_y,_z,t,f)=>tint(profile[Math.round(t*(profile.length-1))][2],.93+.19*cos(f*TAU*3+a)+.09*sin(f*TAU*2+t)))
      walls.push({x:u,y:base+(top-2)*.5,z:v,width:r*1.72,height:top+2,depth:r*1.72,round:true})
    }
  }
  return rock.mesh(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.87}))
}

export function terrace(land:Land,walls:Wall[]){
  const b=new Craft(),light=new Craft(),stone=new Craft(),metal=new Craft(),petals=new Craft()
  const rand=random(land.seed+7),lamps:Point[]=[]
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
    lamps.push([x,y+.87*h,z])
    walls.push({x,y:y+h*.5-.5,z,width:1,depth:1,height:h+1,round:true})
    for(let i=0;i<9;i++){
      const [u,,v]=around(rand(0,TAU),rand(.67,1.54),0,x,z)
      lily(petals,u,land.ground(u,v),v,rand(.24,.48),rand(0,TAU))
    }
  }

  sunkenDial(b,land.water)
  pools(land,petals)
  rushes(land,petals)
  clockFlowers(land,petals)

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
  prop.root.add(lamplight(lamps),outcrops(land,walls),petals.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),false))
  return prop
}
