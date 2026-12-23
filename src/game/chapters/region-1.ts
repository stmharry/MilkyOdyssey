import { t } from '../../i18n/forest.ts'
import { live } from '../../i18n/core.ts'
import * as T from 'three'
import { dawn } from './dawn.ts'
import { tableCorner } from '../../art/keepsakes/table.ts'
import { breezeGate, listeningStone } from '../../art/belfry.ts'
import { dial, knot } from '../../art/ritual.ts'
import { distance, smooth } from '../../engine/math.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'

import { EchoBeats } from '../echo-beats.ts'
import { teach } from './second-step.ts'
import { exhibition,repeatExhibition } from './exhibition.ts'
import { FirstCall,forestEntry,stops,sunrise } from './first-call.ts'
const clues=live(()=>[t('hollowHint'),t('brookHint'),t('crownHint')])
const practice=live(()=>[t('punchOnce'),t('dodgeOnce'),t('slam')])
const punch=['jab','cross','wheel','rise','heavy']
function forest(r:Expedition):Story{
  const g=r.g,m=g.motor,f=g.fight
  const notes=()=>stops.filter(k=>r.has(k)).length
  r.friend('rooster',()=>sunrise(r))
  const stones=stops.map((id,i)=>{
    const stone=listeningStone(i)
    const p=r.spot(id,()=>t('readMarks'),()=>r.notice(clues[i]),stone,()=>!r.has(id),1.62,3.24)
    p.root.rotation.y=[1.08,.24,-.31][i]
    if(r.has(id))stone.sound(-9)
    return stone
  })
  function sound(i:number){
    const id=stops[i],stone=stones[i]
    if(r.has(id))return
    stone.sound(g.elapsed)
    g.audio.play('bell',0,1,[.75,1,1.5][i])
    g.effects.burst('bell',r.get(id).root.position,0,1.13,stone.tone)
    r.award(id,12,t('greetings',{count:notes()+1}))
  }
  const wind=breezeGate(),launch=dial(1.89,0xf7e8ad,8)
  launch.set(1)
  r.spot('brink',()=>r.complete?t('findMinutes'):t('faceWind'),()=>{
    if(r.complete)return morning.offer()
    if(!r.travelling('rooster'))return r.notice(t('bringRooster'))
    g.camera.reset(0)
    m.facing=Math.PI
    r.notice(t('runAndGlide'))
  },{root:new T.Group().add(launch.root),update:launch.update},()=>r.complete?morning.available():r.joined('rooster')&&!r.has('soar'),.52,3.1)
  const morning=dawn(r)
  r.spot('drift',()=>t('inspectRing'),()=>r.notice(t('otherBank')),wind,()=>!r.has('soar'),2.35)
  g.camera.forget(wind.root)
  r.friend('trickster',()=>exhibition(r))
  const trap=knot(),green=trap.root
  trap.ring.set(1)
  r.spot('snare',()=>t('showGuide'),()=>r.notice(t('snareHint')),trap,()=>r.has('exhibit')&&!r.has('sprung'),.68)
  const jury=repeatExhibition(r)
  function spring(critic=false){
    if(!r.has('exhibit')||r.has('sprung'))return
    if(critic)r.mark('critic')
    g.party.powers.spring(green.position)
    r.award('sprung',16,t('attendance'))
  }
  const demonstration=new EchoBeats()
  const tiny=r.friend('little',()=>teach(r,demonstration,setLesson))
  let count=0,rest=0,flight=0,fromEdge=false,echo=0,beat=0
  const steps=dial(3.26,0xffda73,9)
  const mat=r.spot('mimic',()=>t('seeMoves'),()=>r.notice(t('moves')),{root:new T.Group().add(steps.root),update:steps.update},
    ()=>r.has('class')&&!r.has('lesson'),.35,3.28)
  g.camera.forget(mat.root)
  const setLesson=()=>{
    const on=r.has('class')
    mat.root.visible=on&&!r.has('lesson')
    if(on&&!r.joined('little')){
      const {x,z}=mat.root.position
      tiny.root.position.set(x-3.42,g.world.land.floor(x-3.42,z),z)
      tiny.root.rotation.y=1.61
    }
  }
  setLesson()
  function learn(left:boolean){
    if(r.has('lesson'))return
    demonstration.add(count,g.played,left)
    beat=count++;echo=.67
    steps.set(count/3)
    g.audio.play('chime',0,.78,.84+count*.22)
    g.effects.burst('shock',tiny.root.position,0,.67,0xffed83)
    if(count===3)r.award('lesson',19,t('echoPunch'))
    else {r.notice(t('nextMove',{move:practice[count]}));r.refresh();g.status()}
  }
  return {
    arrival:()=>new FirstCall(r),
    objective(){
      if(!r.has('heard')&&notes()<3)return [t('silentRooster'),'rooster']
      const i=stops.findIndex(k=>!r.has(k))
      if(i>=0)return [t('bellGoal',{clue:clues[i],count:notes()}),stops[i]]
      if(!r.joined('rooster'))return [t('returnCalls'),'rooster']
      if(!r.has('soar')){
        if(!r.travelling('rooster'))return [t('glideTogether'),'brink','rooster']
        return fromEdge?[t('glideThrough'),'drift']:[t('glideFromCliff'),'brink']
      }
      if(!r.has('exhibit'))return [t('visitArtist'),'trickster']
      if(!r.has('sprung'))return [t('springTrap'),'snare']
      if(!r.joined('trickster'))return [t('giveReview'),'trickster']
      if(!r.has('class'))return [t('findLittle'),'little']
      if(!r.has('lesson'))return [t('practiceGoal',{move:practice[count],count}),'mimic']
      if(!r.joined('little'))return [t('hearLittle'),'little']
    },
    coda:morning.coda,record:morning.record,
    event(action){
      if(action==='jump'){morning.jump();jury.jump()}
      if(action==='heavy'&&r.range('hollow')<4.24)sound(0)
      if(action==='air'){
        if(r.range('crown')<4.23)sound(2)
        if(r.range('snare')<3.81)spring()
      }
      if(action==='jump'&&!r.has('soar')&&r.travelling('rooster')&&r.range('brink')<4.62){
        fromEdge=true;flight=0;r.refresh();g.status()
      }
      if(mat.root.visible&&r.range('mimic')<4.73&&(
        count===0&&punch.includes(action)||count===1&&action==='roll'||count===2&&action==='air'))learn(action==='cross')
    },
    step(dt){
      morning.step(dt)
      jury.step(dt)
      if(!r.has('brook')){
        rest=r.range('brook')<2.98&&m.speed<.21&&m.grounded&&!m.roll?rest+dt:0
        stones[1].ring.set(rest/2)
        if(rest>=2)sound(1)
      }
      if(!r.has('soar')&&fromEdge){
        if(m.gliding)flight+=dt
        if(flight>.44&&r.range('drift')<3.25&&Math.abs(m.position.y-wind.root.position.y-3.21)<2.72){
          g.effects.burst('petals',m.position,0,1.26,0xfff1ba)
          fromEdge=false;r.award('soar',24,t('crossCreek'))
        }else if(m.grounded){fromEdge=false;r.refresh();g.status()}
      }
      if(r.has('exhibit')&&!r.has('sprung')&&f.foes.some(e=>e.alive&&distance(e.position,green.position)<2.51))spring(true)
      echo=Math.max(0,echo-dt)
      if(f.boss?.phase===2&&f.boss.state==='wind'&&f.boss.attack==='echo'){
        // The second call of the owl lifts leaves and draws the player
        // toward the centre. A roll, jump or a shield breaks the draft.
        const to=f.boss.zone.origin
        if(m.grounded&&!m.roll&&!f.shield&&distance(to,m.position)>.26){
          const k=dt*1.82*smooth(.06,.84,f.boss.part)
          m.impulse.x+=(to.x-m.position.x)*k
          m.impulse.z+=(to.z-m.position.z)*k
        }
      }
    },
    animate(t){
      green.visible=r.has('exhibit')&&!r.has('sprung')
      wind.root.visible=r.joined('rooster')&&!r.has('soar')
      launch.root.visible=wind.root.visible||morning.available()
      morning.animate(t)
      mat.root.visible=r.has('class')&&!r.has('lesson')
      if(!r.has('hollow'))stones[0].ring.set(r.range('hollow')<4.24?f.charge/.397:0)
      if(echo>0){
        const k=Math.sin(Math.PI*echo/.67)
        tiny.actor!.animate(0,{punch:beat===0?k:0,roll:beat===1?1-echo/.67:0,slam:beat===2?k:0,air:beat===2?k:0})
      }
      if(f.boss?.phase===2&&f.boss.attack==='echo'&&f.boss.state==='wind'&&Math.sin(t*9)>.94&&!g.saveData.settings.reduced)
        g.effects.burst('petals',f.boss.position,t,.92,0x9ef6e6)
    },
  }
}

export const chapter=live<Chapter>(()=>({
  id:1,keepsake:tableCorner,start:'rooster',title:t('chapterTitle'),
  intro:forestEntry,
  boss:[
    prose(t('moonSeal'),t('twoMoons'),'boss'),
    prose(t('owl'),t('secondCall'),'boss'),
  ],
  outro:[
    prose(t('lateMorning'),t('fallenCorner'),'prop'),
    line('frog',t('familyTable'),'hero'),
    prose(t('tableCorner'),t('chopsticks'),'prop'),
    line('frog',t('washedAway'),'hero'),
    prose(t('upstream'),t('pinkGrain'),'far'),
  ],
  memories:[
    t('yawn'),
    t('phoneShell'),
    t('nightLog'),
  ],
  play:forest,
}))
