import { clipPatches, PatchBuilder } from './visibility.ts'
import * as T from 'three'
import { naturalSurface, type GroundContacts } from './pigment.ts'
import { MeshBuilder, tint, type Point } from '../art/mesh.ts'
import { clamp, mix, noise, random, smooth, TAU } from '../engine/math.ts'
import type { Climate } from './sky.ts'
import { trail, type Land } from './valley.ts'

function blades() {
  const blade=new MeshBuilder()
  const rng=random(19)
  for(let b=0;b<5;b++){
    const a=b*2.4, r=rng(.01,.245),x=Math.cos(a)*r,z=Math.sin(a)*r
    const h=rng(.78,1.25),w=rng(.014,.029)
    const lean=rng(.085,.219)
    for(let i=0;i<5;i++){
      const k=Math.floor(i/2)*.5,dx=Math.cos(a),dz=Math.sin(a)
      const d=(i%2?1:-1)*w*(1-k*.94)
      blade.vertex(x-dz*d+dx*lean*k*k,k*h,z+dx*d+dz*lean*k*k,new T.Color().setScalar(.44+.8*k))
    }
    const n=blade.positions.length/3
    blade.indices.push(n-5,n-4,n-3,n-3,n-4,n-2,n-3,n-2,n-1)
  }
  const geo=blade.geometry()
  // Distant blades share the same root edges and tips. The curved midrib can
  // be dropped once it is smaller than a pixel. Keep both ranges in one buffer.
  for(let i=0;i<25;i+=5)blade.indices.push(i,i+1,i+4)
  geo.setIndex(blade.indices)
  for(let i=0;i<geo.attributes.normal.count;i++)geo.attributes.normal.setXYZ(i,0,1,0)
  return geo
}

function vergeMaterial(time:{value:number},hero:{value:T.Vector3}) {
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.onBeforeCompile=shader=>{
    shader.uniforms.uTime=time
    shader.uniforms.uHero=hero
    shader.vertexShader=`
      uniform float uTime;
      uniform vec3 uHero;
      attribute vec4 root;
      attribute vec4 tint;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float cosine=cos(tint.w),sine=sin(tint.w);
      vec2 d=root.xz-uHero.xz;
      float reach=length(d);
      float squash=1.-smoothstep(.22,1.21,reach);
      float bend=sin(root.x*.79+root.y*2.+root.z*.3-uTime*1.77)*.37+sin(root.z*1.82-uTime*2.15)*.14;
      vec2 push=d/(reach+.12)*squash*.46;
      transformed.xz=mat2(cosine,-sine,sine,cosine)*position.xz;
      transformed.y*=root.w*(1.-.57*squash);
      transformed.xz+=position.y*position.y*(push+vec2(.47,.16)*(bend+.25)*root.w);
      transformed+=root.xyz;
      vColor.rgb*=tint.rgb;
      vColor.rgb*=vec3(.83,.97,.73);
      vColor.rgb+=vec3(.077,.031,.01)*position.y*position.y;
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal*=faceDirection;`)
  }
  return m
}

function flowers(x:number,y:number,z:number,flowers:MeshBuilder,seed:number,theme:number) {
  const r=random(seed),color=[0xfff6d3,0xffc13b,0xaaa7ff,0xff7265,0xffedb7][theme]
  for(let j=0;j<r(2,6);j++){
    const a=r(0,TAU),d=r(.02,.36), h=r(.22,.58)
    const tx=x+Math.sin(a)*d,tz=z+Math.cos(a)*d
    const n=flowers.positions.length/3
    const stalk=0x70974b
    flowers.vertex(x-.016,y-.08,z,stalk);flowers.vertex(x+.016,y-.08,z,stalk)
    flowers.vertex(tx,y+h,tz,0xb7c956)
    flowers.indices.push(n,n+1,n+2)
    const s=r(.044,.102)
    flowers.vertex(tx,y+h+.014,tz,theme===1?0x9f642b:0xffc03e)
    const steps=theme===2 ? 8:10
    for(let k=0;k<steps;k++){
      const theta=k/steps*TAU+a,l=k%2?s*.4:s
      const ox=Math.cos(theta)*l,oz=Math.sin(theta)*l
      flowers.vertex(tx+ox,y+h+l*.42+oz*.4,tz+oz,color)
      flowers.indices.push(n+3,n+4+(k+1)%steps,n+4+k)
    }
  }
}

function frond(x:number,y:number,z:number,size:number,fern:MeshBuilder,seed:number,c:Climate) {
  const r=random(seed)
  for(let j=0;j<10;j++){
    const a=j*2.4+r(-.22,.22),dx=Math.sin(a),dz=Math.cos(a)
    const w=size*r(.027,.077),l=size*r(.32,.83),h=size*r(.28,.68)
    const n=fern.positions.length/3
    for(let k=0;k<=3;k++){
      const d=k/3
      const wid=w*Math.sin(Math.PI*d)+.001
      const color=tint(c.grass,k*.29+.42).lerp(new T.Color(c.grassTip),d*.35)
      for(const sign of [-1,1])fern.vertex(x+dx*d*l+dz*wid*sign,
        y+h*Math.sin(2.14*d)-.08,z+dz*d*l-dx*wid*sign,color)
      if(k)fern.quad(n+2*k-2,n+2*k-1,n+2*k+1,n+2*k)
    }
  }
}

export class Meadow {
  root=new T.Group()
  time={value:0}
  hero={value:new T.Vector3()}
  tiles:{origin:T.Vector3;grass:T.Mesh<T.InstancedBufferGeometry>;count:number;detail?:T.Mesh;far:boolean}[]=[]
  constructor(land:Land,c:Climate) {
    const r=random(land.seed*196)
    const blade=blades(),mat=vergeMaterial(this.time,this.hero)
    const detailMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    const shade=new T.Color(),tip=new T.Color(c.grassTip)
    const width=12
    for(let ix=-4;ix<4;ix++)for(let iz=-4;iz<4;iz++) {
      const roots:number[]=[],colors:number[]=[],builder=new MeshBuilder()
      const ox=(ix+.5)*width, oz=(iz+.5)*width
      if(Math.hypot(ox,oz)>land.limit+7)continue
      const lusher=land.id!==2 && land.id!==5
      const density=lusher?11:1.5
      for(let k=0;k<density*width*width;k++){
        const x=r(ox-6,ox+6),z=r(oz-6,oz+6)
        const y=land.ground(x,z)
        if(y<=land.water+.02 || y>12 || Math.hypot(x,z)>land.limit+4)continue
        const radius=Math.hypot(x+17,z+29)
        if(land.id===0&&radius<8.96&&(radius<1.52||radius>7.46||Math.abs(radius-4.46)<.23||k%5!==0))continue
        if(land.id===6&&(Math.hypot(x-10,z-9)<2.62||Math.hypot(x-20,z-4)<2.62||Math.hypot(x-33,z+6)<2.54))continue
        const t=trail(land.roads,x,z)
        if(t<r(-.69,.28))continue
        if(land.lots.some(l=>l.radius && (x-l.x)**2+(z-l.z)**2<(l.radius*.78)**2))continue
        const patch=noise(x*.47,z*.47), height=r(.14,.4)*(.91+patch*.46)*mix(.28,1,smooth(-.5,1.24,t))
        roots.push(x,y-.056,z,height)
        shade.set(c.grass).lerp(tip,clamp(.28+noise(.139*x,.139*z)*.27+patch*.22+r(-.12,.12)))
          .multiplyScalar(r(.78,1.12))
        colors.push(shade.r,shade.g,shade.b,r(0,TAU))
        if(k%18===0 && noise(x*.24+31,z*.24+14)>.18 && lusher) {
          const type=Math.floor(clamp(.5+noise(x*.137,z*.137)*.56,0,.999)*5)
          flowers(x,y,z,builder,k+ix*99+iz*566,type)
        } else if(k%83===0 && patch>.05 && Math.hypot(x-land.spawn.x,z-land.spawn.z)>4.1)frond(x,y,z,r(.6,1.22),builder,k+ix*56,c)
      }
      if(!roots.length)continue
      const geo=new T.InstancedBufferGeometry()
      for(const key in blade.attributes)geo.setAttribute(key,blade.getAttribute(key))
      geo.index=blade.index
      geo.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(roots),4))
      geo.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(colors),4))
      const origin=new T.Vector3(ox,land.ground(ox,oz),oz)
      const bounds=new T.Box3(),point=new T.Vector3()
      for(let i=0;i<roots.length;i+=4)bounds.expandByPoint(point.fromArray(roots,i))
      geo.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
      geo.boundingSphere.radius+=1.08
      geo.setDrawRange(0,45)
      const grass=new T.Mesh(geo,mat)
      grass.receiveShadow=true
      this.root.add(grass)
      const detail=builder.positions.length?builder.mesh(detailMat,false):undefined
      if(detail){detail.receiveShadow=true;this.root.add(detail)}
      this.tiles.push({origin,grass,count:roots.length/4,detail,far:false})
    }
    blade.dispose()
  }
  update(t:number,player:T.Vector3,quality:number,eye:T.Vector3) {
    this.time.value=t; this.hero.value.copy(player)
    for(const tile of this.tiles) {
      const d=tile.origin.distanceTo(player)
      const factor=1-smooth(7+quality*3,19+quality*5,d)
      const limit=12+quality*3.15+(tile.far?-.86:.86)
      tile.far=tile.origin.distanceToSquared(eye)>limit*limit
      if(tile.far)tile.grass.geometry.setDrawRange(45,15)
      else tile.grass.geometry.setDrawRange(0,45)
      tile.grass.visible=factor>.02
      tile.grass.geometry.instanceCount=Math.round(factor*tile.count*(.42+quality*.28))
      if(tile.detail)tile.detail.visible=d<24+quality*6
    }
  }
}

export function groundDetails(land:Land,c:Climate,walls:import('./valley.ts').Wall[],contacts:GroundContacts,quality:()=>number=()=>1){
  const root=new T.Group()
  const r=random(land.seed+43),builder=new MeshBuilder(),gravel=new MeshBuilder()
  const stones=new PatchBuilder(gravel,5)
  const chipShade=new T.Color()
  const mat=naturalSurface('slate')
  const pebble = new T.Color(c.stone), chip = new T.Color(c.road)
  for(let j=0;j<3800;j++) {
    const x=r(-47,47),z=r(-47,47),y=land.ground(x,z)
    if(y<=land.water-.56 || Math.hypot(x,z)>land.limit+1) continue
    const water=land.bank(x,z)<1.12
    const route=trail(land.roads,x,z)
    if(!water && route>1.5 && j>1250) continue
    if(land.lots.some(l=>Math.hypot(x-l.x,z-l.z)<l.radius*.92))continue
    const size=water?r(.14,.78):route>2.1?r(.09,.43):r(.039,.21)
    if(land.id===4&&!water&&j%8)continue
    if(land.id===0&&Math.abs(x)<2.5&&z>=-4&&z<10)continue
    if(size>.076)contacts.stamp(x,z,size*1.1,size,0,Math.max(.18,size*.92),.53,true)
    // A mottled rounded cap above the ground. The bottom is buried.
    // Static contact shading takes the place of thousands of tiny casters.
    const height=size*r(.22,.78),width=size*r(.63,1.42)
    const color=chipShade.copy(pebble).lerp(chip,water?.115:r(.39,.84)).multiplyScalar(r(.49,1.16))
    const slope=r(-.3,.3),angle=r(0,TAU),num=size>.13?7:5
    const k=gravel.positions.length/3,fan:number[]=[]
    const tint0=tint(color,.47)
    gravel.vertex(x+slope*size,y+height*.94,z,color)
    for(let i=0;i<num;i++){
      const a=i*TAU/num+angle
      const d=.86+.15*Math.sin(i*17+j*11)
      const dx=size*Math.sin(a)*d,dz=width*Math.cos(a)*d
      const dy=(dx*slope+dz*.117)
      gravel.vertex(x+dx,y-.11*size+dy,z+dz,tint0)
      gravel.vertex(x+dx*.716,y+height*(.64+.144*Math.cos(i*7+j))+.7*dy,z+dz*.716,color)
      const u=k+1+i*2,v=k+1+((i+1)%num)*2
      gravel.quad(u,v,v+1,u+1)
      gravel.indices.push(u+1,v+1,k)
      fan.push(u,v,k)
    }
    stones.add(x,z,fan)
  }
  const small=gravel.mesh(mat,false)
  small.name='Bank gravel';small.receiveShadow=true
  root.add(stones.finish(small,()=>18+quality()*8))
  for(let j=0;j<138;j++){
    const x=r(-48,48),z=r(-48,48),y=land.ground(x,z)
    if(land.clear(x,z,2.22)||y<land.water+.56||Math.hypot(x,z)>land.limit+1)continue
    const size=r(.44,1.89),h=size*r(.61,1.65)
    const shade=r(.59,.84)
    builder.rock([x,y-.18,z],[size,h,size*.88],(_,yy)=>pebble.clone().multiplyScalar(shade+.22*(yy-y)/h),
      [r(-.47,.47),r(0,TAU),r(-.28,.28)],1)
    walls.push({x,z,y:y+h*.31,round:true,width:size*1.73,height:h*1.19,depth:size*1.73})
  }
  const large=builder.mesh(mat)
  large.name='Valley boulders'
  root.add(clipPatches(large,9))
  return root
}
