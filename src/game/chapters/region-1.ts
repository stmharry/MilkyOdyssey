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
import { exhibition } from './exhibition.ts'
import { FirstCall,forestEntry,stops,sunrise } from './first-call.ts'
const clues=['長按出拳再放開，敲響樹洞的鐘','在溪畔的鐘邊靜立兩秒','跳起後出拳，震響樹冠的鐘']
const practice=['出一拳','閃避一次','跳起後出拳，落地重擊']
const punch=['jab','cross','wheel','rise','heavy']
function forest(r:Expedition):Story{
  const g=r.g,m=g.motor,f=g.fight
  const notes=()=>stops.filter(k=>r.has(k)).length
  r.friend('rooster',()=>sunrise(r))
  const stones=stops.map((id,i)=>{
    const stone=listeningStone(i)
    const p=r.spot(id,'讀取刻痕',()=>r.notice(clues[i]),stone,()=>!r.has(id),1.62,3.24)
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
    r.award(id,12,'早安　'+(notes()+1)+' / 3')
  }
  const wind=breezeGate(),launch=dial(1.89,0xf7e8ad,8)
  launch.set(1)
  const brink=r.spot('brink','迎風站好',()=>{
    if(r.complete)return morning.offer()
    if(!r.travelling('rooster'))return r.notice('先邀奶雞同行。')
    g.camera.reset(0)
    m.facing=Math.PI
    r.notice('向前跑，跳起後一直按住跳躍，穿過對岸的羽環。')
  },{root:new T.Group().add(launch.root),update:launch.update},()=>r.complete?morning.available():r.joined('rooster')&&!r.has('soar'),.52,3.1)
  const morning=dawn(r)
  r.spot('drift','觀察羽環',()=>r.notice('從南岸的乘風崖起跳，帶著奶雞滑翔。'),wind,()=>!r.has('soar'),2.35)
  g.camera.forget(wind.root)
  r.friend('trickster',()=>exhibition(r))
  const trap=knot(),green=trap.root
  trap.ring.set(1)
  r.spot('snare','讀展覽說明',()=>r.notice('把巡邏獸引入綠圈，或跳起後出拳震動地面。'),trap,()=>r.has('exhibit')&&!r.has('sprung'),.68)
  function spring(critic=false){
    if(!r.has('exhibit')||r.has('sprung'))return
    if(critic)r.mark('critic')
    g.party.powers.spring(green.position)
    r.award('sprung',16,'個展　·　到場一名')
  }
  const demonstration=new EchoBeats()
  const tiny=r.friend('little',()=>teach(r,demonstration,setLesson))
  let count=0,rest=0,flight=0,fromEdge=false,echo=0,beat=0
  const steps=dial(3.26,0xffda73,9)
  const mat=r.spot('mimic','看動作順序',()=>r.notice('出拳　→　閃避　→　跳起後出拳'),{root:new T.Group().add(steps.root),update:steps.update},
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
    if(count===3)r.award('lesson',19,'學會了　·　回聲拳')
    else {r.notice('下一個動作　·　'+practice[count]);r.refresh();g.status()}
  }
  return {
    arrival:()=>new FirstCall(r),
    objective(){
      if(!r.has('heard')&&notes()<3)return ['看看沒出聲的奶雞','rooster']
      const i=stops.findIndex(k=>!r.has(k))
      if(i>=0)return [clues[i]+'　'+notes()+'/3',stops[i]]
      if(!r.joined('rooster'))return ['帶三聲早安回去找奶雞','rooster']
      if(!r.has('soar')){
        if(!r.travelling('rooster'))return ['邀奶雞同行，乘風滑翔','brink','rooster']
        return fromEdge?['按住跳躍，滑翔穿過羽環','drift']:['從乘風崖跳起，按住跳躍滑翔','brink']
      }
      if(!r.has('exhibit'))return ['探訪浮葉灣的奶屎','trickster']
      if(!r.has('sprung'))return ['引獸入圈，或跳起出拳震動展品','snare']
      if(!r.joined('trickster'))return ['向奶屎發表感想','trickster']
      if(!r.has('class'))return ['找出在和回音吵架的小奶蛙','little']
      if(!r.has('lesson'))return ['在圓坪'+practice[count]+'　'+count+'/3','mimic']
      if(!r.joined('little'))return ['聽聽小奶蛙的發現','little']
    },
    coda:morning.coda,record:morning.record,
    refresh(){if(r.complete)brink.label='找回八分鐘'},
    event(action){
      if(action==='jump')morning.jump()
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
      if(!r.has('brook')){
        rest=r.range('brook')<2.98&&m.speed<.21&&m.grounded&&!m.roll?rest+dt:0
        stones[1].ring.set(rest/2)
        if(rest>=2)sound(1)
      }
      if(!r.has('soar')&&fromEdge){
        if(m.gliding)flight+=dt
        if(flight>.44&&r.range('drift')<3.25&&Math.abs(m.position.y-wind.root.position.y-3.21)<2.72){
          g.effects.burst('petals',m.position,0,1.26,0xfff1ba)
          fromEdge=false;r.award('soar',24,'隨風過溪')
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

export const chapter:Chapter={
  id:1,keepsake:tableCorner,start:'rooster',title:'林間的第一聲',
  intro:forestEntry,
  boss:[
    prose('月棲之印','你以為有兩個月亮。剛才有一個閉起來了。','boss'),
    prose('霧林角鴞','第二聲會把你吸過去。跳起來，或趁回音還沒到就閃開。','boss'),
  ],
  outro:[
    prose('遲到的早安','掉下來一塊桌角。上面有十七個名字。','prop'),
    line('frog','我家的。去年過年刻的。沒人要坐這邊。','hero'),
    prose('桌角','背面黏著一雙小筷子。兩根都刻著「奶蛙」。','prop'),
    line('frog','七年前被白河沖走那雙。飯粒還黏著。','hero'),
    prose('白河上游','筷子裡掉出一粒粉紅色的沙。往上游走，還能聽到繩子繃緊的聲音。','far'),
  ],
  memories:[
    '你對著樹洞打了個哈欠。它沒還你。過一陣子，隔壁那棵打了。',
    '螺殼響了七年。接起來，對方問：「現在方便講話嗎？」',
    '角鴞的值夜簿。最後一行寫著「今早有兩個日出。我只領一份薪水。」底下蓋了兩次章。',
  ],
  play:forest,
}
