import { foreground } from './foreground.ts'
import type { CanopyShade } from './canopyShade.ts'
import { clipPatches, PatchBuilder } from './visibility.ts'
import * as T from 'three'
import { naturalSurface } from './pigment.ts'
import { MeshBuilder, tint, type Point } from '../art/mesh.ts'
import { clamp, mix, noise, random, smooth, TAU } from '../engine/math.ts'
import { sunward } from './skyline.ts'
import type { Climate } from './sky.ts'
import { trail, type Land, type Wall } from './valley.ts'

import { BlossomFall } from './petalDrift.ts'
import { Sprays } from './leaves.ts'
import { bough, broadleafTrunk } from './limbs.ts'

export function grove(land:Land,c:Climate,walls:Wall[],clock:{value:number},reflected:MeshBuilder,quality:()=>number,shade:CanopyShade) {
  const root = new T.Group(),r=random(land.seed+444)
  const branches=new MeshBuilder(),canopy=new Sprays(),conifers=new Sprays()
  const forks:{first:number,last:number,point:Point}[]=[]
  const limbs=new PatchBuilder(branches,5)
  const bark = land.id===4?0x504749:0x614231
  const blossom=new BlossomFall(land)
  const pineColor=new T.Color(c.low).lerp(new T.Color(c.grass),.23)
  function tree(x:number,z:number,height:number,color:number,lean:number){
    const y=land.ground(x,z),h=height,width=h*.035
    if(land.bank(x,z)<18){
      reflected.beam([x,y-.34,z],[x+lean*.35,y+h*.6,z],width*1.3,bark,width*.66,5)
      reflected.oval([x+lean*.7,y+.678*h,z],[h*.46,h*.271,h*.413],color,undefined,7)
    }
    const flowering=color===0xff9eab||color===0xff9789||color===0xffb2ae
    if(flowering)blossom.under(x,z,h)
    const bends=r(-.45,.45)
    const trunk:Point[]=[
      [x,y,z],[x-.14*lean,y+.129*h,z+bends*.14],
      [x-.07*lean+bends*.32,y+.22*h,z+bends],
      [x+.21*lean,y+.328*h,z+bends*.72],
      [x+.24*lean-bends*.44,y+.435*h,z-bends*.38],
      [x+.53*lean,y+.545*h,z-bends*.59],
    ]
    // Keep the trunk and primary forks visible right out to the horizon.
    // Root hairs and little twigs become subpixel details behind the leaves.
    const far:number[]=[]
    broadleafTrunk(branches,far,trunk,width,bark,land.ground,r)
    const weight=Math.sign(lean)*r(.56,1.2)
    const center=r(.02,.23)
    for(let i=0;i<9;i++){
      const a=i*2.397+center+r(-.16,.16)
      const dx=Math.sin(a),dz=Math.cos(a)
      const d=(i===8?.062:r(.245,.418))*(1-(i%4)*.063)
      const elevation=.84-d*.798+i*.009+r(-.032,.065)
      const tx=x+dx*h*d+lean*.702,ty=y+h*elevation,tz=z+dz*h*d
      shade.crown(tx,ty,tz,h*.297,i===8?.61:.48)
      const fork=trunk[i<3?3:i<6?4:5]
      const w=width*r(.32,.61)*(1-i*.024)
      const arm:Point=[mix(fork[0],tx,.336)+weight*.14,mix(fork[1],ty,.42),mix(fork[2],tz,.267)]
      const end:Point=[mix(fork[0],tx,.72),mix(fork[1],ty,.65),mix(fork[2],tz,.731)]
      const first=branches.positions.length/3
      bough(branches,far,fork,arm,end,w,bark)
      for(let k=0;k<4;k++){
        const ray=a+(k-1.6)*1.17
        const off=k===0?0:r(.072,.181)*h
        const bx=tx+Math.sin(ray)*off,bz=tz+Math.cos(ray)*off
        const by=ty+(k===0?0:r(-.072,.12)*h)
        const tip:Point=[bx,by,bz]
        const bend:Point=[mix(end[0],bx,.55),mix(end[1],by,.33)+r(-.2,.28),mix(end[2],bz,.655)]
        if(k===0||k===2)branches.beam(end,bend,w*.48,tint(bark,.852),w*.31,4)
        if(k===0||k===2)branches.beam(bend,tip,w*.317,tint(bark,.912),.017,4)
        const value=r(.627,1.12)+1.37*((by-y)/h-.56)
        const base=tint(color,Math.max(.37,value))
        if(flowering){
          base.lerp(new T.Color(0xffe8cd),Math.max(0,(by-y)/h-.54)*r(.18,.91))
          base.multiplyScalar(1.13)
        }
        if(land.id===0||land.id===1){
          // Shade a whole bough before lighting the individual leaves.
          // The low, leeward clusters see mostly sky through the crown.
          const reach=(bx-x-lean*.7)*sunward.x+(bz-z)*sunward.z
          const sun=smooth(.37,.82,(by-y+.65*reach)/h)
          base.r*=mix(.23,1.13,sun)
          base.g*=mix(.38,1.04,sun)
          base.b*=mix(.58,.97,sun)
        }
        const s=h*r(.126,.223)*(i===8?1.242:1.)
        for(let j=0;j<3;j++){
          const spin=ray+.74+j*1.047
          canopy.card(bx,by,bz,spin,s*r(1.08,1.34),s*r(.78,1.14),base,s*r(-.71,.61),ray,.64)
        }
        if(k===0||i%2===1){
          const ex=bx+Math.sin(ray)*s*.79,ez=bz+Math.cos(ray)*s*.79
          const ey=by+r(-.35,.3)*s
          if(k===0)branches.beam(bend,[ex,ey,ez],w*.189,bark,.01,4)
          canopy.card(ex,ey,ez,ray+1.41,s*.89,s*.732,base,s*r(-.333,.25),ray,.88)
        }
      }
      // The outer half of the curve can reach the lens with the trunk
      // still several metres away. Include every twig on this fork.
      if(land.id===0)forks.push({first,last:branches.positions.length/3,point:[
        mix(arm[0],end[0],.55),mix(arm[1],end[1],.55),mix(arm[2],end[2],.55),
      ]})
    }
    limbs.add(x,z,far)
    walls.push({x,z,y:y+h*.29,width:width*2.86,depth:width*2.86,height:h*.84,round:true,trunk:true})
  }
  function pine(x:number,z:number,h:number,far=false){
    const y=land.ground(x,z), w=h*r(.28,.411)
    const warm=clamp(.41+.42*noise(x*.18,z*.15))
    const col=pineColor.clone().multiplyScalar(r(.65,1.13)).lerp(new T.Color(0x768736),warm*.72)
    if(land.id===4)col.lerp(new T.Color(0xdefaff),r(.38,.84))
    const a=r(0,TAU)
    if(far&&land.bank(x,z)<4.74&&Math.abs(land.ground(x,z+.31)-land.ground(x,z-.31))>.56)return
    // The interior pines have shed their lowest branches in the shade
    // of the giants. Lift the skirt off the path, keeping the same leader.
    const tall=land.id===1&&!far
    const lift=tall?.128:0
    for(let j=0;j<(far?2:3);j++)
      conifers.card(x,y+h*(.478+lift),z,a+j*Math.PI/(far?2:3),w*(tall?.8:1),h*(.526-lift),col,0,a+j*.917,.39)
    const steep=Math.abs(land.ground(x+.32,z)-land.ground(x-.32,z))+Math.abs(land.ground(x,z+.32)-land.ground(x,z-.32))>.69
    if(far&&steep)branches.pillar([x,y+h*.09,z],h*.024,h*.014,h*.694,bark,4)
    if(!far){
      shade.crown(x,y+(.407+lift)*h,z,w*(tall?.75:.923),.668)
      shade.crown(x,y+.722*h,z,w*.599,.558)
      branches.pillar([x,y+h*.24,z],h*(tall?.043:.031),h*.009,h*.71,bark,6)
      walls.push({x,z,y:y+h*.37,width:h*.079,height:h*.86,depth:h*.079,round:true})
    }
    limbs.add(x,z)
  }
  if(land.id===0){
    const framed: [number,number,number,number,number][]=[
      [-7.43,25.67,10.68,0x91b63c,.793],[9.14,25.41,10.63,0xff9eab,1.4],
      [-11,11.5,6.5,0xb9cc5c,1.22],[13.54,14.56,5.86,0x79ae42,.93],
      [-18,-5.1,8,0xffb2ae,-1.5],[-1,-21.6,7.52,0x8bb036,.48],[20.76,-2.46,8.61,0x9abd48,1],
      [18,-6.7,6.6,0xeead47,.2],[-8.73,-4.53,6.83,0xff9789,.95],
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
  if(land.id===0)for(let i=0;i<807;i++){
    const a=r(0,TAU),d=r(45.21,61)
    const x=d*Math.sin(a),z=d*Math.cos(a)
    if(land.bank(x,z)<2.1||noise(x*.086,z*.086)<-.42||land.clear(x,z,.7))continue
    pine(x,z,r(2.17,6.76),true)
  }
  if(land.id===0){
    const bushes=random(7816)
    function shrub(x:number,z:number,size:number,flower=false) {
      const y=land.ground(x,z)
      if(y<=land.water+.018)return
      const shade=new T.Color(0x3f6937).lerp(new T.Color(0xb4c24b),bushes(.083,.617))
      for(let j=0;j<6;j++){
        const a=j*2.4
        const d=size*bushes(.18,.62)
        const ox=x+Math.sin(a)*d,oz=z+Math.cos(a)*d
        const u=land.ground(ox,oz)
        const h=size*bushes(.31,.55)
        const c=flower&&j===4?new T.Color(0xf79876):tint(shade,bushes(.69,1.18))
        const w=size*bushes(.49,.76)
        for(const angle of [a,a+1.45])canopy.card(ox,u+.367*h,oz,angle,w,h,c,-h*.395,a,.473)
      }
    }
    for(const [x,z,s] of [[-11.39,18.8,1.26],[-11.8,14.41,.99],[8.6,-4.47,1.23],[10.7,-4.81,.89],
      [14.05,-5.33,1.48],[13.2,-6.14,.96],[-6.37,-6.4,.83],[-9.3,-5.64,.86],
      [2.6,-16.63,1.1],[6.7,-16.82,1.28],[-7.1,-14.96,.96],[-3.7,-15.35,.85],
      [9.91,23.68,1.43],[11.42,24.62,.94],[-6.71,25.29,1.57],[-7.92,24.43,1.07]])shrub(x,z,s,true)
    for(const wall of walls){
      if(!wall.round||wall.width<1.3||wall.height>4.34)continue
      const a=bushes(0,TAU)
      shrub(wall.x+Math.sin(a)*wall.width*.51,wall.z+Math.cos(a)*wall.width*.51,bushes(.62,1.57))
    }
  }
  // In the valley the far bank is visible all the way from the opening
  // ridge. Stagger small stands along its contour, leaving breaks at the
  // bridge, the bells and the ford. Keep the same cards through grass LOD.
  if(land.id===0||land.id===1){
    const rng=random(land.seed+1867),forest=land.id===1
    const cool=new T.Color(forest?0x105649:0x245736)
    const warm=new T.Color(forest?0x85ad45:0xa9bd48)
    function thicket(x:number,z:number,s:number){
      const y=land.ground(x,z)
      if(y<land.water-.08||trail(land.roads,x,z)<.24+s*.48)return
      const paint=cool.clone().lerp(warm,rng(.04,forest?.26:.39))
      shade.crown(x,y+s*.58,z,s*.94,.92)
      for(let i=0;i<5;i++){
        const a=2.4*i+x,d=i?rng(.32,.98)*s:0
        const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d
        const foot=land.ground(u,v)
        if(foot<land.water-.13)continue
        const h=s*rng(.35,.66)*(i?1:1.37),w=s*rng(.52,.87)
        const dye=tint(paint,rng(.65,1.24)*(i?1:1.23))
        for(const side of [a,a+1.47])canopy.card(u,foot+h*.35,v,side,w,h,dye,-h*.44,a,.57)
      }
    }
    const stands=forest?[
      [-4.8,32.4,1.08],[-4,29.8,.84],[4.6,30.7,1.21],[3.6,27,.86],
      [-4.7,19,1.43],[4.9,18.8,1.28],[-17.4,18.9,1.7],[-12.2,18,.98],
      [-27.8,22.9,1.43],[-13.3,-3.2,1.3],[-17.6,-1.8,1.56],[2.4,-8.7,1.62],
      [4.6,-10.4,1.28],[20,9.5,1.45],[18,10.7,1.27],[20,-3.4,1.88],
    ]:[
      [-9.5,24.1,1.24],[-6.2,23.2,.85],[-9.6,12.4,1.38],[-12.8,11.2,1.22],
      [10.5,24.1,1.57],[8.34,24.6,1.1],[12.41,14.32,1.13],[15.43,14.8,1.5],
      [-14,-5.2,1.53],[-18,-3.7,1.33],[-10.45,-4.27,1.09],[-7.72,-3.91,.88],
      [7.84,-3.21,.97],[10.5,-3.73,1.32],[12.62,-3.64,.92],[15.2,-4.61,1.41],
      [16.6,-6.87,1.67],[18.7,-5.71,1.42],[19.85,-2.36,1.18],[22.32,-2,1.52],
      [-2.29,-20.73,1.36],[-.45,-19.41,1.68],[1.67,-18.9,.89],[8.7,-19,1.16],
    ]
    for(const [x,z,s] of stands)thicket(x,z,s)
    // Follow both shores by elevation. The forest's launch cliff and the
    // flatter village shallows have very different slopes at the same depth.
    for(let x=-36;x<36;x+=rng(.65,1.71)){
      if(Math.abs(x)<3.2||forest&&(Math.abs(x+6)<2.9||Math.abs(x-10)<3))continue
      for(let z=-10;z<17;z+=.55){
        if(land.bank(x,z)>2)continue
        const y=land.ground(x,z)
        if(y<.03||y>.58||noise(x*.27,z*.22)<-.27||rng()<.39)continue
        thicket(x,z,rng(.45,1.02))
      }
    }
  }
  if(branches.positions.length){
    const wood=branches.mesh(naturalSurface('bark'))
    if(forks.length){
      // Pack centimetres. Zero marks solid trunks, roots and pines.
      const anchors=new T.BufferAttribute(new Int16Array(branches.positions.length),3)
      for(const {first,last,point:[x,y,z]} of forks)
        for(let i=first;i<last;i++)anchors.setXYZ(i,x*100,y*100,z*100)
      wood.geometry.setAttribute('fork',anchors)
      foreground(wood.material,'attribute vec3 fork;\n',`
        coverage=1.;
        if(fork!=vec3(0.)){
          vec3 delta=(modelViewMatrix*vec4(fork*.01,1.)).xyz;
          coverage=smoothstep(6.25,10.24,dot(delta,delta));
          // All vertices agree. Clip the fully hidden fork before rasterization.
          if(coverage==0.)gl_Position=vec4(0.,0.,2.,1.);
        }
      `)
    }
    wood.name='Trunks and limbs'
    root.add(limbs.finish(wood,()=>14+quality()*7))
  }
  if(canopy.vertices.length)root.add(clipPatches(canopy.finish(false,clock),10,.7))
  if(conifers.vertices.length)root.add(clipPatches(conifers.finish(true,clock),10,.7))
  if(land.id===0)root.add(blossom.mesh(clock))
  return root
}
