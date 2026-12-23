import { ticket,refund } from '../../art/keepsakes/ticket.ts'
import * as T from 'three'
import { chest } from '../../art/town.ts'
import { grappleRing, mirror, pennants } from '../../art/sundial.ts'
import { dial } from '../../art/ritual.ts'
import { heading, TAU } from '../../engine/math.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'

const course=['run1','run2','run3']
const number=(ms:number)=>(ms/1000).toFixed(2)+' 秒'

function desert(r:Expedition):Story{
  const g=r.g,f=g.fight,m=g.motor,powers=g.party.powers
  const sun=()=>r.has('east')&&r.has('west')
  r.friend('powder',()=>{
    if(r.joined('powder'))return r.say('powder',[line('powder','牽星索收好了。你站遠一點，我要叉腰。')])
    if(sun())return r.say('powder',[
      line('powder','腳能動了。兩個太陽照出來的影子，一個站歪了。'),
      line('frog','你站多久了？','hero'),
      line('powder','三天吧。這裡一天有兩次黃昏。等一下，那可能是三年。'),
      line('powder','去斷橋南岸，站進金圈叫我。我用牽星索拉你過去。'),
    ],()=>r.recruit('powder'))
    r.say('powder',[
      line('powder','影子陷在沙裡，我腳拔不出來。你看左右有對齊嗎？'),
      line('frog','腳嗎？','hero'),
      line('powder','手肘。用兩面日鏡照淡影子。白珠進上面的金弧就按鏡扣。'),
    ],()=>{r.mark('shadow');r.update()})
  })
  const keys=['west','east']
  let clock=0
  const glasses=keys.map((id,i)=>{
    const art=mirror(i)
    const state={id,art,angle:Math.PI+i,miss:0}
    r.spot(id,'按下鏡扣',()=>{
      if(Math.cos(state.angle)>.917){
        g.audio.play('bell',0,.9,i?.875:1.31)
        g.effects.burst('portal',art.root.position,0,1.47,0xffdf82)
        r.award(id,17,i?'晨曦鏡照到西邊了':'夕照鏡照到東邊了')
      }else{
        state.miss++
        g.audio.play('back')
        r.notice('等白珠到頂端，鏡心一亮就按。')
      }
    },art,()=>!r.has(id),2.17,3.52)
    return state
  })
  const launch=dial(2.23,0xfbd965,8),target=grappleRing()
  const landing=r.spot('landing','摸摸金環',()=>r.notice('到斷橋南岸站進金圈，讓奶粉拉你過來。'),
    target,()=>!r.has('rope'),2.17)
  g.camera.forget(landing.root)
  launch.set(1)
  function sling(){
    if(powers.swinging)return
    if(!r.travelling('powder'))return r.notice('先在旅伴圖鑑選奶粉同行，再回橋頭。')
    g.camera.reset(0)
    g.party.cooldown=Math.min(g.party.cooldown,1.56)
    f.skillTime=Math.min(f.skillTime,1.56)
    powers.hook(landing.root.position,1,undefined,arrived=>{
      if(!arrived)return r.notice('繩子卡住了。站到金圈正中間再試。')
      g.party.gain(2,'powder')
      if(!r.has('rope'))r.award('rope',24,'過橋了，腳沒沾沙')
    })
  }
  r.spot('hook','拋出牽星索',sling,{root:new T.Group().add(launch.root),update:launch.update},()=>sun()&&!powers.swinging,.68,3.2)
  const shopComplete=()=>r.has('purse')&&r.has('ledger')
  r.friend('mouse',()=>{
    if(r.joined('mouse'))return r.say('mouse',[line('mouse','你先把手放下。每次你揮回來，我就忘了要收多少。')])
    if(!r.has('rope'))return r.say('mouse',[line('mouse','從斷橋那邊盪過來，幫我看招牌。站這裡我只看得到釘子。')])
    if(shopComplete())return r.say('mouse',[
      line('mouse','你訂了十八雙筷子。帳上寫付清，我只收到十七雙的錢。'),
      line('frog','那你還笑？','hero'),
      line('mouse','我在等你掏錢。'),
      {...line('mouse','啊，換我掏。錢袋裡有六十蛙幣，給你的工錢。'),choices:[
        {label:'各拿三十。',reply:[line('mouse','這三十我記在「禮物」喔。要打統編嗎？')],onChoose:()=>{
          if(!r.has('shared')){r.mark('shared');r.state.coins+=30}
        }},
        {label:'六十都幫我裝袋。',reply:[line('mouse','袋子也給你。拿的時候托一下底，會漏。')],onChoose:()=>{
          if(!r.has('paid')){r.mark('paid');r.state.coins+=60}
        }},
      ]},
    ],()=>{r.recruit('mouse');if(r.has('shared'))g.party.gain(5,'mouse')})
    r.say('mouse',[
      line('mouse','歡迎光臨。剛剛櫃檯後面有兩隻耳朵在動。那是我。'),
      line('mouse','我專賣失物。錢袋掉在北邊棗林，帳簿被風吹到西岸。'),
      line('frog','那你現在賣什麼？','hero'),
      line('mouse','你撿到什麼我就賣什麼。'),
    ],()=>{r.mark('shop');r.update()})
  })
  const cargo=['purse','ledger'].map(key=>{
    const isBag=key==='purse',item=chest(r.has(key))
    const point=r.spot(key,isBag?'取出錢袋':'翻開帳簿',()=>{
      r.say(key,[prose(isBag?'錢袋上有一層鹽':'流沙商隊　｜　最後一張訂單',
        isBag?'好重。袋口縫了兩排。奶鼠縫得很整齊，奶蛙縫到背面去了。':
        '「竹筷十八雙，送到白河源頭。沒人在就交給七年前的我。」簽名泡爛了。','prop')],()=>{
          r.award(key,13,isBag?'找到錢袋了':'帳簿裡夾了張訂單')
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
    const p=r.spot(k,'看旗號',()=>r.notice('從南邊沙坡出發，照順序過三道旗門。'),art,()=>false)
    g.camera.forget(p.root)
    return p
  })
  let running=false,index=0,ticks=0
  const start=()=>{
    g.party.powers.stopMotion()
    const p=r.get('bean').root.position
    const yaw=heading(p,flags[0].root.position)
    m.reset(p,yaw);g.camera.reset(heading(p,flags[2].root.position)-Math.PI)
    running=true;index=ticks=0
    powers.roll(yaw,0,9.5)
    const steer=g.input.gamepad?'左搖桿轉向':g.input.touch?(g.input.rightStick?'右側控制轉向':'左側控制轉向'):'A、D 轉向'
    f.signal('依序過三道旗門　·　'+steer,1.2)
    r.refresh();g.status()
  }
  const offer=()=>{
    if(!r.joined('mouse'))return r.say('bean',[line('bean','裁判還在茶棚找錢。去叫奶鼠來，我腳已經在跑了。')])
    const again=r.has('race')
    r.say('bean',[
      {...line('bean',again?'最快是 '+number(r.state.times.race)+'。這次幫我看一下，哪隻腳先到？':
        '我一滾就看到路、天、路、天。你轉彎，九秒內依序過三道旗門。'),choices:[
          {label:again?'再滾一趟':'好，我來轉彎。',reply:[],onChoose:()=>{launchRace=true}},
          {label:'我先認路。',reply:[line('bean','先往西，再往北彎。你看路就好。天我看過了。')]},
      ]},
    ],()=>{if(launchRace){launchRace=false;start()}})
  }
  let launchRace=false
  const coach=r.friend('bean',offer)
  coach.enabled=()=>!running&&!r.joined('bean')
  const chalk=dial(1.49,0xffba55)
  chalk.set(1)
  const reprise=r.spot('bean:race','挑戰沙坡紀錄',offer,{root:new T.Group().add(chalk.root),update:chalk.update},
    ()=>!running&&r.joined('bean'),.39)
  g.camera.forget(reprise.root)
  function end(won:boolean){
    running=false;powers.stopMotion()
    if(!won){
      const p=r.get('bean').root.position
      m.reset({x:p.x,z:p.z+1.91})
      g.camera.reset(Math.PI/2)
      r.notice('沒滾完。回起跑線再來一次。')
    }else{
      const ms=Math.round(ticks*1000/60)
      const best=!r.state.times.race||ms<r.state.times.race
      if(best)r.state.times.race=ms
      if(!r.has('race')){
        r.mark('race')
        r.recruit('bean')
      }
      f.signal('白沙速降　·　'+number(ms)+(best?'　新紀錄':''),3.96)
      if(ms<=3800)r.award('swift',40,'飛沙金牌')
      g.effects.burst('quest',m.position,0,1.76)
      g.audio.play('win')
    }
    r.update()
  }
  return {
    objective(){
      if(running)return ['白沙速降　旗門 '+index+'/3',course[index]]
      if(!r.has('shadow')&&!sun())return ['找腳卡住的奶粉','powder']
      if(!sun())return ['白珠進頂端金弧就按鏡扣　'+(r.has('west')||r.has('east')?1:0)+'/2',r.has('west')?'east':'west']
      if(!r.joined('powder'))return ['回去看奶粉能不能抬腳','powder']
      if(!r.has('rope'))return [r.travelling('powder')?'在斷橋南岸的金圈用牽星索':'邀奶粉同行，到斷橋南岸用牽星索','hook','powder']
      if(!r.has('shop'))return ['去綠洲茶棚找奶鼠','mouse']
      if(!r.has('purse'))return ['去北邊棗林撿錢袋','purse']
      if(!r.has('ledger'))return ['到西岸找帳簿','ledger']
      if(!r.joined('mouse'))return ['把錢袋和帳簿拿回茶棚給奶鼠','mouse']
      if(!r.joined('bean'))return ['找奶豆比白沙速降','bean']
    },
    step(dt){
      clock+=dt
      for(const s of glasses){
        // Slow the moving hand after misses. On the third try, hold it in the arc.
        if(r.has(s.id))continue
        s.angle=(s.angle+dt*(r.state.settings.reduced?1:1.72)/(1+s.miss*.62))%TAU
        if(s.miss>=3&&Math.cos(s.angle)>.917)s.angle=0
      }
      if(running){
        if(!powers.rolling)return end(false)
        const t=++ticks/60
        if(t>9)return end(false)
        if(ticks%15===0&&t>1.2)f.signal('旗門 '+index+' / 3　·　'+(9-t).toFixed(1)+' 秒',.38)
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
      for(const {item} of cargo)item.root.visible=r.has('shop')
      launch.root.visible=sun()
      coach.root.visible=!running&&(!r.joined('bean')||g.director.focus===coach.root)
      chalk.root.visible=r.joined('mouse')
      for(const [i,p] of flags.entries())p.root.visible=!running||i>=index
    },
    animate(_t,dt){
      if(g.director.focus===coach.root)coach.root.visible=true
      else if(r.joined('bean'))coach.root.visible=false
      for(const s of glasses)s.art.display(s.angle,r.has(s.id),r.get('powder').root.position,r.joined('powder'))
      for(const {key,item} of cargo)if(item.root.visible)item.animate(dt,r.has(key))
    },
    useSkill(role){
      if(role!=='powder'||r.range('hook')>3.51||!sun())return false
      sling()
      return true
    },
    record(){return r.has('race')?`<div class="record"><h3>白沙速降　·　${number(r.state.times.race)}</h3><p>${r.has('swift')?'飛沙金牌':'在 3.80 秒內滾完'}　回起跑線可以再滾。</p></div>`:''},
  }
}

export const chapter:Chapter={
  id:2,keepsake:ticket,title:'借過，踩到了',start:'powder',
  intro:[
    {...prose('第三章　｜　奶粉荒漠','風把腳印吹掉了。一排小影子還在走。有一個站得很開。','far'),view:[.34,10.18,31.21,0,7.25,10,58]},
    line('powder','借過。你踩到我影子的手肘了。'),
  ],
  boss:[
    prose('日蠍封印','日晷倒退一格。金紅色的蠍子從自己的影子裡爬出來。尾巴也出來了。','boss'),
    prose('流沙日蠍','紅線一亮就往旁邊閃。第二波沙浪會把你推走。','boss'),
  ],
  outro:[
    prose('日晷的刻縫','沙漏光了。裡面卡了一張銀船票。','prop'),
    line('frog','白河渡口，今天的早船。幾號靠窗啊？','hero'),
    prose('船票背面','乘客一位。七號、八號。「'+refund+'」','prop'),
    line('frog','那我坐七號。八號放早餐。','hero'),
    prose('沙底下','北風吹起一層沙。底下先響了一聲船笛，接著是整座城的水聲。','far'),
  ],
  memories:[
    '爐子裡沒香灰，塞滿揉成一團的收據。每張都寫「今天有空，回家吃飯」。有一張勾了外帶。',
    '合照裡有十七個人。畫家在旁邊留了一格給拍照的人。他還在叫大家往中間靠。',
    '兩個名字刻在一起。太陽一下山，金粉就把字填到只剩「回去」。底下有人刻「去哪」。',
  ],
  play:desert,
}
