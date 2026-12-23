import * as T from 'three'
import { clamp, mix, smooth } from '../../engine/math.ts'
import type { Blow } from '../../game/attacks.ts'
import type { Actor } from '../contracts.ts'
import type { Pose } from '../hero.ts'

// In gear/weapons.ts the origin is the grip. Follow the jade finial, rolled
// lip and offset crystal point respectively, never the swinging tassel.
const reed={tip:new T.Vector3(0,2,0),color:0x9ce83a}
const ladle={tip:new T.Vector3(0,1.876,-.018),color:0xff7725}
const blade={tip:new T.Vector3(.119,1.593,0),color:0x13e7d5}
const frost=new T.Color(0xfff9d9)
const life=.145, segments=26, columns=8, stride=7

class Sample {
  tip=new T.Vector3()
  grip=new T.Vector3()
  time=0
  length=0
}

function wrist(root:T.Object3D,side:number) {
  return root.getObjectByName('palm.'+side)??root.getObjectByName('hand.'+side)
    ??root.getObjectByName('primaries.'+side)??root.getObjectByName('paddle.'+side)
}

/** A short world-space brush stroke. Record the outward swing only, then
 * let its tail catch up to the point of impact while the hand retracts. */
export class StrikeTrail {
  private readonly geometry=new T.BufferGeometry()
  private readonly material=new T.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, toneMapped:false,
    side:T.DoubleSide, forceSinglePass:true,
  })
  readonly root=new T.Mesh(this.geometry,this.material)
  private readonly vertices=new T.InterleavedBuffer(new Float32Array((segments+1)*columns*stride),stride)
    .setUsage(T.DynamicDrawUsage)
  private readonly bounds=new T.Sphere()
  private readonly ink=new T.Color()
  private readonly silk=new T.Color()
  private readonly origin=new T.Vector3()
  private readonly point=new T.Vector3()
  private readonly axis=new T.Vector3()
  private readonly tangent=new T.Vector3()
  private readonly view=new T.Vector3()
  private readonly edge=new T.Vector3()
  private readonly history=Array.from({length:Math.ceil(life*240)+3},()=>new Sample())
  private readonly curve=Array.from({length:segments+1},()=>new Sample())
  private count=0
  private time=0
  private peak=0
  private owner?:T.Object3D
  private socket?:T.Object3D
  private readonly anchor=new T.Vector3()
  private blow?:Blow
  private weapon=''
  private side=0
  private disposed=false

  constructor() {
    this.geometry.setAttribute('position',new T.InterleavedBufferAttribute(this.vertices,3,0))
    this.geometry.setAttribute('color',new T.InterleavedBufferAttribute(this.vertices,4,3))
    // Pigment wash and its rim share an edge. Leave air on either side
    // between them and the two finer, independently tapered threads.
    const indices:number[]=[]
    for(let i=0;i<segments;i++)for(const j of [0,1,2,4,6]){
      const a=i*columns+j,b=a+columns
      indices.push(a,a+1,b,b,a+1,b+1)
    }
    this.geometry.setIndex(indices)
    this.geometry.boundingSphere=this.bounds
    this.root.name='Strike trail'
    this.root.renderOrder=3
    this.root.visible=false
  }

  clear():void {
    this.root.visible=false
    this.count=this.time=this.peak=0
    this.socket=this.owner=undefined
    this.blow=undefined
  }

  dispose():void {
    if(this.disposed)return
    this.clear()
    this.disposed=true
    this.geometry.dispose()
    this.material.dispose()
  }

  update(dt:number,actor:Actor,pose:Pose,blow:Blow|undefined,weapon:string,camera:T.Camera):void {
    if(this.disposed)return
    const root=actor.root
    // The equipped weapon stays in the bracing hand for the finisher.
    // Draw the line from the side that actually makes contact.
    if(pose.contact)weapon=''
    if(!blow||!root.visible||pose.climb!==undefined||pose.roll||pose.stance==='stun'||!(dt>=0&&dt<life)){
      this.clear()
      return
    }
    // At the start of a blow the pulse can still be zero for several draws.
    const punch=pose.punch??0
    const side=weapon?0:Math.sign(punch)||(blow==='cross'||blow==='heavy'?-1:1)
    if(root!==this.owner||weapon!==this.weapon||side!==this.side||blow!==this.blow||this.socket?.parent===null){
      this.clear()
      this.owner=root
      this.weapon=weapon
      this.side=side
      this.blow=blow
      const style=weapon==='reed'?reed:weapon==='ladle'?ladle:weapon==='blade'?blade:undefined
      if(style){
        this.socket=root.getObjectByName('gear.'+weapon)
        this.anchor.copy(style.tip)
        this.ink.setHex(style.color)
      }else if(!weapon){
        const egg=root.name==='奶蛋'
        const curl=blow==='finish'?root.getObjectByName('tail.tip'):undefined
        this.socket=egg?root.getObjectByName('body'):curl??wrist(root,side)
        // The paddle pivots at the shoulder. Use the same grip as Wardrobe.
        // The egg shoulder-checks each side without growing temporary arms.
        if(egg)this.anchor.set(.297*side,.324,.65)
        else if(this.socket?.name.startsWith('paddle.'))this.anchor.set(.307*side,-.284,.109)
        else this.anchor.set(0,0,0)
        this.ink.setHex('pink' in actor&&actor.pink?0xff729e:0xffbe38)
      }
      this.silk.copy(this.ink).lerp(frost,.58)
    }
    const socket=this.socket
    if(!socket?.visible){
      this.root.visible=false
      this.count=0
      return
    }
    // Only refresh the socket's ancestor chain. The scene's matrix pass
    // happens later, and may not have run yet on a newly equipped prop.
    socket.updateWorldMatrix(true,false)
    this.point.setFromMatrixPosition(root.matrixWorld)
    if(this.count&&this.point.distanceToSquared(this.origin)>1.6**2)this.count=0
    this.origin.copy(this.point)
    if(this.count&&dt===0)return
    const pulse=Math.max(Math.abs(punch),Math.abs(pose.swing??0),pose.slam??0)
    this.time+=dt
    if(!this.count)this.peak=0
    if(pulse>=this.peak){
      this.peak=pulse
      this.point.copy(this.anchor).applyMatrix4(socket.matrixWorld)
      // An elastic fist reaches the shell in person. With shorter limbs,
      // the tip of the stroke completes the last part of the arc.
      if(pose.contact&&!('pink' in actor)){
        this.point.lerp(pose.contact,smooth(.16,.928,pulse))
      }
      if(!Number.isFinite(this.point.x+this.point.y+this.point.z+pulse)){
        this.clear()
        return
      }
      this.record(socket)
    }
    this.paint(camera)
  }

  private record(socket:T.Object3D) {
    const h=this.history
    if(this.count&&this.point.distanceToSquared(h[this.count-1].tip)>3.6**2)this.count=0
    // Coalesce very fast draws, retaining the exact live tip and at least
    // one sample beyond the lifetime cutoff for fractional tail clipping.
    if(this.count>=2&&h[this.count-1].time-h[this.count-2].time<1/240)this.count--
    if(this.count===h.length){
      const first=h[0]
      h.copyWithin(0,1)
      h[--this.count]=first
    }
    const prev=h[this.count-1], sample=h[this.count++]
    sample.time=this.time
    sample.tip.copy(this.point)
    sample.grip.setFromMatrixPosition(socket.matrixWorld)
    sample.length=prev?prev.length+prev.tip.distanceTo(sample.tip):0
  }

  private paint(camera:T.Camera) {
    this.root.visible=false
    const h=this.history,last=this.count-1,head=h[last],cut=this.time-life
    if(last<1||head.time<=cut||this.peak<.035)return
    let start=0
    while(h[start+1].time<cut)start++
    const a=h[start],b=h[start+1]
    const tail=mix(a.length,b.length,clamp((cut-a.time)/(b.time-a.time)))
    const length=Math.min(3.8,head.length-tail)
    if(length<.065)return

    // Sample equal lengths, so thin breaks stay crisp even on a two-frame
    // jab. A small three-point filter rounds corners without moving the tip.
    const curve=this.curve
    let k=last
    for(let i=0;i<=segments;i++){
      const s=head.length-i*length/segments
      while(k>start+1&&h[k-1].length>=s)k--
      const p=h[k],q=h[k-1],t=clamp((p.length-s)/Math.max(1e-7,p.length-q.length))
      curve[i].tip.lerpVectors(p.tip,q.tip,t)
      curve[i].grip.lerpVectors(p.grip,q.grip,t)
    }
    camera.updateWorldMatrix(true,false)
    this.view.setFromMatrixColumn(camera.matrixWorld,2).normalize()
    const strength=smooth(.065,.38,length)*smooth(.035,.35,this.peak)*smooth(life,0,this.time-head.time)
    const width=Math.min(length*.43,this.weapon ? .44 : .357)
    const {axis,tangent,point,edge}=this
    for(let i=0;i<=segments;i++){
      const u=i/segments,p=curve[i],before=curve[Math.max(0,i-1)],after=curve[Math.min(segments,i+1)]
      point.copy(p.tip)
      if(i&&i<segments)point.multiplyScalar(.5).addScaledVector(before.tip,.25).addScaledVector(after.tip,.25)
      tangent.subVectors(after.tip,before.tip).normalize()
      edge.crossVectors(this.view,tangent).normalize()
      if(this.weapon){
        // Let the weapon set the plane. Retain a fine silhouette when
        // looking along the shaft or striking straight down its axis.
        axis.subVectors(p.grip,p.tip).normalize()
        axis.addScaledVector(tangent,-axis.dot(tangent))
        if(edge.dot(axis)<0)edge.negate()
        axis.multiplyScalar(.71).addScaledVector(edge,.29)
      }else{
        if(i&&edge.dot(axis)<0)edge.negate()
        axis.copy(edge)
      }
      const belly=Math.sqrt(smooth(0,.22,u))*(1-u*u)
      axis.multiplyScalar(width*belly)
      // The palm runs through the centre of a thick elastic arm. Curl
      // pigment over its silhouette, keeping the first vertex on the palm.
      if(!this.weapon)point.addScaledVector(axis,-.61).addScaledVector(this.view,width*.55*belly)
      const alpha=strength*(1-smooth(.42,1,u))
      const split=.15+.08*Math.sin(u*7)
      const fleck=smooth(-.16,.69,Math.sin(21*u-.87))
      const row=i*columns
      this.vertex(row,1,this.ink,0)
      this.vertex(row+1,.24,this.ink,.36*alpha)
      this.vertex(row+2,.08,this.ink,.7*alpha)
      this.vertex(row+3,-.05,frost,.9*alpha)
      this.vertex(row+4,-split,this.silk,.74*alpha)
      this.vertex(row+5,-split-.061*(1-u),this.silk,.57*alpha)
      this.vertex(row+6,1+split,this.ink,.57*alpha*fleck)
      this.vertex(row+7,1+split+.11*fleck,this.silk,.72*alpha*fleck)
    }
    this.bounds.center.copy(head.tip)
    this.bounds.radius=length+2*width
    this.vertices.needsUpdate=true
    this.root.visible=true
  }

  private vertex(index:number,offset:number,color:T.Color,alpha:number) {
    const {point,axis}=this,a=this.vertices.array
    let i=index*stride
    a[i++]=point.x+axis.x*offset
    a[i++]=point.y+axis.y*offset
    a[i++]=point.z+axis.z*offset
    a[i++]=color.r;a[i++]=color.g;a[i++]=color.b;a[i]=alpha
  }
}
