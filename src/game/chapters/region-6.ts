import { timepiece } from '../../art/keepsakes/watch.ts'
import { hours, minute, plate, rhythm } from '../../art/hours.ts'
import { spirit } from '../../art/elixir.ts'
import { clamp, distance, heading, TAU } from '../../engine/math.ts'
import { line, prose, type Line } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'
import { createActor } from '../souls.ts'
import { Mirror } from '../mirror.ts'
import { Duet, Relay } from '../relay.ts'
import { banquet, celebrate } from '../together.ts'

const times=['before','now','after']
const titles=['往昔','此刻','明日']
const quotes=[
  '筷子刻我哥的名字。師傅問另一支要刻誰的。我哥又沒換人。',
  '哥的筷子掉進白河。我跳下去撿。哥把鐘停了。',
  '哥說明天他先起來，讓我睡到自然醒。那我要幾點叫他？',
]
const signals=['跳躍','閃避','出拳']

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
      prose('第三聲','鏡子那頭的人沒再學你。兩個人站了好久。','far'),
      line('sigma','哥。'),
      line('frog','你肩膀怎麼了？','hero'),
      line('sigma','我量過。兩邊一樣大。你睡飽沒？'),
      line('frog','我才睡一分鐘耶。','hero'),
      line('sigma','你把鐘停了一分鐘。我爬上岸，你已經靠著鐘睡著了。'),
      line('sigma','我怕你醒不來，就把那一分鐘倒回去重播。'),
      line('frog','你重播幾次？','hero'),
      line('sigma','七年。'),
      line('sigma','每播一次就少一點明天。剩下的早晨變白，沿著河床流走。'),
      line('sigma','我扮成你回村求救。大家出門找你，被沖到不同的早晨。'),
      line('frog',r.state.flags.includes('faucet')?'難怪。奶蛋把家裡的水龍頭全關了，河還在流。':'奶蛋沒去。我枕著牠睡了一晚。牠就一直看前面。','hero'),
      line('sigma',r.state.flags.includes('r1/forhim')?'奶雞在山下叫我起床。我說我七年沒睡了。牠又叫一次。':'村鐘多響一聲，我在山頂都聽到了。奶狗笑得更大聲。'),
      line('frog','我醒了啦。手可以放開了。','hero'),
      line('sigma','好。換你去跟鐘裡那個講。他每分鐘都要打一次卡。'),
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
    f.signal('等第一聲　·　跳躍',1.06)
  }
  const rival=r.friend('sigma',()=>{
    if(r.joined('sigma'))return say([line('sigma','我用停刻，你還能動。趁機出拳。你不用陪他們停。')])
    if(!r.has('promise'))return say([
      line('sigma','你慢了一聲。我有跟你說早。'),
      line('frog','我在橋上有揮手啊。','hero'),
      line('sigma','你那是跌倒。兩手都撐地。我從山上看得很清楚。'),
      line('frog','你到底是誰啊？','hero'),
      line('sigma','你問第七次了。去西邊找回我們弄丟的三個早晨。'),
      line('sigma','先敲最小聲的。往昔、此刻、明日。背一次給我聽。'),
    ],()=>{r.mark('promise');r.update()})
    if(!ready())return say([line('sigma','塔下那三個鐘。往昔、此刻、明日。你剛剛嘴巴沒動。')])
    if(!near())return say([line('sigma','啟動子時盤，跑到午時盤站好。倒影會自己回去。別送。')])
    if(r.has('duel'))return response()
    const again=r.has('late')
    let help=false
    const guide:Line=line('sigma','鐘響、圈變藍才動。第一聲跳躍，第二聲閃避，第三聲出拳。')
    if(again)guide.choices=[
      {label:'多給我一點時間',onChoose:()=>{help=true},reply:[line('sigma','好。你動完我再嫌你慢。')]},
      {label:'照原本的速度',reply:[line('sigma','很好。我連你眨眼都有計時。')]},
    ]
    say([
      line('sigma','跟我比。三聲都跟上，今天就還你。'),
      line('frog','我要是又贏了呢？','hero'),
      line('sigma','「又」拿掉。你從小到大就贏過那一次。'),
      guide,
    ],()=>challenge(help))
  })
  const home=rival.root.position.clone()
  rival.enabled=()=>!duet.active
  const stars=times.map((key,i)=>{
    const face=hours(i)
    const point=r.spot(key,'敲'+titles[i]+'碑',()=>{
      if(!r.has('promise')){r.notice('先去迎星臺。有人在等你回話。');return}
      const index=times.findIndex(k=>!r.has(k))
      if(index>=0&&index<i){g.audio.play('back');r.notice('先敲「'+titles[index]+'」碑。');return}
      const text:Line[]=[{...prose(titles[i]+'碑','「'+quotes[i]+'」','prop'),insert:[.83,1.961,4.043,0,1.343,0,44]}]
      g.audio.play('bell',0,1,.71+i*.265)
      if(i===2&&!r.has(key))text.push(
        line('frog','我記得。水冷得要命。他還在底下找另一支。','hero'),
        {...prose('明日碑','明天你先起床。弟弟還在睡。怎麼辦？','prop'),insert:[-.78,1.96,4.36,0,1.173,.13,44],choices:[
          {label:'叫他起床',reply:[prose('明日碑','你喊了聲「弟」。石縫裡冒出一根草。「抱歉，叫錯了。」','prop')]},
          {label:'讓他再睡五分鐘',onChoose:()=>r.mark('five'),reply:[prose('明日碑','石碑打了個呵欠。你也打了一個。','prop')]},
        ]},
        prose('東邊的圓盤','啟動子時盤，七秒內跑到午時盤站好。倒影會照原路退回去。','far'),
      )
      r.say(key,text,()=>{
        if(!r.has(key))r.award(key,26,'找回早晨　·　'+titles[i])
      })
    },face,undefined,1.61,2.94)
    point.root.rotation.y=0
    return face
  })

  const disk=[plate(true),plate(false)]
  const first=r.spot('first','啟動子時盤',()=>{
    const launch=(help=false)=>{
      g.camera.reset(heading(b.root.position,m.position))
      meter.start(m,help)
      g.audio.play('page')
      r.update()
    }
    if(near())return launch()
    if(!r.has('missed'))return launch()
    let help=false
    r.say('first',[{...prose('子時盤','跑到午時盤，留在圈裡。等倒影退回來，兩邊一起亮。要幾秒？','far'),choices:[
      {label:'給我十五秒',onChoose:()=>{help=true},reply:[prose('子時盤','十五秒。你慢慢跑。我不看。','prop')]},
      {label:'一樣七秒',reply:[prose('子時盤','七秒。你按掉這句就開始算。','prop')]},
    ]}],()=>launch(help))
  },disk[0],()=>ready()&&!meter.active&&!duet.active,.5,2.21)
  const b=r.spot('second','看午時盤',()=>r.notice('跑反了。先去西南邊啟動子時盤。'),disk[1],
    ()=>ready()&&!near()&&!meter.active,.51,2.39)
  first.label=near()?'再跑一次':'啟動子時盤'
  const reflection=spirit(createActor('frog'))
  reflection.root.visible=false
  r.root.add(reflection.root)
  for(const p of [first,b])g.camera.forget(p.root)
  const rehearsal=r.spot('mirror','讀觀星石',()=>r.notice('星圖上寫著「北方」跟「昨天」。你往北看了一下。'),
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
      f.signal('長針來了　·　跳過去或用停刻',1.88)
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
  const table=banquet(g)
  const feast=r.spot('feast','吃七年前約好的早餐',()=>celebrate(r,table),table,()=>r.complete,1.36,5.47)
  const stop=()=>{duet.active=false;r.mark('late');r.update();r.notice('回觀星石找他，再聽一次鐘聲。')}
  return {
    objective(){
      if(!r.has('promise'))return ['上山找那個跟你打招呼的人','sigma']
      const i=times.findIndex(k=>!r.has(k))
      if(i>=0)return ['照順序敲三座鐘碑　'+i+'/3',times[i]]
      if(meter.active){
        if(meter.recording)return ['跑進午時盤的圈裡，站好','second']
        if(meter.visible)return ['留在圈內，等待倒影退回子時盤','second']
      }
      if(!near())return ['去啟動子時盤','first']
      if(duet.active)return [duet.ready?'現在'+duet.name+'！':'等鐘響再'+duet.name+'　'+duet.progress+'/3']
      if(!r.joined('sigma'))return [r.has('duel')?'問他那一分鐘怎麼回事':'去東邊的觀星石找他比賽','sigma']
    },
    coda(){
      if(!r.has('meal'))return ['到曙光花庭吃早餐','feast']
    },
    event(a){duet.match(a)},
    step(dt){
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
              r.mark('missed');r.notice('少站了一邊。回子時盤重跑，到了午時盤別走開。')
              break
            case 'solved':{
              const best=r.state.times.clock??Infinity,now=Math.round(meter.crossing*1000)
              r.state.times.clock=Math.min(best,now)
              if(near())r.notice((now<best?'破紀錄　':'這次跑了　')+(now/1000).toFixed(2)+' 秒')
              else {
                r.award('both',56,'兩邊都亮了　·　你跟你')
                first.label='再跑一次'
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
          f.signal(duet.name+'！',duet.window)
        }else if(result==='out'){
          if(!duet.active){stop();return}
          f.signal('等鐘再響　·　'+duet.name,1.06);g.audio.play('back')
        }else if(result==='in'){
          g.audio.play('chime',0,.81,.91+.183*duet.progress)
          g.effects.burst('perfect',m.position,0,.81)
          if(duet.complete){r.mark('duel');r.update();response();return}
          f.signal('忍住　·　鐘響再'+duet.name,1.06)
        }
        if(result){r.refresh();g.status()}
      }
    },
    animate(t,dt){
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
      rehearsal.root.visible=!near()
      rival.root.position.copy(near()?rehearsal.root.position:home)
      rival.root.rotation.y=near()?-.71:Math.atan2(-front[0],9)
      stars.forEach((p,i)=>p.set(r.has(times[i])))
      feast.root.visible=r.defeated
      if(feast.root.visible)table.place()
      feast.label=r.has('meal')?'重看大家吃早餐':'吃七年前約好的早餐'
    },
    record(){
      return times.map((k,i)=>r.has(k)?'<div class="record"><h3>'+titles[i]+'碑</h3><p>'+quotes[i]+'</p></div>':'').join('')+
        (ready()?'<div class="record"><h3>你跟你</h3><p>從子時盤跑到午時盤，在圈裡等倒影退回起點。'+(r.state.times.clock?'最快　'+(r.state.times.clock/1000).toFixed(2)+' 秒':'')+'</p></div>':'')+
        (near()?'<div class="record"><h3>跟他比三聲</h3><p>鐘響、光圈變藍再動。三聲依序是'+signals.join('、')+'。</p></div>':'')+
        (r.has('meal')?'<div class="record"><h3>明日之書</h3><p>想再看一次早餐就去團圓臺。要開始新旅程＋，打開旅途手札。</p></div>':'')
    },
  }
}

export const chapter:Chapter={
  id:6,keepsake:timepiece,title:'我有揮手啊',start:'sigma',
  intro:[
    {...prose('第七章　｜　西格瑪神域','再一分鐘就天亮了。白河從頭頂流過去。','far'),view:[8.55,13.49,37.1,-9,11.73,-6.5,61]},
    // Let the first greeting show the palm holding up the elbow.
    {...line('sigma','早。喂。早。'),insert:[-1.59,1.47,3.87,.31,1.18,.12,40],detail:[2.37,.14,.66,.87]},
  ],
  boss:[
    prose('斷刻守衛','門上的長針脫離鐘面。這一分鐘，守衛每天都來打卡。','boss'),
    prose('小心長針','守衛暴怒後，長針會掃過廣場。跳過去，或叫西格瑪奶蛙用停刻。','boss'),
  ],
  outro:[
    prose('斷刻之印','齒輪空轉了一下。指針總算走過十二點。','prop'),
    line('frog','剛剛那一秒，有人聽到嗎？','hero'),
    prose('遠處','「有。你要吃熱的還是冷的？」','far'),
    {...prose('曙光花庭','天亮了。東邊的花庭多了一張長桌。「現在只剩冷的。」','far'),view:[6.3,10.48,-20,14,5.34,-30,49],detail:[3.415,-4.36,-.71,4.921]},
  ],
  memories:[
    '舊沙漏底下刻著「再一分鐘」。字都摸平了，剩下那一橫。',
    '信裡夾了白河的水草。「哥，找不到我就喊。我會先答『有』。等我走過去你再講。」',
    '鐘錶匠把多出來的一小時裝進便當盒。盒蓋寫著「留著睡回籠覺，請勿加熱」。',
  ],
  play:domain,
}
