import {t as tr} from '../../i18n/second.ts'
import * as T from 'three'
import { dial } from '../../art/ritual.ts'
import { secondTimer,startingBlock,daisHeight } from '../../art/second-timer.ts'
import { dropShadow } from '../../art/mesh.ts'
import { clamp,heading,smooth } from '../../engine/math.ts'
import { line,prose,type Line } from '../director.ts'
import type { Expedition,Goal } from '../expedition.ts'
import { OneSecond } from '../second-game.ts'
import { SecondScene } from '../second-scene.ts'

const name='before:tick'
const display=(ms:number)=>tr('time',{seconds:(ms/1000).toFixed(3)})
const cut=(say:string):Line=>prose(tr('counter'),say,'prop')

/** Nobody has the change for one second. The clock only needs the
 * normal interaction button, even on the optional timed route. */
export function returnSecond(r:Expedition){
  const g=r.g,m=g.motor,clock=new OneSecond(),site=new T.Group()
  const open=()=>r.complete&&r.has('meal')
  const stamped=()=>r.has('second')
  const point=r.spot(name,()=>tr('collect'),use,{root:site},
    ()=>open()&&clock.phase!=='landed'&&!g.fight.activeFight&&m.grounded,1.15,3.16)
  const x=-13.56,z=16.8
  site.position.set(x,g.world.land.floor(x,z),z)
  let block:T.Mesh|undefined
  let timer:ReturnType<typeof secondTimer>|undefined
  let halo:ReturnType<typeof dial>|undefined
  let greeted=false,win=0,lastCue=0

  function refresh(){
    site.visible=open()
    if(site.visible&&!block){
      block=startingBlock()
      site.add(block)
      g.physics.add({x,y:site.position.y+.35,z,width:1.08,height:1.06,depth:1.08,round:true})
      g.physics.world.step()
    }
    point.label=clock.phase==='ready'?tr('ready'):clock.phase==='running'?tr('stop'):
      stamped()?tr('replay'):tr('collect')
  }
  function scene(lines:Line[],after?:()=>void){
    g.director.stage=new SecondScene(r,site)
    r.say(name,lines,after)
  }
  function frameClock(){
    // Predict the chase orbit on both sides. Sweep the sightline from
    // the lens to both edges of the dial to avoid a lamp in the foreground.
    const bearing=heading(site.position,m.position)
    const focus=m.position.clone(),eye=new T.Vector3(),ray=new T.Vector3()
    focus.y+=1.8
    const zoom=g.camera.zoom,thin=g.display.camera.aspect<1.12
    const offsets=thin?[-.56,.56,-.84,.84]:[-1.43,1.43,-1.15,1.15,-1.68,1.68]
    const pitch=.33
    let best=-Infinity,angle=bearing
    for(const offset of offsets){
      const yaw=bearing+offset,x=Math.sin(yaw),z=Math.cos(yaw)
      ray.set(x*Math.cos(pitch),Math.sin(pitch),z*Math.cos(pitch))
      const room=g.physics.clearLength(focus,ray,zoom)
      eye.copy(focus).addScaledVector(ray,room)
      let score=room/zoom
      for(const edge of [-.8,0,.8]){
        ray.copy(site.position)
        ray.x+=z*edge;ray.z-=x*edge;ray.y+=1.18
        ray.sub(eye)
        const length=ray.length()-.7
        if(g.physics.clearLength(eye,ray.normalize(),length)<length-.05)score-=edge===0?4:1
      }
      if(score>best){best=score;angle=yaw}
      if(best>=1)break
    }
    g.camera.reset(angle)
    g.camera.pitch=pitch
  }
  function invite(){
    const lines:Line[]=stamped()||greeted?[]:[
      cut(r.state.flags.includes('r4/table')?tr('door'):tr('runner')),
      line('frog',tr('owed'),'hero'),
      line('sigma',tr('brought')),
      line('frog',tr('rice'),'hero'),
      line('sigma',tr('lunch')),
    ]
    let choice:'alone'|'hold'|undefined
    lines.push({...cut(tr('how')),choices:[
      {label:tr('alone'),reply:[],onChoose:()=>{choice='alone'}},
      {label:tr('hold'),reply:[{...line('sigma',tr('okay')),shot:'release'}],onChoose:()=>{choice='hold'}},
      {label:tr('eat'),reply:[]},
    ]})
    scene(lines,()=>{
      greeted=true
      if(choice){
        clock.ready(choice==='hold')
        // Approach from any side. Give the player one clear starting view
        // across the shoulder and then return the orbit to the right thumb.
        frameClock()
      }
      r.refresh()
      g.status()
    })
  }
  function use(){
    if(clock.phase==='idle')return invite()
    if(clock.phase==='ready'){
      clock.start()
      lastCue=0
      g.audio.play('bell',0,.91,1.46)
      g.input.haptics.pulse('ready')
      r.refresh();g.status()
    }else if(clock.phase==='running'){
      if(clock.stop()==='caught')land()
      else miss()
    }
  }
  function miss(){
    const result=clock.ms<850?tr('hard'):tr('crust')
    g.fight.signal(display(clock.ms)+'　'+result,1.36)
    g.audio.play('back')
    if(clock.attempts>=2)clock.assisted=true
    r.refresh();g.status()
  }
  function land(){
    win=0
    const elapsed=clock.ms,best=r.state.times.second
    if(!clock.held&&(!best||Math.abs(1000-elapsed)<Math.abs(1000-best)))r.state.times.second=elapsed
    if(!stamped())r.award('second',1,tr('repaid'))
    else r.update()
    g.audio.play('perfect',0,.84,.95)
    g.effects.burst('perfect',site.position,0,.66)
    g.input.haptics.pulse('ready')
  }
  function receipt(){
    const timing=clock.frozen?tr('finger'):clock.assisted?tr('patient'):tr('exact')
    scene([
      cut(tr('result',{time:display(clock.ms),note:timing})),
      line('frog',tr('whatFor'),'hero'),
      {...line('sigma',tr('brother')),shot:'release'},
      line('frog',tr('yes'),'hero'),
      line('sigma',tr('spent')),
      {...line('frog',tr('again')),shot:'far'},
    ],()=>{clock.leave();win=0})
  }
  function step(dt:number){
    if(clock.phase==='idle')return
    if(g.fight.activeFight||r.range(name)>3.4||g.travel.busy){
      clock.leave();win=0
      r.refresh();g.status()
      return
    }
    if(clock.phase==='landed'){
      win+=dt
      if(win>=.62)receipt()
    }else if(clock.phase==='running'){
      if(g.fight.timeLock>0)clock.hold()
      if(clock.step(dt))return miss()
      const cue=clock.ms>1150?3:clock.held&&clock.ms===1000?2:clock.mark?1:0
      if(lastCue!==cue){
        if(!lastCue){
          g.audio.play('chime',0,1.19,1.41)
          g.input.haptics.pulse('ready')
        }
        lastCue=cue
        r.refresh();g.status()
      }
    }
  }
  function coda():Goal|undefined{
    if(clock.phase==='ready')return [clock.assisted?tr('willHold'):tr('tap'),name]
    if(clock.phase==='running')return [clock.ms>1150?tr('late'):clock.mark?(clock.held&&clock.ms===1000?tr('stopped'):tr('now')):tr('circle'),name]
    if(clock.phase==='landed')return [tr('signed')]
  }
  function animate(t:number){
    if(!site.visible)return
    const close=g.director.focus===site||site.position.distanceToSquared(g.display.camera.position)<36**2
    if(close&&!timer){
      timer=secondTimer()
      const shadow=dropShadow()
      timer.root.position.y=daisHeight
      shadow.position.y=daisHeight+.008
      shadow.scale.setScalar(.47)
      halo=dial(.94,0xffe374,10)
      halo.root.position.y=daisHeight+.54
      halo.root.scale.x*=-1
      site.add(timer.root,shadow,halo.root)
    }
    if(!timer||!halo)return
    const moving=clock.phase==='running',active=clock.phase!=='idle'
    timer.root.visible=close
    halo.root.visible=close&&active&&g.ui.mode==='playing'
    if(!close)return
    const reduced=r.state.settings.reduced
    const angle=heading(site.position,g.display.camera.position)
    timer.root.rotation.y=g.director.focus===site?0:angle
    if(halo.root.visible){
      halo.root.rotation.set(Math.PI*.48,angle,0,'YXZ')
      halo.set(moving?clamp(clock.age):win>0?1:0)
    }
    const caught=win?smooth(0,.57,win):0
    timer.animate(moving?clock.age:t,reduced?0:moving?1:active||stamped()?0:.58,caught)
  }
  function record(){
    if(!open())return ''
    const best=r.state.times.second
    return '<div class="record"><h3>'+tr('record')+'</h3><p>'+
      (stamped()?tr('lent'):tr('hint'))+
      (best?tr('best',{time:display(best)}):'')+'</p></div>'
  }
  return {refresh,step,coda,animate,record}
}
