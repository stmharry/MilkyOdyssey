import { t } from '../../i18n/forest.ts'
import { live } from '../../i18n/core.ts'
import { dawnFlight, minutes } from '../../art/dawn-flight.ts'
import { clamp, distance, heading, smooth, TAU } from '../../engine/math.ts'
import { trail } from '../../world/valley.ts'
import { line, type Line } from '../director.ts'
import type { Expedition, Goal } from '../expedition.ts'

// Two birds calling across the stream, like the forest theme. Bell is D4.
const melody=[7,9,14,10,7,5,2,7]
const seconds=(ms:number)=>(ms/1000).toFixed(2)

// Reuse each line for its acting cue. Neither pause blocks advance or retry.
const sleepy=live(()=>({
  thinking:line('rooster',t('thinking')),
  sleeping:line('rooster',t('sleeping')),
}))

// A landing can be right against a tree, or in the middle of the creek.
// Keep the little bird and the foreground of the close-up clear. Prefer
// open water or the trail where fronds cannot reach the bird’s eyes.
function perch(r:Expedition){
  const {world,fight,motor}=r.g,{land}=world,p=motor.position
  const mark=p.clone(),candidate=p.clone(),front=p.clone()
  const clear=(q:typeof p)=>!world.walls.some(w=>distance(q,w)<Math.max(w.width,w.depth)*.5+.78)&&
    !r.points.some(k=>k.id!=='brink'&&k.root.visible&&distance(q,k.root.position)<1.43)&&
    !fight.crates.some(c=>c.model.visible&&distance(q,c.model.position)<1.24)&&
    !fight.foes.some(f=>f.alive&&distance(q,f.position)<1.48)
  const open=(q:typeof p)=>land.bank(q.x,q.z)<-.54||trail(land.roads,q.x,q.z)<-.24
  let best=Infinity
  for(const radius of [2.07,2.78])for(let i=0;i<16;i++){
    const angle=-1.24+i*TAU/16
    const x=p.x+radius*Math.sin(angle),z=p.z+radius*Math.cos(angle)
    const y=Math.max(land.water-.08,land.floor(x,z))
    candidate.set(x,y,z)
    // Check the foreground halfway to the over-the-shoulder camera.
    front.set(x-Math.sin(angle-Math.PI/4),y,z-Math.cos(angle-Math.PI/4))
    const rise=land.floor(front.x,front.z)-y
    const cost=(clear(candidate)?0:100)+(clear(front)?0:10)+Math.max(0,rise-.15)*6+
      (open(candidate)?0:1)+(open(front)?0:1)+Math.abs(y-p.y)+radius-2
    if(cost<best){mark.copy(candidate);best=cost}
  }
  return mark
}

export function dawn(r:Expedition){
  const g=r.g,m=g.motor,p=m.position,start=r.get('brink').root.position
  const bird=r.get('rooster').root
  let route:ReturnType<typeof dawnFlight>|undefined
  let phase:'idle'|'ready'|'flying'|'missed'|'delivered'='idle'
  let near=false,next=0,elapsed=0,age=0
  const update=()=>{r.refresh();g.status()}

  // Borrow the forest speaker for the reverse shot. Party.story hides both
  // the glider and a rooster in the lead slot while the camera is on him.
  function talk(lines:Line[],done:()=>void){
    const home=bird.position.clone(),yaw=bird.rotation.y
    bird.position.copy(perch(r))
    bird.rotation.y=heading(bird.position,p)
    bird.visible=true
    r.say('rooster',lines,()=>{
      bird.position.copy(home);bird.rotation.y=yaw
      done()
    })
  }
  function prepare(){
    if(!route){
      route=dawnFlight(start)
      r.root.add(route.root)
    }
    phase='ready';next=elapsed=0;age=1
    g.party.powers.stopMotion()
    m.reset(start,heading(start,minutes[0]))
    g.camera.reset(1.04)
    g.party.place()
    update()
  }
  function landed(){
    const won=phase==='delivered'
    phase='idle'
    let retry=false
    const lines:Line[]=[]
    if(won&&!r.has('dawn-reply')){
      lines.push(line('rooster',t('arrived')))
      if(r.has('forhome')){
        lines.push(line('frog',t('familySaid'),'hero'),line('rooster',t('breakfast')))
      }else{
        lines.push(line('frog',t('otherSaid'),'hero'),sleepy.sleeping)
      }
    }
    const result=won?t('flightTime',{time:seconds(Math.round(elapsed*1000))}):
      next?t('shortMinutes',{count:8-next}):t('missedTakeoff')
    lines.push({...line('rooster',result),choices:[
      {label:t('retryCliff'),reply:[],onChoose:()=>{retry=true}},
      {label:t('stay'),reply:[]},
    ]})
    talk(lines,()=>{
      if(won)r.mark('dawn-reply')
      if(retry)prepare()
      else update()
    })
  }
  function deliver(){
    phase='delivered'
    const ms=Math.round(elapsed*1000)
    r.state.times.dawn=Math.min(ms,r.state.times.dawn??Infinity)
    if(!r.has('dawn')){
      g.party.gain(1,'rooster')
      r.award('dawn',48,t('delivered'))
    }else r.update()
  }
  return {
    offer(){
      if(!r.travelling('rooster'))return r.notice(t('bringRooster'))
      let fly=false
      const best=r.state.times.dawn
      const lines=r.has('dawn')?[]:[
        line('rooster',t('wokeLate')),
        line('frog',t('overslept'),'hero'),
        line('rooster',t('wokeAtSix')),
        sleepy.thinking,
        line('rooster',t('lostMinutes')),
        line('rooster',r.has('forhome')?t('sendHome'):t('sendUphill')),
      ]
      const lesson=t('flightLesson')
      talk([...lines,{...line('rooster',best?t('bestLesson',{time:seconds(best),lesson}):lesson),choices:[
        {label:best?t('flyAgain'):t('sendBack'),reply:[],onChoose:()=>{fly=true}},
        {label:t('thinkItOver'),reply:[line('rooster',t('sitDown'))]},
      ]}],()=>{if(fly)prepare()})
    },
    available:()=>r.complete&&phase==='idle',
    coda():Goal|undefined{
      if(phase==='ready')return [t('startFlight')]
      if(phase==='flying')return [t('passClocks',{count:next})]
      if(phase==='missed')return [t('landRetry')]
      if(phase==='delivered')return [t('landSuccess')]
      if(!near)return
      return r.travelling('rooster')?[t('meetRooster'),'brink']:[t('inviteRooster'),'brink','rooster']
    },
    record(){
      if(!r.complete)return ''
      const best=r.state.times.dawn
      const note=best?t('flightRecord',{time:seconds(best)}):t('flightInvitation')
      return '<div class="record"><h3>'+t('flightTitle')+'</h3><p>'+note+'</p></div>'
    },
    jump(){
      if(phase!=='ready'||distance(start,p)>4.6)return
      phase='flying'
      update()
    },
    step(dt:number){
      if(!r.complete)return
      const range=distance(start,p),close=range<8
      if(close!==near){near=close;update()}
      if(phase==='idle')return
      if(!r.travelling('rooster')||g.fight.boss||phase==='ready'&&range>4.6){
        phase='idle';update();return
      }
      age+=dt
      if(phase==='ready'){
        if(m.airTime>.12){phase='missed';update()}
        return
      }
      if(m.grounded)return landed()
      if(phase!=='flying')return
      elapsed+=dt
      const gate=minutes[next]
      const d=distance(gate,p)
      // Check distance along the face normal as well as reach. A wingtip
      // can clip the rim, but approaching head-on should ring at the dial.
      if(d>10||p.x<gate.x-3){
        phase='missed';update();return
      }
      if(!m.gliding)return
      const from=minutes[next-1]??start
      const depth=((p.x-gate.x)*(from.x-gate.x)+(p.z-gate.z)*(from.z-gate.z))/distance(gate,from)
      if(Math.abs(depth)<1.12&&d<3.03&&Math.abs(p.y+1.34-gate.y)<2.94){
        g.audio.play('bell',0,.91,2**(melody[next]/12))
        if(!r.state.settings.reduced)g.effects.burst('petals',gate,0,.79,0xffd574)
        age=0
        if(++next===minutes.length)return deliver()
        update()
      }
      // A short updraft after each clock offsets the glide's 1.65 m/s
      // sink rate. It never steers, and letting go drops out immediately.
      if(next&&age<1.38)m.impulse.y=Math.max(m.impulse.y,clamp(1.65+(minutes[next].y-1.34-p.y)*2,.46,3.8))
    },
    animate(t:number){
      const {current,shotTime}=g.director
      if((current===sleepy.thinking||current===sleepy.sleeping)&&!r.state.settings.reduced){
        // He nearly goes back to sleep while explaining the delay.
        const nod=smooth(.47,.94,shotTime)-smooth(1.17,1.32,shotTime)
        const head=bird.getObjectByName('head')!
        head.rotation.x+=.17*nod
        head.rotation.z-=.106*nod
        for(const side of [-1,1])head.getObjectByName('blink.'+side)!.scale.y*=1-.91*nod
      }
      if(!route)return
      route.root.visible=phase!=='idle'&&phase!=='missed'
      if(route.root.visible)route.update(t,next,age,r.state.settings.reduced)
    },
  }
}
