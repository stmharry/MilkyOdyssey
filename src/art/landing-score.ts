import * as T from 'three'
import { MeshBuilder } from './mesh.ts'
import { dial } from './ritual.ts'
import { smooth, TAU } from '../engine/math.ts'

// A spring-loaded judging paddle in the salon's green enamel and brass.
// One solid numeral. The only adjustment the artist can make is height.
export function landingScore(){
  const root=new T.Group(),ring=dial(2.1,0xbaff74,9)
  ring.set(1)
  const wood=0x683424,gilt=0xe7a94b,red=0xa22529
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.13})
  const base=new MeshBuilder(),stick=new MeshBuilder(),face=new MeshBuilder()
  const x=2.71,z=-1.82
  for(const [u,r,h] of [[1.35,.54,.898],[x,.32,.48]]){
    base.pillar([u,h*.5,z],r*.91,r*.78,h,wood,12)
    for(const [y,tone] of [[.07,gilt],[h-.12,gilt],[h-.052,red]])
      base.pillar([u,y,z],r,r,.074,tone,12)
  }
  // Two splayed prints. Keep the middle clear for a real landing.
  for(const s of [-1,1]){
    base.oval([s*.25,.03,0],[.16,.022,.28],0xffdf8c,[0,s*.32,0],8)
    for(const i of [-1,0,1])base.oval([s*.34+i*.129,.032,.321-.05*i*i],[.058,.02,.067],gilt,undefined,6)
  }
  stick.pillar([0,.5,0],.079,.044,1,wood,10)
  for(let i=1;i<5;i++)stick.pillar([0,i*.2,0],.094,.094,.026,gilt,10)
  for(const [r,d,tone] of [[.734,.175,wood],[.697,.186,gilt],[.62,.197,0x135652]]){
    face.pillar([0,0,0],r,r,d,tone,36,[Math.PI/2,0,0])
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    face.oval([.658*Math.sin(a),.658*Math.cos(a),.098],[.027,.027,.021],0xffec97,undefined,5)
  }
  // The waiting side is a paw print. Flip it on its axle at the first impact.
  face.oval([0,-.13,-.097],[.306,.241,.036],0xffdc7b)
  for(const s of [-1,0,1])face.oval([s*.263,.261-.094*s*s,-.097],[.103,.135,.038],0xffdc7b,[0,0,-s*.48],9)
  const six:T.Vector3[]=[]
  for(let i=0;i<=24;i++){
    const a=i*TAU/24
    six.push(new T.Vector3(-.241*Math.cos(a),-.179+.227*Math.sin(a),.112))
  }
  six.push(new T.Vector3(-.192,.146,.112),new T.Vector3(-.067,.331,.112),new T.Vector3(.126,.415,.112))
  const stroke=new T.TubeGeometry(new T.CatmullRomCurve3(six),46,.071,7,false)
  face.append(stroke,[0,0,0],[1,1,1],0xffefb6)
  stroke.dispose()
  const end=six.at(-1)!
  face.oval([end.x,end.y,end.z],[.071,.071,.071],0xffefb6,undefined,8)
  const sign=face.mesh(metal),post=stick.mesh(metal)
  post.position.set(x,0,z)
  sign.name='落地分數'
  root.add(ring.root,base.mesh(metal),post,sign)
  function set(level:0|1|2|3,t:number){
    const flip=level===0?0:level===1?smooth(.025,.351,t):1
    const higher=level>1
    const lift=higher?smooth(.185,.747,t):0
    const stop=Math.max(0,t-(higher?.747:.351))
    const kick=level===0?0:Math.sin(stop*21)*Math.exp(-5.6*stop)
    const y=1.51+lift*(level===3?3.81:1.97)+.123*kick
    post.scale.y=y
    sign.position.set(x,y,z)
    sign.rotation.set(.087*kick,Math.PI*(1-flip),-.13*kick)
  }
  set(0,0)
  return {root,set}
}
