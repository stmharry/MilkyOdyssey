import * as T from 'three'
import { avalanche, lip, paws, postbox, postmark, snowTrail, tracks } from '../../art/snowpost.ts'
import { ascend, holds } from '../climb.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'
import { clamp } from '../../engine/math.ts'

const letters=['hare1','hare2','hare3']
const slips=['致河流　·　請不要在橋上等我','致橋　·　河流今天請假','致我　·　請把自己送回家']

function mountain(r:Expedition):Story{
  const g=r.g,m=g.motor,f=g.fight,land=g.world.land,powers=g.party.powers
  const trail=snowTrail(land)
  r.root.add(trail.root)
  const count=()=>letters.filter(k=>r.has(k)).length
  const hare=r.friend('rabbit',()=>{
    if(r.joined('rabbit'))return r.say('rabbit',[line('rabbit','先往前跑，跳起來。等到風停一下，鬆手，再跳第二次。如果沒過去，風還在。')])
    if(count()===3)return r.say('rabbit',[
      line('rabbit','我是最後一封的收件人。那我自己簽收。'),
      line('frog','你有家了。','hero'),
      line('rabbit','嗯。走，去迎風臺。第一步踩雪，第二步踩月亮。你只要跳兩次。'),
      line('rabbit','往前跑，跳起後鬆手，在快到最高點時再按一次跳躍。想練習，可以請風帶路。'),
    ],()=>r.recruit('rabbit'))
    r.say('rabbit',[
      line('rabbit','收件人不在。'),
      line('frog','哪一位？','hero'),
      line('rabbit','整座山。雪把地址全蓋住了。我試著挖出來，一不小心，風把信都送走了。'),
      line('rabbit','順著我的腳印，把三封信收回來。我在斷崖那邊接手。'),
    ],()=>{r.mark('wind');r.update()})
  })
  const home=hare.root.position.clone(),clues:ReturnType<typeof postmark>[]=[],roads:T.Group[]=[]
  let last=home
  for(const [i,id] of letters.entries()){
    const art=postmark()
    const at=r.spot(id,'收起飛信',()=>{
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
    if(!r.travelling('rabbit')){r.notice('帶上奶兔，才能踩到第二陣風。');return}
    powers.stopMotion()
    assisted=true
    failed=false;jumping=0
    m.reset(jump.root.position,Math.PI)
    g.camera.reset(0);g.camera.pitch=.222
    r.notice('風會帶你往前。跳起後鬆手，聽到鈴聲再跳一次。')
    r.refresh();g.status();r.near(m.position)
  }
  const jump=r.spot('jump','請風帶路',tryWind,send,()=>r.joined('rabbit')&&!r.has('fly')&&!jumping&&!assisted,.37,2.41)
  const ledge=r.spot('ledge','飛雪臺',()=>{},catcher,()=>false,.6)
  const retry=r.spot('jump:retry','回到迎風臺',tryWind,{root:new T.Group()},
    ()=>!r.has('fly')&&r.joined('rabbit')&&failed&&!assisted,.4,4.71)
  retry.root.position.set(-22,land.floor(-22,2),2)
  g.camera.forget(retry.root)
  for(const p of [jump,ledge])g.camera.forget(p.root)
  const cat=r.friend('cat',()=>{
    if(r.joined('cat'))return r.say('cat',[line('cat','把爪尖放在我留下來的小洞裡。上坡很慢，下坡很快。你自己決定。')])
    if(!r.has('fly'))return r.say('cat',[line('cat','這條路沒有郵戳。和奶兔從迎風臺跳過來，風會替你蓋一個。')])
    r.say('cat',[
      line('cat','別動。你身上有一封很舊的信。'),
      line('frog','我沒有口袋。','hero'),
      line('cat','所以我一直在你後面拿著。'),
      line('cat','松風驛在冰壁上面。到爪印下叫我，按住跳躍攀爬。鬆手可以停一停，按閃避會下來。'),
    ],()=>r.recruit('cat'))
  })
  cat.root.rotation.y=.1
  const start=r.spot('foot','跟著奶貓攀爬',startClimb,{root:new T.Group()},
    ()=>r.joined('cat')&&!powers.moving,.64,2.83)
  const top=r.spot('peak','冰壁上緣',()=>{},{root:new T.Group()},()=>false,.93)
  g.camera.forget(start.root);g.camera.forget(top.root)
  const route=holds(land,start.root.position,top.root.position)
  const prints=paws(route)
  r.root.add(prints.root)
  function startClimb(){
    if(!r.travelling('cat')){r.notice('帶上奶貓，才能沿著爪印攀登。');return}
    if(powers.moving)return
    powers.climb=ascend(g,route,ok=>{
      if(ok){
        if(!r.has('climb'))r.award('climb',31,'飛霜壁　·　登頂')
        else r.notice('腳步比初雪還輕。')
      }else r.notice('已回到冰壁下方。')
      r.refresh();g.status()
    })
    r.notice('按住跳躍攀爬　·　鬆手停留　·　閃避下山')
    r.refresh();g.status()
  }
  const mail=postbox()
  r.spot('letter','投遞最後一封信',()=>{
    r.say('letter',[
      prose('松風驛','信封上貼了七張郵票。每張都有一個很小的齒痕。','prop'),
      prose('收件人　·　七年後的我','「哥起床很慢。天亮的時候，把我的那份早餐留下，他會替我吃完。」','prop'),
      line('frog','為什麼我一點都不記得？','hero'),
      {...prose('回郵','信封裡還有一張空白明信片。','prop'),choices:[
        {label:'寫下「我醒了」',onChoose:()=>r.mark('awake'),reply:[line('frog','我醒了。這次換我去叫你。','hero')]},
        {label:'畫一張餐桌',onChoose:()=>r.mark('table'),reply:[line('frog','我把你的位置畫在門口。這樣，你一來我就會看見。','hero')]},
      ]},
      prose('松風驛','明信片從投遞口滑進去。遠處一頭氂牛抬起了頭，嘴裡咬著同一張明信片。','prop'),
    ],()=>r.award('post',39,'郵資已付　·　七年前'))
  },mail,()=>r.has('climb')&&!r.has('post'),1.55)
  const wall=avalanche(),c=r.region.arena.center
  r.root.add(wall.root)
  let ice=0,triggered=false
  const gust=()=>clamp((ice-4.02)/1.12)
  return {
    objective(){
      if(powers.climb)return ['按住跳躍攀爬　·　閃避返回','peak']
      if(!r.has('wind'))return ['找山路上的奶兔','rabbit']
      if(count()<3)return ['循著腳印收回飛信　'+count()+'/3',letters[count()]]
      if(!r.joined('rabbit'))return ['到斷崖接應奶兔','rabbit']
      if(!r.has('fly')){
        if(!r.travelling('rabbit'))return ['邀奶兔同行，連跳過崖','jump','rabbit']
        if(jumping)return [jumping===1?'鬆手，再按一次跳躍':'越過冰崖，降落到飛雪臺','ledge']
        if(assisted)return ['原地跳起，鈴響再跳一次','ledge']
        if(failed&&r.range('jump:retry')<4.65)return ['回到迎風臺，讓風助跑','jump:retry']
        return ['從迎風臺連跳兩次，越過冰崖','jump']
      }
      if(!r.joined('cat'))return ['找雪松旁的奶貓','cat']
      if(!r.has('climb'))return [r.travelling('cat')?'在飛霜壁下找金色爪印':'邀奶貓同行，攀上冰壁','foot','cat']
      if(!r.has('post'))return ['到松風驛，投遞最後一封信','letter']
    },
    event(action){
      if(action==='step'||action==='land')trail.step(m.position,m.facing,g.elapsed)
      if(action!=='jump'||r.has('fly')||!r.travelling('rabbit'))return
      if(!jumping&&r.range('jump')<2.8){
        jumping=1;time=0
        if(assisted){m.velocity.z=-7.16;m.velocity.x=0;m.facing=Math.PI}
      }else if(jumping===1){
        jumping=2
        f.signal('踏月',.57)
        m.velocity.y=Math.max(m.velocity.y,assisted?12.8:10.71)
        g.effects.burst('petals',m.position,0,1.26,0xffcaaa)
        g.audio.play('dash',0,.65,1.3)
      }else return
      r.refresh();g.status()
    },
    step(dt){
      if(assisted&&!jumping&&(r.range('jump')>2.7||!r.travelling('rabbit'))){
        assisted=false;r.refresh();g.status()
      }
      if(failed&&r.range('jump:retry')>4.81){failed=false;r.refresh();g.status()}
      if(jumping){
        time+=dt
        if(jumping===1&&time-dt<.228&&time>=.228){
          f.signal('再跳一次',.77);g.audio.play('bell',0,1.21,1.4)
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
            r.award('fly',33,'踏月　·　飛雪臺')
          }else{
            failed=true
            r.notice('再試一次。從冰崖下可以直接回到迎風臺。')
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
          f.signal('雪崩　·　往左右閃',1.41)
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
      hare.root.position.copy(count()===3?rendezvous:home)
      for(let i=0;i<3;i++){
        const hot=r.has('wind')&&count()===i
        clues[i].root.visible=roads[i].visible=hot
      }
      send.root.visible=catcher.root.visible=r.joined('rabbit')
      prints.root.visible=r.has('fly')
    },
    animate(t){
      trail.update(t)
      send.ring.set(assisted?1:jumping*.5)
      catcher.ring.set(r.has('fly')?1:.24)
      if(prints.root.visible)prints.update(t,powers.climb?(powers.climb.phase+.87)/Math.PI:0)
      wall.root.visible=ice>=2.56
      if(wall.root.visible)wall.update(t,(ice-4.02)/1.12)
    },
    record(){
      return letters.map((id,i)=>r.has(id)?'<div class="record"><h3>風裡的信　'+(i+1)+'</h3><p>'+slips[i]+'</p></div>':'').join('')+
        (r.has('post')?'<div class="record"><h3>回郵</h3><p>'+(r.has('table')?'我畫了一張餐桌，靠門的座位還空著。':'我寫下了三個字。我醒了。')+'</p></div>':'')
    },
  }
}

export const chapter:Chapter={
  id:4,title:'七年前寄出的信',start:'rabbit',
  intro:[
    {...prose('第五章　｜　凝乳雪山','山上每天送兩次信。一次在天亮前，一次在天亮的七年後。','far'),view:[2,11.23,31,-2,10.71,-11,57]},
    line('rabbit','麻煩抬一下腳。你踩到三月十七號了。'),
  ],
  boss:[
    prose('霜峰之印','牠把明信片深深埋進雪裡。山巔響起了開信刀割開紙面的聲音。','boss'),
    prose('霜峰氂牛','小心牠的衝鋒。雪崩時，往紅色雪道的兩側閃避。','boss'),
  ],
  outro:[
    prose('收件回條','融雪打濕了墨水。落款只剩一個「弟」字。','prop'),
    line('frog','弟弟。小時候我怕黑，所以你每天都比我早起。','hero'),
    prose('氂牛腳邊','一股茶香從雪下冒了出來。明信片背面，添了一行小字。','prop'),
    prose('回信','「先別喝。河裡的東西，不是牛奶。」','prop'),
  ],
  memories:[
    '奶兔的郵差日記。上坡用走的，下坡用跳的。平地只留給那些等在門口的人。',
    '半張收據寫著「寄雪一罐」。背面抄了一百遍地址，最後一行只剩一個家字。',
    '在雲寺前把掌心攤開，會接到一個昨天的夢。奶蛙夢到有人在床腳敲了兩下，自己也回敲了兩下。',
  ],
  play:mountain,
}
