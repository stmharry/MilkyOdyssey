import * as T from 'three'
import { MeshBuilder } from './mesh.ts'
import { smooth } from '../engine/math.ts'

/** A folded airmail envelope. One small batch, including the pleated
 * wings. It folds away on approach and retires once the post is stamped. */
export function postBird(){
  const b=new MeshBuilder()
  const paper=0xfff4c4,fold=0xe8a654,ivory=0xfffbdb
  b.box([0,0,0],[.52,.34,.067],0xc65027)
  b.box([0,0,.009],[.477,.299,.067],paper)
  for(const side of [-1,1]){
    b.beam([0,-.019,.049],[.238*side,.15,.049],.018,0x9b5130,.012,4)
    b.beam([.235*side,-.14,.048],[.066*side,.031,.048],.013,fold,.008,4)
  }
  b.box([0,-.019,.056],[.102,.102,.03],0xcd3824,[0,0,Math.PI/4])
  b.box([0,-.018,.075],[.039,.039,.01],0xffca4c,[0,0,Math.PI/4])
  const moving:[number,number,number,number][]=[]
  for(const s of [-1,1]){
    const start=b.positions.length/3
    for(const [i,[dist,h,z]]of [[0,.107,0],[.29,.16,-.026],[.208,.045,0],[.265,.044,-.018],[.15,-.034,.013],[.175,-.067,0],[0,-.094,0]].entries()){
      moving.push([start+i,s*dist,h,z])
      b.vertex(s*(.224+dist),h,z,i%2?ivory:fold)
    }
    for(let i=1;i<6;i++)b.indices.push(start,start+i,start+i+1)
  }
  const root=b.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false)
  root.castShadow=false
  const position=root.geometry.getAttribute('position')
  root.geometry.boundingSphere=new T.Sphere(new T.Vector3(),.9)
  function update(t:number,d:number,yaw:number){
    const show=smooth(1.14,3,d)*(1-smooth(16,22,d))
    root.visible=show>.02
    if(!root.visible)return
    root.scale.setScalar(show*(.91+.028*d))
    root.position.set(.18*Math.sin(t),2.21+.095*Math.sin(2.8*t),.11*Math.cos(t))
    root.rotation.set(-.072,yaw,.089*Math.sin(1.7*t),'YXZ')
    const angle=Math.sin(t*8)*.64+.24,m=Math.sin(angle),c=Math.cos(angle)
    for(const [i,x,y,z]of moving)
      position.setXYZ(i,.224*Math.sign(x||position.getX(i))+x*c,y+Math.abs(x)*m,z)
    position.needsUpdate=true
  }
  return {root,update}
}
