import { dawnFlight, minutes } from '../../art/dawn-flight.ts'
import { clamp, distance, heading, smooth, TAU } from '../../engine/math.ts'
import { trail } from '../../world/valley.ts'
import { line, type Line } from '../director.ts'
import type { Expedition, Goal } from '../expedition.ts'
import { seconds } from '../trial.ts'

// Two birds calling across the stream, like the forest theme. Bell is D4.
const melody=[7,9,14,10,7,5,2,7]
const lesson='往前跳，按住跳躍不放，轉彎穿過八個鐘面。'

// Reuse each line for its acting cue. Neither pause blocks advance or retry.
const thinking=line('rooster','我在床上想了八分鐘，要不要起床。')
const sleeping=line('rooster','他說，再讓我睡八分鐘。')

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
      lines.push(line('rooster','六點零八分。八分鐘都送到了。'))
      if(r.has('forhome')){
        lines.push(line('frog','我家的人說什麼？','hero'),line('rooster','叫你順便買早餐。'))
      }else{
        lines.push(line('frog','山上那個我說什麼？','hero'),sleeping)
      }
    }
    const result=won?'這趟 '+seconds(Math.round(elapsed*1000))+'。要再飛一次嗎？':
      next?'還差'+(8-next)+'分鐘。要回乘風崖再試一次嗎？':'起跳後，跳躍要一直按著。要再試一次嗎？'
    lines.push({...line('rooster',result),choices:[
      {label:'回崖頂再飛',reply:[],onChoose:()=>{retry=true}},
      {label:'留在這裡',reply:[]},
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
      r.award('dawn',48,'早上八分鐘送達')
    }else r.update()
  }
  return {
    offer(){
      if(!r.travelling('rooster'))return r.notice('先邀奶雞同行。')
      let fly=false
      const best=r.state.times.dawn
      const lines=r.has('dawn')?[]:[
        line('rooster','我今天六點零八分才起床。'),
        line('frog','睡過頭了？','hero'),
        line('rooster','沒有。我六點就醒了。'),
        thinking,
        line('rooster','那八分鐘掉進溪裡了。一個鐘面一分鐘。'),
        line('rooster',r.has('forhome')?'你要我叫醒你家的人。八分鐘也得送到你家。':'你要我叫醒山上那個你。八分鐘也得送給他。'),
      ]
      talk([...lines,{...line('rooster',best?'上次最快 '+seconds(best)+'。'+lesson:lesson),choices:[
        {label:best?'再飛一次':'送回去。',reply:[],onChoose:()=>{fly=true}},
        {label:'我再想一下。',reply:[line('rooster','坐著想。')]},
      ]}],()=>{if(fly)prepare()})
    },
    available:()=>r.complete&&phase==='idle',
    coda():Goal|undefined{
      if(phase==='ready')return ['往前跳，按住跳躍滑翔']
      if(phase==='flying')return ['按住跳躍穿過鐘面　'+next+'/8']
      if(phase==='missed')return ['放開跳躍，落地後可再試']
      if(phase==='delivered')return ['八分鐘送達，放開跳躍降落']
      if(!near)return
      return r.travelling('rooster')?['到乘風崖找奶雞','brink']:['邀奶雞同行','brink','rooster']
    },
    record(){
      if(!r.complete)return ''
      const best=r.state.times.dawn
      const note=best?'最快 '+seconds(best)+'。回到乘風崖可以再飛。':'邀奶雞回乘風崖。牠把早上的八分鐘弄丟了。'
      return '<div class="record"><h3>銀絲溪　·　早上少了八分鐘</h3><p>'+note+'</p></div>'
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
      if((current===thinking||current===sleeping)&&!r.state.settings.reduced){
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
