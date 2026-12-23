import { postcard } from '../../art/keepsakes/postcard.ts'
import * as T from 'three'
import { avalanche, lip, paws, postbox, postmark, tracks } from '../../art/snowpost.ts'
import { ascend, holds } from '../climb.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'
import { clamp } from '../../engine/math.ts'

const letters=['hare1','hare2','hare3']
const slips=['給河　·　別在橋上等我。你在橋下就好。','給橋　·　河今天請假。你不用跟著請。','給我　·　下班記得把我送回家。']

function mountain(r:Expedition):Story{
  const g=r.g,m=g.motor,f=g.fight,land=g.world.land,powers=g.party.powers
  const count=()=>letters.filter(k=>r.has(k)).length
  const hare=r.friend('rabbit',()=>{
    if(r.joined('rabbit'))return r.say('rabbit',[line('rabbit','往前跑，跳起來就鬆手。快到最高點再跳一次。別等耳朵。')])
    if(count()===3)return r.say('rabbit',[
      line('rabbit','最後一封寄給我。麻煩你看著我簽收。'),
      line('frog','你簽在寄件人那格了。','hero'),
      line('rabbit','也是我。走，去迎風臺。要跳兩次。'),
      line('rabbit','助跑起跳，鬆手。快到最高點再按跳躍。也能選「請風帶路」。'),
    ],()=>r.recruit('rabbit'))
    r.say('rabbit',[
      line('rabbit','請問，這座山有人在家嗎？'),
      line('frog','山在啊。','hero'),
      line('rabbit','雪把門牌都蓋住了。我蹲下去挖，風把三封信吹走了。'),
      line('rabbit','跟著腳印撿那三封信。我在斷崖等你。看到兩隻耳朵就是了。'),
    ],()=>{r.mark('wind');r.update()})
  })
  const home=hare.root.position.clone(),clues:ReturnType<typeof postmark>[]=[],roads:T.Group[]=[]
  let last=home
  for(const [i,id] of letters.entries()){
    const art=postmark()
    const at=r.spot(id,'撿起信',()=>{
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
    if(!r.travelling('rabbit')){r.notice('帶奶兔同行，才能在空中再跳一次。');return}
    powers.stopMotion()
    assisted=true
    failed=false;jumping=0
    m.reset(jump.root.position,Math.PI)
    g.camera.reset(0);g.camera.pitch=.222
    r.notice('風會帶你往前。原地跳起，鬆手，鈴響再跳一次。')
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
    if(r.joined('cat'))return r.say('cat',[line('cat','爪子勾進小洞就好。上面那塊圓的幫我留著。')])
    if(!r.has('fly'))return r.say('cat',[line('cat','跟奶兔從迎風臺跳過來。落地的時候，挑一塊沒貓的。')])
    r.say('cat',[
      line('cat','你的舊信我幫你拿著。你讓一下。'),
      line('frog','你在我後面看了那麼久，是想過去嗎？','hero'),
      line('cat','我想坐你站的地方。剛好圓的。'),
      line('cat','松風驛在上面。到爪印下叫我。按住跳躍爬，鬆手停，閃避下來。'),
    ],()=>r.recruit('cat'))
  })
  cat.root.rotation.y=.1
  const start=r.spot('foot','跟奶貓爬冰壁',startClimb,{root:new T.Group()},
    ()=>r.joined('cat')&&!powers.moving,.64,2.83)
  const top=r.spot('peak','冰壁上緣',()=>{},{root:new T.Group()},()=>false,.93)
  g.camera.forget(start.root);g.camera.forget(top.root)
  const route=holds(land,start.root.position,top.root.position)
  const prints=paws(route)
  r.root.add(prints.root)
  function startClimb(){
    if(!r.travelling('cat')){r.notice('帶奶貓同行，沿著爪印往上爬。');return}
    if(powers.moving)return
    powers.climb=ascend(g,route,ok=>{
      if(ok){
        if(!r.has('climb'))r.award('climb',31,'爬上飛霜壁了')
        else r.notice('又上來了。圓的那塊有人坐了。')
      }else r.notice('回到冰壁底下了。')
      r.refresh();g.status()
    })
    r.notice('按住跳躍往上爬　·　鬆手停住　·　閃避下來')
    r.refresh();g.status()
  }
  const mail=postbox()
  r.spot('letter','寄出最後一封信',()=>{
    r.say('letter',[
      prose('松風驛','信封上有七張郵票。每張都被咬了一小口。','prop'),
      prose('收件人　·　七年後的我','「哥很晚才起床。天亮了先留著我的早餐。他吃得下兩份。」','prop'),
      line('frog','我吃了兩份？我怎麼不記得？','hero'),
      {...prose('回郵','裡面還附了一張空白明信片。要回什麼？','prop'),choices:[
        {label:'寫「我醒了」',onChoose:()=>r.mark('awake'),reply:[line('frog','我醒了。換我去叫你。等我坐起來。','hero')]},
        {label:'畫張餐桌',onChoose:()=>r.mark('table'),reply:[line('frog','靠門的位子給你。我把門畫開，試試看會不會撞到。','hero')]},
      ]},
      prose('松風驛','明信片滑進信箱。遠處一頭氂牛抬起頭，嘴裡咬著剛剛那張。','prop'),
    ],()=>r.award('post',39,'郵資七年前就付了'))
  },mail,()=>r.has('climb')&&!r.has('post'),1.55)
  const wall=avalanche(),c=r.region.arena.center
  r.root.add(wall.root)
  let ice=0,triggered=false
  const gust=()=>clamp((ice-4.02)/1.12)
  return {
    objective(){
      if(powers.climb)return ['按住跳躍往上爬　·　閃避下來','peak']
      if(!r.has('wind'))return ['沿山路找奶兔','rabbit']
      if(count()<3)return ['跟著腳印撿信　'+count()+'/3',letters[count()]]
      if(!r.joined('rabbit'))return ['到斷崖把信交給奶兔','rabbit']
      if(!r.has('fly')){
        if(!r.travelling('rabbit'))return ['帶奶兔去迎風臺連跳兩次','jump','rabbit']
        if(jumping)return [jumping===1?'鬆手，再按跳躍':'跳過冰崖，落在飛雪臺','ledge']
        if(assisted)return ['原地起跳，鈴響再跳一次','ledge']
        if(failed&&r.range('jump:retry')<4.65)return ['回迎風臺，請風幫忙助跑','jump:retry']
        return ['在迎風臺連跳兩次過冰崖','jump']
      }
      if(!r.joined('cat'))return ['到雪松旁找奶貓','cat']
      if(!r.has('climb'))return [r.travelling('cat')?'找飛霜壁下的金色爪印':'帶奶貓去爬冰壁','foot','cat']
      if(!r.has('post'))return ['到松風驛寄最後一封信','letter']
    },
    event(action){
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
            r.award('fly',33,'踏月　·　跳上飛雪臺')
          }else{
            failed=true
            r.notice('沒跳過去。從崖下可以直接回迎風臺。')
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
          f.signal('雪崩　·　往左或往右閃',1.41)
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
      send.ring.set(assisted?1:jumping*.5)
      catcher.ring.set(r.has('fly')?1:.24)
      if(prints.root.visible)prints.update(t,powers.climb?(powers.climb.phase+.87)/Math.PI:0)
      wall.root.visible=ice>=2.56
      if(wall.root.visible)wall.update(t,(ice-4.02)/1.12)
    },
    record(){
      return letters.map((id,i)=>r.has(id)?'<div class="record"><h3>撿到的信　'+(i+1)+'</h3><p>'+slips[i]+'</p></div>':'').join('')+
        (r.has('post')?'<div class="record"><h3>回郵</h3><p>'+(r.has('table')?'我畫了餐桌。靠門那個位子空著，門開了也撞不到。':'我寫了「我醒了」。底下畫了一條線。')+'</p></div>':'')
    },
  }
}

export const chapter:Chapter={
  id:4,keepsake:postcard,title:'七年前寄出的信',start:'rabbit',
  intro:[
    {...prose('第五章　｜　凝乳雪山','山上一天送兩趟信。第一趟天亮前送。第二趟要等七年。','far'),view:[2,11.23,31,-2,10.71,-11,57]},
    line('rabbit','腳借過一下。你踩到三月十七號那封了。'),
  ],
  boss:[
    prose('霜峰之印','氂牛把明信片埋進雪裡。山頂傳來開信刀割紙的聲音。割了兩次。','boss'),
    prose('霜峰氂牛','小心氂牛衝過來。雪崩時，往左或往右閃出紅色雪道。','boss'),
  ],
  outro:[
    prose('收件回條','雪水沖掉了簽名，只剩一個「弟」字。','prop'),
    line('frog','弟弟。我小時候怕黑，你每天都先起來開燈。我又叫你關掉。','hero'),
    prose('氂牛腳邊','雪底下冒出一股茶味。明信片背面多了一行小字。','prop'),
    prose('回信','「先別喝。河裡的東西，不是牛奶。」奶蛙把嘴閉上了。','prop'),
  ],
  memories:[
    '奶兔的日記寫著「我人還在一樓，二樓的太太就把回信放進我耳朵了。」',
    '半張收據。寄雪一罐。背面抄了一百遍地址，最後一行只寫「家」。罐子在漏水。',
    '奶蛙在雲寺前攤開手，接到昨天的夢。有人敲了兩下床腳。牠敲兩下回去。床底下說「借過」。',
  ],
  play:mountain,
}
