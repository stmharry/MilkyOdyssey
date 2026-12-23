import * as T from 'three'
import { around, Craft, cos, sin, TAU, type Point } from '../../../art/landmarks/craft.ts'
import type { Prop } from '../../../art/contracts.ts'
import { tint, type Paint } from '../../../art/mesh.ts'
import { random } from '../../../engine/math.ts'
import type { Land, Wall } from '../../valley.ts'
import { petals, sap, silk, weather } from './surfaces.ts'

// Diamonds are only a few pixels wide. A single shared equator avoids the
// internal caps and duplicate vertices of two joined cones.
class Sparks extends Craft {
  override jewel([x,y,z]:Point,r:number,h:number,c:Paint,sides=6){
    const p=this.positions.length/3
    this.vertex(x,y-h/2,z,tint(c,.51))
    this.vertex(x,y+h/2,z,tint(c,1.24))
    for(let j=0;j<sides;j++){
      this.vertex(...around(j*TAU/sides,r,y,x,z),c)
      const a=p+2+j,b=p+2+(j+1)%sides
      this.indices.push(p,b,a,p+1,a,b)
    }
  }
}

export const bark=0x24182e,claret=0x742142,gold=0xffb347
export class Garden {
  body=new Craft()
  leaves=new Craft()
  fire=new Sparks()
  stitches:number[]=[]
  petalUV:number[]=[]
  bursts:(Point|null)[]=[]
  rng:ReturnType<typeof random>
  constructor(readonly land:Land,readonly walls:Wall[]){
    this.rng=random(land.seed+23)
  }

  trunk(x:number,z:number,r:number,h:number){
    this.walls.push({x,z,y:this.land.ground(x,z)+h/2-1,height:h+2,width:r*2,depth:r*2,round:true})
  }

  // Bake a warm northwest rim on the folds of the bark and the broken columns.
  // Only the solid meshes participate in the shadow pass.
  batch(name:string,wood=false):Prop{
    const root=new T.Group()
    root.name=name
    const time={value:0},fabric=this.stitches.length>0
    for(const b of [this.body,this.leaves,this.fire]){
      if(!b.indices.length)continue
      const face=b===this.leaves
      const m=b===this.fire?new T.MeshBasicMaterial({vertexColors:true}):
        new T.MeshLambertMaterial({vertexColors:true,side:face?T.DoubleSide:T.FrontSide})
      if(b===this.body)weather(m,wood)
      if(wood&&b===this.fire)sap(m,time)
      const mesh=b.mesh(m,b===this.body)
      if(face&&fabric)silk(mesh,this.stitches,time)
      if(face&&this.petalUV.length)petals(mesh,this.petalUV)
      if(b===this.body){
        const {normal:n,color:c}=mesh.geometry.attributes
        for(let i=0;i<n.count;i++){
          const edge=Math.max(0,-.66*n.getX(i)+.35*n.getY(i)-.66*n.getZ(i))**4
          c.setXYZ(i,c.getX(i)+edge*.218,c.getY(i)+edge*.064,c.getZ(i)+edge*.014)
        }
      }
      root.add(mesh)
    }
    this.body=new Craft();this.leaves=new Craft();this.fire=new Sparks()
    this.stitches=[];this.petalUV=[]
    return wood||fabric?{root,update(t){time.value=t}}:{root}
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

  // Two facets per blade keep the narrow red shoots readable against
  // the soil without another foliage pass. The seed stays local.
  shoots([x,y,z]:Point,r:number,angle:number,n:number,tip:number){
    const b=this.leaves
    for(let j=0;j<n;j++){
      const a=angle+j*2.4,length=r*(.68+.28*sin(7.31*a))
      const h=r*(.59+.28*cos(4.27*a)),w=r*(.104+.038*sin(5*a))
      const m=b.positions.length/3
      b.vertex(x,y,z,0x34182e)
      for(const side of [-1,1]){
        b.vertex(...around(a,length*.37,y+h*.67,x+side*w*cos(a),z-side*w*sin(a)),
          tint(0xad2853,side<0?.49:.85))
      }
      b.vertex(...around(a,length,y+h,x,z),tint(tip,.84+.37*sin(j*3.6+angle)))
      b.indices.push(m,m+1,m+3,m,m+3,m+2)
    }
  }

  // Raised keels, rolled backs and a bite missing from one edge of each petal.
  orchid([x,y,z]:Point,r:number,spent=false){
    // Spent petals hold their shape. The fleshy edges dry to a dusty lilac,
    // leaving the last red pigment in the throat and along the midrib.
    const petals=spent?[0x371632,0x711f50,0x853860,0x774279,0x99658d,0x522d56]:
      [0x651637,0xb91949,0xea3759,0xff6664,0xff967a,0xfc3853]
    const anther=spent?0x986278:gold
    const {body,leaves:b,fire,rng}=this
    for(let i=0;i<11;i++){
      const a=i*TAU/11, l=r*rng(.73,1.23), curl=i%2?.41:.09
      const k=b.positions.length/3
      const tear=i%3?-1:1
      for(let j=0;j<6;j++){
        const u=[.04,.36,.66,.75,.87,1][j],w=[.05,.19,.23,.21,.16,.013][j]
        const base=petals[j]
        for(let s=-1;s<=1;s++){
          const idx=b.positions.length/3*2
          this.petalUV[idx]=Math.round((s+1)*127.5)
          this.petalUV[idx+1]=Math.round(u*255)
          const nick=s===tear&&j===3
          const d=(nick?.24:1)*s*w*l, t=a+.39*u
          const height=(u*curl+.41*sin(u*2.83)+w*(s===0?.68:-.21)+.087*s+.046*sin(4*a+u*6)*u)*l
          b.vertex(...around(t,l*(u-(nick?.14:0)),y+height,x+d*cos(t),z-d*sin(t)),tint(base,s===0?1.61:s<0?.59:1))
          if(s>-1&&j){
            const p=k+j*3+1+s
            b.quad(p-4,p-3,p,p-1)
          }
        }
      }
      const tip=around(a,r*.23,y+r*rng(.58,.97),x,z)
      body.sweep([[x,y,z,.027*r],[...tip,.009*r]],claret,anther,4,1)
      fire.jewel(tip,.046*r,.18*r,anther,4)
    }
    fire.oval([x,y+r*.24,z],[.24*r,.36*r,.24*r],spent?0x782944:0xff622b,undefined,7)
    this.bursts.push(spent?null:[x,y+.7*r,z])
  }

  // Spent husks pinch inward. The ripe fruit sags to one side, splitting
  // along its ribs. All variation is local so placement RNG stays untouched.
  pod([x,y,z]:Point,r:number){
    const {body,fire}=this
    const phase=x*4.13-z*1.87,ripe=sin(phase),lobes=ripe<-.24?4:5
    const length=r*(.95-.16*ripe),width=r*(.87+.17*ripe),twist=.55*cos(phase)
    const rows=[[0,.022],[.34,.6-.21*ripe],[1.13,1],[1.73,.71+.18*ripe],[2.16,.21],[2.49,.009]]
    const skin=[claret,0xe25343,ripe<0?0x992047:0xec4143,ripe<0?0x531237:0xa51640,0x491d3a,bark]
    const point=(j:number,a:number,flare=1):Point=>{
      const [h,w]=rows[j],t=a+phase+twist*(1-j/5)
      return around(t,w*width*flare*(1+.14*cos(lobes*a)+.09*sin(a+phase)),
        y-length*h,x+.12*h*r*cos(phase),z+.07*h*r*sin(phase))
    }
    body.rings(5,lobes*2,(v,_,a)=>point(5-Math.round(5*v),a),
      (_,__,___,v,u)=>tint(skin[Math.round(v*5)],.86+.43*cos(lobes*u*TAU)))
    for(let k=0;k<lobes;k++){
      const a=k*TAU/lobes,i=fire.positions.length/3
      const split=.78+.36*ripe+.29*cos(k*2+phase)
      for(let j=1;j<=4;j++){
        for(const s of [-1,1]){
          const t=a+s*[0,.005,.083,.058,.006][j]*split
          fire.vertex(...point(j,t,1.024),j===3&&split>.74?gold:j===2?0xff6635:0xcd1544)
        }
        if(j>1){
          const p=i+(j-1)*2
          fire.quad(p,p+1,p-1,p-2)
        }
      }
      this.blade([x,y,z],a+phase,width*1.05,r*.29,-.18*r,(.67+.31*sin(k+phase))*r,bark,0xb1384f)
      if(ripe<-.24&&k%2===0)this.blade(point(3,a),phase+a,.54*r,.16*r,-.68*r,.28*r,claret,0xef6547)
    }
    if(ripe>.36){
      const [u,v,d]=point(5,0)
      fire.jewel([u,v-.1*r,d],.108*r,.45*r,0xff7435,5)
    }
  }

  // Trace split lips directly along the trunk's spline rings. Each raised
  // lip darkens into the crevice, leaving a narrow core of weeping resin.
  private scars(start:number,phase:number,w:number){
    const {body:b,fire}=this
    const at=(j:number,k:number)=>new T.Vector3().fromArray(b.positions,start+3*(12*j+(k+12)%12))
    for(let n=0;n<3;n++){
      const k=1+n*4+Math.round(sin(phase+n)),first=1+(n+Math.floor(Math.abs(phase)))%3
      for(let j=0;j<6;j++){
        const row=first+j,p=at(row,k)
        const out=p.clone().sub(at(row,k+6)).normalize()
        const open=[.013,.29,.57,.32,.21,.009][j]*(.79+.19*cos(phase+2*j+n))
        const i=b.positions.length/3,m=fire.positions.length/3
        for(const side of [-1,1]){
          const along=at(row,k+side).sub(p)
          const point=(t:number,d:number):Point=>p.clone().addScaledVector(along,t*open)
            .addScaledVector(out,d*w*open).toArray()
          b.vertex(...point(1.35,-.04),bark)
          b.vertex(...point(.76,.24),side===1?0xb65a48:0x853044)
          b.vertex(...point(.15,.066),0x340e26)
          fire.vertex(...point(.14,.101),[claret,0xb71639,0xff5426,0xff9950,0xd5293c,claret][j])
        }
        if(j){
          for(const u of [i,i+1])b.quad(u-6,u-5,u+1,u)
          for(const u of [i+5,i+4])b.quad(u-6,u-7,u-1,u)
          fire.quad(m-2,m-1,m+1,m)
        }
      }
    }
    // Clusters of striped shelf fungi take hold just below the first fork.
    for(let j=0;j<3;j++){
      const k=9+j%2,p=at(2+j%2,k),d=p.clone().sub(at(2+j%2,k+6))
      const a=Math.atan2(d.x,d.z)+.34*sin(phase+3*j),r=w*(j===0?.51:.32)
      const m=this.leaves.positions.length/3
      for(let f=0;f<=5;f++){
        const t=a+(f-2.5)*.59
        for(const [u,v,c] of [[-.13,0,0x502136],[.73,.24,0xac4440],[1,.14,0xff995b],[.93,0,0x822b40]]){
          const h=p.y+j*.09*w+r*(v+.082*sin(t*3))
          this.leaves.vertex(...around(t,r*u,h,p.x,p.z),c)
        }
        if(f)for(let s=0;s<3;s++){
          const i=m+4*f+s
          this.leaves.quad(i-4,i,i+1,i-3)
        }
      }
    }
  }

  tree(x:number,z:number,h:number,angle:number,bloom=false){
    const {body:b,land,rng}=this,y=land.ground(x,z),w=h*.083
    const at=(a:number,d:number,v:number)=>around(a,d*h,y+v*h,x,z)
    this.trunk(x,z,w*.99,h*.74)
    const elbow=at(angle,.046,.31),fork=at(angle+1.48,.105,.54),crown=at(angle+2.1,.163,.72)
    const start=b.positions.length
    b.sweep([[x,y-.83,z,w*1.54],[x,y+h*.136,z,w],[...elbow,w*.81],[...fork,w*.57],
      [...crown,w*.38],[...at(angle+2.66,.18,.89),w*.25],[...at(angle+3.7,.27,1),.008]],
      0x341f36,0x844055,12,2,.175)
    this.scars(start,x+.41*z,w)
    for(let j=0;j<5;j++){
      const a=angle+j*TAU/5
      const [u,,v]=at(a,rng(.145,.26),0)
      b.sweep([[x,y+w*2.3,z,w*.55],[...at(a+.45,.094,.056),w*.39],
        [u,land.ground(u,v)-.16,v,.02]],0x391f35,claret,4,2,.13)
      if(j!==2&&!land.clear(u,v,.25))this.shoots([u,land.ground(u,v)-.088,v],w*.87,a,7,0xf3824d)
    }
    for(let j=0;j<5;j++){
      const a=angle+2.4*j,base=j===0?elbow:j<3?fork:crown
      const v=.41+.076*j,arm=at(a,.21,v+.044*sin(z+j))
      const tip=at(a+.27,.348,v+.15),hook=at(a-.09,.399,v+.27+.078*sin(x-j))
      b.sweep([[...base,w*.49],[...arm,w*.37],[...tip,w*.21],[...hook,.012]],0x432038,0x98394f,6,2,.16)
      const twig=at(a-.77,.32,v+.17)
      b.sweep([[...arm,w*.235],[...at(a-.31,.249,v+.12),w*.127],[...twig,.006]],
        bark,0xba4552,4,1)
      if(j!==2)this.shoots(twig,h*.114,a,5,0xf05b44)
      if(j===2&&bloom)this.orchid(tip,.21*h)
      else if(j===1||j===3||j===0&&h>9){
        const fruit:Point=[tip[0],tip[1]-h*rng(.043,.143),tip[2]]
        b.sweep([[...tip,.054],[...fruit,.03]],bark,claret,4,1)
        this.pod(fruit,w*rng(.54,.82))
      }
      for(let k=0;k<4;k++)this.blade(tip,a+k*1.68,rng(.074,.162)*h,w*.36,w*.56,w*rng(.4,1.6),
        claret,k===0?0xef6659:0xa3274d)
    }
  }
}
