import * as T from 'three'
import { heroShadow } from '../art/sole.ts'
import { disposeTree, MeshBuilder } from '../art/mesh.ts'
import { supper } from '../art/supper.ts'
import { articulation } from '../engine/voice.ts'
import { createActor, taller } from './souls.ts'
import type { Role } from './roster.ts'
import type { Stage, Line } from './director.ts'
import { line,prose } from './director.ts'
import type { Expedition } from './expedition.ts'
import type { Adventure } from './adventure.ts'

export const seats:Role[][]=[
  ['bottle','powder','dog','frog','sigma','egg','mouse','little'],
  ['bean','trickster','rabbit','rooster','fish','cat','veil','soy','tea'],
]

export function banquet(g:Adventure){
  const table=supper()
  let placed=false
  return {...table,place(){
    if(placed)return
    const {x,y,z}=table.root.position
    g.physics.add({x,y:y+.54,z,width:10.45,height:1.035,depth:1.92})
    placed=true
  }}
}

/** Actors gather in the flower court only for the meal. Seat heights put
 * both rows of faces above the subtitle band, with the two brothers nearest
 * the small chopsticks in the middle. */
class AllTogether implements Stage{
  readonly music='ending'
  private cast=new T.Group()
  private eye=new T.Vector3()
  private at=new T.Vector3()
  private family=seats.flatMap((row,j)=>row.map((role,i)=>{
    const actor=createActor(role)
    const x=(i-(row.length-1)/2)*(j?1.159:1.254)
    const z=j?-2.794:-1.411
    const scale=j?.726:role==='frog'||role==='sigma'?.861:.79
    const y=(j?2.889:1.812)-scale*taller(role)
    const yaw=(role==='frog'?.459:role==='sigma'?-.453:-x*.106)
    actor.root.scale.setScalar(scale)
    actor.root.position.set(x,y,z)
    actor.root.rotation.y=yaw
    const shadow=heroShadow(()=>actor)
    shadow.scale.setScalar(scale)
    shadow.position.set(x,y+.018,z)
    this.cast.add(actor.root,shadow)
    for(let k=0;k<7;k++)actor.animate(.108,{stance:'walk'})
    return {x,y,z,scale,yaw,actor,role}
  }))
  constructor(root:T.Group){
    root.add(this.cast)
    const seats=new MeshBuilder()
    for(const {x,y,z} of this.family){
      seats.pillar([x,y/2-.086,z],.41,.32,y+.116,0x78321e,14)
      seats.pillar([x,y-.151,z],.534,.557,.138,0xa51a2e,16)
      seats.pillar([x,y-.052,z],.559,.567,.052,0xffb545,16)
      seats.pillar([x,y-.014,z],.56,.558,.027,0xffdc86,16)
    }
    this.cast.add(seats.mesh(new T.MeshStandardMaterial({vertexColors:true})))
  }
  frame(c:T.PerspectiveCamera,l:Line,dt:number,age:number,reduced:boolean){
    const {eye,at,cast,family}=this
    for(const {actor,role} of family){
      const speaking=l.actor===role
      const brothers=role==='frog'||role==='sigma'
      const side=role==='frog'?1:-1
      const reach=l.who==='兩隻手'||l.say==='這雙長的，給你。'
      const front=l.shot==='far'||!l.actor
      const settle=reduced?1:1-Math.exp(-age*3.82)
      if(brothers)actor.root.rotation.y=side*(reach?.828:front?.33:.547)
      actor.animate(dt,{mouth:speaking?articulation(age,role):0,glance:brothers?side*.42:0,
        punch:brothers&&reach?side*(.17+.104*settle):0,
        look:brothers&&!front?side*(speaking?.15:.34):speaking?0:-actor.root.position.x*.043,
        stance:speaking?'talk':l.shot==='far'?'proud':'walk'})
    }
    const drift=reduced?0:.27*Math.exp(-age*.594)
    const speaker=family.find(p=>p.role===l.actor)
    const portrait=c.aspect<1.22
    if(l.who==='兩隻手'){
      eye.set(-.18,1.863,.844+drift)
      at.set(.012,1.207,-.872)
      c.fov=portrait?61:36
    }else if(l.shot==='prop'){
      eye.set(-.025,2.517+drift*.4,.393)
      at.set(-.044,1.135,.089)
      c.fov=portrait?61:36
    }else if(!speaker){
      const end=l.shot==='far'
      const depth=Math.max(7.92,14.61/c.aspect)
      eye.set((end?-.37:1.36)+drift,4.389+drift*.6,depth+(end?1:0)+drift)
      at.set(0,1.025,-1.26)
      c.fov=portrait?52:39
    }else{
      const {x,y,z,role,yaw,scale}=speaker
      const pair=role==='frog'||role==='sigma'
      const depth=(pair?2.71:2.64)+drift
      at.set(pair?x*.54:x,y+taller(role)*scale-.17,z)
      eye.set(x+Math.sin(yaw)*depth*.658,at.y+(pair?.346:.51),z+depth*(portrait?1.38:1))
      c.fov=portrait?48:pair?37:39
    }
    c.position.copy(cast.localToWorld(eye))
    c.lookAt(cast.localToWorld(at))
    c.updateProjectionMatrix();c.updateMatrixWorld()
    return {distance:eye.distanceTo(at),aperture:speaker?.541:l.shot==='prop'?.717:.11}
  }
  dispose(){disposeTree(this.cast)}
}

export function celebrate(r:Expedition,table:ReturnType<typeof banquet>){
  const g=r.g,heard=r.has('meal')
  const choice=r.has('five')
  g.director.stage=new AllTogether(table.root)
  const lines:Line[]=[
    prose('曙光花庭　｜　第十八雙筷子','十七個人。沒有人肯先坐。'),
    line('egg','我想請教一個問題。'),
    line('frog','你說。'),
    line('egg','還有人在等什麼人嗎？'),
    line('dog',r.state.flags.includes('kneel')?'汪。':'汪！'),
    line('mouse','應該還有一位。你訂了十八雙筷子。'),
    prose('桌子中間','兩雙筷子，一長一短。都刻著「奶蛙」。短的那雙，尾端有被河石磕過的痕跡。','prop'),
    line('sigma','小時候那雙，我替你撿回來了。'),
    line('sigma','又訂了一雙長的。我想，你長大了，手也應該長大了。'),
    line('frog','伸手。'),
    prose('兩隻手','七年，只有一隻手長大了。','prop'),
    line('frog','這雙長的，給你。'),
    line('sigma','可是，都寫了你的名字。'),
    line('frog','那你記得，明天還我。'),
    line('sigma','……明天？'),
    line('frog',choice?'嗯。明天可以再睡五分鐘。':'嗯。明天換我叫你起床。'),
    line('egg',r.state.flags.includes('post')?'郵差已經下班了。奶狗，今天可以不用去找誰了。':'我要把假單收回來了。'),
    line('dog','汪。'),
    prose('第二天　｜　奶蛙傳說',choice?'奶蛙早起了五分鐘。牠把鐘往遠處挪了挪，讓弟弟多睡一會兒。':'奶蛙起得很早。喊到第十七個名字的時候，白河已經清了。','far'),
    prose('明天見','七個早晨，終於連在了一起。','far'),
  ]
  r.say('feast',lines,()=>{
    if(heard){r.notice('明天見。');return}
    for(const id of g.saveData.party)g.party.gain(3,id)
    r.award('meal',180,'全家到齊　·　明日之書已開啟')
    g.audio.play('win')
  })
}
