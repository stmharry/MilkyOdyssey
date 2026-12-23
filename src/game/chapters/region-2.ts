import { t } from '../../i18n/desert.ts'
import { live } from '../../i18n/core.ts'
import { receipt } from './receipt.ts'
import { ticket } from '../../art/keepsakes/ticket.ts'
import * as T from 'three'
import { chest } from '../../art/town.ts'
import { grappleRing, mirror, pennants } from '../../art/sundial.ts'
import { dial } from '../../art/ritual.ts'
import { heading, TAU } from '../../engine/math.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'

const course=['run1','run2','run3']
const number=(ms:number)=>t('raceTime',{seconds:(ms/1000).toFixed(2)})

function desert(r:Expedition):Story{
  const g=r.g,f=g.fight,m=g.motor,powers=g.party.powers
  const sun=()=>r.has('east')&&r.has('west')
  r.friend('powder',()=>{
    if(r.joined('powder'))return r.say('powder',[line('powder',t('powderElbows'))])
    if(sun())return r.say('powder',[
      line('powder',t('powderFree')),
      line('frog',t('powderHowLong'),'hero'),
      line('powder',t('powderSunsets')),
      line('powder',t('powderBridge')),
    ],()=>r.recruit('powder'))
    r.say('powder',[
      line('powder',t('powderStuck')),
      line('frog',t('powderFeet'),'hero'),
      line('powder',t('powderMirrors')),
    ],()=>{r.mark('shadow');r.update()})
  })
  const keys=['west','east']
  let clock=0
  const glasses=keys.map((id,i)=>{
    const art=mirror(i)
    const state={id,art,angle:Math.PI+i,miss:0}
    r.spot(id,()=>t('lockMirror'),()=>{
      if(Math.cos(state.angle)>.917){
        g.audio.play('bell',0,.9,i?.875:1.31)
        g.effects.burst('portal',art.root.position,0,1.47,0xffdf82)
        r.award(id,17,i?t('dawnAligned'):t('duskAligned'))
      }else{
        state.miss++
        g.audio.play('back')
        r.notice(t('mirrorMiss'))
      }
    },art,()=>!r.has(id),2.17,3.52)
    return state
  })
  const launch=dial(2.23,0xfbd965,8),target=grappleRing()
  const landing=r.spot('landing',()=>t('touchRing'),()=>r.notice(t('wrongBank')),
    target,()=>!r.has('rope'),2.17)
  g.camera.forget(landing.root)
  launch.set(1)
  function sling(){
    if(powers.swinging)return
    if(!r.travelling('powder'))return r.notice(t('choosePowder'))
    g.camera.reset(0)
    g.party.cooldown=Math.min(g.party.cooldown,1.56)
    f.skillTime=Math.min(f.skillTime,1.56)
    powers.hook(landing.root.position,1,undefined,arrived=>{
      if(!arrived)return r.notice(t('ropeSnag'))
      g.party.gain(2,'powder')
      if(!r.has('rope'))r.award('rope',24,t('bridgeCrossed'))
    })
  }
  r.spot('hook',()=>t('castLasso'),sling,{root:new T.Group().add(launch.root),update:launch.update},()=>sun()&&!powers.swinging,.68,3.2)
  const shopComplete=()=>r.has('purse')&&r.has('ledger')
  r.friend('mouse',()=>{
    if(bill.returning())return bill.settle()
    if(r.joined('mouse'))return r.say('mouse',[line('mouse',t('mouseWave'))])
    if(!r.has('rope'))return r.say('mouse',[line('mouse',t('mouseSign'))])
    // Reloading during the reply must not reopen the other cash drawer.
    const join=()=>{r.recruit('mouse');if(r.has('shared'))g.party.gain(5,'mouse')}
    if(shopComplete()&&(r.has('shared')||r.has('paid')))return r.say('mouse',[
      line('mouse',r.has('shared')?t('mouseSplitSaved'):t('mousePaidSaved')),
    ],join)
    if(shopComplete())return r.say('mouse',[
      line('mouse',t('mouseShort')),
      line('frog',t('frogSmile'),'hero'),
      line('mouse',t('mouseWaiting')),
      {...line('mouse',t('mouseWages')),choices:[
        {label:t('splitPay'),reply:[line('mouse',t('giftTaxId'))],onChoose:()=>{
          if(!r.has('shared')){r.mark('shared');r.state.coins+=30}
        }},
        {label:t('takePay'),reply:[line('mouse',t('leakyPurse'))],onChoose:()=>{
          if(!r.has('paid')){r.mark('paid');r.state.coins+=60}
        }},
      ]},
    ],join)
    r.say('mouse',[
      line('mouse',t('mouseEars')),
      line('mouse',t('mouseLost')),
      line('frog',t('frogStock'),'hero'),
      line('mouse',t('mouseStock')),
    ],()=>{r.mark('shop');r.update()})
  })
  const bill=receipt(r)
  const cargo=['purse','ledger'].map(key=>{
    const isBag=key==='purse',item=chest(r.has(key))
    const point=r.spot(key,()=>isBag?t('takePurse'):t('openLedger'),()=>{
      r.say(key,[prose(isBag?t('saltyPurse'):t('lastOrder'),
        isBag?t('purseStitches'):
        t('orderAddress'),'prop')],()=>{
          r.award(key,13,isBag?t('purseFound'):t('orderFound'))
        })
    },{root:item.root},()=>r.has('shop')&&!r.has(key))
    point.root.rotation.y=Math.atan2(-point.root.position.x,-point.root.position.z)
    return {item,key}
  })

  // The course is always replayable. Borrowing the first roll teaches the
  // steering inputs before 奶豆 permanently joins the roster.
  const flags=course.map((k,i)=>{
    const [x,z]=r.region.points[k]
    const [px,pz]=r.region.points[i?course[i-1]:'bean']
    const art=pennants(i,Math.atan2(px-x,pz-z))
    const p=r.spot(k,()=>t('checkFlags'),()=>r.notice(t('courseRoute')),art,()=>false)
    g.camera.forget(p.root)
    return p
  })
  let running=false,index=0,ticks=0
  const start=()=>{
    bill.stop()
    g.party.powers.stopMotion()
    const p=r.get('bean').root.position
    const yaw=heading(p,flags[0].root.position)
    m.reset(p,yaw);g.camera.reset(heading(p,flags[2].root.position)-Math.PI)
    running=true;index=ticks=0
    powers.roll(yaw,0,9.5)
    const steer=g.input.gamepad?t('steerStick'):g.input.touch?(g.input.rightStick?t('steerRight'):t('steerLeft')):t('steerKeys')
    f.signal(t('courseStart',{steer}),1.2)
    r.refresh();g.status()
  }
  const offer=()=>{
    if(!r.joined('mouse'))return r.say('bean',[line('bean',t('beanRef'))])
    const again=r.has('race')
    r.say('bean',[
      {...line('bean',again?t('beanRecord',{time:number(r.state.times.race)}):
        t('beanRoll')),choices:[
          {label:again?t('rollAgain'):t('takeWheel'),reply:[],onChoose:()=>{launchRace=true}},
          {label:t('checkRoute'),reply:[line('bean',t('beanSky'))]},
      ]},
    ],()=>{if(launchRace){launchRace=false;start()}})
  }
  let launchRace=false
  const coach=r.friend('bean',offer)
  coach.enabled=()=>!running&&!r.joined('bean')
  const chalk=dial(1.49,0xffba55)
  chalk.set(1)
  const reprise=r.spot('bean:race',()=>t('beatRecord'),offer,{root:new T.Group().add(chalk.root),update:chalk.update},
    ()=>!running&&r.joined('bean'),.39)
  g.camera.forget(reprise.root)
  function end(won:boolean){
    running=false;powers.stopMotion()
    if(!won){
      const p=r.get('bean').root.position
      m.reset({x:p.x,z:p.z+1.91})
      g.camera.reset(Math.PI/2)
      r.notice(t('courseMiss'))
    }else{
      const ms=Math.round(ticks*1000/60)
      const best=!r.state.times.race||ms<r.state.times.race
      if(best)r.state.times.race=ms
      if(!r.has('race')){
        r.mark('race')
        r.recruit('bean')
      }
      f.signal(t(best?'raceBest':'raceResult',{time:number(ms)}),3.96)
      if(ms<=3800)r.award('swift',40,t('raceGold'))
      g.effects.burst('quest',m.position,0,1.76)
      g.audio.play('win')
    }
    r.update()
  }
  return {
    coda:bill.coda,
    objective(){
      if(running)return [t('gatesPassed',{count:index}),course[index]]
      if(!r.has('shadow')&&!sun())return [t('findPowder'),'powder']
      if(!sun())return [t('setMirrors',{count:r.has('west')||r.has('east')?1:0}),r.has('west')?'east':'west']
      if(!r.joined('powder'))return [t('checkFeet'),'powder']
      if(!r.has('rope'))return [r.travelling('powder')?t('crossBridge'):t('invitePowder'),'hook','powder']
      if(!r.has('shop'))return [t('findMouse'),'mouse']
      if(!r.has('purse'))return [t('findPurse'),'purse']
      if(!r.has('ledger'))return [t('findLedger'),'ledger']
      if(!r.joined('mouse'))return [t('returnGoods'),'mouse']
      if(!r.joined('bean'))return [t('findBean'),'bean']
    },
    step(dt){
      bill.step(dt)
      clock+=dt
      for(const s of glasses){
        // Slow the moving hand after misses. On the third try, hold it in the arc.
        if(r.has(s.id))continue
        s.angle=(s.angle+dt*(r.state.settings.reduced?1:1.72)/(1+s.miss*.62))%TAU
        if(s.miss>=3&&Math.cos(s.angle)>.917)s.angle=0
      }
      if(running){
        if(!powers.rolling)return end(false)
        const elapsed=++ticks/60
        if(elapsed>9)return end(false)
        if(ticks%15===0&&elapsed>1.2)f.signal(t('raceCountdown',{count:index,seconds:(9-elapsed).toFixed(1)}),.38)
        if(r.range(course[index])<2.74){
          g.audio.play('coin',0,.92,1+index*.24)
          g.effects.burst('coin',m.position,0,1.21)
          if(++index===3)return end(true)
          r.refresh();g.status()
        }
      }
      const boss=f.boss
      if(boss?.phase===2&&boss.state==='wind'&&boss.attack==='charge'&&!m.roll){
        m.impulse.x+=Math.sin(clock*4.4)*dt*14
      }
    },
    refresh(){
      bill.refresh()
      for(const {item} of cargo)item.root.visible=r.has('shop')
      launch.root.visible=sun()
      coach.root.visible=!running&&(!r.joined('bean')||g.director.focus===coach.root)
      chalk.root.visible=r.joined('mouse')
      for(const [i,p] of flags.entries())p.root.visible=!running||i>=index
    },
    animate(t,dt){
      bill.animate(t)
      if(g.director.focus===coach.root)coach.root.visible=true
      else if(r.joined('bean'))coach.root.visible=false
      for(const s of glasses)s.art.display(s.angle,r.has(s.id),r.get('powder').root.position,r.joined('powder'))
      for(const {key,item} of cargo)if(item.root.visible)item.animate(dt,r.has(key))
    },
    useSkill(role,partner){
      if(role==='powder'&&bill.cast(partner))return true
      if(role!=='powder'||r.range('hook')>3.51||!sun())return false
      sling()
      return true
    },
    record(){
      if(!r.has('race'))return bill.record()
      const title=t('raceResult',{time:number(r.state.times.race)})
      const replay=t('raceReplay',{result:t(r.has('swift')?'raceGold':'raceTarget')})
      return bill.record()+`<div class="record"><h3>${title}</h3><p>${replay}</p></div>`
    },
  }
}

export const chapter=live<Chapter>(()=>({
  id:2,keepsake:ticket,title:t('chapterTitle'),start:'powder',
  intro:[
    {...prose(t('chapterHeading'),t('marchingShadows'),'far'),view:[.34,10.18,31.21,0,7.25,10,58]},
    line('powder',t('powderExcuse')),
  ],
  boss:[
    prose(t('scorpionSeal'),t('scorpionTail'),'boss'),
    prose(t('scorpionName'),t('scorpionTip'),'boss'),
  ],
  outro:[
    prose(t('dialGroove'),t('silverTicket'),'prop'),
    line('frog',t('windowSeat'),'hero'),
    prose(t('ticketBack'),t('ticketSeats'),'prop'),
    line('frog',t('breakfastSeat'),'hero'),
    prose(t('underSand'),t('ferryHorn'),'far'),
  ],
  memories:[
    t('burnerReceipts'),
    t('photoSpace'),
    t('carvedReply'),
  ],
  play:desert,
}))
