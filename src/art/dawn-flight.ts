import * as T from 'three'
import { TAU, clamp, heading } from '../engine/math.ts'
import { glow } from '../game/dew.ts'
import { MeshBuilder, type Point } from './mesh.ts'

// The clock faces point back up the creek. The short hand stays at six,
// the long hand advances one minute per bend.
export const minutes=[
  [6.3,6.5,4.12],[1.3,5.6,1.68],[-4.1,4.92,1.69],[-9.68,4.45,3.56],
  [-14.52,4.35,5.47],[-20.31,4.25,4.76],[-25.81,4.15,1.34],[-31.6,4,-.34],
].map(([x,y,z])=>new T.Vector3(x,y,z))

export function dawnFlight(start:T.Vector3){
  const root=new T.Group(),dial=new MeshBuilder(),hand=new MeshBuilder()
  const polar=(r:number,a:number):Point=>[r*Math.sin(a),r*Math.cos(a),0]
  for(const [radius,width,tone] of [[2.56,.045,0xffed96],[2.73,.019,0xffad46]]){
    const rim=new T.TorusGeometry(radius,width,5,96)
    dial.append(rim,[0,0,0],[1,1,1],tone)
    rim.dispose()
  }
  for(let i=0;i<60;i++){
    const a=TAU*i/60,major=i%5===0
    dial.rock(polar(major?2.41:2.46,a),major?[.075,.234,.05]:[.027,.09,.026],major?0xfffadb:0xffbf54,[0,0,-a])
    if(major)dial.rock(polar(2.84,a),[.06,i%15?.14:.31,.04],0xffb544,[0,0,-a])
  }
  dial.beam([0,0,0],[0,-1.13,0],.068,0xff982f,.018)
  dial.oval([0,0,.02],[.144,.144,.08],0xfff4b9)
  hand.beam([0,0,0],[0,1.92,0],.041,0xffe499,.018)
  hand.rock([0,1.87,0],[.087,.27,.047],0xfffcda)
  const face=dial.geometry(),needle=hand.geometry()
  const light=glow(0xffae3b,2.65)
  const halo=new T.RingGeometry(2.1,3.02,96,8)
  const bloom=new T.ShaderMaterial({
    vertexShader:`varying float d;
      void main(){d=length(position.xy)-2.56;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float d;
      void main(){float k=max(0.,1.-abs(d)*2.2);gl_FragColor=vec4(1.,.55,.12,.64*k*k*k);}`,
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  })
  const clocks=minutes.map((p,i)=>{
    const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
    const clock=new T.Mesh(face,material),minute=new T.Mesh(needle,material)
    clock.position.copy(p)
    clock.rotation.y=heading(p,minutes[i-1]??start)
    const shine=light.clone(),aura=new T.Mesh(halo,bloom)
    shine.position.y=2.65
    clock.add(minute,shine,aura)
    root.add(clock)
    return {clock,minute,shine,aura}
  })
  return {root,update(t:number,next:number,age:number,reduced:boolean){
    for(const [i,{clock,minute,shine,aura}] of clocks.entries()){
      const ringing=i===next-1&&!reduced&&age<.5
      clock.visible=i>=next||ringing
      if(!clock.visible)continue
      const active=i===next
      const fade=ringing?clamp(age*2):0
      clock.scale.setScalar(1+fade*.38)
      clock.material.opacity=ringing?1-fade:active?1:.58
      minute.rotation.z=-(i+1)*TAU/60*(1-fade)
      aura.visible=shine.visible=active
      shine.position.set(...polar(2.59,reduced?0:.38*Math.sin(t*2.1)))
    }
  }}
}
