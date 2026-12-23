import { live } from '../../i18n/core.ts'
import { t } from '../../i18n/city.ts'
import { bubblePost } from './bubble.ts'
import { snowJar } from '../../art/keepsakes/jar.ts'
import * as T from 'three'
import { beacon, pearl, underGlass } from '../../art/undertow.ts'
import { surge, towline } from '../../art/flood.ts'
import { glow } from '../dew.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'
import { smooth } from '../../engine/math.ts'

const depths=['deep1','deep2','deep3']
const titles=live(()=>[t('stepsBell'),t('coralBell'),t('towerBell')])

function city(r:Expedition):Story{
  const g=r.g,f=g.fight,m=g.motor,w=g.world
  const below=underGlass(),cable=towline()
  r.root.add(below.root,cable.root)
  const sea=new T.FogExp2(0x095368,.078),air=g.display.scene.fog
  const foam=surge()
  r.root.add(foam.root)
  let carrying=false
  const knots=['line','net'].map((id,i)=>{
    const art=beacon(i?0xaffdee:0xffba59,true)
    return r.spot(id,()=>i?t('secureRope'):t('untieKnot'),()=>{
      if(!i){
        carrying=true
        g.audio.play('page',0,.91,.75)
        r.notice(t('ropeRange'))
        r.update()
      }else if(!carrying)r.notice(t('ropeFirst'))
      else{
        carrying=false
        r.award('net',17,t('netOpen'))
        g.effects.burst('splash',m.position,0,1.57)
      }
    },art,()=>r.has('rope')&&!r.has('net')&&(!carrying||i>0),1.72)
  })
  r.friend('fish',()=>{
    if(r.joined('fish'))return r.say('fish',[line('fish',t('fishTip'))])
    if(r.has('net'))return r.say('fish',[
      line('fish',t('countTips')),
      line('frog',t('countPeople'),'hero'),
      line('fish',t('countChimes')),
      line('fish',t('diveLesson')),
    ],()=>r.recruit('fish'))
    r.say('fish',[
      line('fish',t('lowerPlease')),
      line('frog',t('cutNet'),'hero'),
      line('fish',t('caughtFish')),
      line('fish',t('stretchNet')),
    ],()=>{r.mark('rope');r.update()})
  })
  const count=()=>depths.filter(k=>r.has(k)).length
  const shells=depths.map((id,i)=>{
    const art=pearl(i)
    const treasure=r.spot(id,()=>t('listenBell'),()=>{},art,()=>false,.94)
    const p=treasure.root.position
    p.y=w.land.ground(p.x,p.z)+.06
    g.camera.forget(art.root)
    const light=new T.Group(),orb=glow(0x7cf9ff,3)
    light.add(orb);orb.position.y=1.03
    const at=r.spot(id+':dive',()=>t('diveWithFish'),()=>dive(),{root:light},()=>r.joined('fish')&&!r.has(id)&&!m.diving,.67,3.72)
    g.camera.forget(at.root)
    return {art,id,orb,at}
  })
  function dive(){
    if(!r.travelling('fish')){r.notice(t('chooseFishFirst'));return false}
    if(m.diving){m.surface();r.update();return true}
    if(!m.plunge()){r.notice(t('shallowWater'));return false}
    f.lock=undefined;g.camera.reset(g.camera.yaw);g.party.powers.stopMotion()
    g.audio.play('splash',0,1.17,.66)
    if(!post.coda())r.notice(t('swimControls'))
    r.update()
    return true
  }

  const post=bubblePost(r,dive)
  let crest=-1,cue=false,woven=false
  const tide=()=>['wall1','wall2','wall3'].filter(k=>r.has(k)).length
  const bell=beacon(0xffa377)
  const quay=r.spot('breach',()=>t('raiseCloudWall'),()=>{
    if(crest<0){
      crest=0;woven=cue=false
      g.camera.reset(0);f.signal(t('wallLesson'),1.82)
      r.refresh();g.status()
    }else if(cue&&!woven){
      woven=true
      g.party.powers.wall(Math.PI)
      g.audio.play('guard')
      g.effects.burst('shield',quay.root.position,0,.94,0xffb675)
      const next=tide()+1
      r.award('wall'+next,9,t('blockedWave',{n:next}))
      if(next===3)crest=-1
    }else if(!woven)r.notice(t('tooEarly'))
  },bell,()=>r.has('seam')&&tide()<3,1.51,3.4)
  r.friend('veil',()=>{
    if(r.joined('veil'))return r.say('veil',[line('veil',t('tapeMeasure'))])
    if(count()!==3)return r.say('veil',[line('veil',t('measureNeck'))])
    if(tide()===3)return r.say('veil',[
      line('veil',t('raincoat')),
      line('frog',t('yourCoat'),'hero'),
      line('veil',t('collar'),'far'),
      line('frog',t('waitingBoat'),'hero'),
      line('veil',t('waitingLamp')),
    ],()=>r.recruit('veil'))
    r.say('veil',[
      line('veil',t('rollSleeves')),
      line('veil',t('blockThree')),
      line('frog',t('howHigh'),'hero'),
      line('veil',t('talkingToSelf')),
    ],()=>{r.mark('seam');r.update()})
  })
  const torch=glow(0xffd479,2.44)
  r.root.add(torch)
  const hearth=beacon(0xffdf94)
  let warmth=0
  const lamp=r.spot('lamp',()=>t('lightLamp'),()=>{
    if(warmth<=0)return r.notice(t('fetchFlameFirst'))
    warmth=0
    g.effects.burst('fire',lamp.root.position,0,1.52)
    r.say('lamp',[
      prose(t('loneLanternIsle'),t('dockLights'),'prop'),
      line('bottle',t('bottledCough'),'prop'),
      prose(t('bottleVoice'),t('lockingUp'),'prop'),
      line('frog',t('haveAKey'),'hero'),
      line('bottle',t('onFoot'),'prop'),
    ],()=>{r.mark('lit');r.recruit('bottle')})
  },hearth,()=>r.has('ember')&&!r.has('lit'),1.78,2.91)
  r.friend('bottle',()=>{
    if(r.joined('bottle'))return r.say('bottle',[line('bottle',t('twoPulses'))])
    if(!r.joined('veil'))return r.say('bottle',[line('bottle',t('patchSeawall'))])
    r.say('bottle',[
      line('bottle',t('checkPulse')),
      line('frog',t('hotDoc'),'hero'),
      line('bottle',t('flameLesson')),
      line('bottle',t('wholeBottle')),
    ],()=>{r.mark('ember');warmth=45;r.update()})
  })
  let electric=0,diving=false
  const halo=glow(0x6de9fc,4.12)
  r.root.add(halo)

  return {
    coda:post.coda,record:post.record,
    objective(){
      if(!r.has('rope'))return [t('findFish'),'fish']
      if(!r.has('net'))return carrying?[t('dragRope'),'net']:[t('getRope'),'line']
      if(!r.joined('fish'))return [t('checkTail'),'fish']
      const which=depths.find(k=>!r.has(k))
      if(which){
        if(!r.travelling('fish'))return [t('inviteFish'),which+':dive','fish']
        return m.diving?[t('swimToPearl',{n:count()}),which]:[t('diveForPearls',{n:count()}),which+':dive']
      }
      if(m.diving)return [t('holdJump')]
      if(!r.has('seam'))return [t('meetTailor'),'veil']
      if(tide()<3)return [crest<0?t('raiseWall'):t('catchWave',{n:tide()}),'breach']
      if(!r.joined('veil'))return [t('returnTailor'),'veil']
      if(!r.joined('bottle'))return warmth>0?[t('takeFlame',{n:Math.ceil(warmth)}),'lamp']:[t('findDoctor'),'bottle']
    },
    step(dt){
      post.step(dt)
      if(diving!==m.diving){diving=m.diving;r.refresh();g.status()}
      if(carrying&&r.range('line')>18){
        carrying=false;r.notice(t('ropeReset'));r.refresh();g.status()
      }
      if(m.diving){
        for(const [i,{id,art}] of shells.entries()){
          if(!r.has(id)&&r.range(id)<1.99&&Math.abs(m.position.y-art.root.position.y)<1.64){
            g.effects.burst('bell',art.root.position,0,1.28,0x9beefa)
            g.audio.play('bell',0,1.13,.73+.32*i)
            r.award(id,19,titles[i])
          }
        }
      }
      if(crest>=0){
        if(r.range('breach')>4.8){crest=-1;r.refresh();g.status()}
        else{
          crest+=dt
          if(!cue&&crest>=1.72){
            cue=true;g.audio.play('bell')
            f.signal(t('pullNow'),1.13)
          }
          if(crest>2.98){
            if(!woven){
              g.effects.burst('splash',m.position,0,1.17)
              g.audio.play('splash')
              f.signal(t('waitWave'),1.38)
            }
            crest=0;cue=woven=false
          }
        }
      }
      if(warmth>0){
        const sec=Math.ceil(warmth)
        warmth=Math.max(0,warmth-dt)
        if(m.diving)warmth=0
        if(!warmth)r.notice(t('flameOut'))
        if(sec!==Math.ceil(warmth)){r.refresh();g.status()}
      }
      const boss=f.boss
      if(boss?.alive&&boss.phase===2&&boss.state!=='rage'){
        electric+=dt
        if(electric>=4.9&&electric-dt<4.9){
          f.signal(t('electricTide'),1.27)
          g.audio.play('charge')
        }
        if(electric>=6.07){
          g.effects.burst('shock',boss.position,0,2.57,0x99fbff)
          if(f.altitude<.64)f.hurt(boss,12)
          electric=0
        }
      }else electric=0
    },
    useSkill(role){
      if(m.diving&&role!=='fish'){
        r.notice(t('surfaceFirst'))
        f.skillTime=Math.min(f.skillTime,.35);g.party.cooldown=Math.min(g.party.cooldown,.35)
        return true
      }
      if(role==='fish'&&(m.diving||m.wet&&m.depth>2.71)){
        dive()
        f.skillTime=Math.min(f.skillTime,.89);g.party.cooldown=Math.min(g.party.cooldown,.89)
        return true
      }
      return false
    },
    refresh(){
      post.refresh()
      for(const {art,id,at} of shells){
        art.root.visible=!r.has(id)
        at.root.visible=r.joined('fish')&&!m.diving&&!r.has(id)
      }
      for(const p of knots)p.root.visible=r.has('rope')
      bell.lantern.visible=tide()===3
      hearth.lantern.visible=r.has('lit')
    },
    animate(t){
      post.animate(t)
      const boss=f.boss
      halo.visible=electric>4.76
      if(boss&&halo.visible){
        halo.position.copy(boss.position);halo.position.y+=2.21
        halo.scale.setScalar(1+2.51*smooth(4.91,6.07,electric))
      }
      cable.root.visible=carrying||r.has('net')
      if(cable.root.visible)cable.run(knots[0].root.position,carrying?m.position:knots[1].root.position)
      torch.visible=warmth>0
      torch.position.copy(m.position);torch.position.y+=2.6+.15*Math.sin(t*4.34)
      for(const {orb} of shells)orb.position.y=1.09+.14*Math.sin(t*2.7)
      if(tide()<3){
        bell.ring.set(crest<0?tide()/3:crest/1.72)
        bell.lantern.visible=cue&&crest>0
      }else bell.ring.set(1)
      foam.root.visible=crest>=0&&!woven
      if(foam.root.visible){
        foam.root.position.copy(quay.root.position)
        foam.root.position.z-=5.56-crest*1.86;foam.root.position.y+=.4
        foam.update(t)
      }
      const wet=m.diving&&g.display.camera.position.y<w.land.water-.03
      below.root.visible=wet
      w.water.visible=w.air.sky.visible=!wet
      if(wet){w.air.shafts.visible=false;below.update(t)}
      g.display.scene.fog=wet?sea:air
      w.air.light.intensity=w.air.c.intensity*(wet?.56:1)
    },
  }
}

export const chapter:Chapter=live<Chapter>(()=>({
  id:3,keepsake:snowJar,title:t('chapterTitle'),start:'fish',
  intro:[
    {...prose(t('chapterHeading'),t('thirdFloor'),'far'),view:[.6,7.27,31,0,3.06,-5,53]},
    line('fish',t('knotWarning')),
  ],
  boss:[
    prose(t('palaceSeal'),t('reflections'),'boss'),
    prose(t('palaceJellyfish'),t('jellyfishTip'),'boss'),
  ],
  outro:[
    prose(t('lostAndFound'),t('jarAshore'),'prop'),
    line('frog',t('bedKnock'),'hero'),
    prose(t('insideJar'),t('knockTwice'),'prop'),
    line('frog',t('otherBed'),'hero'),
    prose(t('drownedTower'),t('upsideDownPeak'),'far'),
  ],
  memories:[
    t('chartMemory'),
    t('clockMemory'),
    t('crownMemory'),
  ],
  play:city,
}))
