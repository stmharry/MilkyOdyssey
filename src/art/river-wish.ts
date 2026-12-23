import * as T from 'three'
import {locale,type Language} from '../i18n/core.ts'
import {t} from '../i18n/artvillage.ts'
import { mix } from '../engine/math.ts'

/** Folded over the near rim, the paper has a flat writing surface and
 * a short flap on either side. The ink stays on the strip after release. */
export function wishPaper(){
  const canvas=document.createElement('canvas')
  canvas.width=960;canvas.height=192
  const paint=canvas.getContext('2d')!
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const sheet=new T.PlaneGeometry(1,.213,16,1)
  const p=sheet.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)
    const fold=Math.max(0,Math.abs(x)-.338)
    p.setXYZ(i,x-.347*fold*Math.sign(x),p.getY(i)-.09*fold-.027*x,-fold*.67-x*x*.15)
  }
  sheet.computeVertexNormals()
  const mesh=new T.Mesh(sheet,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  mesh.name='白河心願箋'
  mesh.position.set(.313,.037,0)
  mesh.rotation.set(-.3,Math.PI*.5,.027,'YXZ')
  let text:string|undefined,language:Language|undefined,loading=false
  function write(note:string){
    const next=locale()
    if(text===note&&language===next&&(!loading||document.fonts.status==='loading'))return
    text=note
    language=next
    const sky=paint.createLinearGradient(0,0,0,192)
    sky.addColorStop(0,'#fffcce')
    sky.addColorStop(1,'#e7b07b')
    paint.fillStyle=sky
    paint.fillRect(0,0,960,192)
    paint.lineWidth=6;paint.strokeStyle='#b96b4d'
    paint.strokeRect(10,9,940,174)
    paint.lineWidth=2
    paint.strokeRect(19,18,922,156)
    for(const x of [33,855]){
      paint.fillStyle='#b04a27'
      paint.fillRect(x,60,72,72)
      paint.fillStyle='#fff6bb'
      paint.font=next==='en'?'bold 54px Georgia,serif':'54px Song,serif'
      paint.textAlign='center';paint.textBaseline='middle'
      paint.fillText(x===33?t('whiteSeal'):t('riverSeal'),x+36,98)
    }
    paint.fillStyle='#432317'
    paint.font=next==='en'?'bold 71px Georgia,serif':'71px Song,serif'
    paint.fillText(note,480,101,709)
    loading=document.fonts?.status==='loading'
    map.needsUpdate=true
  }
  write('')
  return {mesh,update(note:string,u:number){
    write(note)
    const fold=1-.38*u
    mesh.position.x=mix(.363,.272,u)
    mesh.scale.set(fold,fold,fold)
  },dispose:()=>map.dispose()}
}

/** Each sibling uses the inside arm. Solve in shoulder space after the
 * ordinary pose so the wrists meet the floating rim even during breathing. */
export function holdRim(root:T.Group,side:number){
  return support(root,side,new T.Vector3(-.211,-.088,.215*side))
}

/** Put the wrist under a world-space support point, palm turned in. */
export function support(root:T.Group,side:number,offset=new T.Vector3()){
  const arm=(root.getObjectByName('shoulder.'+side)??root.getObjectByName('arm.'+side))!
  const fore=root.getObjectByName('elbow.'+side)!
  const hand=(root.getObjectByName('palm.'+side)??root.getObjectByName('hand.'+side))!
  const bend=root.getObjectByName('bend.'+side)
  const cuff=root.getObjectByName('wrist.'+side)
  const down=new T.Vector3(0,-1,0),target=new T.Vector3()
  const upper=new T.Vector3(),lower=new T.Vector3(),reach=new T.Vector3()
  const q=new T.Quaternion(),local=new T.Quaternion()
  return (p:T.Vector3,amount:number)=>{
    if(amount<.001)return
    target.copy(p).add(offset)
    arm.parent!.worldToLocal(target)
    target.sub(arm.position)
    const a=-fore.position.y
    const n=Math.max(.01,target.length())
    reach.copy(target).divideScalar(n)
    const b=Math.min(-hand.position.y+.281,Math.max(-hand.position.y,n-a+.016))
    const d=Math.max(.001,Math.min(a+b-.001,n))
    const along=(a*a-b*b+d*d)/(2*d)
    upper.set(side*.45,-1,-.66)
    upper.addScaledVector(reach,-upper.dot(reach)).normalize()
    upper.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(reach,along)
    lower.copy(reach).multiplyScalar(d).sub(upper).normalize()
    q.setFromUnitVectors(down,upper.normalize())
    arm.quaternion.slerp(q,amount)
    q.invert()
    lower.applyQuaternion(q)
    local.setFromUnitVectors(down,lower)
    fore.quaternion.slerp(local,amount)
    if(bend)bend.quaternion.identity().slerp(fore.quaternion,.5)
    // The thinking hand is tucked behind a sliding cuff. Unfold it
    // onto the forearm axis before offering a palm or holding the lamp.
    if(cuff){
      hand.position.x*=1-amount
      hand.position.z*=1-amount
      cuff.position.y=mix(cuff.position.y,-b,amount)
    }
    hand.position.y=mix(hand.position.y,-b,amount)
    // Curl the fingers inward over the edge.
    lower.set(-side*.26,.205,.85).normalize().applyQuaternion(q).applyQuaternion(local.invert())
    hand.quaternion.slerp(q.setFromUnitVectors(down,lower),amount)
  }
}
