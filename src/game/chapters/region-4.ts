import { live } from '../../i18n/core.ts'
import { t } from '../../i18n/snow.ts'
import { returnMail } from './return-mail.ts'
import { postcard } from '../../art/keepsakes/postcard.ts'
import * as T from 'three'
import { avalanche, lip, paws, postbox, postmark, tracks } from '../../art/snowpost.ts'
import { ascend, holds } from '../climb.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'
import { clamp } from '../../engine/math.ts'

const letters=['hare1','hare2','hare3']
const slips=live(()=>[t('riverLetter'),t('bridgeLetter'),t('selfLetter')])

function mountain(r:Expedition):Story{
  const g=r.g,m=g.motor,f=g.fight,land=g.world.land,powers=g.party.powers
  const count=()=>letters.filter(k=>r.has(k)).length
  const hare=r.friend('rabbit',()=>{
    if(r.joined('rabbit'))return r.say('rabbit',[line('rabbit',t('bunnyReminder'))])
    if(count()===3)return r.say('rabbit',[
      line('rabbit',t('signHere')),
      line('frog',t('wrongBox'),'hero'),
      line('rabbit',t('alsoMe')),
      line('rabbit',t('bunnyLesson')),
    ],()=>r.recruit('rabbit'))
    r.say('rabbit',[
      line('rabbit',t('anyoneHome')),
      line('frog',t('mountainHome'),'hero'),
      line('rabbit',t('lostLetters')),
      line('rabbit',t('followMe')),
    ],()=>{r.mark('wind');r.update()})
  })
  const home=hare.root.position.clone(),clues:ReturnType<typeof postmark>[]=[],roads:T.Group[]=[]
  let last=home
  for(const [i,id] of letters.entries()){
    const art=postmark()
    const at=r.spot(id,()=>t('pickUpLetter'),()=>{
      r.award(id,13,slips[i]);g.audio.play('page',0,1.14,.79)
      if(i===2)g.audio.play('chime')
    },art,()=>r.has('wind')&&!r.has(id)&&count()===i,.99)
    const trail=tracks(land,last,at.root.position)
    at.root.rotation.y=.54
    last=at.root.position
    roads.push(trail);clues.push(art);r.root.add(trail)
  }
  const rendezvous=last.clone()
  rendezvous.z-=1.46;rendezvous.y=land.floor(rendezvous.x,rendezvous.z)
  const send=lip(false),catcher=lip(true)
  let jumping=0,assisted=false,time=0,failed=false
  const tryWind=()=>{
    if(!r.travelling('rabbit')){r.notice(t('needBunny'));return}
    powers.stopMotion()
    assisted=true
    failed=false;jumping=0
    m.reset(jump.root.position,Math.PI)
    g.camera.reset(0);g.camera.pitch=.222
    r.notice(t('windLesson'))
    r.refresh();g.status();r.near(m.position)
  }
  const jump=r.spot('jump',()=>t('askWind'),tryWind,send,()=>r.joined('rabbit')&&!r.has('fly')&&!jumping&&!assisted,.37,2.41)
  const ledge=r.spot('ledge',()=>t('snowdriftTerrace'),()=>{},catcher,()=>false,.6)
  const retry=r.spot('jump:retry',()=>t('returnToLedge'),tryWind,{root:new T.Group()},
    ()=>!r.has('fly')&&r.joined('rabbit')&&failed&&!assisted,.4,4.71)
  retry.root.position.set(-22,land.floor(-22,2),2)
  g.camera.forget(retry.root)
  for(const p of [jump,ledge])g.camera.forget(p.root)
  const cat=r.friend('cat',()=>{
    if(r.joined('cat'))return r.say('cat',[line('cat',t('catReminder'))])
    if(!r.has('fly'))return r.say('cat',[line('cat',t('catAcrossGap'))])
    r.say('cat',[
      line('cat',t('moveOver')),
      line('frog',t('tryingToPass'),'hero'),
      line('cat',t('roundSpot')),
      line('cat',t('catLesson')),
    ],()=>r.recruit('cat'))
  })
  cat.root.rotation.y=.1
  const start=r.spot('foot',()=>t('climbWithCat'),startClimb,{root:new T.Group()},
    ()=>r.joined('cat')&&!powers.moving,.64,2.83)
  const top=r.spot('peak',()=>t('iceWallTop'),()=>{},{root:new T.Group()},()=>false,.93)
  g.camera.forget(start.root);g.camera.forget(top.root)
  const route=holds(land,start.root.position,top.root.position)
  const prints=paws(route)
  r.root.add(prints.root)
  function startClimb(){
    if(!r.travelling('cat')){r.notice(t('needCat'));return}
    if(powers.moving)return
    powers.climb=ascend(g,route,ok=>{
      if(ok){
        if(!r.has('climb'))r.award('climb',31,t('reachedTop'))
        else r.notice(t('seatTaken'))
      }else r.notice(t('backAtFoot'))
      r.refresh();g.status()
    })
    r.notice(t('climbGuide'))
    r.refresh();g.status()
  }
  const mail=postbox()
  r.spot('letter',()=>t('sendLetter'),()=>{
    const sent=prose(t('pinewindStation'),t('yakWithCard'),'prop')
    const send=()=>r.award('post',39,t('prepaid'))
    if(r.has('table')||r.has('awake'))return r.say('letter',[sent],send)
    r.say('letter',[
      prose(t('pinewindStation'),t('biteMarks'),'prop'),
      prose(t('addressee'),t('breakfastLetter'),'prop'),
      line('frog',t('twoBreakfasts'),'hero'),
      {...prose(t('replyCard'),t('replyPrompt'),'prop'),choices:[
        {label:t('writeAwake'),onChoose:()=>r.mark('awake'),reply:[line('frog',t('awakeReply'),'hero')]},
        {label:t('drawTable'),onChoose:()=>r.mark('table'),reply:[line('frog',t('tableReply'),'hero')]},
      ]},
      sent,
    ],send)
  },mail,()=>r.has('climb')&&!r.has('post'),1.55)
  const wall=avalanche(),c=r.region.arena.center
  r.root.add(wall.root)
  const delivery=returnMail(r)
  let ice=0,triggered=false
  const gust=()=>clamp((ice-4.02)/1.12)
  return {
    coda:delivery.coda,
    objective(){
      if(powers.climb)return [t('climbGoal'),'peak']
      if(!r.has('wind'))return [t('findBunny'),'rabbit']
      if(count()<3)return [t('collectLetters',{n:count()}),letters[count()]]
      if(!r.joined('rabbit'))return [t('returnLetters'),'rabbit']
      if(!r.has('fly')){
        if(!r.travelling('rabbit'))return [t('bringBunny'),'jump','rabbit']
        if(jumping)return [jumping===1?t('jumpAgainGoal'):t('landAcross'),'ledge']
        if(assisted)return [t('windJumpGoal'),'ledge']
        if(failed&&r.range('jump:retry')<4.65)return [t('retryGoal'),'jump:retry']
        return [t('crossGap'),'jump']
      }
      if(!r.joined('cat'))return [t('findCat'),'cat']
      if(!r.has('climb'))return [r.travelling('cat')?t('findPawPrints'):t('bringCat'),'foot','cat']
      if(!r.has('post'))return [t('lastLetterGoal'),'letter']
    },
    event(action){
      if(action!=='jump'||r.has('fly')||!r.travelling('rabbit'))return
      if(!jumping&&r.range('jump')<2.8){
        jumping=1;time=0
        if(assisted){m.velocity.z=-7.16;m.velocity.x=0;m.facing=Math.PI}
      }else if(jumping===1){
        jumping=2
        f.signal(t('moonstep'),.57)
        m.velocity.y=Math.max(m.velocity.y,assisted?12.8:10.71)
        g.effects.burst('petals',m.position,0,1.26,0xffcaaa)
        g.audio.play('dash',0,.65,1.3)
      }else return
      r.refresh();g.status()
    },
    step(dt){
      delivery.step(dt)
      if(assisted&&!jumping&&(r.range('jump')>2.7||!r.travelling('rabbit'))){
        assisted=false;r.refresh();g.status()
      }
      if(failed&&r.range('jump:retry')>4.81){failed=false;r.refresh();g.status()}
      if(jumping){
        time+=dt
        if(jumping===1&&time-dt<.228&&time>=.228){
          f.signal(t('jumpCue'),.77);g.audio.play('bell',0,1.21,1.4)
        }
        if(assisted&&!m.grounded){
          const target=ledge.root.position
          m.velocity.z=clamp((target.z-m.position.z)*5.34,-7.82,.78)
          m.velocity.x=clamp((target.x-m.position.x)*4,-3,3)
          m.facing=Math.PI
        }
        if(m.grounded||time>3.45){
          const p=m.position,at=ledge.root.position
          const ok=jumping===2&&m.grounded&&p.z<.4&&Math.abs(p.x-at.x)<2.82&&p.y>=at.y-.22
          assisted=false;jumping=0
          if(ok){
            failed=false;g.effects.burst('bell',p,0,1.12,0xffdf8a)
            r.award('fly',33,t('moonstepLanded'))
          }else{
            failed=true
            r.notice(t('missedJump'))
            r.refresh();g.status()
          }
        }
      }
      const boss=f.boss
      if(boss?.alive&&boss.phase===2&&boss.state!=='rage'){
        ice+=dt
        if(ice-dt<2.56&&ice>=2.56){
          const x=clamp(m.position.x,c.x-6.21,c.x+6.21)
          wall.root.position.set(x,land.floor(c.x,c.z)+.16,c.z)
          f.signal(t('avalancheWarning'),1.41)
          g.audio.play('charge',0,1.17,.66)
          triggered=false
        }
        if(ice>4.02&&!triggered){
          const z=c.z+gust()*19-9.5
          if(Math.abs(m.position.x-wall.root.position.x)<2.87&&Math.abs(m.position.z-z)<1.52&&f.altitude<1.53){
            triggered=true;f.hurt(boss,16)
          }
        }
        if(ice>=5.14)ice=0
      }else ice=0
    },
    refresh(){
      delivery.refresh()
      hare.root.position.copy(count()===3?rendezvous:home)
      for(let i=0;i<3;i++){
        const hot=r.has('wind')&&count()===i
        clues[i].root.visible=roads[i].visible=hot
      }
      send.root.visible=catcher.root.visible=r.joined('rabbit')
      prints.root.visible=r.has('fly')
    },
    animate(t){
      delivery.animate(t)
      send.ring.set(assisted?1:jumping*.5)
      catcher.ring.set(r.has('fly')?1:.24)
      if(prints.root.visible)prints.update(t,powers.climb?(powers.climb.phase+.87)/Math.PI:0)
      wall.root.visible=ice>=2.56
      if(wall.root.visible)wall.update(t,(ice-4.02)/1.12)
    },
    record(){
      return letters.map((id,i)=>r.has(id)?'<div class="record"><h3>'+t('recoveredLetter',{n:i+1})+'</h3><p>'+slips[i]+'</p></div>':'').join('')+
        (r.has('post')?'<div class="record"><h3>'+t('replyCard')+'</h3><p>'+(r.has('table')?t('tableRecord'):t('awakeRecord'))+'</p></div>':'')+delivery.record()
    },
  }
}

export const chapter=live<Chapter>(()=>({
  id:4,keepsake:postcard,title:t('title'),start:'rabbit',
  intro:[
    {...prose(t('chapterHeading'),t('mailRounds'),'far'),view:[2,11.23,31,-2,10.71,-11,57]},
    line('rabbit',t('underfoot')),
  ],
  boss:[
    prose(t('sealTitle'),t('paperCuts'),'boss'),
    prose(t('bossName'),t('bossHint'),'boss'),
  ],
  outro:[
    prose(t('receipt'),t('signature'),'prop'),
    line('frog',t('lightSwitch'),'hero'),
    prose(t('byTheYak'),t('teaScent'),'prop'),
    prose(t('response'),t('milkWarning'),'prop'),
  ],
  memories:[
    t('bunnyDiary'),
    t('snowReceipt'),
    t('underBed'),
  ],
  play:mountain,
}))
