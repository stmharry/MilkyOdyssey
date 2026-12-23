import * as T from 'three'
import { MeshBuilder, dropShadow, type Point } from './mesh.ts'

const walnut=0x703525, cherry=0xb6542f, brass=0xe59a3a, gold=0xffdc82, ink=0x292139
const axis:Point=[Math.PI/2,0,0]
const lensX=-.065, eye=.954
// Enamel, sky and distant ridge in the ground glass.
const finishes=[
  [0x227978,0x57bcd2,0x65a06a], [0x326047,0x87c5ae,0x3a776f],
  [0xbd512c,0xef8f45,0xc56836], [0x156884,0x42cacf,0x277494],
  [0x4656a7,0x89c9ff,0x778dc8], [0x923253,0xfc8575,0x964778],
  [0x502e83,0x493689,0x7358bc],
]

function tripod(b:MeshBuilder,enamel:number){
  for(const [x,z] of [[-.36,-.23],[.36,-.23],[0,.416]]){
    const leg=(y:number):Point=>[x*(1-1.26*y),y,z*(1-1.26*y)]
    b.beam(leg(0),leg(.63),.029,cherry,.057,8)
    b.beam(leg(0),leg(.07),.039,ink,.035)
    b.beam(leg(.066),leg(.101),.039,brass)
    b.beam(leg(.31),leg(.354),.051,brass)
    b.beam(leg(.5),leg(.561),.058,enamel)
    b.beam(leg(.33),[0,.415,0],.012,walnut)
  }
  b.pillar([0,.613,0],.131,.166,.072,ink,12)
  b.pillar([0,.644,0],.174,.174,.032,brass,12)
  b.box([0,.689,-.02],[.585,.064,.506],walnut)
  for(const s of [-1,1]){
    b.box([s*.219,.721,-.008],[.043,.027,.504],brass)
    b.pillar([s*.31,.693,.113],.053,.053,.049,brass,10,[0,0,Math.PI/2])
  }
}

// A continuous concertina, with clipped corners and a dark valley between each fold.
function bellows(b:MeshBuilder){
  const corners=[[.88,-1],[1,-.85],[1,.85],[.88,1],[-.88,1],[-1,.85],[-1,-.85],[-.88,-1]]
  b.rings(10,8,(v,u)=>{
    const [x,y]=corners[u*8],fold=Math.round(v*10)%2*.031
    return [x*(.251-.052*v+fold)-.044*v,eye+y*(.174-.024*v+fold),-.14+.273*v]
  },(_,__,___,v)=>Math.round(v*10)%2?0x84445a:0x22162c)
}

function objective(b:MeshBuilder,glass:MeshBuilder,enamel:number){
  b.box([-.043,eye,.163],[.518,.449,.086],cherry)
  b.box([-.043,eye,.207],[.476,.397,.023],enamel)
  for(const x of [-.269,.184])for(const y of [.77,1.138])
    b.pillar([x,y,.218],.022,.016,.018,gold,8,axis)

  // Flared hood, bright rolled lip, recessed black retaining ring and convex glass.
  const surface=(builder:MeshBuilder,profile:[number,number,number][])=>{
    const n=profile.length-1
    builder.rings(n,24,(v,_,a)=>{
      const [z,r]=profile[Math.round(v*n)]
      return [lensX+r*Math.sin(a),eye-r*Math.cos(a),z]
    },(_,y,__,v)=>builder===glass && v>.2 && y<eye-.052?0x47cddd:profile[Math.round(v*n)][2])
  }
  surface(b,[
    [.217,.181,brass],[.24,.19,gold],[.254,.151,brass],[.286,.151,walnut],
    [.29,.165,gold],[.315,.165,brass],[.32,.141,ink],[.35,.141,ink],
    [.377,.186,brass],[.403,.186,gold],[.407,.16,gold],[.402,.142,ink],[.383,.13,ink],
  ])
  surface(glass,[
    [.384,.134,0x172338],[.396,.122,0x457bb2],[.411,.097,0x244576],
    [.419,.071,0x091a38],[.423,0,0x15112a],
  ])
  glass.oval([lensX+.061,eye-.059,.416],[.028,.011,.007],0xa7ffff,[0,0,.69],8)
  glass.oval([lensX-.026,eye+.042,.423],[.01,.01,.005],0xffffff,undefined,6)
}

function back(b:MeshBuilder,glass:MeshBuilder,region:number){
  const [enamel,sky,ridge]=finishes[region]
  b.box([0,eye,-.199],[.664,.468,.148],cherry)
  b.box([0,eye,-.27],[.608,.404,.031],enamel)
  b.box([0,eye,-.286],[.464,.332,.026],gold)
  b.box([0,eye,-.3],[.432,.3,.033],ink)
  for(const s of [-1,1]){
    b.box([s*.205,eye,-.33],[.022,.297,.039],ink)
    b.box([0,eye+s*.139,-.33],[.397,.02,.039],ink)
    b.box([s*.289,eye,-.201],[.044,.475,.17],brass)
    for(const y of [.79,1.117])b.pillar([s*.289,y,-.293],.016,.013,.022,gold,7,axis)
  }
  // The photographer sees a little sunset reflected between two ridges.
  glass.vertex(-.195,.824,-.321,0xffcd82)
  glass.vertex(-.195,1.084,-.321,sky)
  glass.vertex(.195,1.084,-.321,sky)
  glass.vertex(.195,.824,-.321,0xffcd82)
  const end=glass.positions.length/3
  glass.quad(end-4,end-3,end-2,end-1)
  glass.pillar([.096,1.002,-.325],.044,.044,.01,0xffefab,16,axis)
  function hills(heights:number[],z:number,color:number){
    const start=glass.positions.length/3
    heights.forEach((y,i)=>{
      const x=.195*(i*2/(heights.length-1)-1)
      glass.vertex(x,.824,z,color)
      glass.vertex(x,y,z,color)
      const a=start+i*2
      if(i)glass.quad(a-2,a-1,a+1,a)
    })
  }
  hills([.956,.986,1.031,.97,.929,.945,.923,.965,.995],-.332,ridge)
  hills([.977,.917,.879,.903,.961],-.335,enamel)
  glass.box([0,.856,-.338],[.39,.064,.003],0x376181)
  for(let i=0;i<3;i++)glass.box([.096,.877-i*.017,-.342],[.076-i*.022,.008,.004],0xffdb8a)

  b.pillar([-.205,1.201,-.197],.068,.054,.045,brass)
  b.pillar([-.205,1.238,-.197],.044,.041,.034,0xd42b2a)
  b.pillar([.252,1.264,-.194],.013,.01,.183,brass,8)
  b.oval([.252,1.355,-.194],[.024,.024,.024],gold,undefined,8)
}

function pennant(){
  const b=new MeshBuilder()
  // Fold the cloth out of plane and notch its free edge into two tails.
  const folds=[0,.013,.021,.016,0,-.012,-.017,-.009,.01]
  for(const [i,z] of folds.entries()){
    const x=i===8?.226:.024*i, y=.007*Math.sin(i*.83)
    b.vertex(x,y-.072,z,0xc31632)
    b.vertex(i===8?.172:x,y,z,0xef2632)
    b.vertex(x,y+.072,z,0xff5231)
    const a=i*3
    if(i)for(const k of [a,a+1])b.quad(k-3,k,k+1,k-2)
  }
  // The stitched envelope follows the folds on both sides.
  for(const s of [-1,1])for(let i=1;i<=7;i++){
    const x=.024*i, z=folds[i]+s*.002, y=.007*Math.sin(i*.83)
    const seam=y-.014+.017*Math.abs(i-4),a=b.positions.length/3
    b.vertex(x,y-.043,z,0xffda87)
    b.vertex(x,seam-.009,z,0xfff5ce)
    b.vertex(x,seam,z,0xfff5ce)
    b.vertex(x,y+.044,z,0xfff5ce)
    if(i>1)for(const k of [a,a+2])b.quad(k-4,k,k+1,k-3)
  }
  return b.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),false)
}

function sparkle(color:number){
  const b=new MeshBuilder()
  for(const s of [-1,1]){
    b.beam([0,0,0],[s*.037,0,0],.012,color,.001,4)
    b.beam([0,0,0],[0,s*.054,0],.012,color,.001,4)
  }
  return b.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
}

export function viewPost(region:number){
  const root=new T.Group(),body=new MeshBuilder(),glass=new MeshBuilder()
  const [enamel]=finishes[region]
  tripod(body,enamel)
  bellows(body)
  objective(body,glass,enamel)
  back(body,glass,region)
  const flag=pennant(),glint=sparkle(0xe5ffff),star=sparkle(0xffee8a),shadow=dropShadow()
  shadow.position.y=.019
  shadow.scale.setScalar(.41)
  flag.position.set(.252,1.27,-.194)
  glint.position.set(lensX-.064,eye+.062,.421)
  star.position.set(.252,1.355,-.194)
  const camera=body.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.14}))
  camera.castShadow=false
  root.add(camera,
    glass.mesh(new T.MeshBasicMaterial({vertexColors:true}),false),flag,glint,star,shadow)
  function update(t:number,complete:boolean){
    const wind=t*3.4+region
    flag.rotation.y=.24+.21*Math.sin(wind)+.06*Math.sin(2.7*wind)
    flag.rotation.z=.068*Math.cos(1.3*wind)
    glint.scale.setScalar(.32+.56*Math.cos(t*1.46+region)**12)
    star.visible=complete
    star.scale.setScalar(1.42+.09*Math.sin(t*2))
    star.rotation.y=t*.82
  }
  update(0,false)
  return {root,update}
}
