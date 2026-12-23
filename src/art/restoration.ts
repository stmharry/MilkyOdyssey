import * as T from 'three'
import { TAU } from '../engine/math.ts'
import { timber } from '../world/pigment.ts'
import type { Land } from '../world/valley.ts'
import type { Prop } from './contracts.ts'
import { MeshBuilder, tint, type Paint, type Point } from './mesh.ts'

const {sin,cos,PI}=Math
const bark=0x452932, cedar=0xa46140, cut=0xd99151, brass=0xf8b947, gold=0xffda82
const red=0xbc3929, teal=0x226267, jade=0x4e9c87, cream=0xffe5b0, paper=0xfff3d3
const both=[-1,1]

/** One static batch per lot. Only independently moving pieces need a pivot. */
class Workshop extends MeshBuilder {
  site=new T.Group()
  paint=timber()
  motions:((t:number)=>void)[]=[]

  mount(part:MeshBuilder,name:string,at:Point){
    const mesh=part.mesh(this.paint,false)
    mesh.position.set(...at)
    mesh.name=name
    this.site.add(mesh)
    return mesh
  }

  // Build in the tangent plane of a bay on the sixteen-sided mill.
  bay(angle:number,draw:()=>void){
    const p=this.positions, start=p.length
    draw()
    for(let i=start;i<p.length;i+=3){
      const x=p[i], z=p[i+2]
      p[i]=x*cos(angle)+z*sin(angle)
      p[i+2]=z*cos(angle)-x*sin(angle)
    }
  }

  face(a:Point,b:Point,c:Point,d:Point,color:Paint,top:Paint=color){
    const n=this.positions.length/3
    this.vertex(...a,color);this.vertex(...b,color)
    this.vertex(...c,top);this.vertex(...d,top)
    this.quad(n,n+1,n+2,n+3)
  }

  // Ribbed rice paper, neck rings and a silk fringe.
  lamp(x:number,y:number,z:number,r:number){
    this.lathe([[-1,.57],[-.67,.9],[0,1],[.67,.9],[1,.57]]
      .map(([h,w])=>[y+h*r*1.22,r*w,r*w,z,x]),
      (_,__,___,v,u)=>tint(v===.5?0xffb435:0xff5123,Math.round(10*u)%2?1.85:1.26),10,1)
    for(const s of both){
      this.pillar([x,y+s*1.23*r,z],r*.63,r*.63,r*.28,bark,8)
      this.pillar([x,y+s*.83*r,z],r*.94,r*.94,r*.12,brass,10)
    }
    this.pillar([x,y-1.71*r,z],.26*r,.112*r,.79*r,red,6)
    this.pillar([x,y-1.48*r,z],.19*r,.19*r,.18*r,brass,6)
  }
}

function mill(b:Workshop,rank:number){
  // Leave the lit windows in odd bays and the market garland at the door clear.
  for(const i of [-4,-2,2,4])b.bay(i*PI/8,()=>{
    b.box([0,5.51,2.85],[1.05,.087,.1],cut)
    for(const s of both)b.box([s*.34,5.56,2.85],[.059,.23,.065],bark)
    const y=Math.abs(i)===2?3.61:3.84
    for(const s of both){
      const a:Point=[s*.44,y+.21,2.87], c:Point=[s*.44,5.52,2.87]
      b.face([0,y,2.87],a,c,[0,5.52,2.87],teal,tint(teal,.61))
      b.beam([0,y+.105,2.888],[s*.432,y+.31,2.888],.026,brass,.026,4)
      b.beam([s*.393,y+.29,2.89],[s*.393,5.49,2.89],.015,jade,.015,4)
      // Pairs of gold kernels climbing a single fine stem.
      for(let j=0;j<4;j++){
        const h=4.28+j*.203
        b.oval([s*.123,h,2.89],[.084,.173,.035],j%2?gold:brass,[0,0,-s*.75],5)
      }
    }
    b.oval([0,5.144,2.89],[.086,.166,.035],cream,undefined,5)
    b.box([0,4.57,2.88],[.034,1.25,.043],gold)
    b.pillar([0,y-.084,2.87],.063,.026,.207,red,6)
  })
  if(rank<2)return

  // Flour is bagged on the west side, next to the mill keeper.
  const angle=-3*PI/8
  b.bay(angle,()=>{
    b.box([0,.941,2.808],[1.052,.121,.493],bark)
    b.box([0,.991,3.053],[1.065,.053,.021],cut)
    for(const s of both){
      b.box([s*.445,2.04,2.746],[.085,2.228,.174],cedar)
      b.beam([s*.445,2.69,2.78],[s*.445,3.109,3.024],.053,bark,.053,4)
    }
    b.box([0,2.772,2.76],[.82,.757,.513],cedar)
    b.box([0,3.159,2.754],[1.117,.142,.689],bark)
    b.box([0,3.192,3.105],[1.144,.064,.047],cut)
    b.box([0,2.41,2.8],[.921,.095,.499],brass)
    b.lathe([[1.93,.104,.097,2.894],[2.1,.14,.139,2.897],[2.4,.529,.311,2.798]],
      (_,__,___,v,u)=>tint(cedar,(.61+.56*v)*(Math.round(8*u)%2?.73:1)),8,1)
    b.pillar([0,1.94,2.894],.126,.118,.086,teal,8)
    for(const i of [-1,0,1]){
      const x=i*.353, h=i===1?.47:.558
      b.lathe([[0,.126],[.11,.178],[.54,.182],[.87,.15],[1,i?.072:.14],[1.13,i?.122:.168]]
        .map(([v,r])=>[1+v*h,r,r*.839,2.892,x+v*i*.018]),
        (_,__,___,v,u)=>tint(i?0xe8b576:cream,(.69+.41*v)*(Math.round(u*9)%2?.91:1)),9,1)
      b.pillar([x+i*.018,1+h,2.892],i?.092:.16,i?.077:.161,.062,i?red:teal,9)
      b.oval([x+i*.018,1+h*1.111,2.892],i?[.103,.025,.094]:[.15,.061,.134],i?cut:paper,undefined,7)
      b.box([x,1+h*.47,3.04],[.125,.125,.018],teal,[0,0,PI/4])
      b.box([x,1+h*.47,3.052],[.057,.057,.013],gold,[0,0,PI/4])
    }
    if(rank<3)return
    for(const s of both){
      b.box([s*.59,3.11,2.87],[.16,.084,.419],cedar)
      b.beam([s*.59,3.12,3],[s*.59,2.98,3],.018,bark)
      b.lamp(s*.59,2.79,3,.153)
    }
    b.pillar([0,2.783,3.086],.096,.096,.212,bark,8,[PI/2,0,0])
    b.pillar([0,1.762,2.894],.037,.022,.282,paper,6)
  })
  if(rank<3)return
  const wheel=new MeshBuilder()
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    wheel.box([.337*sin(a),.337*cos(a),0],[.098,.084,.094],cut,[0,0,-a])
    if(i%2===0)wheel.beam([0,0,0],[.29*sin(a),.29*cos(a),0],.045,brass,.033,5)
  }
  wheel.rings(6,20,(v,_,a)=>{
    const r=.284+.044*cos(v*TAU)
    return [r*sin(a),r*cos(a),.062*sin(v*TAU)]
  },teal)
  wheel.pillar([0,0,0],.119,.119,.189,bark,10,[PI/2,0,0])
  wheel.box([0,0,.098],[.127,.127,.04],brass,[0,0,PI/4])
  const drive=b.mount(wheel,'Grist wheel',[3.196*sin(angle),2.783,3.196*cos(angle)])
  drive.rotation.y=angle
  b.motions.push(t=>{drive.rotation.z=-t*.82})
}

// Two tapering curls above the kettle spout. Move only this small strip of
// vertices, pinning its base to the spout and fading out below the canopy.
function steam(b:Workshop){
  const rows=16, geo=new T.BufferGeometry(), colors:number[]=[], indices:number[]=[]
  for(let i=0;i<2;i++)for(let j=0;j<=rows;j++){
    const n=colors.length/4
    const alpha=.62*sin(PI*j/rows)
    for(let k=0;k<2;k++)colors.push(1,.94,.78,alpha)
    if(j)indices.push(n-2,n-1,n,n-1,n+1,n)
  }
  const pos=new T.BufferAttribute(new Float32Array(colors.length/4*3),3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  geo.setIndex(indices)
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,.439,0),.568)
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
  mat.forceSinglePass=true
  const curls=new T.Mesh(geo,mat)
  curls.name='Tea steam'
  curls.position.set(-.399,1.74,-.343)
  b.site.add(curls)
  b.motions.push(t=>{
    let n=0
    for(const s of both)for(let j=0;j<=rows;j++){
      const u=j/rows, a=9*u-3.1*t+s
      const x=u*(.099*sin(a)+.077*s), z=u*.06*cos(a), r=.018+.028*u
      for(const k of both)pos.setXYZ(n++,x+k*r,u*(.787+s*.069),z+k*r*s*.58)
    }
    pos.needsUpdate=true
  })
}

function kitchen(b:Workshop,rank:number){
  // Half curtains behind the existing striped valance.
  b.box([0,2.539,.967],[2.75,.065,.082],bark)
  for(let i=-2;i<=2;i++){
    const x=.466*i, y=i===0?1.93:Math.abs(i)===1?2.265:1.995
    const color=i%2?0x225562:0x207674
    for(const s of both){
      b.face([x,y,1.072],[x+s*.216,y+.061,1.027],[x+s*.216,2.54,.98],[x,2.54,.98],
        color,tint(color,.68))
      b.beam([x,y+.062,1.083],[x+s*.216,y+.123,1.037],.014,gold,.014,4)
    }
    if(Math.abs(i)===2){
      b.box([x,2.279,1.07],[.138,.138,.021],cream,[0,0,PI/4])
      b.box([x,2.279,1.089],[.073,.073,.026],red,[0,0,PI/4])
    }
  }
  b.face([-.083,2.133,1.082],[.083,2.133,1.082],[.181,2.27,1.082],[-.181,2.27,1.082],brass,cream)
  b.box([0,2.123,1.085],[.186,.023,.02],cream)
  for(let i=-1;i<=1;i++)b.beam([i*.083,2.305,1.082],[i*.083+.031,2.422,1.082],.019,cream,.011,5)
  if(rank<2)return

  // All three fruit crates stay in front. Set a brazier and bamboo steamers
  // on a raised serving board on the unused rear half of the counter.
  for(const s of both)b.box([s*1.06,1.135,-.35],[.179,.293,.741],bark)
  b.box([0,1.299,-.35],[2.639,.093,.923],red)
  b.box([0,1.316,.113],[2.64,.023,.022],brass)
  const x=-.843,z=-.343
  b.pillar([x,1.439,z],.22,.289,.2,0x493332,10)
  b.pillar([x,1.511,z],.296,.305,.042,tint(0xff8726,1.87),10)
  b.lathe([[1.531,.162],[1.622,.289],[1.744,.262],[1.827,.184],[1.836,.12]]
    .map(([h,r])=>[h,r,r,z,x]),(_,__,___,v)=>tint(0x275764,.55+.83*v),12,1)
  b.pillar([x,1.841,z],.195,.147,.049,jade,12)
  b.oval([x,1.895,z],[.068,.047,.068],brass,undefined,7)
  b.beam([x+.172,1.656,z],[-.5,1.649,z],.11,teal,.06,8)
  b.beam([-.52,1.636,z],[-.399,1.731,z],.065,jade,.055,8)
  b.pillar([-.399,1.731,z],.064,.07,.029,brass,8)
  const handle=(a:number):Point=>[x+.263*cos(a),1.716+.371*sin(a),z]
  for(let i=0;i<8;i++)b.beam(handle(i*PI/8),handle((i+1)*PI/8),.027,i<2||i>5?brass:bark,.027,5)
  for(const [cx,h] of [[.194,1],[.893,2]]){
    for(let i=0;i<h;i++){
      const y=1.423+i*.148
      b.pillar([cx,y,z],.322,.331,.145,cut,12)
      for(const s of both)b.pillar([cx,y+s*.054,z],.337,.337,.022,cedar,12)
    }
    for(let i=0;i<5;i++){
      const a=i*TAU/5, u=cx+.18*sin(a), v=z+.18*cos(a), y=1.535+(h-1)*.148
      b.oval([u,y,v],[.112,.105,.113],i%2?cream:paper,undefined,7)
      b.oval([u,y+.092,v],[.041,.029,.041],0xe58957,undefined,5)
    }
  }
  if(rank<3)return
  b.box([1.41,2.522,1.013],[.098,.084,.41],cedar)
  b.beam([1.41,2.525,1.11],[1.41,2.394,1.11],.022,bark)
  b.lamp(1.41,2.133,1.11,.212)
  steam(b)
}

// Valley folds meet at the breast. Separate vertices along every crease
// give the wings two distinct planes even at the scale of the little charms.
function crane(b:MeshBuilder,y:number,k:number){
  const p=(x:number,h:number,z=0):Point=>[x*k,y+h*k,z*k]
  const fold=(a:Point,c:Point,d:Point,color:Paint)=>{
    const n=b.positions.length/3
    b.vertex(...a,color);b.vertex(...c,color);b.vertex(...d,color)
    b.indices.push(n,n+1,n+2)
  }
  const breast=p(-.47,.22), hip=p(.436,.24), foot=p(0,0), crown=p(-.862,.884)
  for(const s of both){
    const keel=p(0,.256,s*.184), peak=p(0,.481), tail=p(1.045,.668)
    const bend=p(-.708,.74,s*.041), tip=p(.23,.896,s*1.243)
    fold(breast,foot,keel,cream)
    fold(keel,foot,hip,0xf1b366)
    fold(breast,keel,peak,paper)
    fold(peak,keel,hip,cream)
    fold(breast,bend,keel,paper)
    fold(breast,crown,bend,gold)
    fold(crown,bend,p(-1.128,.61),red)
    fold(hip,keel,tail,gold)
    if(s===1)fold(peak,hip,tail,paper)
    fold(breast,keel,tip,paper)
    fold(keel,hip,tip,0xf8c878)
    fold(hip,tip,p(.666,.539,s*.436),cream)
  }
}

function post(b:Workshop,rank:number){
  // The gate is built at .943 width and .74 depth. Place fittings in
  // actual metres on the front of the posts, within the stone feet.
  for(const s of both){
    const x=2.395*s
    b.box([x,1.787,.346],[.654,.924,.382],bark)
    b.box([x,1.793,.541],[.548,.801,.071],red)
    b.box([x,1.347,.349],[.709,.105,.441],cut)
    for(const k of both){
      b.box([x+k*.28,1.804,.579],[.032,.783,.032],brass)
      b.box([x+k*.171,2.276,.367],[.392,.084,.542],teal,[0,0,-k*.238])
      b.box([x+k*.171,2.298,.64],[.392,.049,.041],jade,[0,0,-k*.238])
    }
    b.box([x,2.042,.584],[.44,.09,.03],bark)
    b.box([x,1.702,.584],[.398,.261,.034],cream)
    for(const k of both)b.beam([x,1.688,.611],[x+k*.195,1.828,.611],.014,cedar,.014,4)
    b.pillar([x,1.682,.627],.056,.056,.032,red,8,[PI/2,0,0])
    if(rank<2)continue

    // A brass wind bell and a folded messenger on a single silk cord.
    const chime=new MeshBuilder()
    chime.pillar([0,-.285,0],.017,.017,.58,bark,5)
    chime.lathe([[-.946,.167],[-.926,.219],[-.867,.172],[-.617,.137],[-.542,.036]],
      (_,__,___,v,u)=>tint(brass,(.72+v*.56)*(Math.round(u*10)%2?.76:1)),10,1)
    chime.pillar([0,-.842,0],.183,.179,.043,teal,10)
    chime.oval([0,-.955,0],[.069,.107,.069],red,undefined,7)
    chime.pillar([0,-1.458,0],.012,.012,.985,cut,4)
    crane(chime,-1.716,.381)
    chime.pillar([0,-1.989,0],.083,.032,.335,red,7)
    chime.oval([0,-1.817,0],[.071,.071,.071],brass,undefined,6)
    b.box([s*3.079,4.332,.294],[.133,.114,.639],cedar)
    const pendant=b.mount(chime,'Courier chime',[s*3.079,4.316,.548])
    b.motions.push(t=>{
      pendant.rotation.z=.052*sin(2.2*t+s)+.027*sin(3.79*t)
      pendant.rotation.y=.72+.31*sin(t*1.81+s)
    })
  }
  if(rank<3)return
  // Swallowtails on the ridge point downwind, above the original crest.
  for(const s of both){
    const x=s*2.257
    b.pillar([x,6.299,0],.052,.037,1.17,bark,7)
    b.oval([x,6.898,0],[.09,.117,.09],brass,undefined,6)
    const edge=(j:number,v:number):Point=>{
      const u=j/8
      return [x+1.156*u-(v===.5?.264*u**4:0),6.74-.514*v-.14*u+.056*sin(6*u),
        .132*sin(6*u)+.074*u*v]
    }
    for(let j=0;j<8;j++){
      const color=j===1||j===6?gold:s===1?teal:red
      for(const v of [0,.5])b.face(edge(j,v+.5),edge(j+1,v+.5),edge(j+1,v),edge(j,v),tint(color,.78),color)
    }
  }
  b.pillar([0,5.838,0],.315,.218,.203,teal,10)
  b.pillar([0,5.958,0],.25,.25,.068,brass,10)
  b.pillar([0,6.118,0],.09,.074,.342,bark,8)
  b.oval([0,6.261,0],[.166,.135,.166],brass,undefined,8)
  const bird=new MeshBuilder()
  crane(bird,0,1.195)
  const vane=b.mount(bird,'Mountain wind vane',[0,6.334,0])
  b.motions.push(t=>{vane.rotation.y=.709+.259*sin(.98*t)+.083*sin(2.44*t)})
}

const sites=[
  {type:'mill',build:mill},
  {type:'stall',build:kitchen},
  {type:'gate',build:post},
] as const

export function restoration(land:Land,project:number,rank:number):Prop{
  const root=new T.Group(), plan=sites[project]
  if(!plan||rank<1)return {root}
  const lot=land.lots.find(l=>l.type===plan.type)
  if(!lot)return {root}
  const b=new Workshop()
  b.site.position.set(lot.x,lot.base,lot.z)
  b.site.rotation.y=lot.yaw
  root.add(b.site)
  plan.build(b,rank)
  b.mount(b,lot.type+' restoration',[0,0,0])
  const motions=b.motions
  if(!motions.length)return {root}
  const update=(t:number)=>{for(const move of motions)move(t)}
  update(0)
  return {root,update}
}
