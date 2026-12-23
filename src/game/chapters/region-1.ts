import * as T from 'three'
import { tableCorner } from '../../art/keepsakes/table.ts'
import { breezeGate, listeningStone } from '../../art/belfry.ts'
import { dial, knot } from '../../art/ritual.ts'
import { distance, smooth } from '../../engine/math.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'

const stops=['hollow','brook','crown']
const clues=['長按出拳再放開，敲響樹洞的鐘','在溪畔的鐘邊靜立兩秒','跳起後出拳，震響樹冠的鐘']
const practice=['出一拳','閃避一次','跳起後出拳，落地重擊']
const punch=['jab','cross','wheel','rise','heavy']
function forest(r:Expedition):Story{
  const g=r.g,m=g.motor,f=g.fight
  const notes=()=>stops.filter(k=>r.has(k)).length
  r.friend('rooster',()=>{
    if(r.joined('rooster'))return r.say('rooster',[line('rooster','現在是清晨六點零八分。按照慣例，我們該假裝是六點整了。')])
    if(notes()===3)return r.say('rooster',[
      line('rooster','咕。'),
      line('rooster','咕咕。嗯，找回來了。有件事我得先問清楚。'),
      {...line('rooster','如果這一聲只能叫醒一個人，要叫誰？'),choices:[
        {label:'把我家的人叫醒。',reply:[line('rooster','好。我會把「一家」算作一個量詞。')],onChoose:()=>r.mark('forhome')},
        {label:'叫醒山上那個我。',reply:[line('rooster','你確定嗎？我昨天就叫過他了。他說他已經七年沒睡。')],onChoose:()=>r.mark('forhim')},
      ]},
      line('rooster','抓緊我的腳，往東邊的崖走。風正往對岸吹。'),
    ],()=>r.recruit('rooster'))
    if(r.has('heard'))return r.say('rooster',[prose('樹皮上的字','空洞要重敲。流水要靜聽。樹梢要從上頭敲。','prop')])
    r.say('rooster',[
      line('rooster','……'),
      line('frog','沒關係。太陽自己來了。','hero'),
      prose('樹皮上的字','牠往地上啄了三個圈。圈裡寫著「樹洞」「溪畔」「樹冠」。','prop'),
      prose('樹皮上的小字','請把我的三聲早安敲回來。樹洞要重敲，溪畔要靜聽，樹冠得從上面敲。','prop'),
    ],()=>{r.mark('heard');r.update()})
  })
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
  r.spot('brink','迎風站好',()=>{
    if(!r.travelling('rooster'))return r.notice('先邀奶雞同行。')
    g.camera.reset(0)
    m.facing=Math.PI
    r.notice('向前跑，跳起後一直按住跳躍，穿過對岸的羽環。')
  },{root:new T.Group().add(launch.root),update:launch.update},()=>r.joined('rooster')&&!r.has('soar'),.52,3.1)
  r.spot('drift','觀察羽環',()=>r.notice('從南岸的乘風崖起跳，帶著奶雞滑翔。'),wind,()=>!r.has('soar'),2.35)
  g.camera.forget(wind.root)
  r.friend('trickster',()=>{
    if(r.joined('trickster'))return r.say('trickster',[line('trickster','你們回家時走左邊。右邊還有一件作品在等人。')])
    if(!r.has('soar'))return r.say('trickster',[line('trickster','聽說有人能從對岸飛過那個圈。我一直坐在這裡等。')])
    if(r.has('sprung'))return r.say('trickster',[
      line('trickster','簽名留下了嗎？'),
      line('frog','字沒看清。氣味留下了。','hero'),
      line('trickster','那就對了。小不點在北邊等你，牠一直跟自己的回音吵架。'),
    ],()=>r.recruit('trickster'))
    r.say('trickster',[
      line('trickster','你來得正好。我的個展開幕了。'),
      line('trickster','請把東北邊那隻巡邏獸帶進綠圈。腳步輕一點，作品不太穩。'),
      line('trickster','要是觀眾全走了，就在圈裡跳起來，出拳落地。我也接受這種評價。'),
    ],()=>{r.mark('exhibit');r.update()})
  })
  const trap=knot(),green=trap.root
  trap.ring.set(1)
  r.spot('snare','讀展覽說明',()=>r.notice('把巡邏獸引入綠圈，或跳起後出拳震動地面。'),trap,()=>r.has('exhibit')&&!r.has('sprung'),.68)
  function spring(){
    if(!r.has('exhibit')||r.has('sprung'))return
    g.party.powers.spring(green.position)
    r.award('sprung',16,'個展　·　到場一名')
  }
  const tiny=r.friend('little',()=>{
    if(r.joined('little'))return r.say('little',[line('little','你看，我也會不說話了。你看。你看。')])
    if(!r.joined('trickster'))return r.say('little',[line('little','我們再等一下。開個展的也要一起回家。')])
    if(r.has('lesson'))return r.say('little',[
      line('little','我學得像不像？'),
      line('frog','最後那一下不像。我摔倒了。','hero'),
      line('little','我也摔了。我以為你會扶我，所以我先站起來了。'),
      line('little','山上的你，連摔倒的樣子都一模一樣。只有影子朝著另一邊。'),
    ],()=>r.recruit('little'))
    r.say('little',[
      line('little','教我三個動作。我想知道回音能不能學會。'),
      line('little','先打一下，再閃開，最後跳起來出拳。慢一點，我只有兩隻眼睛。'),
    ],()=>{r.mark('class');setLesson();r.update()})
  })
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
  function learn(){
    if(r.has('lesson'))return
    beat=count++;echo=.67
    steps.set(count/3)
    g.audio.play('chime',0,.78,.84+count*.22)
    g.effects.burst('shock',tiny.root.position,0,.67,0xffed83)
    if(count===3)r.award('lesson',19,'學會了　·　回聲拳')
    else {r.notice('下一個動作　·　'+practice[count]);r.refresh();g.status()}
  }
  return {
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
    event(action){
      if(action==='heavy'&&r.range('hollow')<4.24)sound(0)
      if(action==='air'){
        if(r.range('crown')<4.23)sound(2)
        if(r.range('snare')<3.81)spring()
      }
      if(action==='jump'&&!r.has('soar')&&r.travelling('rooster')&&r.range('brink')<4.62){
        fromEdge=true;flight=0;r.refresh();g.status()
      }
      if(mat.root.visible&&r.range('mimic')<4.73&&(
        count===0&&punch.includes(action)||count===1&&action==='roll'||count===2&&action==='air'))learn()
    },
    step(dt){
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
      if(r.has('exhibit')&&!r.has('sprung')&&f.foes.some(e=>e.alive&&distance(e.position,green.position)<2.51))spring()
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
      wind.root.visible=launch.root.visible=r.joined('rooster')&&!r.has('soar')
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
  intro:[
    prose('第二章　｜　迷霧森林','風把白河的聲音帶進樹梢。每一棵樹都在說夢話。','far'),
    prose('啞鳴坡','有一隻鳥張著嘴。林子裡所有的聲音加起來，偏偏少了牠的。','speaker'),
  ],
  boss:[
    prose('月棲之印','樹梢上有兩輪月亮。奶蛙眨了一下眼，兩輪月亮也眨了一下。','boss'),
    prose('霧林角鴞','第二聲會把腳下的風吸走。躍起，或在回音趕上之前閃開。','boss'),
  ],
  outro:[
    prose('遲到的早安','落羽之間掉出一片木頭。上頭刻著十七個名字，像從飯桌上撬下來的。','prop'),
    line('frog','這是我刻的。去年過年，大家都坐不下。','hero'),
    prose('桌角','翻到背面，還有一副小小的筷子。兩枝都刻著同一個名字。','prop'),
    line('frog','這是我的名字。可是……這副筷子，七年前就被白河沖走了。','hero'),
    prose('白河上游','一粒粉紅色的砂從筷子裡滾出來。風吹過樹門，帶來一聲繃緊的弦響。','far'),
  ],
  memories:[
    '琥珀裡裹著一個很小的哈欠。貼著耳朵聽了一會兒，奶蛙也打了一個。兩個哈欠的尾音完全一樣。',
    '一通沒有接到的電話。「我今天會晚一點到。先吃，別等我。」螺殼在水裡響了七年。',
    '角鴞的值夜簿。最後一行寫著「今早有兩個日出。我只領一份薪水。」底下蓋了兩次章。',
  ],
  play:forest,
}
