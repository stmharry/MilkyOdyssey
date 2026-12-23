import * as T from 'three'
import { around, Craft, cos, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import type { Prop } from '../../../art/contracts.ts'
import { tint } from '../../../art/mesh.ts'
import { random } from '../../../engine/math.ts'
import type { Land, Wall } from '../../valley.ts'

export const bark=0x24182e,claret=0x742142,gold=0xffb347
export class Garden {
  body=new Craft()
  leaves=new Craft()
  fire=new Craft()
  bursts:Point[]=[]
  rng:ReturnType<typeof random>
  constructor(readonly land:Land,readonly walls:Wall[]){
    this.rng=random(land.seed+23)
  }

  trunk(x:number,z:number,r:number,h:number){
    this.walls.push({x,z,y:this.land.ground(x,z)+h/2-1,height:h+2,width:r*2,depth:r*2,round:true})
  }

  // Bake a warm northwest rim on the folds of the bark and the broken columns.
  // Only the solid meshes participate in the shadow pass.
  batch(name:string):Prop{
    const root=new T.Group()
    root.name=name
    for(const b of [this.body,this.leaves,this.fire]){
      if(!b.indices.length)continue
      const face=b===this.leaves
      const m=b===this.fire?new T.MeshBasicMaterial({vertexColors:true}):
        new T.MeshLambertMaterial({vertexColors:true,side:face?T.DoubleSide:T.FrontSide})
      const mesh=b.mesh(m,b===this.body)
      if(b===this.body){
        const {normal:n,color:c}=mesh.geometry.attributes
        for(let i=0;i<n.count;i++){
          const edge=Math.max(0,-.66*n.getX(i)+.35*n.getY(i)-.66*n.getZ(i))**4
          c.setXYZ(i,c.getX(i)+edge*.218,c.getY(i)+edge*.064,c.getZ(i)+edge*.014)
        }
      }
      root.add(mesh)
    }
    this.body=new Craft();this.leaves=new Craft();this.fire=new Craft()
    return {root}
  }

  // Five vertices along a folded blade, used for everything from the
  // apothecary's mint to the sickles sprouting under the fruit.
  blade([x,y,z]:Point,a:number,length:number,w:number,h:number,droop:number,base:number,tip:number){
    const b=this.leaves,i=b.positions.length/3
    b.vertex(x,y,z,base)
    for(const j of [-1,0,1]){
      b.vertex(...around(a,length*.49,y+h+(j===0?w*.49:0),x+j*w*cos(a),z-j*w*sin(a)),
        tint(tip,j===0?1.28:j===1?.86:.59))
    }
    b.vertex(...around(a,length,y+h-droop,x,z),tip)
    b.indices.push(i,i+1,i+2, i,i+2,i+3, i+1,i+4,i+2, i+2,i+4,i+3)
  }

  // Raised keels, rolled backs and a bite missing from one edge of each petal.
  orchid([x,y,z]:Point,r:number){
    const {body,leaves:b,fire,rng}=this
    for(let i=0;i<11;i++){
      const a=i*TAU/11, l=r*rng(.73,1.23), curl=i%2?.41:.09
      const k=b.positions.length/3
      const tear=i%3?-1:1
      for(let j=0;j<6;j++){
        const u=[.04,.36,.66,.75,.87,1][j],w=[.05,.19,.23,.21,.16,.013][j]
        const base=[0x651637,0xb91949,0xea3759,0xff6664,0xff967a,0xfc3853][j]
        for(let s=-1;s<=1;s++){
          const nick=s===tear&&j===3
          const d=(nick?.24:1)*s*w*l, t=a+.39*u
          const height=(u*curl+.41*sin(u*2.83)+w*(s===0?.61:-.21)+.087*s)*l
          b.vertex(...around(t,l*(u-(nick?.14:0)),y+height,x+d*cos(t),z-d*sin(t)),tint(base,s===0?1.41:s<0?.62:1))
          if(s>-1&&j){
            const p=k+j*3+1+s
            b.quad(p-4,p-3,p,p-1)
          }
        }
      }
      const tip=around(a,r*.23,y+r*rng(.58,.97),x,z)
      body.beam([x,y,z],tip,.027*r,claret,.009*r,4)
      fire.jewel(tip,.046*r,.18*r,gold,4)
    }
    fire.oval([x,y+r*.24,z],[.24*r,.36*r,.24*r],0xff622b,undefined,7)
    this.bursts.push([x,y+.7*r,z])
  }

  // An infected pear. The seams between its lobes fan open like a lantern.
  pod([x,y,z]:Point,r:number){
    const {body,fire}=this
    const rows=[[0,.02],[.31,.68],[1.04,1],[1.67,.74],[2.13,.18],[2.49,.008]]
    body.rings(5,10,(v,_,a)=>{
      const [h,w]=rows[5-Math.round(5*v)]
      return around(a+.53*v,w*r*(1+.13*cos(5*a)),y-r*h,x,z)
    },(_,__,___,v,u)=>tint([claret,0xd64148,0xa81d44,0x671341,0x3c2146,bark][Math.round(v*5)],
      .87+.31*cos(5*u*TAU)))
    for(let k=0;k<5;k++){
      const a=k*TAU/5
      const i=fire.positions.length/3
      for(let j=1;j<=4;j++){
        const [h,w]=rows[j]
        for(const s of [-1,1]){
          const t=a+.53*(1-j/5)+s*[0,.004,.065,.049,.006][j]
          fire.vertex(...around(t,w*r*1.139,y-r*h,x,z),j===3?gold:0xff423e)
        }
        if(j>1){
          const p=i+(j-1)*2
          fire.quad(p,p+1,p-1,p-2)
        }
      }
      this.blade([x,y,z],a,r*.93,r*.29,-.26*r,.54*r,bark,0x862947)
    }
  }

  tree(x:number,z:number,h:number,angle:number,bloom=false){
    const {body:b,land,rng}=this,y=land.ground(x,z),w=h*.083
    const at=(a:number,d:number,v:number)=>around(a,d*h,y+v*h,x,z)
    this.trunk(x,z,w*.99,h*.74)
    const elbow=at(angle,.046,.31),fork=at(angle+1.48,.105,.54),crown=at(angle+2.1,.163,.72)
    b.sweep([[x,y-.83,z,w*1.54],[x,y+h*.136,z,w],[...elbow,w*.81],[...fork,w*.57],
      [...crown,w*.38],[...at(angle+2.66,.18,.89),w*.25],[...at(angle+3.7,.27,1),.008]],
      bark,0x6e374b,9,2,.17)
    for(let j=0;j<5;j++){
      const a=angle+j*TAU/5
      const [u,,v]=at(a,rng(.145,.26),0)
      b.sweep([[x,y+w*2.3,z,w*.55],[...at(a+.45,.094,.056),w*.39],
        [u,land.ground(u,v)-.16,v,.02]],bark,claret,5,2)
    }
    for(let j=0;j<5;j++){
      const a=angle+2.4*j,base=j===0?elbow:j<3?fork:crown
      const v=.41+.076*j,arm=at(a,.21,v),tip=at(a+.27,.348,v+.15),hook=at(a-.09,.399,v+.27)
      b.sweep([[...base,w*.49],[...arm,w*.37],[...tip,w*.21],[...hook,.012]],bark,claret,6,2,.14)
      b.sweep([[...arm,w*.235],[...at(a-.31,.249,v+.12),w*.127],[...at(a-.77,.32,v+.17),.006]],
        bark,0xba4552,4,1)
      if(j===2&&bloom)this.orchid(tip,.21*h)
      else if(j===1||j===3||j===0&&h>9){
        const fruit:Point=[tip[0],tip[1]-h*rng(.043,.143),tip[2]]
        b.beam(tip,fruit,.046,bark,.032,4)
        this.pod(fruit,w*rng(.54,.82))
      }
      for(let k=0;k<4;k++)this.blade(tip,a+k*1.68,rng(.074,.162)*h,w*.36,w*.56,w*rng(.4,1.6),
        claret,k===0?0xef6659:0xa3274d)
    }
  }
}
