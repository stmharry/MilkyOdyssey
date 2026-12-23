import * as T from 'three'
import { TAU } from '../../engine/math.ts'
import type { Pose } from '../hero.ts'
import { tint, type Point } from '../mesh.ts'
import { bronze, coral, Craft, dark, gold, ink, jade, pale, sides } from './craft.ts'

const {sin,cos,PI,abs,max}=Math

function reed(b:Craft) {
  const pine=0x14513b, bamboo=0x70c039
  b.lathe([[-.32,.057],[.27,.066],[.63,.057],[.68,.078],[1.08,.055],[1.15,.075],
    [1.51,.061],[1.61,.084],[1.79,.079]],(x,y,z)=>tint(bamboo,
      .65+.28*sin(14*y)+.21*cos(6*Math.atan2(x,z))),14,1)
  for(const y of [-.278,.28,.66,1.13,1.58,1.76]) {
    b.pillar([0,y,0],.079,.091,.095,pine,12)
    b.pillar([0,y+.024,0],.095,.085,.038,gold,12)
    b.pillar([0,y-.043,0],.084,.085,.015,pale,12)
  }
  for(const y of [.34,.8,1.25]) for(const s of sides) {
    b.oval([s*.046,y+.094,s*.047],[.033,.126,.018],pine,[s*.18,.69,-s*.32],8)
    b.beam([0,y,s*.07],[s*.086,y+.16,s*.048],.012,gold,.003)
  }
  b.pillar([0,1.666,0],.089,.092,.094,coral,14)
  b.pillar([0,1.822,0],.091,.042,.076,gold,12)
  b.rock([0,1.901,0],[.075,.105,.075],jade)
  b.oval([0,-.34,0],[.074,.051,.074],bronze)
  for(const s of sides) b.oval([s*.111,1.871,0],[.052,.182,.034],0x92d439,[0,0,-s*.71])
  const tassel=new Craft()
  tassel.beam([0,0,0],[0,-.169,0],.021,coral)
  tassel.oval([0,-.154,0],[.071,.075,.071],coral)
  tassel.pillar([0,-.216,0],.064,.053,.047,gold)
  for(let i=0;i<7;i++) {
    const a=i*TAU/7
    tassel.beam([.027*sin(a),-.22,.027*cos(a)],[.104*sin(a),-.54+.035*sin(3*a),.09*cos(a)],
      .032,i%2?0xb21338:coral,.042)
  }
  return tassel.finish()
}

function ladle(b:Craft) {
  b.lathe([[-.23,.072],[.25,.067],[.324,.086],[.49,.049],[.994,.045],
    [1.13,.096,.067,.039],[1.208,.07,.07,.075]],(x,y)=>y<.42?bronze:gold,14)
  for(const y of [.31,.405,1.037]) b.pillar([0,y,0],.086,.08,.041,pale,14)
  b.ring([0,-.28,0],.077,.03,gold)
  b.rock([0,.335,-.077],[.05,.093,.036],jade)
  // Spin the bowl around Z. The rolled lip turns back down into a deep cup.
  const bowl=1.474
  const profile=[
    [0,.264],[.103,.253],[.231,.204],[.324,.132],[.393,.023],
    [.402,-.018],[.389,-.035],[.365,-.029],[.354,0],[.298,.089],
    [.217,.157],[.102,.207],[0,.217],
  ]
  b.rings(profile.length-1,40,(v,_,a)=>{
    const [r,z]=profile[Math.round(v*(profile.length-1))]
    return [r*sin(a),bowl+r*cos(a),z]
  },(_,__,___,v,u)=>{
    const row=Math.round(v*(profile.length-1))
    if(row===4||row===7) return bronze
    if(row===5||row===6) return pale
    if(row===9) return (Math.round(u*40)%4===0)?gold:0x8e3821
    return tint(row<5?0xef9033:0xe47a29,.88+.16*cos(u*TAU*3))
  })
  for(const s of sides) {
    b.ring([0,bowl,s>0?.237:.186],.152,.014,gold)
    b.star([0,bowl,s>0?.261:.206],.142,.039,pale,5)
    for(let i=0;i<10;i++) {
      const a=i*TAU/10
      b.oval([.246*sin(a),bowl+.246*cos(a),s>0?.199:.124],[.024,.081,.013],
        i%2?gold:pale,new T.Quaternion().setFromEuler(new T.Euler(-.66,0,-a,'ZXY')),8)
    }
  }
}

function blade(b:Craft) {
  b.pillar([0,-.039,0],.069,.066,.539,ink)
  b.rock([0,-.306,0],[.112,.112,.095],gold)
  b.rock([0,-.312,0],[.071,.074,.113],jade)
  // Paired curled quillons with a raised gold edge.
  for(const s of sides) {
    b.lathe([[.17,.012,.015,0,-s*.04],[.244,.168,.072,0,s*.101],
      [.318,.103,.061,0,s*.252],[.41,.051,.04,0,s*.343],
      [.496,.002,.003,0,s*.361]],gold,12,3)
    for(const f of sides) {
      b.beam([s*.074,.225,f*.07],[s*.27,.335,f*.057],.023,bronze,.017)
      b.beam([s*.27,.335,f*.057],[s*.36,.449,f*.023],.017,pale,.005)
    }
    b.star([0,.307,s*.082],.173,.059,gold)
    b.rock([0,.311,s*.136],[.058,.079,.032],jade)
  }
  const gem=new Craft()
  const sections=[
    [.292,.084,0],[.496,.159,0],[.59,.128,0],[1.13,.109,.016],
    [1.343,.084,.036],[1.593,.002,.119],
  ]
  // Bevel, fuller and bright spine. Duplicate each ridge for sharp normals.
  for(const s of sides) for(const f of sides) {
    const facets=[[0,1,0xc6fff5],[.19,.83,0x23eac0],[.7,.56,0x009d99],[1,0,0xcaffec]]
    for(let k=1;k<facets.length;k++) for(let j=0;j<sections.length;j++) {
      const [y,r,c]=sections[j],i=gem.positions.length/3
      for(const [u,h,color] of [facets[k-1],facets[k]]) {
        gem.vertex(c+s*r*u,y,f*h*r*.42,tint(color,1+j*.095))
      }
      if(j>0) {
        if(s*f>0) gem.quad(i-2,i-1,i+1,i)
        else gem.quad(i-1,i-2,i,i+1)
      }
    }
  }
  for(const f of sides) for(let i=0;i<3;i++) {
    gem.star([.008,.571+i*.161,f*(.062-i*.006)],.086-i*.018,.015,0xfff6a3)
  }
  return new T.Mesh(gem.geometry(),new T.MeshBasicMaterial({vertexColors:true}))
}

export function weapon(id:string,body:T.Object3D,grip:T.Object3D,offset:Point,scale:number) {
  const b=new Craft()
  let fringe:T.Mesh|undefined, crystal:ReturnType<typeof blade>|undefined
  if(id==='reed') fringe=reed(b)
  else if(id==='ladle') ladle(b)
  else if(id==='blade') crystal=blade(b)
  else return
  for(let i=-3;i<=3;i++) {
    b.pillar([0,i*.061,0],.076,.076,.058,i%2?dark:0x923039,10,[0,0,.21])
  }
  const root=b.finish(id==='ladle'?.24:.38,id==='ladle'?.48:.19)
  if(crystal) root.add(crystal)
  if(fringe) {
    fringe.position.set(-.067,1.666,-.036)
    root.add(fringe)
  }
  body.add(root)
  const axis=new T.Vector3(),up=new T.Vector3(0,1,0)
  const aim=new T.Vector3(),torso=new T.Quaternion()
  const chain:T.Object3D[]=[]
  for(let joint:T.Object3D|null=grip;joint&&joint!==body;joint=joint.parent) chain.push(joint)
  function animate(t:number,pose:Pose,wind:number) {
    // Follow the grip in torso space so IK stretch and fist squash don't shear the prop.
    root.position.set(...offset)
    for(const joint of chain) {
      joint.updateMatrix()
      root.position.applyMatrix4(joint.matrix)
    }
    const {punch=0,swing=0,slam=0,charge=0,roll=0}=pose
    const strike=max(abs(punch),abs(swing),slam)
    const tuck=sin(PI*roll)
    const dazed=pose.stance==='stun'?1:0
    const carry=.445+.17*wind+.07*sin(2.76*t)+.72*dazed
    axis.set(-carry-.44*tuck,1-.45*tuck-.53*dazed,
      -.18-.44*wind+.12*sin(3.2*t)-.67*charge-.61*dazed)
    if(strike>0) {
      // Aim in the actor's facing direction even as its torso twists or pitches down.
      torso.copy(body.quaternion)
      if(body.parent?.name==='pelvis') torso.premultiply(body.parent.quaternion)
      aim.set(-.12-.29*swing-.29*punch,.14-.06*slam,1).applyQuaternion(torso.invert())
      axis.lerp(aim,strike)
    }
    root.quaternion.setFromUnitVectors(up,axis.normalize())
    root.rotateY(.21*sin(t*2.16)+1.13*swing+.53*punch)
    root.scale.setScalar(scale*(1-.48*tuck+.16*strike))
    if(fringe) {
      fringe.quaternion.copy(root.quaternion).invert()
      fringe.rotateZ(-.48+.16*sin(t*5.8)+.23*swing)
      fringe.rotateX(.39+.26*sin(t*4.5)+.71*wind+.66*strike)
    }
    if(crystal) crystal.material.color.setScalar(1.15+.15*sin(t*4)+.64*charge+.46*strike)
  }
  return {root,animate}
}
