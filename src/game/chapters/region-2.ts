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
    if(r.joined('powder'))return r.say('powder',[line('powder','牽星索的第一課，別把尾端綁在仙人掌上。我說的是自己的尾端。')])
    if(sun())return r.say('powder',[
      line('powder','好。兩個太陽，一個照路，一個曬衣服。'),
      line('frog','你來這裡多久了？','hero'),
      line('powder','三天。或者三年。這裡黃昏有兩次，我記帳記亂了。'),
      line('powder','到斷橋的金圈裡，叫我支援。你只管往前看，繩子交給我。'),
    ],()=>r.recruit('powder'))
    r.say('powder',[
      line('powder','別踩我的影子。它還套在沙裡，剛才我差點跟著它沉下去。'),
      line('frog','要把它挖出來嗎？','hero'),
      line('powder','用那兩面日鏡。等白珠走到上方的金弧裡，再按下鏡扣。影子被照淡，我就能抬腳了。'),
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
        r.award(id,17,i?'晨曦向西':'夕照向東')
      }else{
        state.miss++
        g.audio.play('back')
        r.notice('等白珠轉到最上方，鏡心發亮時按下。')
      }
    },art,()=>!r.has(id),2.17,3.52)
    return state
  })
  const launch=dial(2.23,0xfbd965,8),target=grappleRing()
  const landing=r.spot('landing','摸摸金環',()=>r.notice('從斷橋南岸的金圈出發，奶粉能把你拉上來。'),
    target,()=>!r.has('rope'),2.17)
  g.camera.forget(landing.root)
  launch.set(1)
  function sling(){
    if(powers.swinging)return
    if(!r.travelling('powder'))return r.notice('從旅伴圖鑑選奶粉同行，再回到橋頭。')
    g.camera.reset(0)
    g.party.cooldown=Math.min(g.party.cooldown,1.56)
    f.skillTime=Math.min(f.skillTime,1.56)
    powers.hook(landing.root.position,1,undefined,arrived=>{
      if(!arrived)return r.notice('索線被擋住了。試試從金圈正中央起飛。')
      g.party.gain(2,'powder')
      if(!r.has('rope'))r.award('rope',24,'一線過沙海')
    })
  }
  r.spot('hook','拋出牽星索',sling,{root:new T.Group().add(launch.root),update:launch.update},()=>sun()&&!powers.swinging,.68,3.2)
  const shopComplete=()=>r.has('purse')&&r.has('ledger')
  r.friend('mouse',()=>{
    if(r.joined('mouse'))return r.say('mouse',[line('mouse','今天只收現金。昨天的我已經收過明天的錢了。')])
    if(!r.has('rope'))return r.say('mouse',[line('mouse','我只和從天上來的人做生意。不然這塊招牌白搭得這麼高了。')])
    if(shopComplete())return r.say('mouse',[
      line('mouse','奇怪。帳上說我收了你十八副筷子的錢，手裡卻只有十七份。'),
      line('frog','少一份，你還挺高興？','hero'),
      line('mouse','欠我的人，總得回來一趟。'),
      {...line('mouse','錢袋裡的六十蛙幣，是你的酬勞。'),choices:[
        {label:'一人一半。',reply:[line('mouse','等等，這筆我要記在哪裡？……啊，禮物。')],onChoose:()=>{
          if(!r.has('shared')){r.mark('shared');r.state.coins+=30}
        }},
        {label:'幫我包起來。',reply:[line('mouse','連錢袋一起拿走吧。這個口袋太容易漏東西。')],onChoose:()=>{
          if(!r.has('paid')){r.mark('paid');r.state.coins+=60}
        }},
      ]},
    ],()=>{r.recruit('mouse');if(r.has('shared'))g.party.gain(5,'mouse')})
    r.say('mouse',[
      line('mouse','我在綠洲裡開了一家店，專賣失而復得的東西。'),
      line('mouse','現在只差一只錢袋，一本帳簿。錢袋落在北邊的棗林，簿子被風吹去西岸了。'),
      line('frog','那店裡還剩下什麼？','hero'),
      line('mouse','失主。'),
    ],()=>{r.mark('shop');r.update()})
  })
  const cargo=['purse','ledger'].map(key=>{
    const isBag=key==='purse',item=chest(r.has(key))
    const point=r.spot(key,isBag?'取出錢袋':'翻開帳簿',()=>{
      r.say(key,[prose(isBag?'結了鹽的錢袋':'流沙商隊　｜　最後一筆',
        isBag?'摸起來沉甸甸的。袋口多縫了一層，針腳是奶鼠的，潦草的是奶蛙的。':
        '「訂十八副竹筷。送往白河源頭。若收件人不在，交給七年前的我。」底下的簽名被水泡開了。','prop')],()=>{
          r.award(key,13,isBag?'錢袋在手':'帳目有疑')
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
    const p=r.spot(k,'看旗號',()=>r.notice('由南邊的沙坡起跑，依序穿過一、二、三面旗。'),art,()=>false)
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
    f.signal('穿過三道旗門　·　'+steer,1.2)
    r.refresh();g.status()
  }
  const offer=()=>{
    if(!r.joined('mouse'))return r.say('bean',[line('bean','裁判還躲在茶棚裡找錢。請你去叫牠一下。')])
    const again=r.has('race')
    r.say('bean',[
      {...line('bean',again?'上次的紀錄是 '+number(r.state.times.race)+'。腳底還癢嗎？':
        '我在教沙丘怎麼下坡。你來示範。順著小路轉向，九秒內穿過三道旗門。'),choices:[
          {label:again?'再滾一次':'借我滾一下。',reply:[],onChoose:()=>{launchRace=true}},
          {label:'先看看路。',reply:[line('bean','小路先往西，再往北彎。走過去也行，不過那樣不叫滾。')]},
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
      r.notice('滾到場外了。從起跑線隨時再試。')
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
      if(!r.has('shadow')&&!sun())return ['找到被影子纏住的奶粉','powder']
      if(!sun())return ['白珠進入頂端金弧時扣住日鏡　'+(r.has('west')||r.has('east')?1:0)+'/2',r.has('west')?'east':'west']
      if(!r.joined('powder'))return ['把影子還給奶粉','powder']
      if(!r.has('rope'))return [r.travelling('powder')?'在斷橋南岸用奶粉的牽星索':'邀奶粉同行，飛索渡橋','hook','powder']
      if(!r.has('shop'))return ['拜訪綠洲茶棚裡的奶鼠','mouse']
      if(!r.has('purse'))return ['在棗林裡找回錢袋','purse']
      if(!r.has('ledger'))return ['找出西岸的帳簿','ledger']
      if(!r.joined('mouse'))return ['帶著錢袋和帳簿回茶棚','mouse']
      if(!r.joined('bean'))return ['找奶豆挑戰白沙速降','bean']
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
    record(){return r.has('race')?`<div class="record"><h3>白沙速降　·　${number(r.state.times.race)}</h3><p>${r.has('swift')?'飛沙金牌':'挑戰 3.80 秒內完賽'}　回起跑線可以重跑。</p></div>`:''},
  }
}

export const chapter:Chapter={
  id:2,keepsake:ticket,title:'借來的影子',start:'powder',
  intro:[
    {...prose('第三章　｜　奶粉荒漠','這裡的風一吹，腳印就沒了。只有一排小小的影子，還在往前走。','far'),view:[.34,10.18,31.21,0,7.25,10,58]},
    line('powder','站住。踩到我的了。'),
  ],
  boss:[
    prose('日蠍封印','石臺上的日晷往回走了一格。一隻赤金色的蠍子，從自己的影子裡爬了出來。','boss'),
    prose('流沙日蠍','直線的紅光亮起時往兩側閃避。第二次掀起的沙浪會帶著人走。','boss'),
  ],
  outro:[
    prose('逆行的日晷','沙從刻縫裡漏光了，露出一枚銀亮的船票。','prop'),
    line('frog','白河渡口。今天的船。','hero'),
    prose('船票背面','兩個座號，一個乘客。備註欄寫著「'+refund+'」','prop'),
    line('frog','那另一個座位，不就一直空著？','hero'),
    prose('北風','風捲起砂。砂底傳來一聲船笛，接著是一座城的水聲。','far'),
  ],
  memories:[
    '爐子沒有香灰，只有一堆揉皺的風乾收據。每一張都寫著「今天有空，回家吃飯」。',
    '這是一幅十七人合照。畫家在邊上留了一道空白，說是等拍照的人入席。',
    '有兩個名字被刻在一起。太陽落下時，凹進去的筆畫會填滿金色的粉末，讀起來便只剩「回去」。',
  ],
  play:desert,
}
