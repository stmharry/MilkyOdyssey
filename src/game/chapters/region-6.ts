import { t as tr } from '../../i18n/sigma.ts'
import { live } from '../../i18n/core.ts'
import { returnSecond } from './return-second.ts'
import { timepiece } from '../../art/keepsakes/watch.ts'
import { hours, minute, plate, rhythm } from '../../art/hours.ts'
import { spirit } from '../../art/elixir.ts'
import { clamp, distance, heading, TAU } from '../../engine/math.ts'
import { line, prose, type Line } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'
import { createActor } from '../souls.ts'
import { Mirror, mirrorLine } from '../mirror.ts'
import { Duet, Relay } from '../relay.ts'
import { banquet, celebrate } from '../together.ts'

const times=['before','now','after']
const titles=live(()=>[tr('past'),tr('present'),tr('tomorrow')])
const quotes=live(()=>[
  tr('carving'),
  tr('river'),
  tr('sleepIn'),
])
const signals=live(()=>[tr('jump'),tr('dodge'),tr('punch')])

function domain(r:Expedition):Story{
  const g=r.g,m=g.motor,f=g.fight
  const meter=new Relay(),duet=new Duet()
  const near=()=>r.has('both')
  const front=r.region.points.sigma
  const ready=()=>times.every(k=>r.has(k))
  const say=(words:Line[],done?:()=>void)=>{
    // Both platforms are open. Look past the thumb from the player's side,
    // leaving a little space ahead of the rival's gaze on each reply.
    const yaw=heading(rival.root.position,m.position)-.41
    const x=Math.sin(yaw),z=Math.cos(yaw)
    const portrait=(l:Line)=>{
      if(l.actor!=='sigma')return
      l.insert=[3.31*x,1.77,3.31*z,.28*z,1.48,-.28*x,38]
      l.detail=[2.37,.14,1.25,.79]
      for(const choice of l.choices??[])choice.reply.forEach(portrait)
    }
    words.forEach(portrait)
    r.say('sigma',words,done)
  }
  const response=()=>{
    g.director.stage=new Mirror(rival.root,r.root)
    r.say('sigma',[
      prose(tr('thirdBell'),tr('still'),'far'),
      mirrorLine('answer',tr('brother')),
      line('frog',tr('shoulders'),'hero'),
      line('sigma',tr('measured')),
      line('frog',tr('oneMinute'),'hero'),
      line('sigma',tr('ashore')),
      line('sigma',tr('rewind')),
      line('frog',tr('howMany'),'hero'),
      mirrorLine('confide',tr('sevenYears')),
      line('sigma',tr('lostMornings')),
      line('sigma',tr('help')),
      line('frog',r.state.flags.includes('faucet')?tr('taps'):tr('pillow'),'hero'),
      line('sigma',r.state.flags.includes('r1/forhim')?tr('crow'):tr('extraBell')),
      line('frog',tr('letGo'),'hero'),
      line('sigma',tr('clockIn')),
    ],()=>{
      r.recruit('sigma')
      g.party.cooldown=0
    })
  }

  function challenge(help:boolean){
    duet.start(help)
    g.camera.reset(heading(rival.root.position,m.position)+.776)
    m.dodgeCooldown=0
    r.update()
    f.signal(tr('firstBell'),1.06)
  }
  const rival=r.friend('sigma',()=>{
    if(r.joined('sigma'))return say([line('sigma',tr('timeStop'))])
    if(!r.has('promise'))return say([
      line('sigma',tr('late')),
      line('frog',tr('wave'),'hero'),
      line('sigma',tr('fall')),
      line('frog',tr('identity'),'hero'),
      line('sigma',tr('seventh')),
      line('sigma',tr('recite')),
    ],()=>{r.mark('promise');r.update()})
    if(!ready())return say([line('sigma',tr('lips'))])
    if(!near())return say([line('sigma',tr('leaveIt'))])
    if(r.has('duel'))return response()
    const again=r.has('late')
    let help=false
    const guide:Line=line('sigma',tr('instructions'))
    if(again)guide.choices=[
      {label:tr('moreTime'),onChoose:()=>{help=true},reply:[line('sigma',tr('slow'))]},
      {label:tr('sameSpeed'),reply:[line('sigma',tr('blink'))]},
    ]
    say([
      line('sigma',tr('compete')),
      line('frog',tr('winAgain'),'hero'),
      line('sigma',tr('once')),
      guide,
    ],()=>challenge(help))
  })
  const home=rival.root.position.clone()
  rival.enabled=()=>!duet.active
  const stars=times.map((key,i)=>{
    const face=hours(i)
    const point=r.spot(key,()=>tr('ring',{bell:r.region.points[key][2]}),()=>{
      if(!r.has('promise')){r.notice(tr('goFirst'));return}
      const index=times.findIndex(k=>!r.has(k))
      if(index>=0&&index<i){g.audio.play('back');r.notice(tr('wrongOrder',{time:titles[index]}));return}
      const text:Line[]=[{...prose(r.region.points[key][2],tr('inscription',{words:quotes[i]}),'prop'),insert:[.83,1.961,4.043,0,1.343,0,44]}]
      g.audio.play('bell',0,1,.71+i*.265)
      if(i===2&&!r.has(key))text.push(
        line('frog',tr('cold'),'hero'),
        {...prose(tr('tomorrowBell'),tr('tomorrowChoice'),'prop'),insert:[-.78,1.96,4.36,0,1.173,.13,44],choices:[
          {label:tr('wake'),reply:[prose(tr('tomorrowBell'),tr('wrongBrother'),'prop')]},
          {label:tr('fiveMinutes'),onChoose:()=>r.mark('five'),reply:[prose(tr('tomorrowBell'),tr('yawn'),'prop')]},
        ]},
        prose(tr('eastDials'),tr('crossing'),'far'),
      )
      r.say(key,text,()=>{
        if(!r.has(key))r.award(key,26,tr('recovered',{time:titles[i]}))
      })
    },face,undefined,1.61,2.94)
    point.root.rotation.y=0
    return face
  })

  const disk=[plate(true),plate(false)]
  const first=r.spot('first',()=>near()?tr('runAgain'):tr('startDial'),()=>{
    const launch=(help=false)=>{
      g.camera.reset(heading(b.root.position,m.position))
      meter.start(m,help)
      g.audio.play('page')
      r.update()
    }
    if(near())return launch()
    if(!r.has('missed'))return launch()
    let help=false
    r.say('first',[{...prose(tr('midnight'),tr('retry'),'far'),choices:[
      {label:tr('fifteen'),onChoose:()=>{help=true},reply:[prose(tr('midnight'),tr('noLooking'),'prop')]},
      {label:tr('seven'),reply:[prose(tr('midnight'),tr('timerStart'),'prop')]},
    ]}],()=>launch(help))
  },disk[0],()=>ready()&&!meter.active&&!duet.active,.5,2.21)
  const b=r.spot('second',()=>tr('checkNoon'),()=>r.notice(tr('wrongWay')),disk[1],
    ()=>ready()&&!near()&&!meter.active,.51,2.39)
  const reflection=spirit(createActor('frog'))
  reflection.root.visible=false
  r.root.add(reflection.root)
  for(const p of [first,b])g.camera.forget(p.root)
  const rehearsal=r.spot('mirror',()=>tr('readChart'),()=>r.notice(tr('north')),
    undefined,()=>!near(),1.13,2.67)
  const track=rhythm()
  const needle=minute()
  r.root.add(track.root,needle.root)
  const c=r.region.arena.center
  needle.root.position.set(c.x,r.region.land.floor(c.x,c.z)+.03,c.z)
  let hand=0,begin=0,tagged=false
  function strike(dt:number){
    const boss=f.boss
    if(!boss?.alive||boss.phase!==2||boss.state==='rage'){
      hand=0;needle.root.visible=false;return
    }
    hand+=dt
    if(hand>=1.36&&hand-dt<1.36){
      begin=heading(c,m.position)-2.33
      tagged=false
      f.signal(tr('sweep'),1.88)
      g.audio.play('bell',0,1,.56)
    }
    const t=hand-3.1
    needle.root.visible=hand>=1.36&&t<=5.12
    const angle=begin+clamp(t/5.12)*TAU
    needle.frame(angle,(hand-1.36)/1.74)
    const x=m.position.x-c.x,z=m.position.z-c.z
    const gap=Math.abs(x*Math.cos(angle)-z*Math.sin(angle)),along=x*Math.sin(angle)+z*Math.cos(angle)
    if(t>0&&t<=5.12&&!tagged&&along>1.06&&gap<.89&&f.altitude<.746){
      tagged=true
      if(m.invulnerable)f.perfect()
      else f.hurt(boss,19)
    }
    if(hand>8.89)hand=0
  }
  const refund=returnSecond(r)
  const table=banquet(g)
  const feast=r.spot('feast',()=>r.has('meal')?tr('replay'):tr('attend'),()=>celebrate(r,table),table,()=>r.complete,1.36,5.47)
  const stop=()=>{duet.active=false;r.mark('late');r.update();r.notice(tr('tryAgain'))}
  return {
    objective(){
      if(!r.has('promise'))return [tr('findRival'),'sigma']
      const i=times.findIndex(k=>!r.has(k))
      if(i>=0)return [tr('ringInOrder',{n:i}),times[i]]
      if(meter.active){
        if(meter.recording)return [tr('runToNoon'),'second']
        if(meter.visible)return [tr('stay'),'second']
      }
      if(!near())return [tr('activate'),'first']
      if(duet.active){
        const action=signals[duet.progress]
        return [duet.ready?tr('now',{action}):tr('wait',{action,n:duet.progress})]
      }
      if(!r.joined('sigma'))return [r.has('duel')?tr('ask'):tr('meet'),'sigma']
    },
    coda(){
      if(!r.has('meal'))return [tr('eat'),'feast']
      return refund.coda()
    },
    event(a){duet.match(a)},
    step(dt){
      refund.step(dt)
      strike(dt)
      if(meter.active){
        const old=meter.phase
        meter.advance(dt,m,b.root.position)
        if(old!==meter.phase){
          switch(meter.phase){
            case 'return':
              g.effects.burst('vanish',m.position,m.facing,1.11,0x96ffff)
              g.audio.play('perfect')
              g.camera.reset(heading(first.root.position,m.position))
              break
            case 'wait':g.audio.play('chime');break
            case 'lost':
              r.mark('missed');r.notice(tr('missed'))
              break
            case 'solved':{
              const best=r.state.times.clock??Infinity,now=Math.round(meter.crossing*1000)
              r.state.times.clock=Math.min(best,now)
              if(near())r.notice(tr(now<best?'recordTime':'runTime',{seconds:(now/1000).toFixed(2)}))
              else {
                r.award('both',56,tr('bothLit'))
              }
              g.effects.burst('quest',m.position,0,1.66)
              g.audio.play('win')
              break
            }
          }
          r.update()
        }
      }
      if(duet.active){
        const result=duet.advance(dt)
        if(r.range('sigma')>11.39){stop();return}
        if(result==='now'){
          g.audio.play('bell',0,1,.86+.32*duet.progress)
          f.signal(tr('act',{action:signals[duet.progress]}),duet.window)
        }else if(result==='out'){
          if(!duet.active){stop();return}
          f.signal(tr('retryBeat',{action:signals[duet.progress]}),1.06);g.audio.play('back')
        }else if(result==='in'){
          g.audio.play('chime',0,.81,.91+.183*duet.progress)
          g.effects.burst('perfect',m.position,0,.81)
          if(duet.complete){r.mark('duel');r.update();response();return}
          f.signal(tr('hold',{action:signals[duet.progress]}),1.06)
        }
        if(result){r.refresh();g.status()}
      }
    },
    animate(t,dt){
      refund.animate(t)
      const echo=meter.echo
      reflection.root.visible=meter.visible
      if(meter.visible){
        reflection.root.position.copy(echo.at)
        reflection.root.rotation.y=echo.face
        reflection.animate(dt,{speed:echo.speed,air:echo.air,roll:echo.roll,stance:meter.phase==='wait'?'proud':'walk'})
      }
      disk[0].set(meter.active?meter.fill:near()?1:0,meter.visible||near())
      disk[1].set(meter.active?meter.charge:near()?1:0,meter.visible||near())
      track.root.visible=duet.active
      if(duet.active){
        track.root.position.copy(m.position)
        track.root.position.y=g.world.land.floor(m.position.x,m.position.z)
        track.frame(t,duet.pulse,duet.ready,duet.part)
      }
    },
    refresh(){
      refund.refresh()
      rehearsal.root.visible=!near()
      rival.root.position.copy(near()?rehearsal.root.position:home)
      rival.root.rotation.y=near()?-.71:Math.atan2(-front[0],9)
      stars.forEach((p,i)=>p.set(r.has(times[i])))
      feast.root.visible=r.defeated
      if(feast.root.visible)table.place()
    },
    record(){
      const entry=(title:string,body:string)=>'<div class="record"><h3>'+title+'</h3><p>'+body+'</p></div>'
      return refund.record()+times.map((k,i)=>r.has(k)?entry(r.region.points[k][2],quotes[i]):'').join('')+
        (ready()?entry(tr('youTwo'),tr('recordRelay')+(r.state.times.clock?
          tr('best',{seconds:(r.state.times.clock/1000).toFixed(2)}):'')):'')+
        (near()?entry(tr('duelTitle'),tr('recordDuel')):'')+
        (r.has('meal')?entry(tr('book'),tr('recordBook')):'')
    },
  }
}

export const chapter:Chapter=live<Chapter>(()=>({
  id:6,keepsake:timepiece,title:tr('title'),start:'sigma',
  intro:[
    {...prose(tr('chapter'),tr('dawn'),'far'),view:[8.55,13.49,37.1,-9,11.73,-6.5,61]},
    // Let the first greeting show the palm holding up the elbow.
    {...line('sigma',tr('morning')),insert:[-1.59,1.47,3.87,.31,1.18,.12,40],detail:[2.37,.14,.66,.87]},
  ],
  boss:[
    prose(tr('guard'),tr('punchClock'),'boss'),
    prose(tr('watchHand'),tr('rage'),'boss'),
  ],
  outro:[
    prose(tr('seal'),tr('twelve'),'prop'),
    line('frog',tr('heardSecond'),'hero'),
    prose(tr('distant'),tr('hotOrCold'),'far'),
    {...prose(tr('garden'),tr('justCold'),'far'),view:[6.3,10.48,-20,14,5.34,-30,49],detail:[3.415,-4.36,-.71,4.921]},
  ],
  memories:[
    tr('hourglass'),
    tr('letter'),
    tr('lunchbox'),
  ],
  play:domain,
}))
