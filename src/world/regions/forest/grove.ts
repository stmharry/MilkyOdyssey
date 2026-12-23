import * as T from 'three'
import type { Prop } from '../../../art/contracts.ts'
import { landmark } from '../../../art/landmarks/1.ts'
import { Craft, around, cos, sin, random, TAU, type Point } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import { naturalSurface } from '../../pigment.ts'
import type { Pair } from '../../region.ts'
import type { Land, Wall } from '../../valley.ts'
import { creepers, gild } from './elder.ts'
import { canopy } from './canopy.ts'
import { oldWood } from './bark.ts'
import { understory } from './understory.ts'
import { lights } from './lights.ts'

export const shrine:Pair=[0,15]
// Centre, outside radius and the elevation of the walkable cap.
export const ford:[number,number,number,number][]=[
  [-6,6.37,.97,.19],[-6.44,5.11,.91,.16],[-6.36,3.84,.83,.21],
  [-5.79,2.63,1.02,.18],[-5.53,1.32,.8,.14],[-5.88,.16,.93,.2],[-6.22,-.97,.89,.26],
]
// X, Z, trunk radius and height. Trees in pairs share a living arch.
export const giants:[number,number,number,number][]=[
  [-6.6,30,1.96,26],[6.1,28,2.06,24],
  [-30,21,2.64,24],[-14.7,17,1.59,20],
  [19.5,9,1.94,20],[22.5,-2.5,2.38,28],
  [-24,-37,2.36,27],[-6,-38,1.93,25],
  [-29,-26,2.28,22],[-15,-2.5,1.68,23],[2.4,-11.4,1.74,20],
  [24,-32.5,2.1,22],[-38,7,2.63,26],[35,-4,2.24,25],[15,29,2.3,23],
]

const peat=0x31212d, bark=0x553039, cedar=0x9e5739, moss=0x709936, pine=0x103d39
export function decorate(land:Land,walls:Wall[]):Prop[]{
  const wood=new Craft(),leaf=new Craft(),cap=new Craft(),glow=new Craft(),stone=new Craft()
  const rng=random(land.seed+521),branches=canopy(land.seed,wood)
  function solid(x:number,z:number,r:number,bottom:number,top:number){
    walls.push({x,z,round:true,width:r*2,depth:r*2,y:(bottom+top)/2,height:top-bottom})
  }
  const elder=landmark('monument',land.seed), hollow=landmark('ruin',9)
  const y=land.ground(...shrine)
  elder.root.position.set(shrine[0],y,shrine[1])
  elder.root.name='懸燈神木'
  hollow.root.position.set(-20,land.ground(-20,18),18)
  hollow.root.name='空心木庭'
  for(const s of [-1,1]){
    solid(s*2.55,15,2.67,y-1,y+3)
    solid(s*3.13,15,2.12,y+3,y+12)
    solid(-20+s*1.73,18,.92,hollow.root.position.y-.8,hollow.root.position.y+4.1)
  }
  walls.push({x:-20,y:hollow.root.position.y+2.72,z:18.41,width:1.94,depth:.67,height:.61})
  for(let i=0;i<11;i++){
    const a=i*TAU/11
    solid(4.8*sin(a+.1),15+4.8*cos(a+.1),.89,y-.8,y+1.42)
  }
  // Change just the fruit in the suspended lantern, leaving the spore bands
  // on the trunk cool. The thin disk around it is a sun seen through branches.
  elder.root.traverse(node=>{
    if(!(node instanceof T.Mesh)||!node.material.isMeshBasicMaterial)return
    const {position:p,color:c}=node.geometry.attributes
    for(let i=0;i<p.count;i++){
      if(Math.abs(p.getX(i))>=1.17||Math.abs(p.getZ(i))>=1.17||Math.abs(p.getY(i)-8.48)>=1.84)continue
      const h=(p.getY(i)-8.48)/1.72
      const hot=(1-h*h)*(.68+.32*cos(p.getX(i)*2))
      c.setXYZ(i,1,.28+.61*hot+.13*h,.041+.27*hot*hot)
    }
  })
  const lamp:Point=[0,y+8.48,15],moonlight:Point=[0,0,0]
  gild(cap,glow,lamp)
  creepers(branches,leaf,glow,lamp)
  glow.hoop(lamp,1.97,.052,0xffce64,48)
  for(let i=0;i<16;i++){
    const a=i*TAU/16,r=i%4===0?2.55:2.23
    glow.beam([2*sin(a),lamp[1]+2*cos(a),15],[r*sin(a),lamp[1]+r*cos(a),15],.055,0xffed99,.005,4)
  }

  for(const [x,z,r,h] of ford){
    stone.stack(x,z,[[-1.29,r*.83,0x2a3746],[h-.17,r,0x435b62],
      [h-.034,r*.89,0x75877b],[h,r*.72,0x9aafa0],[h,.001,0xa9bda9]],10)
  }

  // The fans flare away from the tree. A dark growth ring below the
  // ochre band follows the same rippled edge as the luminous gills.
  function shelf(x:number,y:number,z:number,a:number,r:number,cool:boolean,near:boolean){
    const sides=near?20:9
    const bands=[.04,.83,1,.96,.81,.67,.37,.01]
    const edges=[-.19,-.093,-.013,.064,.145,.18,.261,.29]
    const shades=cool?[0x26686c,0x337f7a,0x7bffd5,0x6cd9a8,0x28776d,0x359683,0x266060,0x143433]
      :[0x793743,0xbd6339,0xffed94,0xffb943,0xa33f27,0xda6829,0xa73c23,0x652031]
    const phase=x*.71+y*1.3
    function point(i:number,u:number):Point{
      const ripple=.064*cos(5*u+phase)+.049*sin(3*u-phase)
      const w=bands[i]*r*(1+ripple+.09*sin(u+phase))
      const side=sin(u)*w,reach=cos(u)*w*(.93-.11*cos(u))
      const lift=r*edges[i]+reach*.084+side*.124*sin(phase)+ripple*w*.46
      return [x+side*cos(a)+reach*sin(a),y+lift,z-side*sin(a)+reach*cos(a)]
    }
    function strip(batch:Craft,rows:number[]){
      const row=(v:number)=>rows[Math.round(v*(rows.length-1))]
      batch.rings(rows.length-1,sides,(v,_,u)=>point(row(v),u),
        (_,y,__,v,u)=>tint(shades[row(v)],.9+.12*sin(u*TAU*7+phase)+.074*cos(y*11-u*TAU*3)))
    }
    strip(cap,[0,1])
    strip(glow,[1,2])
    strip(cap,near?[2,3,4,5,6,7]:[2,3,5,6,7])
  }

  function crown(p:Point,w:number,angle:number){
    for(let k=0;k<5;k++){
      const [x,y,z]=around(k*2.4+angle,w*(k?.63:.04),p[1]+(k?sin(k)*w*.26:w*.42),p[0],p[2])
      const color=k===0?moss:k%2?pine:0x287755
      branches.tuft([x,y,z],w*.91,color)
    }
  }
  for(const [i,[x,z,r,h]] of giants.entries()){
    const y=land.ground(x,z),a=2.4*i,dx=sin(a)*r,dz=cos(a)*r
    solid(x,z,1.12*r,y-2,y+8)
    wood.sweep([[x,y-2,z,1.44*r],[x,y+2,z,1.01*r],[x+.29*dx,y+h*.38,z+.29*dz,.85*r],
      [x-.52*dx,y+h*.72,z-.52*dz,.66*r],[x+dx,y+h,z+dz,.38*r]],peat,cedar,i<4?24:17,2,.13)
    crown([x+dx,y+h,z+dz],r*2.85,a)
    for(let j=0;j<4;j++){
      const b=a+j*TAU/4,tx=sin(b),tz=cos(b)
      const reach=r*rng(1.82,2.37)
      const u=x+reach*tx,v=z+reach*tz
      const foot=land.ground(u,v)
      wood.sweep([[u,foot-.56,v,.15*r],[x+tx*r*1.44,y+.53,z+tz*r*1.44,.39*r],
        [x+tx*r*.93,y+2.6,z+tz*r*.93,.33*r],
        [x+sin(b+.47)*r*.67,y+h*.36,z+cos(b+.47)*r*.67,.16*r]],peat,0x84503a,i<4?10:7,2,.087)
      solid(x+tx*r*1.38,z+tz*r*1.38,.44*r,Math.min(foot,y)-1,y+1.54)
      if(j<2){
        const u=x+tx*r*2.9,v=z+tz*r*2.9
        wood.sweep([[x,y+h*.41,z,r*.66],[x+tx*r*1.46,y+h*.58,z+tz*r*1.46,r*.39],
          [u,y+h*.66,v,r*.14]],bark,moss,7,2)
        branches.tuft([u,y+h*.66,v],r*1.84,j?0x195743:0x22674b,true)
      }
    }
    const facing=Math.atan2(-x,15-z)
    for(let j=0;j<(i<8?6:3);j++){
      const b=facing+.6*sin(j*1.4)+.29*j-.65
      const w=r*rng(.23,.56)*(j===0?1.25:1)
      const lift=.73+j*.83,lean=.29*Math.max(lift-2,0)/(h*.38-2)
      shelf(...around(b,r*(1.09-.032*j)+.26*w,y+lift,x+dx*lean,z+dz*lean),
        b,w,i>=6&&i<=10||j===4,i<2)
    }
  }

  // Crown silhouettes close the gaps between the far pines at the rim.
  for(let i=0;i<38;i++){
    const a=i*TAU/38+rng(-.049,.049),d=rng(50,58)
    const x=d*sin(a),z=d*cos(a),y=land.ground(x,z),r=rng(1.3,3.1),h=y+rng(15,30)
    const u=x+rng(-3,3),v=z+rng(-3,3)
    wood.sweep([[x,y-6,z,r*1.3],[x,y+6,z,r],[u,h,v,.72*r]],peat,0x34564c,8,2,.14)
    branches.tuft([u,h,v],6.8,i%3?pine:0x26664c)
  }

  const pods:Prop[]=[]
  // High vaulted boughs, with a second, lower limb carrying the flower
  // tassels. Curves for wood and hanging gardens share the same knots.
  for(const i of [0,2,4,6]){
    const [x,z]=giants[i],[u,v]=giants[i+1],moon=i===6
    const y=land.ground(x,z),h=land.ground(u,v)
    const angle=Math.atan2(u-x,v-z)
    const bough=(t:number,lift:number,offset:number):Point=>[
      x+(u-x)*t+offset*cos(angle),y+(h-y)*t+lift,z+(v-z)*t-offset*sin(angle),
    ]
    wood.sweep([[x,y+6,z,1.57],[...bough(.16,13,-1),1.31],[...bough(.58,17,.5),1.07],
      [...bough(.89,14,1.1),1.5],[u,h+6,v,1.42]],bark,moss,12,3,.097)
    const knots=[bough(0,4.4,0),bough(.18,7.2,.1),bough(.43,9.42,-1),
      bough(.76,8.6,-.21),bough(.94,6.54,.5),bough(1,5.5,0)]
    wood.sweep(knots.map((p,j)=>[...p,[1.14,.89,.61,.72,.84,1][j]]),bark,cedar,10,3,.11)
    const branch=new T.CatmullRomCurve3(knots.map(p=>new T.Vector3(...p)))
    if(!moon){
      for(const t of [.295,.632]){
        const p=branch.getPoint(t)
        pods.push(seedPod(p,p.y-land.ground(p.x,p.z)-(t<.5?3.52:4.24),i+t))
      }
    }
    for(let j=0;j<18;j++){
      const t=(j+.5)/18
      const p=branch.getPoint(t)
      const w=rng(.69,1.28)
      branches.spray([p.x,p.y+.54,p.z],w,j%2?0x3b773a:moss)
      if(moon&&Math.abs(t-.5)<.22)continue
      const drop=rng(1.74,4.9)*(i===0&&Math.abs(t-.5)<.21?.46:1)
      const d=Math.max(.4,Math.min(drop,p.y-land.ground(p.x,p.z)-3.12))
      const end=p.y-d
      const dx=rng(-.36,.36),dz=rng(-.28,.28)
      leaf.sweep([[p.x,p.y,p.z,.078],[p.x+dx,p.y-.55*d,p.z+dz,.047],[p.x,end,p.z,.025]],pine,0x92ac4b,4,2)
      for(let k=0;k<8;k++){
        const t=k*.117
        const a=k*2.4+j
        const cx=p.x+dx*sin(Math.PI*t),cz=p.z+dz*sin(Math.PI*t),cy=p.y-t*d
        const b=leaf.positions.length/3,w=(1-t*.72)*.49
        leaf.vertex(cx,cy,cz,pine)
        leaf.vertex(...around(a-.52,w*.63,cy-.32,cx,cz),0x539146)
        leaf.vertex(...around(a,w,cy-.72,cx,cz),moon?0x6feeba:0xb8d656)
        leaf.vertex(...around(a+.52,w*.63,cy-.32,cx,cz),0x417936)
        leaf.quad(b,b+1,b+2,b+3)
      }
      glow.stack(p.x,p.z,[[end-.54,.004,moon?0x72baa2:0xf87521],
        [end-.19,.115,moon?0xd6fffe:0xffed85],[end,.006,0xe4ae40]],5)
    }
    if(moon){
      const p=branch.getPoint(.5)
      const cy=p.y-3.57
      moonlight[0]=p.x
      moonlight[1]=cy
      moonlight[2]=p.z
      wood.beam(p.toArray(),moonlight,.038,cedar)
      // A hammered crescent with its horns raised over the roost.
      for(let j=0;j<=36;j++){
        const a=(j/36-.5)*4.13,delta=cos((j/36-.5)*Math.PI)
        const k=glow.positions.length/3
        for(const r of [2.61,2.6-.87*delta])
          glow.vertex(p.x+r*sin(a),cy-r*cos(a),p.z, r>2.6?0x84ffe6:0xfffae3)
        if(j)glow.quad(k-2,k-1,k+1,k)
      }
      glow.jewel([p.x,cy,p.z],.33,1.42,0xffefa7)
    }
  }

  // Notched lily pads, in rafts beyond the stepping line. Small white
  // flowers and their yellow centres pick out the edges of the channel.
  for(const [cx,cz] of [[-11,1],[-8,4.6],[-3,1],[1,3],[6,4],[13,1.5],[16,5],[28,2],[-31,4]]){
    for(let j=0;j<6;j++){
      const [x,,z]=around(j*2.4,j?.74+.078*j:0,0,cx,cz)
      if(land.bank(x,z)>-.49)continue
      const r=j?rng(.22,.47):.6,h=.058+.004*j
      const k=leaf.positions.length/3
      leaf.vertex(x,h,z,0x176052)
      for(let n=0;n<=12;n++){
        const a=j+n*(TAU-.32)/12
        leaf.vertex(...around(a,r,h+.032+.027*cos(3*a),x,z),j%2?0x54a351:0x93bf67)
        if(n)leaf.indices.push(k,k+n,k+n+1)
      }
      if(j===0){
        for(let n=0;n<9;n++){
          const a=n*2.4,w=n<5?.31:.19
          const b=leaf.positions.length/3
          leaf.vertex(x,h,z,0xf79772)
          leaf.vertex(...around(a-.55,w*.65,h+.082,x,z),0xffcaaf)
          leaf.vertex(...around(a,w,h+.48-w,x,z),0xfffffc)
          leaf.vertex(...around(a+.55,w*.65,h+.082,x,z),0xffefbf)
          leaf.quad(b,b+1,b+2,b+3)
        }
        glow.oval([x,h+.14,z],[.092,.14,.092],0xffe27b,undefined,5)
      }
    }
  }

  const root=new T.Group(),ferns=understory(land)
  root.name='垂蘿古林'
  root.add(oldWood(wood,land),ferns.mesh,stone.mesh(naturalSurface('slate')),
    leaf.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})),
    cap.mesh(new T.MeshLambertMaterial({vertexColors:true})),
    glow.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false))
  return [elder,hollow,{root,update:ferns.update},lights(land,lamp,moonlight),branches.finish(),...pods]
}

// The shell splits around a luminous seed. Swing the complete pod about
// the bough, so that even the longest stem stays attached in the wind.
function seedPod(anchor:T.Vector3,length:number,phase:number):Prop{
  const shell=new Craft(),fruit=new Craft(),root=new T.Group()
  const y=-length
  shell.sweep([[0,0,0,.068],[.09,y*.4,-.13,.043],[0,y+.66,0,.079]],pine,moss,5,3)
  fruit.stack(0,0,[[y-1.04,.001,0xfb8837],[y-.51,.29,0xffb638],[y-.24,.46,0xfff6a1],
    [y+.086,.43,0xffe477],[y+.64,.051,0xd37a26]],10)
  for(let j=0;j<5;j++){
    const a=j*TAU/5
    shell.sweep([[0,y+.78,0,.12],[...around(a,.46,y+.23),.081],
      [...around(a+.47,.47,y-.36),.051],[...around(a+.56,.1,y-.89),.011]],moss,cedar,5,2)
    const k=shell.positions.length/3
    shell.vertex(0,y+.71,0,pine)
    for(let i=0;i<3;i++){
      const b=a+(i-1)*.55
      shell.vertex(...around(b,i===1?.65:.54,y+(i===1?.47:.29)),i===1?0xe8bd46:0x789b39)
    }
    shell.vertex(...around(a,1.07,y+.25+.17*sin(j)),0xe0e556)
    shell.indices.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
  }
  root.position.copy(anchor)
  root.add(shell.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})),
    fruit.mesh(new T.MeshBasicMaterial({vertexColors:true}),false))
  return {root,update:t=>{
    root.rotation.z=.064*sin(t*1.18+phase)
    root.rotation.x=.039*sin(t*.89+phase*2)
    root.rotation.y=phase+.15*sin(t*.67+phase)
  }}
}
