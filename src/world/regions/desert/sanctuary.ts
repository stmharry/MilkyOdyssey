import * as T from 'three'
import { landmark } from '../../../art/landmarks/2.ts'
import { assemble, Craft, cos, PI, random, sin, TAU } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import type { Land, Wall } from '../../valley.ts'

const chalk=0xffdc9b,clay=0xc27242,bronze=0x793e32,tile=0x174459,jade=0x169591,gold=0xffb838
const stones=[0xedaa61,0xde8753,chalk,0xfac179]

export function sanctuary(land:Land,walls:Wall[]){
  const b=new Craft(),rng=random(937)
  const monument=landmark('monument')
  const scale=1.055,y=land.ground(0,-32)
  monument.root.name='日輪神殿'
  // Keep the luminous core legible even through the long view's sand haze.
  monument.root.traverse(o=>{
    if(o instanceof T.Mesh&&o.material instanceof T.MeshBasicMaterial)o.material.fog=false
  })
  monument.root.scale.setScalar(scale)
  monument.root.position.set(0,y,-32)
  walls.push({x:0,y:y+5,z:-32,width:9.1*scale,height:10.6,depth:9.1*scale},
    {x:0,y:y+2,z:-26.4,width:3.02,height:4.3,depth:1.75},
    {x:0,y:y+15,z:-32,width:4.04,height:10,depth:1.5})
  const props=[monument]
  for(const [x,z] of [[-21,17],[21,18],[-11,-33],[31,-11]]){
    const seed=130+x,y=land.ground(x,z),ruin=landmark('ruin',seed),roll=random(seed)
    ruin.root.position.set(x,y,z)
    props.push(ruin)
    for(const [u,v,w,h] of [[-.76,-.48,1.57,roll(3.5,6.65)+3],[1.16,.53,1.06,roll(1.04,3.14)+2]]){
      walls.push({x:x+u,y:y+h*.5-.25,z:z+v,width:w,height:h+.5,depth:w})
    }
    walls.push({x:x-.22,y:y+.27,z:z+1.3,width:2.28,height:.9,depth:1.38})
  }

  // Each shaft has a chipped spiral fracture or a lotus capital. Alternating
  // concave ribs pick up grazing light on the walk down from the gate.
  function column(x:number,z:number,h:number,r:number,whole=false){
    const y=land.ground(x,z),phase=rng(0,TAU)
    b.box([x,y-.29,z],[r*2.65,1.35,r*2.65],clay)
    b.box([x,y+.48,z],[r*2.47,.26,r*2.47],chalk)
    const rows=[
      [-.1,1.08,bronze],[.64,1.11,bronze],[.74,1.19,jade],[.86,1.19,jade],
      [.9,1.05,gold],[1.02,1.02,chalk],[h*.66,.94,0xe9a763],[h,.91,chalk],
    ]
    b.rings(rows.length-1,20,(v,u,a)=>{
      const [height,radius]=rows[Math.round(v*(rows.length-1))]
      const d=r*radius*(1+(v>.6?.064:0)*cos(10*a))
      const crack=!whole&&v===1?r*(.36*sin(a+phase)+.13*cos(7*a)):0
      return [x+d*sin(a),y+height+crack,z+d*cos(a)]
    },(_,yy,__,v,u)=>tint(rows[Math.round(v*(rows.length-1))][2],.91+.09*cos(u*TAU*10)+.07*sin(yy+phase)))
    if(whole){
      b.stack(x,z,[[y+h-.54,.9*r,tile],[y+h-.43,1.11*r,jade],[y+h-.34,r,gold],
        [y+h+.16,r*1.48,jade],[y+h+.3,r*1.48,tile]],10)
      b.box([x,y+h+.47,z],[r*2.84,.36,r*2.84],chalk)
      for(let k=0;k<8;k++){
        const a=k*PI/4
        b.box([x+sin(a)*1.23*r,y+h-.02,z+cos(a)*1.23*r],[.26,.38,.13],gold,[.4,a,PI/4])
      }
    }else{
      const edge=b.positions.length/3-20,center=edge+20
      b.vertex(x,y+h-.17,z,clay)
      for(let i=0;i<20;i++)b.indices.push(edge+i,edge+(i+1)%20,center)
    }
    const height=h+(whole?.65:.08)
    walls.push({x,y:y+(height-.86)/2,z,width:2.27*r,height:height+.86,depth:2.27*r,round:true})
    return y+height
  }
  function frieze(x:number,y:number,z:number,w:number){
    b.box([x,y+.43,z],[w,.86,1.46],clay)
    b.box([x,y+.57,z],[w+.03,.48,1.5],tile)
    b.box([x,y+.96,z],[w+.23,.24,1.72],chalk)
    for(let k=-3;k<=3;k++){
      b.box([x+k*w/8,y+.56,z+.77],[.26,.26,.083],k%2?jade:gold,[0,0,PI*.25])
    }
    walls.push({x,y:y+.54,z,width:w,height:1.08,depth:1.56})
  }
  // Painted falcons face into the procession. The long dark tips of the
  // beaks turn down in front of their gold throat collars.
  function falcon(x:number,y:number,z:number,facing:number){
    const start=b.positions.length
    b.lathe([[0,.76,.87],[.25,.8,.9],[1.03,.86,.97],[1.6,.61,.64,.23],
      [1.84,.53,.51,.27],[2.06,.66,.68,.31],[2.6,.66,.64,.28],[2.93,.5,.48,.19],[3.02,.04,.03,.19]],
      (_,v)=>tint(v<1.64?tile:chalk,.78+.1*v),12,1)
    for(const [level,r,c] of [[1.43,.75,jade],[1.58,.71,gold],[1.73,.64,bronze]]){
      b.pillar([0,level,.22],r,r-.05,.14,c,12)
    }
    b.jewel([0,1.27,1],.23,.68,gold)
    b.sweep([[0,2.45,.76,.31],[0,2.33,1.16,.27],[0,2.11,1.46,.14],[0,1.88,1.42,.018]],gold,bronze,7,2)
    for(const s of [-1,1]){
      b.oval([s*.45,2.5,.77],[.24,.24,.14],tile,[0,s*.65,0],7)
      b.oval([s*.49,2.5,.867],[.12,.12,.074],gold,[0,s*.65,0],6)
      b.beam([s*.05,2.77,.79],[s*.81,2.66,.25],.096,bronze,.04,5)
      b.beam([s*.19,2.78,.15],[s*.49,3.49,-.73],.235,jade,.04,5)
      for(let k=0;k<5;k++){
        const t=k*.19
        b.beam([s*(.56+t*.4),1.36-t,.59],[s*(.75-t*.16),.19,-1.21+t*.95],.18,k%2?gold:jade,.025,5)
      }
      b.box([s*.38,.16,.76],[.53,.26,.74],gold)
    }
    for(let k=start;k<b.positions.length;k+=3){
      const u=b.positions[k],v=b.positions[k+2]
      b.positions[k]=x+u*cos(facing)+v*sin(facing)
      b.positions[k+1]+=y
      b.positions[k+2]=z+v*cos(facing)-u*sin(facing)
    }
    walls.push({x,y:y+1.57,z,width:2.04,height:3.14,depth:2.04,round:true})
  }
  // Two broken wings frame the distant wheel without crossing its face.
  for(const s of [-1,1]){
    const y=column(3.86*s,28,s<0?6.8:5.35,.73,true)
    column(s*7.74,28,y-land.ground(s*7.74,28)-.65,.7,true)
    frieze(s*5.8,y,28,6.18)
    const perch=column(s*5.25,18.4,2.18,.79,true)
    falcon(s*5.25,perch,18.4,-s*.72)
    column(s*3.4,10.9,s<0?3.35:1.95,.62)
    column(s*4.15,-1.2,s<0?2:3.8,.57)
    column(s*4.6,-24,s<0?6.1:3.15,.67,s<0)
    // Once joined across the chasm, these two stone ribs now end in
    // broken teeth. Keep their collision entirely outside the flight path.
    const x=s*4.15
    for(const d of [-1,1]){
      const z=5+d*5.5,top=d>0?3.6:7.39
      for(let j=0;j<3;j++){
        const level=top-j*.81
        b.box([x,level-.45,z+d*j*.43],[1.49,.87,3.5-j*.77],j===0?chalk:j===1?jade:clay)
      }
      b.box([x,(top-3.3)*.5,z+.54*d],[1.22,top+1.1,1.38],clay)
      walls.push({x,y:(top-.6)*.5,z,width:1.46,height:top+.6,depth:3.4})
    }
    // The mirrors stand in front of asymmetric remnants of matching arches.
    const z=14.45,cx=s*17
    const spring=column(cx+s*2.58,z,5.18,.62,true)
    column(cx-s*2.58,z,s<0?2.56:spring-land.ground(cx-s*2.58,z)-.65,.62,s>0)
    b.arch([cx,spring,z],2.06,3.14,1.54,s<0?7:15,chalk,-PI/2,s<0?-.19:PI/2)
    b.arch([cx,spring,z+.77],2.34,2.53,.12,s<0?7:15,jade,-PI/2,s<0?-.19:PI/2)
    if(s>0)b.box([cx,spring+2.7,z],[1.03,1.03,1.87],gold,[0,0,PI/4])
    walls.push({x:cx+s*(s<0?1.5:0),y:spring+1.54,z,width:s<0?3:6,height:3.08,depth:1.55})
  }
  // Staggered courses, chipped edges and inset glazed diamonds. Lower
  // courses extend below grade where drifts have overtaken the walls.
  for(const [x,z,count,levels,yaw] of [
    [-25,20,4,3,-.73],[23.8,23,5,4,.51],[-12,8,4,3,.32],[12,9,5,5,-.27],
    [7,-17,4,4,1.31],[-19,-35,5,3,.4],[-36,-15,4,4,-.82],[34,-4,4,5,.68],
    [28,-30,4,4,.5],[-11,30,4,3,-.1],[11,31,5,3,.3],
  ]){
    for(let i=0;i<count;i++){
      const offset=1.23*(i-(count-1)/2)
      const u=x+offset*cos(yaw),v=z-offset*sin(yaw),y=land.ground(u,v)
      const n=Math.ceil(levels*(.5+.5*cos(i*.9)))+1
      for(let j=0;j<n;j++){
        const t=rng(-.07,.07)
        b.box([u+t,y-.49+j*.64,v+t],[1.21,.66,1.12],stones[(i+2*j)%4],[t,yaw+t,t])
        if(j===2)b.box([u+.54*sin(yaw),y+.79,v+.54*cos(yaw)],[.32,.32,.22],jade,[0,yaw,PI/4])
      }
      const h=.64*n
      walls.push({x:u,y:y+h/2-.82,z:v,width:1.24,height:h,depth:1.12,yaw})
    }
  }
  props.push(assemble({shape:b}))
  return props
}
