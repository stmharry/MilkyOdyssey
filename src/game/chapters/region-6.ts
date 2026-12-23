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
  '他只肯寫哥哥的名字。寫在一雙筷子上，寫了兩遍。',
  '掉進水裡的是一雙筷子。跳進去的是我。把鐘撥停的，是他。',
  '明天哥哥說要比我早起。這次換我睡到自然醒。',
]
const signals=['跳躍','閃避','出拳']

function domain(r:Expedition):Story{
  const g=r.g,m=g.motor,f=g.fight
  const meter=new Relay(),duet=new Duet()
  const near=()=>r.has('both')
  const front=r.region.points.sigma
  const ready=()=>times.every(k=>r.has(k))
  const say=(words:Line[],done?:()=>void)=>r.say('sigma',words,done)
  const response=()=>{
    g.director.stage=new Mirror(rival.root,r.root)
    say([
      prose('靜下來的第三聲','第三聲響過。鏡子另一面的人，第一次沒有跟你做一樣的動作。','far'),
      line('sigma','哥。'),
      line('frog','你長高了。','hero'),
      line('sigma','你倒是一點都沒變。睡得好嗎？'),
      line('frog','……像睡了一分鐘。','hero'),
      line('sigma','當年你只把鐘撥停了一分鐘。夠我爬上岸，也夠你靠在鐘邊睡著。'),
      line('sigma','我怕你醒不過來，又把那一分鐘從頭放了一遍。'),
      line('frog','放了幾遍？','hero'),
      line('sigma','七年。'),
      line('sigma','每放一遍，就用掉一點明天。剩下的早晨褪了色，沿著河床往下流。'),
      line('sigma','我學著你的樣子回村求救。大家都出門找你，卻被不同的早晨沖散了。'),
      line('frog',r.state.flags.includes('faucet')?'奶蛋還把家裡的水龍頭都關了。':'只有奶蛋沒走。我枕著牠睡了一晚。','hero'),
      line('sigma',r.state.flags.includes('r1/forhim')?'那天，奶雞在山下喊我起床。我想，原來還有人會叫我。':'你們敲響村鐘的時候，我在山頂聽見了。剛好多出一聲。'),
      line('frog','你可以不用再撥了。','hero'),
      line('sigma','交給你了。鐘裡面還有一個傢伙，每分鐘都要打一次卡。'),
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
    f.signal('第一聲　·　準備跳躍',1.06)
  }
  const rival=r.friend('sigma',()=>{
    if(r.joined('sigma'))return say([line('sigma','停刻的時候，你還是能動。用那幾秒鐘反擊，或者，伸一個很長的懶腰。')])
    if(!r.has('promise'))return say([
      line('sigma','你慢了一聲。'),
      line('frog','我走了很遠。','hero'),
      line('sigma','我知道。山上看得很清楚。你在橋上還跌了一下。'),
      line('frog','你是誰？','hero'),
      line('sigma','這是你第七次說這句話了。先去西邊。把我們弄丟的三個早晨找回來。'),
      line('sigma','往昔、此刻、明日。記得從最小的那一聲開始。'),
    ],()=>{r.mark('promise');r.update()})
    if(!ready())return say([line('sigma','塔下的三面小鐘，寫著我們一起度過的日子。從往昔一路敲到明日。')])
    if(!near())return say([line('sigma','站上子時盤，啟動後跑到午時盤。待在那裡，等你的腳步走回原處。')])
    if(r.has('duel'))return response()
    const again=r.has('late')
    let help=false
    const guide:Line=line('sigma','等光圈縮到腳邊，聽見鐘聲再動。依次跳躍、閃避、出拳。慢了也沒關係。')
    if(again)guide.choices=[
      {label:'把鐘撥慢一點',onChoose:()=>{help=true},reply:[line('sigma','好。這次我陪你等。')]},
      {label:'照原來的速度',reply:[line('sigma','那麼，聽好。')]},
    ]
    say([
      line('sigma','你要是能接住三聲，我就把今天還給你。'),
      line('frog','又要跟你比賽？','hero'),
      line('sigma','小時候，你只贏過我一次。就是那一次。'),
      guide,
    ],()=>challenge(help))
  })
  const home=rival.root.position.clone()
  rival.enabled=()=>!duet.active
  const stars=times.map((key,i)=>{
    const face=hours(i)
    const point=r.spot(key,'敲響'+titles[i]+'碑',()=>{
      if(!r.has('promise')){r.notice('有人在迎星臺等你。');return}
      const index=times.findIndex(k=>!r.has(k))
      if(index>=0&&index<i){g.audio.play('back');r.notice('遠處傳來「'+titles[index]+'」的鐘聲。');return}
      const text:Line[]=[{...prose(titles[i]+'碑','「'+quotes[i]+'」','prop'),insert:[.83,1.961,4.043,0,1.343,0,44]}]
      g.audio.play('bell',0,1,.71+i*.265)
      if(i===2&&!r.has(key))text.push(
        line('frog','我記得那天的水有多冷。','hero'),
        {...prose('明日','如果還有明天，你最想做什麼？','prop'),insert:[-.78,1.96,4.36,0,1.173,.13,44],choices:[
          {label:'叫他起床。',reply:[prose('晨光','石縫裡長出一棵很矮的草，像剛睡醒。','prop')]},
          {label:'讓他再睡五分鐘。',onChoose:()=>r.mark('five'),reply:[prose('晨光','石頭很小聲地打了一個呵欠。','prop')]},
        ]},
        prose('東方的兩座圓盤','在子時盤留下腳步，跑向午時盤，站好。倒影會沿著你的腳步回去。','far'),
      )
      r.say(key,text,()=>{
        if(!r.has(key))r.award(key,26,'找回'+titles[i])
      })
    },face,undefined,1.61,2.94)
    point.root.rotation.y=0
    return face
  })

  const disk=[plate(true),plate(false)]
  const first=r.spot('first','留下腳步',()=>{
    const launch=(help=false)=>{
      g.camera.reset(heading(b.root.position,m.position))
      meter.start(m,help)
      g.audio.play('page')
      r.update()
    }
    if(near())return launch()
    if(!r.has('missed'))return launch()
    let help=false
    r.say('first',[{...prose('重走的腳步','在午時盤等倒影回到這裡，兩個圓盤同時亮起就好。','far'),choices:[
      {label:'請借我十五秒',onChoose:()=>{help=true},reply:[prose('星盤','慢一點。星星還不急著走。','prop')]},
      {label:'七秒就夠了',reply:[prose('星盤','計時從離開這句話開始。','prop')]},
    ]}],()=>launch(help))
  },disk[0],()=>ready()&&!meter.active&&!duet.active,.5,2.21)
  const b=r.spot('second','查看午時盤',()=>r.notice('先去西南方，在子時盤留下腳步。'),disk[1],
    ()=>ready()&&!near()&&!meter.active,.51,2.39)
  first.label=near()?'再走一次':'留下腳步'
  const reflection=spirit(createActor('frog'))
  reflection.root.visible=false
  r.root.add(reflection.root)
  for(const p of [first,b])g.camera.forget(p.root)
  const rehearsal=r.spot('mirror','查看觀星石',()=>r.notice('星圖上有兩個時間。一個在北方，一個在你的昨天。'),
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
      f.signal('跳針　·　跳過長針或施展停刻',1.88)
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
  const feast=r.spot('feast','赴七年前的約',()=>celebrate(r,table),table,()=>r.complete,1.36,5.47)
  const stop=()=>{duet.active=false;r.mark('late');r.update();r.notice('回到觀星石旁，再聽一次。')}
  return {
    objective(){
      if(!r.has('promise'))return ['去見山巔上的那個人','sigma']
      const i=times.findIndex(k=>!r.has(k))
      if(i>=0)return ['依序敲響三世鐘碑　'+i+'/3',times[i]]
      if(meter.active){
        if(meter.recording)return ['跑到午時盤，站在圓圈裡','second']
        if(meter.visible)return ['站穩，等待倒影回到子時盤','second']
      }
      if(!near())return ['在子時盤留下腳步','first']
      if(duet.active)return [duet.ready?'現在'+duet.name+'！':'聽到鐘聲再'+duet.name+'　'+duet.progress+'/3']
      if(!r.joined('sigma'))return [r.has('duel')?'聽他說完那一分鐘':'去東邊的觀星石赴約','sigma']
    },
    coda(){
      if(!r.has('meal'))return ['到曙光花庭和大家吃早飯','feast']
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
              r.mark('missed');r.notice('兩個人得同時在場。回子時盤再走一次。')
              break
            case 'solved':{
              const best=r.state.times.clock??Infinity,now=Math.round(meter.crossing*1000)
              r.state.times.clock=Math.min(best,now)
              if(near())r.notice((now<best?'新紀錄　':'合時　')+(now/1000).toFixed(2)+' 秒')
              else {
                r.award('both',56,'合時　·　兩人的腳步')
                first.label='再走一次'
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
          f.signal('再試一次　·　'+duet.name,1.06);g.audio.play('back')
        }else if(result==='in'){
          g.audio.play('chime',0,.81,.91+.183*duet.progress)
          g.effects.burst('perfect',m.position,0,.81)
          if(duet.complete){r.mark('duel');r.update();response();return}
          f.signal('下一聲　·　'+duet.name,1.06)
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
      feast.label=r.has('meal')?'重溫團圓早飯':'赴七年前的約'
    },
    record(){
      return times.map((k,i)=>r.has(k)?'<div class="record"><h3>'+titles[i]+'碑</h3><p>'+quotes[i]+'</p></div>':'').join('')+
        (ready()?'<div class="record"><h3>兩人的腳步</h3><p>從子時盤跑到午時盤，留在圈內等待倒影走回去。'+(r.state.times.clock?'最佳紀錄　'+(r.state.times.clock/1000).toFixed(2)+' 秒':'')+'</p></div>':'')+
        (near()?'<div class="record"><h3>三聲之約</h3><p>鐘聲響，光圈變藍時，依次'+signals.join('、')+'。</p></div>':'')+
        (r.has('meal')?'<div class="record"><h3>明日之書</h3><p>到團圓臺重溫早飯，或在旅途手札開始新旅程＋。</p></div>':'')
    },
  }
}

export const chapter:Chapter={
  id:6,keepsake:timepiece,title:'你慢了一聲',start:'sigma',
  intro:[
    {...prose('第七章　｜　西格瑪神域','天亮前的最後一分鐘。白河在頭頂流過。','far'),view:[8.55,13.49,37.1,-9,11.73,-6.5,61]},
    line('sigma','早。'),
  ],
  boss:[
    prose('斷刻守衛','門上的長針離開了鐘面。它每天都等在相同的一分鐘。','boss'),
    prose('最後一班','暴怒後，長針會掃過廣場。跳過去，或用西格瑪奶蛙的停刻爭取時間。','boss'),
  ],
  outro:[
    prose('斷刻之印','齒輪空轉了一下。指針走過了十二點。','prop'),
    line('frog','剛才那一秒，有人聽見嗎？','hero'),
    prose('從遠處傳來的聲音','「有人聽見了。飯要涼了。」','far'),
    {...prose('曙光花庭','第一縷陽光落在東邊的花庭。那裡多了一張長桌。','far'),view:[6.3,10.48,-20,14,5.34,-30,49],detail:[3.415,-4.36,-.71,4.921]},
  ],
  memories:[
    '一個舊沙漏。底下的字被手指磨得很淺：「我只想多留一分鐘。」',
    '「哥，找不到我，就叫一聲。我會先答應，再慢慢走過去。」信封裡有一片白河的水草。',
    '鐘錶匠把多出的那一小時裝進便當盒。上面寫著「留著睡回籠覺」。',
  ],
  play:domain,
}
