import * as T from 'three'
import { landmark } from '../../../art/landmarks/2.ts'
import { assemble, Craft, cos, PI, random, sin, TAU } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import type { Land, Wall } from '../../valley.ts'
import { ashlar, spall } from './stone.ts'
import { erode } from './erosion.ts'
import { causeway } from './causeway.ts'

const chalk=0xffdc9b,clay=0xc27242,bronze=0x793e32,tile=0x174459,jade=0x169591,gold=0xffb838
const stones=[0xd88b53,0xc47746,0xf2bb76,0xe1a05e]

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
    // Octagonal, sand-buried plinth, then a turned torus and a blue cuff.
    ashlar(b,x,y-1.05,z,r*2.82,1.33,r*2.82,0xca7945,0,.85)
    ashlar(b,x,y+.18,z,r*2.36,.21,r*2.36,chalk,0,1.06)
    b.stack(x,z,[[y+.33,r*1.07,bronze],[y+.44,r*1.19,0xf7b562],
      [y+.53,r*1.18,chalk],[y+.61,r*.98,bronze],[y+.64,r*1.04,tile],
      [y+.8,r*1.04,jade],[y+.85,r*1.06,gold],[y+.89,r,chalk]],12)
    for(let j=0;j<4;j++){
      const a=phase+j*.58,size=r*(.39-.07*j)
      spall(b,land,x+1.32*r*sin(a),z+1.32*r*cos(a),size,size*.76,a,j%2?clay:0xe7a763)
    }

    // Narrow dark flutes alternate with limestone reeds. The remaining
    // paint climbs farther up the recesses, under the carved leaf points.
    const lip=whole?h-.45:h
    const rows=[
      [.85,1,0xa85331],[.94,1.02,0xe29a50],[1.04,1,jade],
      [1.13,.99,0xffce75],[1.21,.99,chalk],[1.21+(lip-1.21)*.38,.94,0xeaac67],
      [lip-.11,.92,0xffda95],[lip,.9,whole?bronze:0xffe6ac],
    ]
    const sides=16
    b.rings(rows.length-1,sides,(v,_,a)=>{
      const j=Math.round(v*(rows.length-1)),[height,radius]=rows[j]
      const reed=cos(8*a),d=r*radius*(1+.083*reed)
      const point=j===3?.058*reed:0
      const crack=!whole&&j>=6?r*(.31*sin(a+phase)+.12*cos(5*a)+.08*sin(3*a)):0
      const chip=!whole&&j===7?.16*r*(.5+.5*cos(7*a+phase)):0
      return [x+(d-chip)*sin(a),y+height+point+crack,z+(d-chip)*cos(a)]
    },(_,yy,__,v,u)=>tint(rows[Math.round(v*(rows.length-1))][2],
      .81+.24*cos(u*TAU*8)+.09*sin(yy+phase+u*TAU*3)))
    if(whole){
      b.stack(x,z,[[y+h-.54,.97*r,tile],[y+h-.43,1.11*r,gold],[y+h-.35,r,tile],
        [y+h+.14,r*1.49,jade],[y+h+.19,r*1.51,gold],[y+h+.33,r*1.41,tile]],16)
      ashlar(b,x,y+h+.26,z,r*2.85,.41,r*2.85,chalk,0,.98)
      // Folded lotus petals, with a bright midrib facing each flute.
      for(let k=0;k<8;k++){
        const a=k*PI/4,i=b.positions.length/3
        for(const [angle,height,d,c] of [[0,-.34,1.03,bronze],[.32,.09,1.5,gold],
          [0,.18,1.54,chalk],[-.32,.09,1.5,gold],[0,-.08,1.49,0xffbd43]]){
          b.vertex(x+sin(a+angle)*d*r,y+h+height,z+cos(a+angle)*d*r,c)
        }
        for(let j=0;j<4;j++)b.indices.push(i+j,i+(j+1)%4,i+4)
      }
    }else{
      const edge=b.positions.length/3-sides,center=edge+sides
      b.vertex(x,y+h-.24,z,0x9b5037)
      for(let i=0;i<sides;i++)b.indices.push(edge+i,edge+(i+1)%sides,center)
    }
    const height=h+(whole?.65:.08)
    walls.push({x,y:y+(height-.86)/2,z,width:2.27*r,height:height+.86,depth:2.27*r,round:true})
    return y+height
  }
  function frieze(x:number,y:number,z:number,w:number){
    ashlar(b,x,y-.04,z,w,.45,1.44,clay)
    b.box([x,y+.57,z],[w+.03,.53,1.5],tile)
    ashlar(b,x,y+.8,z,w+.23,.28,1.72,chalk,0,1.02)
    // The two lintels carry the wings of the falcons on the next terrace.
    // Fold each feather to catch a separate line of reflected sunlight.
    for(const side of [-1,1]){
      for(let j=0;j<7;j++){
        const k=b.positions.length/3,u=.28+.36*j,h=.32+.024*j
        for(const [dx,v,depth,c] of [[0,h,.765,bronze],[.28,h+.03,.765,jade],
          [.53,.77,.765,gold],[.21,.77,.765,chalk],[.27,.59,.85,j%3?jade:gold]]){
          b.vertex(x+side*(u+dx),y+v,z+depth,c)
        }
        for(let i=0;i<4;i++){
          const a=k+i,d=k+(i+1)%4
          b.indices.push(side>0?a:d,side>0?d:a,k+4)
        }
      }
    }
    b.pillar([x,y+.57,z+.8],.37,.29,.19,gold,10,[PI/2,0,0])
    b.pillar([x,y+.57,z+.89],.23,.18,.1,0xd9612c,10,[PI/2,0,0])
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
    causeway(b,land,s)
    const x=s*4.15
    for(const d of [-1,1]){
      const z=5+d*5.5,top=d>0?3.6:7.39
      walls.push({x,y:(top-.6)*.5,z,width:1.46,height:top+.6,depth:3.4})
    }
    // The mirrors stand in front of asymmetric remnants of matching arches.
    const z=14.45,cx=s*17
    const spring=column(cx+s*2.58,z,5.18,.62,true)
    column(cx-s*2.58,z,s<0?2.56:spring-land.ground(cx-s*2.58,z)-.65,.62,s>0)
    b.arch([cx,spring,z],2.06,3.14,1.54,s<0?7:15,chalk,-PI/2,s<0?-.19:PI/2)
    b.arch([cx,spring,z+.77],2.34,2.53,.12,s<0?7:15,jade,-PI/2,s<0?-.19:PI/2)
    for(let i=0;i<(s<0?7:15);i++){
      const a=-PI/2+(i+.5)*(s<0?(PI/2-.19)/7:PI/15)
      b.box([cx+2.81*sin(a),spring+2.81*cos(a),z+.77],[.18,.38,.095],
        i%2?bronze:gold,[0,0,-a+PI/4])
    }
    if(s>0){
      b.box([cx,spring+2.7,z],[1.03,1.03,1.87],gold,[0,0,PI/4])
      b.jewel([cx,spring+2.7,z+.93],.29,.88,tile,4)
    }
    walls.push({x:cx+s*(s<0?1.5:0),y:spring+1.54,z,width:s<0?3:6,height:3.08,depth:1.55})
  }
  // Staggered courses, chipped edges and inset glazed lozenges. Lower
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
        ashlar(b,u+t,y-.86+j*.64,v+t,1.23,.73,1.14,stones[(i+2*j)%4],yaw+t)
        if(j===2)b.box([u+t+.55*sin(yaw+t),y+.79,v+t+.55*cos(yaw+t)],[.31,.43,.12],jade,[0,yaw+t,PI/4])
      }
      const h=.64*n
      walls.push({x:u,y:y+h/2-.82,z:v,width:1.24,height:h,depth:1.12,yaw})
    }
  }
  const masonry=assemble({shape:b})
  masonry.root.traverse(o=>{if(o instanceof T.Mesh)erode(o.material,true)})
  props.push(masonry)
  return props
}
