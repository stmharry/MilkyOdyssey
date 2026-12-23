import * as T from 'three'
import { random, TAU } from '../engine/math.ts'
import { MeshBuilder, tint, type Paint, type Point } from './mesh.ts'
import { timber } from '../world/pigment.ts'
import { clipPatches } from '../world/visibility.ts'

const {sin,cos,PI}=Math
const bark=0x5f372c, cedar=0xa3653e, wheat=0xe9b460, brass=0xdca04a
const iron=0x324343, slip=0xe3cc94, green=0x406535
const glazes=[0x3e7276,0x803931,0x516541,0xb46436,0x3c5b66]

/** Thin details have their own distance cutoff. Each facade fits inside the
 * original movement envelope. Use the local origin at the centre of a wall. */
class Detail extends MeshBuilder {
  rand:ReturnType<typeof random>
  constructor(readonly seed:number){super();this.rand=random(seed*173)}
  face(a:Point,b:Point,c:Point,d:Point,shade:Paint,top:Paint=shade){
    const n=this.positions.length/3
    this.vertex(...a,shade);this.vertex(...b,shade)
    this.vertex(...c,top);this.vertex(...d,top)
    this.quad(n,n+1,n+2,n+3)
  }
  // Glazed crocks with a buff strip at the rim, a recessed interior, and
  // sometimes a spray of folded leaf blades draped over the lip.
  crock(x:number,z:number,h:number,plant:boolean,shade:Paint){
    const r=h*(plant?.41:.33)
    this.lathe([[-.054,r*.68,r*.68,z,x],[h*.11,r*.81,r*.81,z,x],
      [h*.55,r,r,z,x],[h*.79,r*.96,r*.96,z,x],[h*.9,r*.73,r*.73,z,x],
      [h*.945,r*.86,r*.86,z,x],[h,r*.86,r*.86,z,x],[h,r*.695,r*.695,z,x],
      [h*.9,r*.637,r*.637,z,x],[h*.88,.002,.002,z,x]],(_,y,__,v)=>
      v>.78?0x342428:v>.655?slip:tint(shade,.65+.44*y/h),10,1)
    for(const k of [.57,.68])this.pillar([x,h*k,z],r*1.011,r*1.017,.021,tint(slip,k+.13),10)
    if(!plant){
      this.pillar([x,h*1.016,z],r*.788,r*.536,.067,cedar,10)
      this.pillar([x,h+.071,z],.057,.059,.06,brass,7)
      return
    }
    for(let j=0;j<18;j++){
      const a=this.rand(0,TAU),reach=this.rand(.8,1.82)*r
      const high=this.rand(.85,2.54)*r
      const p=(t:number,w:number):Point=>[x+sin(a)*reach*t+cos(a)*w,
        .9*h+high*(t*(2.42-t*1.72))-.68*Math.abs(w),z+cos(a)*reach*t-sin(a)*w]
      const tone=tint(j%3===0?0x98af51:0x5a8938,this.rand(.86,1.18))
      for(const s of [-1,1])this.face(p(0,0),p(.49,s*r*.29),p(1,0),p(.45,0),green,tone)
    }
  }
  woodpile(x:number){
    for(const s of [-1,1])this.box([x+s*.62,.28,.421],[.088,.72,.35],bark)
    for(let j=0;j<3;j++)for(let i=0;i<5-j;i++){
      const u=x+(i+.5*j-2)*.225,v=.099+.194*j
      const z=this.rand(.542,.64),r=this.rand(.088,.123)
      this.pillar([u,v,.5*z+.065],r,r,z-.12,tint(bark,this.rand(.73,1.5)),7,[PI/2,0,0])
      this.pillar([u,v,z+.017],r*.78,r*.782,.029,tint(wheat,this.rand(.67,1.1)),7,[PI/2,0,0])
      this.face([u,v,z+.033],[u+.018,v+.006,z+.033],[u+.027,v+r*.71,z+.033],[u+.012,v+.016,z+.033],bark)
    }
    for(const s of [-1,1])this.beam([x+s*.36,.02,.65],[x+s*.27,.58,.65],.016,0xce9862)
  }
  // Jade studs, bronze door pulls and the riveted end of each strap.
  pulls(){
    for(const s of [-1,1]){
      for(const y of [.746,2.274]){
        this.box([s*.58,y,.256],[.41,.072,.027],iron)
        this.box([s*.378,y,.258],[.091,.091,.03],iron,[0,0,PI/4])
        for(const x of [.38,.56,.704])this.pillar([x*s,y,.279],.022,.019,.024,brass,7,[PI/2,0,0])
      }
      const x=s*.16
      this.pillar([x,1.439,.265],.063,.047,.091,iron,8,[PI/2,0,0])
      this.rings(5,11,(v,_,a)=>[x+sin(a)*(.092+.015*cos(v*TAU)),
        1.36+cos(a)*(.092+.015*cos(v*TAU)),.31+.015*sin(v*TAU)],brass)
      this.box([s*.81,.51,.182],[.186,.32,.17],iron)
      this.box([s*.81,.68,.182],[.217,.054,.19],brass)
    }
    this.box([0,.378,.37],[1.413,.035,.452],0xb4764e)
    for(let i=-3;i<=3;i++)this.box([i*.19,.4,.37],[.166,.015,.446],i%2?0xc18a58:0xd6a777)
  }
  bay(i:number,span:number,depth:number,shop:boolean){
    const start=this.positions.length
    // Staggered foot stones with weathered bevels in front of the masonry.
    let x=-span-.126
    while(x<span+.04){
      const end=span+.126,next=Math.min(x+this.rand(.49,1.056),end)
      const ox=next>end-.24?end:next
      const top=this.rand(.121,.224),z=this.rand(.204,.26)
      const tone=tint(0x928475,this.rand(.75,1.126))
      const a:Point=[x+.014,top-.03,z],b:Point=[ox-.017,top-.03,z]
      this.face([x,-.42,z],[ox-.005,-.42,z],b,a,tint(0x38483c,.82),tone)
      this.face(a,b,[ox-.013,top,.142],[x+.023,top,.142],tone,tint(tone,1.23))
      this.face([x,-.28,.14],[x,-.42,z],a,[x+.023,top,.142],tone)
      this.face([ox-.005,-.42,z],[ox,-.28,.14],[ox-.013,top,.142],b,tint(tone,.74))
      x=ox
    }
    for(const s of [-1,1]){
      for(let n=0;n<3;n++){
        const w=(.17+.108*n)*s,h=2.859+.089*n
        this.box([s*span-w,h,.172],[.168+n*.072,.084,.227+n*.072],n%2?0x995436:bark)
      }
      this.box([s*(span-.179),2.855,.179],[.088,.088,.215],slip,[0,0,PI/4])
      this.box([s*(span-.061),.524,.128],[.184,.162,.09],iron)
      this.box([s*(span-.061),.619,.128],[.184,.031,.095],brass)
    }
    if(!i&&!shop)this.pulls()
    if(i){
      // Contrasting shutters fold against the two returns of the central mullion.
      for(const s of [-1,1]){
        const u=s*span*.124
        const shade=(i+this.seed)%3===1?0x346662:0x88422e
        this.box([u,1.77,.126],[.242,1.422,.116],tint(shade,.72))
        for(let j=0;j<7;j++)this.box([u,1.212+j*.183,.193],[.217,.16,.05],shade,[.286,0,0])
        for(const y of [1.17,2.36])this.box([u,y,.236],[.271,.05,.038],0xcca052)
      }
      if((this.seed+i)%3===0)this.woodpile(-span*.48)
      else{
        const k=(this.seed+i)%glazes.length
        this.crock(-span*.54,.413,.584,i%2===1,glazes[k])
        this.crock(-span*.54+.437,.462,.417,false,glazes[(k+1)%glazes.length])
      }
      if(i===3)this.crock(span*.55,.451,.638,true,0x8b5939)
    }
    // Small rosettes and grass clumps soften the stone / earth boundary.
    for(let k=0;k<7;k++){
      const u=(k%2?1:-1)*this.rand(span*.64,span+.02),z=this.rand(.247,.362)
      for(let j=0;j<6;j++){
        const d=this.rand(-.14,.14),h=this.rand(.053,.196)
        this.face([u-.021,-.04,z],[u+.026,-.04,z],[u+d,h,z+.069],[u+.37*d,.087,z+.06],green,j%2?0xb1b256:0x739037)
      }
    }
    const p=this.positions,a=i*PI/2
    for(let n=start;n<p.length;n+=3){
      const x=p[n],z=p[n+2]+depth
      p[n]=cos(a)*x+sin(a)*z
      p[n+2]=cos(a)*z-sin(a)*x
    }
  }
}

export function houseDetails(shop:boolean,seed:number,scale:T.Vector3) {
  const b=new Detail(seed)
  const w=shop?2.74:2.38,d=shop?2.21:1.96
  for(let i=0;i<4;i++)b.bay(i,i%2?d:w,i%2?w:d,shop)
  const mesh=b.mesh(timber(),false)
  mesh.name='Door pulls and hearth pots'
  mesh.scale.copy(scale)
  mesh.receiveShadow=true
  return clipPatches(mesh,1.7)
}
