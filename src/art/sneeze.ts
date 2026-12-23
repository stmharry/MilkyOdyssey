import * as T from 'three'
import { clamp, mix, smooth, TAU } from '../engine/math.ts'
import { glow } from '../game/dew.ts'
import { Craft, cos, sin } from './landmarks/craft.ts'
import { tint } from './mesh.ts'

// Three spring clips slide up their cords. The raised cloth catches the
// gust, bellies out towards the player, then droops under its new tenant.
export const spacing=2.66
const brass=0xffb638,cream=0xfff4cc,ink=0x482239,jade=0x177578
const silk=[0x0dbdad,0xf23957,0x387bf7]
const width=1.165
function linen(i:number){
  const b=new Craft(),n=20
  for(let j=0;j<=n;j++)for(let k=0;k<=n;k++){
    const edge=Math.min(k,j,n-j,n-k)
    const c=edge<=1?silk[i]:edge===3?brass:edge===5&&(k+j)%2?silk[i]:0xfffceb
    b.vertex(0,0,0,tint(c,1-.115*((k>>1)%2+(j>>1)%2)))
    const a=b.positions.length/3-1
    if(k&&j)b.quad(a-n-2,a-n-1,a,a-1)
  }
  const fabric=b.mesh(new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.94,emissive:0x30272b,flatShading:true,
  }),false)
  const geo=fabric.geometry,p=geo.attributes.position
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),3.4)
  if(p instanceof T.BufferAttribute)p.setUsage(T.DynamicDrawUsage)
  const pins=new Craft()
  for(const side of [-1,1]){
    const x=side*width
    pins.box([x,.035,0],[.135,.38,.17],ink,[0,0,side*.1])
    pins.box([x,.035,.102],[.084,.337,.073],brass,[0,0,side*.1])
    pins.oval([x,0,.15],[.046,.046,.032],cream,undefined,6)
  }
  const clip=pins.mesh(new T.MeshStandardMaterial({vertexColors:true}),false)
  const root=new T.Group()
  root.add(clip,fabric)
  let last=-1,lastRise=-1,lastPressure=-1
  return {root,draw(t:number,rise:number,pressure:number){
    // Skip identical poses (still mode) or quantised distant flutters.
    if(t===last&&rise===lastRise&&pressure===lastPressure)return
    last=t;lastRise=rise;lastPressure=pressure
    const top=2.07+rise*2.09
    clip.position.y=top
    for(let j=0;j<=n;j++){
      const v=j/n
      for(let k=0;k<=n;k++){
        const x=k*2/n-1,bow=1-x*x
        const ripple=sin(x*10+3*v-2.7*t)+.3*sin(21*x-v+3*t)
        const sail=bow*(1-v*v)
        const sag=(.14+.15*(1-rise))*bow*v
        p.setXYZ(j*(n+1)+k,x*width*(1-.095*bow*(1-v))+.063*(1-v)*sin(t*4+x*3),
          mix(top-1.34-rise*1.07,top,v)-sag+.06*(1-v)*ripple,
          (.09+.073*(1-v))*ripple*(1-v*v)+sail*pressure+.11*(1-v)*sin(3*t+i))
      }
    }
    p.needsUpdate=true
  }}
}

// The pollen is a second, perfectly healthy head on the old thorn vine.
// Pinched petals, ridged throats and long, loose stamens point at the line.
function corolla(small=false){
  const b=new Craft(),rows=small?6:9,cols=small?4:6
  for(let i=0;i<14;i++){
    const a=TAU*i/14,inner=i%2===0,r=inner?.82:1.08
    const root=small?(inner?0xf43c26:0x1a447c):(inner?0xff663e:0xc42260)
    const rim=small?(inner?0xffec77:0x87fff3):(inner?0xffed77:0xff8e6b)
    const base=b.positions.length/3
    for(let j=0;j<=rows;j++){
      const u=j/rows,h=.15+r*u,w=.34*Math.pow(sin(Math.PI*u**1.46),.68)
      for(let k=0;k<=cols;k++){
        const s=k*2/cols-1
        const z=.42*sin(u*3.56)+.19*s*s*u+(inner?.17:0)-.11*u**4
        const color=new T.Color(root).lerp(new T.Color(rim),small?u:u*u)
        b.vertex(h*sin(a)+w*s*cos(a),h*cos(a)-w*s*sin(a),z,
          color.multiplyScalar(k*2===cols?1.23:1-.31*Math.abs(s)))
        const m=base+j*(cols+1)+k
        if(j&&k)b.quad(m-cols-2,m-cols-1,m,m-1)
      }
    }
    if(inner){
      b.beam([0,0,.35],[sin(a)*.44,cos(a)*.44,.72],.026,brass,.017)
      b.oval([sin(a)*.44,cos(a)*.44,.72],[.058,.097,.056],cream,[0,0,-a],7)
    }
  }
  b.oval([0,0,.386],[.456,.45,.236],0x842338)
  const grains=small?14:26
  for(let j=0;j<grains;j++){
    const a=j*2.4,r=.33*Math.sqrt(j/grains)
    b.oval([r*sin(a),r*cos(a),.65-r*r],[.077,.077,.108],j%3?brass:cream,undefined,small?5:6)
  }
  return b.mesh(new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,emissive:0x340907,roughness:.74,
  }),false)
}

export function laundry(height:number){
  const root=new T.Group(),frame=new Craft()
  root.name='棘花園 · 曬毛巾'
  for(const s of [-1,1]){
    const x=s*4.32
    frame.beam([x,-.82,0],[x,4.4,0],.112,jade,.078,9)
    for(const h of [.28,1.42,2.83,4.13,4.32]){
      frame.pillar([x,h,0],.128,.123,.125,ink,9)
      frame.pillar([x,h+.03,0],.13,.125,.049,brass,9)
    }
    frame.jewel([x,4.58,0],.171,.482,brass)
    for(const k of [-1,1]){
      frame.oval([x+.26*s,4.08+k*.06,0],[.36,.106,.103],k>0?0x64d8a0:jade,[0,.43*k,.53*s*k],8)
      frame.beam([x,.92,0],[x+.38*k,-.46,0],.043,ink,.087)
    }
  }
  frame.beam([-4.32,4.16,0],[4.32,4.16,0],.026,brass)
  const head=corolla(),baby=corolla(true),stalk=new Craft()
  const y=height+5.15,z=-4.48
  stalk.sweep([[0,height+1.89,z-.5,.19],[-.29,height+4.23,z-.87,.149],[0,y,z-.33,.16]],0x48234a,jade,8,4)
  for(const s of [-1,1])stalk.oval([s*.76,y-1.26,z-.52],[1.04,.247,.249],jade,[0,.12,.46*s])
  root.add(stalk.mesh(new T.MeshStandardMaterial({vertexColors:true}),false),head)
  const bud=new Craft()
  bud.sweep([[0,-.95,0,.074],[-.128,-.44,.09,.052],[0,0,.1,.063]],jade,0x70c644,6,3)
  for(const s of [-1,1])bud.oval([s*.28,-.57,.09],[.38,.136,.138],s>0?0x72cd59:jade,[0,.12,.47*s],8)
  const stem=bud.mesh(new T.MeshStandardMaterial({vertexColors:true}),false)
  const towels=silk.map((_,i)=>{
    const x=(i-1)*spacing
    const cloth=linen(i),flower=baby.clone(),shoot=stem.clone()
    cloth.root.position.x=x
    root.add(cloth.root)
    for(const s of [-1,1])frame.beam([x+s*width,.32,0],[x+s*width,4.16,0],.013,cream)
    cloth.root.add(flower,shoot)
    return {cloth,flower,shoot}
  })
  root.add(frame.mesh(new T.MeshStandardMaterial({vertexColors:true}),false))

  const dose=new T.Group(),sprout=baby.clone(),leaf=stem.clone()
  dose.add(sprout,leaf)
  root.add(dose)
  dose.visible=false
  // The active peg has a distinct outline even without sound or colour.
  const star=new Craft()
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)star.beam([s*(.79-j*.086),.25-j*.23,0],[s*(.61-j*.086),.03-j*.23,0],.057,0xffcb30,.024)
    star.beam([s*.31,.04,.03],[0,-.216,.03],.083,cream,.068)
  }
  // A brass spring and split jaws against the red of the orchard.
  for(const s of [-1,1]){
    star.box([s*.092,.29,0],[.162,.758,.146],0xcb4b15,[0,0,-s*.12])
    star.box([s*.092,.29,.078],[.11,.71,.04],0xffdf38,[0,0,-s*.12])
  }
  star.oval([0,.31,.12],[.119,.119,.032],ink,undefined,9)
  star.oval([0,.31,.15],[.074,.074,.028],cream,undefined,9)
  const signal=star.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  signal.add(glow(0xffc837,1.87))
  const dust=new Craft()
  for(let j=0;j<54;j++){
    const a=j*2.399,r=.55*Math.sqrt(j/54)
    dust.rock([sin(a)*r,cos(a)*r,.23*sin(j*32)],[.079,.076,.12],j%3?0xffbd26:cream)
  }
  dust.oval([0,0,0],[.345,.35,.34],0xffe071)
  const puff=dust.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  puff.add(glow(0xffbd40,3.2))
  root.add(signal,puff)
  const flecks=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({color:0xffe698}),64)
  flecks.frustumCulled=false
  const mat=new T.Matrix4()
  root.add(flecks)
  // The bowl joint already compensates for the pharmacist’s lean. Copy
  // that contact into the prop group, so no mesh stays on the actor.
  function bloom(hand:T.Object3D,age:number){
    const growth=smooth(.41,1.02,age)
    dose.visible=growth>0
    if(!dose.visible)return
    dose.position.set(.014,.224,.056)
    root.worldToLocal(hand.localToWorld(dose.position))
    sprout.position.set(.082*growth,.517*growth,0)
    sprout.rotation.set(-.043,-.16,.28+.28*sin(14*age)*Math.exp(-3*Math.max(0,age-1)))
    sprout.scale.setScalar(.285*growth)
    leaf.position.copy(sprout.position)
    leaf.scale.set(.33*growth,.537*growth,.36*growth)
  }
  return {root,bloom,draw(t:number,lane:number,breath:number,flight:number,hit:number,
    lift:number[],growth:number[],reduced:boolean,encore:number){
    const selected=lane>=0,aim=(lane-1)*spacing
    const clock=reduced?0:t
    const recoil=flight>0&&!reduced?sin(Math.min(1,flight*2.6)*Math.PI):0
    head.position.set(selected?aim*.14*breath:0,y+.086*sin(clock*2)+breath*.268,z-recoil*.5)
    head.rotation.set(.21+recoil*.58-.27*breath,selected?aim*.17:0,.125*sin(clock*1.9))
    head.scale.set(1-.29*breath,1-.29*breath,1+breath*.58).multiplyScalar(1.16+recoil*.34)
    signal.visible=selected&&hit<0&&lift[lane]<.48
    signal.position.set(aim,3.29+.11*sin(clock*6),.16)
    signal.scale.setScalar(1+.13*breath)
    for(let i=0;i<3;i++){
      const {cloth,flower,shoot}=towels[i],age=growth[i]
      const grow=smooth(.12,1.05,age)
      const kick=age>=0&&!reduced?Math.exp(-3.42*age)*sin(age*13):0
      const pop=encore<0?0:clamp((encore-.28*i)/.49)
      const sniff=sin(pop*Math.PI)*(reduced?.32:1)
      const rise=Math.max(lift[i],grow*.61)
      cloth.draw(clock,rise,kick*2.34+.1*grow)
      shoot.visible=flower.visible=grow>0
      if(!flower.visible)continue
      flower.position.set(.06*sin(clock*2+i),1.04+grow*1.53,.4+kick*.68+sniff*.32)
      flower.scale.setScalar((.72+.11*sniff)*grow*(1+.13*Math.exp(-3*age)*sin(age*15)))
      flower.rotation.set(-.22+.67*sniff,.16*(1-i),.14*sin(clock*2+i))
      shoot.position.copy(flower.position)
      shoot.scale.setScalar(grow)
    }
    const u=clamp(flight)
    puff.visible=selected&&hit<0
    const x=aim*u,h=mix(y,3.19,u)+.72*sin(Math.PI*u),depth=mix(z+1.03,.24,u)
    puff.position.set(x,h,depth)
    puff.rotation.z=clock*4
    puff.scale.setScalar(flight<=0?.12+.74*breath:1.08+.57*u)
    flecks.visible=(selected&&hit<.89)||(encore>=0&&encore<1.65)
    if(!flecks.visible)return
    for(let j=0;j<64;j++){
      const a=j*2.4,r=.26+.74*(j%13)/12
      if(encore>=0){
        const i=j%3,u=clamp((encore-.28*i-.17)/.81),size=.089*sin(Math.PI*u)
        mat.makeScale(size,size,size*1.76)
        mat.setPosition((i-1)*spacing+sin(a)*u*r*1.45,2.54+cos(a)*u*r-1.97*u*u,.83+u*r*4.17)
        flecks.setMatrixAt(j,mat)
        continue
      }
      // An arc of loose grains trails the seed head. A miss carries
      // them right past the line. A catch sprays them off the fabric.
      const scatter=hit>=0,miss=scatter&&growth[lane]<0
      if(!scatter&&flight>0){
        const trail=Math.max(0,u-.57*r*r),d=.23+.54*r
        const size=.11-.073*r
        mat.makeScale(size,size,size*2.26)
        mat.setPosition(aim*trail+d*sin(a+clock),mix(y,3.19,trail)+.72*sin(Math.PI*trail)+d*cos(a+clock),
          mix(z+1.03,.24,trail))
        flecks.setMatrixAt(j,mat)
        continue
      }
      const d=scatter?.39+hit*r*(miss?2.22:3.88):r*(2-1.65*breath)
      const k=scatter?1-hit:1
      const size=(.035+.034*(j%4))*k
      mat.makeScale(size,size,1.42*size)
      mat.setPosition(x+d*sin(a+clock),h+d*cos(a+clock)-(scatter?3.8*hit*hit:0),
        depth+(scatter?hit*(miss?9:2.7)*r:-r*.67))
      flecks.setMatrixAt(j,mat)
    }
    flecks.instanceMatrix.needsUpdate=true
  }}
}
