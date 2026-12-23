import * as T from 'three'
import { MeshBuilder, tint, type Paint, type Point } from '../../art/mesh.ts'
import { random, TAU } from '../../engine/math.ts'
import type { Climate } from '../sky.ts'
import { trail, type Land } from '../valley.ts'

type Random = ReturnType<typeof random>
const { sin, cos } = Math
const colors = [
  [0xffaf99,0xd83938,0x872c21], [0xd9cafe,0x6142ce,0xffba36],
  [0xfffcec,0xffdbc9,0xffae21], [0xffdc67,0xf68e18,0x8c481f],
]

// A batch keeps whole patches at each quality cutoff. Positive flex is height
// above a root, negative flex marks floating leaves, zero fixes stems and caps.
class Bed extends MeshBuilder {
  flex:number[]=[]
  ends:number[]=[]
  glow:number[]=[]
  mark(y?:number, floating=false) {
    while(this.flex.length<this.positions.length/3){
      const h=this.positions[3*this.flex.length+1]
      this.flex.push(floating?-1:y===undefined?0:Math.max(0,h-y))
    }
  }
  // An arched ribbon, narrowing to a point.
  leaf(x:number,y:number,z:number,a:number,h:number,l:number,w:number,base:Paint,tip:Paint) {
    const dx=sin(a), dz=cos(a), n=this.positions.length/3
    for(let j=0;j<2;j++){
      const d=j*l*.33, b=w*(j?1:.54)
      for(const s of [-1,1])this.vertex(x+dx*d+dz*b*s,y+h*j*.71,z+dz*d-dx*b*s,
        j?new T.Color(base).lerp(new T.Color(tip),.54):base)
    }
    this.vertex(x+dx*l,y+h,z+dz*l,tip)
    this.quad(n,n+1,n+3,n+2)
    this.indices.push(n+2,n+3,n+4)
  }
  stem(x:number,y:number,z:number,u:number,v:number,w:number,width:number) {
    const n=this.positions.length/3
    for(const s of [-1,1]){
      this.vertex(x+s*width,y,z+s*width*.27,0x396338)
      this.vertex(u+s*width*.66,v,w+s*width*.18,0x8daf48)
    }
    this.quad(n,n+1,n+3,n+2)
  }

  bloom(x:number,y:number,z:number,size:number,a:number,type:number,lotus=false) {
    const [tip,mid,heart]=lotus?[0xfff4ef,0xff75a0,0xffc035]:colors[type]
    const rich=lotus||(z>21&&z<31&&Math.abs(x)<5)
    const count=lotus?14:rich?[7,6,11,8][type]:type===2?8:5
    const tilt=lotus?0:.38+.24*sin(a*1.34),roll=lotus?0:.26*cos(a)
    const honey=type===2||type===1?0xe8881e:0x923016
    for(let j=0;j<count;j++){
      const inner=lotus&&j>=7
      const b=a+j*TAU/(lotus?7:count)+(inner?.43:0)
      const dx=sin(b),dz=cos(b),n=this.positions.length/3
      const span=lotus?.31:type===2?.201:type===1?.389:.314
      const length=size*(inner?.61:1)*(.965+.09*cos(7*j+a))
      const petal=(l:number,w:number,h:number,c:Paint)=>{
        const side=w*length*span,ox=dx*length*l+dz*side,oz=dz*length*l-dx*side
        this.vertex(x+ox,y+size*h-tilt*oz+roll*ox,z+oz,c)
      }
      const rise=inner?.93:lotus?.51:(type===1?.406:.242)+.112*cos(j*4+a)
      const center=tint(mid,.45),outer=tint(tip,.93+.071*sin(b+1.24))
      if(rich){
        // Rolled lip, darker throat and an asymmetric crease in each petal.
        const vein=tint(mid,.87).lerp(outer,.44)
        petal(.058,0,-.035,center)
        petal(.493,-.835,.42*rise,mid)
        petal(.491,.114,.17*rise,vein)
        petal(.502,.762,.46*rise,mid)
        petal(.831,-.97,.88*rise,outer)
        petal(.912,.117,.684*rise,vein.lerp(outer,.42))
        petal(.799,.986,.916*rise,outer)
        petal(.97,-.584,rise,outer)
        petal(1.038,.09,rise*.95,tip)
        petal(.936,.633,rise*1.03,outer)
        for(const k of [1,2]){
          this.indices.push(n,n+k,n+k+1)
          for(const v of [k,k+3])this.quad(n+v,n+v+3,n+v+4,n+v+1)
        }
      }else{
        petal(.091,0,0,center)
        petal(.73,-1,.73*rise,mid);petal(.73,1,.73*rise,mid)
        petal(.948,-.54,rise,tip);petal(.948,.54,rise,tip)
        this.indices.push(n,n+1,n+2)
        this.quad(n+1,n+2,n+4,n+3)
      }
    }
    const n=this.positions.length/3
    const points=rich?12:6
    this.vertex(x,y+size*.247,z,type===1?0xffdc7a:0xffac27)
    for(let j=0;j<points;j++){
      const b=j*TAU/points,d=size*(j%2?.226:.236)
      const h=roll*sin(b)*d-tilt*cos(b)*d
      this.vertex(x+sin(b)*d,y+size*.076+h,z+cos(b)*d,j%2?honey:heart)
      this.indices.push(n,n+1+j,n+1+(j+1)%points)
    }
    if(!rich)return
    for(let j=0;j<8;j++){
      const b=j*TAU/8,d=size*.157,dx=sin(b),dz=cos(b)
      const u=x+dx*d,v=y+size*.117-tilt*dz*d+roll*dx*d,w=z+dz*d,k=this.positions.length/3
      this.vertex(u-.004,v,w-.005,heart);this.vertex(u+.004,v,w+.005,honey)
      this.vertex(u+.002*dx,v+size*(j%2?.1:.147),w+.002*dz,0xffed91)
      this.indices.push(k,k+1,k+2)
    }
  }
}

function tussock(b:Bed,r:Random,c:Climate,x:number,y:number,z:number,h:number,wet:boolean) {
  const foot=tint(c.grass,.33),tip=wet?0xb9d570:c.grassTip
  for(let j=0;j<15;j++){
    const a=j*2.4,d=r(.02,.24)
    b.leaf(x+sin(a)*d,y-.09,z+cos(a)*d,a,h*r(.32,.94),r(.12,.49),r(.013,.031),foot,tip)
  }
  for(let j=0;j<3;j++){
    const a=j*2.4+r(-.45,.45),s=h*r(.7,1.19),dx=sin(a),dz=cos(a)
    const u=x+dx*.23,v=y+s*.8,w=z+dz*.23
    b.stem(x+dx*.12,y-.1,z+dz*.12,u,v,w,wet?.013:.007)
    if(wet){
      b.lathe([[v,.022,.022,w,u],[v+.05,.051,.051,w,u],
        [v+.26,.044,.044,w+dz*.028,u+dx*.028],[v+.32,.004,.004,w+dz*.036,u+dx*.036]],
        (_,__,___,t)=>t>.93?0xf6cd88:t>.4?0xa75432:0x63312a,4,1)
    } else {
      // Opposite spikelets along a nodding, sunlit seed head.
      b.stem(u,v,w,u+dx*.15*s,v+.26*s,w+dz*.15*s,.005)
      for(let k=0;k<10;k++){
        const n=b.positions.length/3,d=k*.024*s,side=k%2?1:-1
        const px=u+dx*d*.57,pz=w+dz*d*.57
        b.vertex(px,v+d,pz,0xb99648)
        b.vertex(px+dx*.027+dz*.025*side,v+d+.059,pz+dz*.027-dx*.025*side,0xffe198)
        b.vertex(px+dx*.066+dz*.036*side,v+d+.121,pz+dz*.066-dx*.036*side,0xffedbe)
        b.vertex(px+dx*.056,v+d+.078,pz+dz*.056,0xffe9af)
        b.quad(n,n+1,n+2,n+3)
      }
    }
  }
  b.mark(y)
}

function flowers(b:Bed,r:Random,land:Land,c:Climate,x:number,z:number,type:number,h:number,count:number) {
  for(let j=0;j<count;j++){
    const a=j*2.4+r(-.25,.25),d=.18*Math.sqrt(j),u=x+sin(a)*d,w=z+cos(a)*d
    const y=land.ground(u,w)
    if(y<land.water+.05||trail(land.roads,u,w)<.08)continue
    const v=y+h*r(.48,.88),tx=u+sin(a)*.11,tz=w+cos(a)*.11
    const curve=(u+tx)*.5-.039*sin(a+1.7),sway=(w+tz)*.5-.041*cos(a+1.7)
    const mid=y+(v-y)*.536
    b.stem(u,y-.065,w,curve,mid,sway,.0083)
    b.stem(curve,mid,sway,tx,v,tz,.0068)
    for(const side of [-1,1])b.leaf(u,y+.07,w,a+side*1.34,.18,.19,.051,0x467838,c.grassTip)
    b.bloom(tx,v,tz,r(.079,.137),a,j===1?2:type)
    b.mark(y)
  }
}

function pond(b:Bed,r:Random,land:Land,x:number,z:number) {
  for(let j=0;j<5;j++){
    const a=r(-.2,.2)+j*2.4,d=.36*Math.sqrt(j)
    const u=x+sin(a)*d,w=z+cos(a)*d,y=land.water+.029+r(0,.012)
    if(land.ground(u,w)>land.water-.09 || land.clear(u,w,.1))continue
    const radius=j?r(.14,.29):.36,n=b.positions.length/3
    b.vertex(u,y,w,0x397957)
    for(let k=0;k<=12;k++){
      const angle=a+k*(TAU-.36)/12
      b.vertex(u+sin(angle)*radius,y+r(.007,.035),w+cos(angle)*radius*.87,
        k%3?0x6daa55:0x93c65a)
      if(k)b.indices.push(n,n+k,n+k+1)
    }
    if(!j){
      b.stem(u,y,w,u,y+.11,w,.019)
      b.bloom(u,y+.11,w,.26,a,0,true)
    }
  }
  b.mark(undefined,true)
}

function mushrooms(b:Bed,r:Random,land:Land,x:number,z:number) {
  const blue=r()>.3
  for(let j=0;j<5;j++){
    const u=x+sin(j*2.4)*.28*Math.sqrt(j),w=z+cos(j*2.4)*.28*Math.sqrt(j),y=land.ground(u,w)
    if(y<land.water || land.clear(u,w,.05))continue
    const h=j?r(.16,.37):.53,v=y+h,radius=h*.54
    b.lathe([[y-.07,h*.11,h*.11,w,u],[v,h*.065,h*.065,w,u+.04]],0xb3d5bd,4,1)
    b.lathe([[v,.01,.01,w,u+.04],[v-.04,radius,radius,w,u+.04],
      [v+h*.17,radius*.81,radius*.81,w,u+.04],[v+h*.32,.002,.002,w,u+.04]],
      (_,__,___,t)=>t<.4?0xb9ffff:t>.99?0xfafaff:blue?0x45efff:0xab81ff,7,1)
    if(!j)b.glow.push(u+.04,v+.06,w)
  }
  b.mark()
}

export function plantBeds(land:Land,c:Climate,clock:{value:number}) {
  const r=random(land.seed+3428), beds=Array.from({length:6},()=>new Bed())
  const pollinators:Point[]=[],skimmers:Point[]=[],glow:number[]=[]
  const area=(x:number,z:number)=>beds[Number(x>0)*2+Number(z>0)]
  const range=land.limit-3
  if(land.id===0){
    // Keep the central silhouette free in both portrait and wide cover views.
    const framed=[
      [-1.95,27.86,0,1.03],[2.34,27.22,2,.83],[-.81,27.12,1,.69],
      [-1.43,25.46,2,.9],[3.21,25.67,0,1.04],[.26,24.09,3,.78],
      [-1.46,28.62,3,.76],[2.8,28.13,1,.94],[-1.57,23.53,1,.89],
    ]
    const b=beds[4]
    flowers(b,r,land,c,.06,26.36,3,.61,3)
    for(const [x,z,type,h] of framed){
      flowers(b,r,land,c,x,z,type,h,7)
      tussock(b,r,c,x,land.ground(x,z),z,h,false)
      b.ends.push(b.indices.length)
    }
    for(const [x,z] of [[-.41,25.93],[2.36,25.31],[-1.52,23.24]])pollinators.push([x,land.ground(x,z),z])
  }
  if(land.id!==3){
    const forest=land.id===1
    for(let j=0,count=0;j<550 && count<(forest?56:16);j++){
      const x=r(-range,range),z=r(-range,range),y=land.ground(x,z)
      if(y<land.water+.37||y>10||Math.hypot(x,z)>range||land.clear(x,z,.77))continue
      const b=forest?area(x,z):beds[5]
      if(forest)mushrooms(b,r,land,x,z)
      else{
        flowers(b,r,land,c,x,z,count%4,1,5)
        tussock(b,r,c,x,y,z,.91,false)
      }
      if(!forest||count%2===0)pollinators.push([x,y,z])
      b.ends.push(b.indices.length)
      count++
    }
  }
  if(land.id!==1){
    // Search both axes for wet/dry crossings, including canals and islands.
    const edges:Point[]=[]
    for(let axis=0;axis<2;axis++)for(let i=-range;i<range;i+=2.5){
      const ground=(k:number)=>land.ground(axis?i:k,axis?k:i)
      let prev=ground(-range)
      for(let j=-range+2.5;j<=range;j+=2.5){
        const y=ground(j),wet=y<land.water
        if(wet!==(prev<land.water))edges.push([axis?i:j-1.25,axis?j-1.25:i,(wet?1:-1)*(axis+1)])
        prev=y
      }
    }
    // Reserve the first few clear banks by the village bridge for close views.
    if(land.id===0)edges.sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]))
    const used:Point[]=[]
    while(edges.length&&used.length<(land.id===0?26:40)){
      const [u,w,dir]=land.id===0&&used.length<5?edges.pop()!:edges.splice(Math.floor(r(0,edges.length)),1)[0]
      const dx=Math.abs(dir)===1?dir:0,dz=Math.abs(dir)===2?dir/2:0
      let offset=0
      for(let step=.625;step>.01;step*=.5)
        offset+=land.ground(u+dx*offset,w+dz*offset)<land.water?-step:step
      const x=u+dx*offset,z=w+dz*offset
      if(Math.hypot(x,z)>range||land.clear(x,z,.69)||used.some(([a,,b])=>(a-x)**2+(b-z)**2<8))continue
      const b=area(x,z)
      used.push([x,land.water,z])
      tussock(b,r,c,x,land.water,z,r(.89,1.43),true)
      pond(b,r,land,x+dx*1.15,z+dz*1.15)
      if(land.id===0&&!land.clear(x-dx,z-dz,.5))flowers(b,r,land,c,x-dx,z-dz,used.length%4,.92,4)
      if(used.length%2)skimmers.push([x+dx,land.water,z+dz])
      b.ends.push(b.indices.length)
    }
  }

  // Put the caps shared with medium quality first in the point buffer.
  const split=(b:Bed)=>3*Math.ceil(b.ends.length*.8)
  for(const b of beds)glow.push(...b.glow.slice(0,split(b)))
  const mediumGlow=glow.length/3
  for(const b of beds)glow.push(...b.glow.slice(split(b)))
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  material.onBeforeCompile=shader=>{
    shader.uniforms.clockTime=clock
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(.44*normal*faceDirection+.12*normal+.76*viewMatrix[1].xyz);
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.185,.15,.142);
    `)
    shader.vertexShader='uniform float clockTime; attribute float flex;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(flex<0.){
        transformed.y+=.018*sin(1.8*position.x+3.*position.z-1.1*clockTime)
          +.009*cos(3.*position.x+2.2*position.z+clockTime);
      }else{
        float wind=sin(position.x*.79+position.y*2.+position.z*.3-clockTime*1.77);
        transformed.xz+=vec2(.096,.032)*flex*flex*wind;
      }`)
  }
  const batches=beds.filter(b=>b.indices.length).map(b=>{
    const mesh=b.mesh(material,false)
    mesh.receiveShadow=true
    mesh.geometry.setAttribute('flex',new T.Float32BufferAttribute(b.flex,1))
    mesh.geometry.boundingSphere!.radius+=.35
    const counts=[.54,.8,1].map(f=>b.ends[Math.ceil(b.ends.length*f)-1])
    return {mesh,counts}
  })
  return {batches,pollinators,skimmers,glow,mediumGlow}
}
