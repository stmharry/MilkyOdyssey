import type { CanopyShade } from './canopyShade.ts'
import { clipPatches, PatchBuilder } from './visibility.ts'
import * as T from 'three'
import { naturalSurface, type GroundContacts } from './pigment.ts'
import { MeshBuilder, tint, type Point } from '../art/mesh.ts'
import { clamp, mix, noise, random, smooth, TAU } from '../engine/math.ts'
import type { Climate } from './sky.ts'
import { roadsNear, trail, type Land } from './valley.ts'

function blades(broad:boolean) {
  const blade=new MeshBuilder()
  const rng=random(19)
  for(let b=0;b<5;b++){
    const a=b*2.4, r=rng(.01,.245),x=Math.cos(a)*r,z=Math.sin(a)*r
    const h=rng(.78,1.25),w=rng(.014,.029)*(broad?1.44:1)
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

// The same wind fronts cross the grass, fern tips and wildflowers. The
// circle of flattened blades follows feet and drops away during a leap.
const breeze=`
  uniform float uTime;
  uniform vec3 uHero;
  vec2 meadowWind(vec3 p){
    float a=p.x*.79+p.y*2.+p.z*.3-uTime*1.77;
    float sweep=.69+.31*sin(.188*p.x+.075*p.z-.956*uTime);
    return vec2((.22+.49*sin(a)+.15*sin(p.z*1.82-uTime*2.15))*sweep,
      .19*sin(a-.69)+.091*cos(p.x*1.07-.74*uTime));
  }
  vec3 part(vec3 root){
    vec2 d=root.xz-uHero.xz;
    float fall=max(0.,abs(root.y-uHero.y)-.434);
    float reach=sqrt(dot(d,d)+fall*fall*2.15);
    float squash=1.-smoothstep(.22,1.21,reach);
    return vec3(d/(reach+.12)*squash*.46,squash);
  }
`

function vergeMaterial(time:{value:number},hero:{value:T.Vector3}) {
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.onBeforeCompile=shader=>{
    shader.uniforms.uTime=time
    shader.uniforms.uHero=hero
    shader.vertexShader=breeze+`
      attribute vec4 root;
      attribute vec4 tint;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float cosine=cos(tint.w),sine=sin(tint.w);
      vec3 press=part(root.xyz);
      vec2 wind=meadowWind(root.xyz);
      float flex=position.y*position.y;
      transformed.xz=mat2(cosine,-sine,sine,cosine)*position.xz;
      transformed.y*=root.w*(1.-.57*press.z);
      vec2 lean=press.xy+.57*wind*root.w;
      vec2 curve=transformed.xz+lean;
      transformed.xz+=flex*lean;
      transformed+=root.xyz;
      // Blend the blade normal into the ground at the roots, then expose
      // the folded tip to the sun as each wave bends through the hillside.
      vNormal=normalize(normalMatrix*vec3(curve.x,1.,curve.y+wind.x*.36));
      vColor.rgb*=tint.rgb*mix(vec3(.526,.742,.68),vec3(1.,1.05,.712),position.y);
      vColor.rgb+=vec3(.094,.066,.012)*flex*(.79+.69*wind.x);
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal*=faceDirection;`)
  }
  return m
}

function undergrowth(time:T.IUniform<number>,hero:T.IUniform<T.Vector3>){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.onBeforeCompile=shader=>{
    shader.uniforms.uTime=time
    shader.uniforms.uHero=hero
    shader.vertexShader=breeze+'attribute vec4 sprout;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 press=part(sprout.xyz);
        vec2 wind=meadowWind(sprout.xyz);
        transformed.xz+=sprout.w*(.66*press.xy+.31*wind);
        transformed.y-=sprout.w*.35*press.z;
      `)
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal=normalize(.49*normal*faceDirection+.16*normal+.681*viewMatrix[1].xyz);
      `)
  }
  return m
}

const petals=[0xfff6d3,0xffc13b,0xaaa7ff,0xff7265,0xffedb7].map(hex=>new T.Color(hex))

function flowers(x:number,y:number,z:number,flowers:MeshBuilder,flex:number[],seed:number,theme:number) {
  const r=random(seed),color=petals[theme]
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
    // All petals of one flower move together with the top of its stem.
    for(let i=0;i<4+steps;i++)flex.push(x,y,z,i<2?0:h*h*1.855)
  }
}

// Each of the ten leaves uses the same four pairs of vertex colors.
function fernColors(c:Climate) {
  const tip=new T.Color(c.grassTip)
  return Array.from({length:4},(_,k)=>[-1,1].map(sign=>
    tint(c.grass,k*.328+.286+sign*.046).lerp(tip,(k/3)**2*.52)))
}

function frond(x:number,y:number,z:number,size:number,fern:MeshBuilder,flex:number[],seed:number,palette:T.Color[][]) {
  const r=random(seed)
  for(let j=0;j<10;j++){
    const a=j*2.4+r(-.22,.22),dx=Math.sin(a),dz=Math.cos(a)
    const w=size*r(.017,.05),l=size*r(.327,.89),h=size*r(.32,.746)
    const n=fern.positions.length/3
    for(let k=0;k<=3;k++){
      const d=k/3
      const wid=w*Math.sin(Math.PI*d)+.001,turn=Math.sin(a*2.4)*d*d*.142
      for(let side=0;side<2;side++){
        const sign=side*2-1,color=palette[k][side]
        const drift=wid*sign+turn
        fern.vertex(x+dx*d*l+dz*drift,y+h*Math.sin(2.384*d)+d*d*.029*sign-.087,
          z+dz*d*l-dx*drift,color)
        flex.push(x,y,z,d*d*h)
      }
      if(k)fern.quad(n+2*k-2,n+2*k-1,n+2*k+1,n+2*k)
    }
  }
}

export class Meadow {
  root=new T.Group()
  hero={value:new T.Vector3()}
  tiles:{origin:T.Vector3;grass:T.Mesh<T.InstancedBufferGeometry>;count:number;detail?:T.Mesh;far:boolean}[]=[]
  constructor(land:Land,c:Climate,readonly time:T.IUniform<number>,canopy:CanopyShade) {
    const r=random(land.seed*196)
    const valley=land.id===0||land.id===1
    const blade=blades(valley),mat=vergeMaterial(this.time,this.hero)
    const detailMat=undergrowth(time,this.hero)
    const shade=new T.Color(),base=new T.Color(c.grass),tip=new T.Color(c.grassTip)
    const palette=fernColors(c)
    const width=12,ramp=1.24
    for(let ix=-4;ix<4;ix++)for(let iz=-4;iz<4;iz++) {
      const roots:number[]=[],colors:number[]=[],flex:number[]=[],builder=new MeshBuilder()
      const ox=(ix+.5)*width, oz=(iz+.5)*width
      if(Math.hypot(ox,oz)>land.limit+7)continue
      const roads=roadsNear(land.roads,ox,oz,width/2,width/2,ramp)
      const lots=land.lots.filter(l=>l.radius && Math.abs(l.x-ox)<=width/2+l.radius && Math.abs(l.z-oz)<=width/2+l.radius)
      const lusher=land.id!==2 && land.id!==5
      const density=lusher?11:1.5
      for(let k=0;k<density*width*width;k++){
        const x=r(ox-width/2,ox+width/2),z=r(oz-width/2,oz+width/2)
        if(Math.hypot(x,z)>land.limit+4)continue
        if(land.id===0){
          const radius=Math.hypot(x+17,z+29)
          if(radius<8.96&&(radius<1.52||radius>7.46||Math.abs(radius-4.46)<.23||k%5!==0))continue
        }
        if(land.id===6&&(Math.hypot(x-10,z-9)<2.62||Math.hypot(x-20,z-4)<2.62||Math.hypot(x-33,z+6)<2.54))continue
        const y=land.ground(x,z)
        if(y<=land.water+.02 || y>12)continue
        const t=roads.length?trail(roads,x,z):ramp
        // Consume the same random draw even in tiles with no nearby roads.
        if(t<r(-.69,.28))continue
        if(lots.some(l=>(x-l.x)**2+(z-l.z)**2<(l.radius*.78)**2))continue
        const patch=noise(x*.47,z*.47), height=r(.14,.4)*(.91+patch*.46)*mix(.28,1,smooth(-.5,ramp,t))
        shade.copy(base).lerp(tip,clamp(.28+noise(.139*x,.139*z)*.27+patch*.22+r(-.12,.12)))
          .multiplyScalar(r(.78,1.12))
        const cover=canopy.sample(x,z,0)*.42+canopy.sample(x,z,1)*.38
        // Reuse the same instances for long ribbons of sunlit grass.
        // Keep short turf by the path, at the hero’s feet and where seed
        // heads would cross the first close-up of the village.
        let tuft=height
        if(valley){
          const away=smooth(1.27,2.74,Math.hypot(x-land.spawn.x,z-land.spawn.z))
          const ripple=noise(x*.68-z*.26,z*.87)
          const rank=away*smooth(-.28,.71,t)*smooth(-.49,.71,ripple)
          tuft=Math.min(.61,height*(1+.81*rank))
          shade.lerp(tip,.33*rank*(1-cover))
        }
        roots.push(x,y-.056,z,tuft)
        colors.push(shade.r*(1.-.81*cover),shade.g*(1.-.71*cover),shade.b*(1.-.355*cover),r(0,TAU))
        const start=builder.colors.length
        if(k%18===0 && noise(x*.24+31,z*.24+14)>.18 && lusher) {
          const type=Math.floor(clamp(.5+noise(x*.137,z*.137)*.56,0,.999)*5)
          flowers(x,y,z,builder,flex,k+ix*99+iz*566,type)
        } else if(k%83===0 && patch>.05 && Math.hypot(x-land.spawn.x,z-land.spawn.z)>4.1)frond(x,y,z,r(.6,1.22),builder,flex,k+ix*56,palette)
        for(let p=start;p<builder.colors.length;p+=3){
          builder.colors[p]*=1-.72*cover;builder.colors[p+1]*=1-.59*cover;builder.colors[p+2]*=1-.279*cover
        }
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
      if(detail){
        detail.geometry.setAttribute('sprout',new T.Float32BufferAttribute(flex,4))
        detail.geometry.boundingSphere!.radius+=.54
        detail.receiveShadow=true;this.root.add(detail)
      }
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
    // A mottled rounded cap above the ground. The bottom is buried.
    // Static contact shading takes the place of thousands of tiny casters.
    const height=size*r(.22,.78),width=size*r(.63,1.42)
    const color=chipShade.copy(pebble).lerp(chip,water?.115:r(.39,.84)).multiplyScalar(r(.49,1.16))
    const slope=r(-.3,.3),angle=r(0,TAU),num=size>.13?7:5
    // Keep the ceremonial paving clean. Consume the same samples above
    // so the rocks, collision bodies and routes elsewhere stay in place.
    if(land.id===0&&Math.hypot(x+17,z+29)<1.47+1.42*size)continue
    if(size>.076)contacts.stamp(x,z,size*1.1,size,0,Math.max(.18,size*.92),.53,true)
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
