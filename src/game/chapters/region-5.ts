import { upstream } from '../../art/keepsakes/upstream.ts'
import { bedside } from '../../art/keepsakes/bedside.ts'
import { basin, heart, ingredient, kettle, rot, trapCircle } from '../../art/apothecary.ts'
import { glow } from '../dew.ts'
import { clamp, distance } from '../../engine/math.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'

const herbs=['root','sprig','dewfall']
const ingredients=['老桑根','日照葉','清晨露']
const recipe='根先落土，葉再向陽，露只准在最後一刻落下。'
const slots=['copper','green','gold']
const mirrors=['real','fake']
const count=(r:Expedition,keys:string[])=>keys.filter(k=>r.has(k)).length

function orchard(r:Expedition):Story{
  const g=r.g,m=g.motor,f=g.fight,powers=g.party.powers
  const current=upstream()
  current.river.position.copy(r.get('next').root.position)
  r.root.add(current.river)
  const ready=()=>count(r,herbs)===3
  const poured=()=>count(r,slots)
  const healed=()=>r.has('purified')
  const remembered=r.state.flags.includes('r4/table')
  const finished=()=>r.has('gold')
  r.friend('soy',()=>{
    if(r.joined('soy'))return r.say('soy',[line('soy','百味釜裡的霧能令敵人中毒，卻能讓你回復體力。怎麼分的？靠交情。')])
    if(finished())return r.say('soy',[
      line('soy','成了。這碗藥是給河流的，先讓我嘗一口。'),
      line('frog','河裡不是牛奶。那是什麼？','hero'),
      line('soy','失去顏色的早晨。一個人把日子煮了又煮，希望留住同一天。'),
      line('soy','你去東邊找奶茶。我去拿第二隻碗，萬一河流很渴。'),
    ],()=>r.recruit('soy'))
    if(ready())return r.say('soy',[line('soy',recipe),line('soy','銅釜會告訴你對不對。上一個人放錯了順序，它整整打了三天嗝。')])
    r.say('soy',[
      line('soy','歡迎光臨。今天只看河，不看人。'),
      line('frog','是我家門前那條。','hero'),
      line('soy','有病歷。發白，逆流，反覆說夢話。你去西邊採老桑根、日照葉、清晨露。'),
      line('soy',recipe),
    ],()=>{r.mark('doctor');r.update()})
  })
  const plants=herbs.map((id,i)=>{
    const plant=ingredient(i)
    r.spot(id,'採集'+ingredients[i],()=>{
      g.audio.play('chime',0,1,.8+i*.24)
      r.award(id,15,ingredients[i]+'　·　收入藥袋')
    },plant,()=>r.has('doctor')&&!r.has(id),1.58)
    return plant
  })
  const cauldron=kettle()
  r.spot('vat','調製河水的藥',()=>{
    if(finished()){
      powers.brew(r.get('vat').root.position,5.22,5.18)
      r.notice('留一口給河。')
      return
    }
    const i=poured()
    let chosen=-1
    const choices=[1,2,0].filter(j=>j>=i).map(j=>({
      label:ingredients[j],
      onChoose:()=>{chosen=j},
      reply:[prose('百味釜',j===i?['銅釜沉了下去。第一盞小燈亮了。','葉片在水面上打了個滾，空氣裡有初夏的味道。','露水剛好落在葉尖。鍋裡冒出一朵嫩綠的雲。'][i]:
        '鍋底傳來一聲短促的嗝。材料原封不動地跳回藥袋裡。','prop')],
    }))
    r.say('vat',[{...prose('第'+(i+1)+'味　｜　百味釜',recipe,'prop'),choices,insert:[1.84,2.39,3.01,0,1.18,0,43]}],()=>{
      if(chosen!==i){g.audio.play('back');return}
      g.effects.burst('heal',r.get('vat').root.position,0,1.02,0xddff93)
      r.award(slots[i],8,'入釜　·　'+ingredients[i])
    })
  },cauldron,()=>ready(),1.23,2.49)

  r.friend('tea',()=>{
    if(r.joined('tea'))return r.say('tea',[line('tea','留下倒影，自己先走。等敵人發現你不在，茶已經涼了。')])
    if(!r.joined('soy'))return r.say('tea',[line('tea','西邊那位藥師在等你。牠在我這裡欠了七杯茶，別忘記提醒牠。')])
    if(count(r,mirrors)<2)return r.say('tea',[
      line('tea','一杯茶，兩個倒影。請問，哪個是我的？'),
      line('frog','你不能直接低頭看嗎？','hero'),
      line('tea','我低頭了。另一個先低頭了。'),
      line('tea','去兩座潭邊看杯耳。真正的倒影，杯耳和杯子在同一側。'),
    ],()=>{r.mark('twins');r.update()})
    let correct=false
    const mark=[
      prose('雙鏡潭','哪座潭留下真正的倒影？','speaker'),
      line('tea','另一座潭在自己喝茶。水面每年都低一點。'),
      line('tea','我教你個戲法。帶我到北邊的金圈裡，呼喚我留下分身，自己跑出圈外。'),
      line('tea','讓火粉繞著分身飛一會兒。我們要借兩粒，替那朵棘心花照路。'),
    ]
    r.say('tea',[{...mark[0],choices:[
      {label:'惑影潭',reply:[line('tea','那座的杯耳跑到另一側去了。杯子很害羞，只肯在水裡換手。')]},
      {label:'映月潭',onChoose:()=>{correct=true},reply:mark.slice(1)},
    ]}],()=>{if(correct)r.recruit('tea')})
  })
  mirrors.forEach((id,i)=>{
    const pool=basin(i===1)
    r.spot(id,'端詳'+(i?'惑影潭':'映月潭'),()=>{
      const name=i?'惑影潭':'映月潭'
      r.say(id,[{...prose(name,i?'上面的杯耳在右邊，水裡的卻換到了左邊。它自己抿了一口。':'杯子往哪一邊偏，水面下的杯耳也跟著偏向那一邊。','prop'),insert:[.014,1.749,3.73,0,1.233,.035,44]}],
        ()=>r.award(id,12,name+'　·　看見杯耳'))
    },pool,()=>r.has('twins')&&!r.joined('tea'),1.44,3.34)
  })
  const circle=trapCircle()
  const pad=r.spot('lure','查看火粉',()=>r.notice('在圈裡施放奶茶的空杯戲，再跑到圈外。'),circle,()=>r.joined('tea')&&!r.has('pollen'),.74,2.78)
  const target=pad.root.position
  g.camera.forget(pad.root)
  const motes=Array.from({length:7},()=>{
    const mote=glow(0xff8e3a,.91)
    r.root.add(mote)
    return mote
  })
  let pollen=0,waiting=false
  const flower=heart(remembered)
  const seed=r.spot('heart','查看棘心花',()=>r.notice('在花的身旁施展豆奶的百味釜。讓藥霧籠罩花心。'),
    flower,()=>r.has('pollen')&&!healed(),1.87,3.21)
  let healing=0
  const scars=Array.from({length:3},()=>{
    const mark=rot()
    r.root.add(mark.root)
    return mark
  })
  let blight=0
  const phase=(i:number)=>blight-2.76-.48*i
  const centered=()=>!!f.lure&&distance(f.lure,target)<2.83
  const fragrance=()=>!!powers.elixir&&distance(powers.elixir,seed.root.position)<4.6
  return {
    objective(){
      if(!r.has('doctor'))return ['拜訪藥棚裡的豆奶','soy']
      if(!ready())return ['採齊河流的藥材　'+count(r,herbs)+'/3',['sprig','root','dewfall'].find(k=>!r.has(k))]
      if(!finished())return ['按順序把藥材放進銅釜　'+poured()+'/3','vat']
      if(!r.joined('soy'))return ['拿藥給豆奶過目','soy']
      if(!r.has('twins'))return ['到東邊找奶茶','tea']
      const pond=mirrors.find(id=>!r.has(id))
      if(pond)return ['觀察兩座潭裡的杯耳　'+count(r,mirrors)+'/2',pond]
      if(!r.joined('tea'))return ['告訴奶茶哪個倒影是真的','tea']
      if(!r.has('pollen')){
        if(!r.travelling('tea'))return ['邀奶茶同行，施展空杯戲','lure','tea']
        if(centered())return ['離開金圈，讓分身吸引火粉','lure']
        return ['在金圈裡施展奶茶的空杯戲','lure']
      }
      if(!healed()){
        if(fragrance())return ['讓藥霧滲入花心','heart']
        return [!r.travelling('soy')?'邀豆奶同行，帶藥去花心':'在棘心花旁施展百味釜','heart','soy']
      }
    },
    step(dt){
      if(r.joined('tea')&&!r.has('pollen')){
        const inside=centered()
        if(inside!==waiting){waiting=inside;r.refresh();g.status()}
        pollen=inside&&r.range('lure')>3.62?pollen+dt:0
        if(pollen>=1.46){
          g.effects.burst('petals',target,0,1.71,0xffac48)
          r.award('pollen',33,'杯中花火　·　火粉入手')
        }
      }
      if(r.has('pollen')&&!healed()){
        const old=healing>0
        healing=fragrance()?healing+dt:0
        if(old!==(healing>0)){r.refresh();g.status()}
        if(healing>=1.96){
          g.effects.burst('petals',seed.root.position,0,2.4,0xffb84a)
          flower.set(true)
          r.say('heart',[
            {...prose('棘心花','花瓣向外翻開。裡面有一張被露水打濕的紙。','prop'),insert:[.85,3.471,3.328,0,2.19,.07,46]},
            {...prose('落在花裡的回郵',remembered?'那是你畫的桌子。門邊的椅子上，多了一個很小的人。':'「我醒了」下面多了一行字。「聽到了。我也快醒了。」','prop'),insert:[.32,3.415,2.287,0,2.597,.4,39]},
            line('frog','弟弟，天已經亮了。','hero'),
          ],()=>r.award('purified',44,'棘心花　·　初開'))
        }
      }
      const boss=f.boss
      if(boss?.alive&&boss.phase===2&&boss.state!=='rage'){
        blight+=dt
        if(blight-dt<2.76&&blight>=2.76){
          f.signal('毒蕊　·　離開紅圈或站進藥霧',1.78)
          g.audio.play('charge')
          const a=Math.atan2(m.position.x-boss.position.x,m.position.z-boss.position.z)
          const c=r.region.arena.center
          for(const [i,v] of scars.entries()){
            const k=(i===0?0:i===1?-1:1)*4.62
            v.root.position.set(clamp(m.position.x+Math.cos(a)*k,c.x-8,c.x+8),
              g.world.land.floor(c.x,c.z)+.17,clamp(m.position.z-Math.sin(a)*k,c.z-8,c.z+8))
          }
        }
        for(const [i,scar] of scars.entries()){
          const mark=phase(i)
          if(mark<1.41||mark-dt>=1.41)continue
          const at=scar.root.position
          g.effects.burst('fire',at,0,1.39,0xff467a)
          if(distance(at,m.position)<3.31&&(!powers.elixir||distance(m.position,powers.elixir)>4.94))f.hurt(boss,13)
        }
        if(blight>=6.37)blight=0
      }else blight=0
    },
    refresh(){
      current.river.visible=r.defeated||r.complete
      plants.forEach((p,i)=>p.root.visible=!r.has(herbs[i]))
      cauldron.set(poured())
      circle.root.visible=r.joined('tea')&&!r.has('pollen')
      flower.set(healed())
    },
    animate(t){
      if(current.river.visible)current.update(g.saveData.settings.reduced?2.682:t)
      for(const [i,s] of scars.entries()){
        const u=phase(i)/1.41
        s.root.visible=u>=0&&u<=1
        if(s.root.visible)s.update(t,u)
      }
      circle.ring.set(pollen/1.46)
      motes.forEach((v,i)=>{
        v.visible=circle.root.visible
        if(!v.visible)return
        const a=t*1.83+.898*i,d=waiting?1.12:2.56
        v.position.set(target.x+Math.sin(a)*d,target.y+1.13+.49*Math.sin(a*2.61),target.z+Math.cos(a)*d)
      })
    },
    record(){
      const list=ingredients.map((h,i)=>(r.has(herbs[i])?'● ':'○ ')+h).join('　')
      const fact=r.has('doctor')?'<div class="record"><h3>河流的處方</h3><p>'+recipe+'</p><p>'+list+'</p></div>':''
      return fact+(r.has('twins')?'<div class="record"><h3>杯耳</h3><p>真正的倒影和茶杯的杯耳在同一側。'+
        (r.has('real')?'映月潭的杯耳同側。':'')+(r.has('fake')?'惑影潭的杯耳相反。':'')+'</p></div>':'')
    },
  }
}

export const chapter:Chapter={
  id:5,keepsake:bedside,title:'河流的病歷',start:'soy',
  intro:[
    {...prose('第六章　｜　腐化之地','天色停在傍晚。枝頭果子一夜之間熟了七次，沒有人敢摘。','far'),view:[1.7,7.7,31,-4,4.2,-12,54]},
    line('soy','把你的河放在這邊。排隊的時候，麻煩牽好牠。'),
  ],
  boss:[
    prose('魔蘭封印','花苞裂開，裡面有一條很小的河，白得發亮。','boss'),
    prose('噬夢魔蘭','暴怒時會連續開出三朵毒蕊。離開紅圈，或待在百味釜的藥霧裡。','boss'),
  ],
  outro:[
    prose('一截燒焦的木牌','河流是從早晨流出來的。木牌原來掛在最早醒來的人床頭。','prop'),
    line('frog','我當時說，明天要換我先起來。','hero'),
    prose('木牌背面','「那我就等你。等到你醒來，再一起把今天過完。」','prop'),
    line('frog','七年。你還在等我。','hero'),
    {...prose('燼風隘口','穿過那扇門，河水沿著天空往上流。','far'),view:[-20.4,7.818,-19.54,-24.824,9.081,-33.7,64],detail:[19.115,-21.56,-4.72,1.92]},
  ],
  memories:[
    '第一張藥方寫著：「河水失眠。忌反覆想起同一個人。」第二張只多兩個字，「無效」。',
    '奶茶在籃子底下放了一隻空杯子。每次有人來訪，先給對方倒一碗自己的倒影，讓他記得回去的路。',
    '「種子一直以為自己是太陽。等到發芽才發現，太陽在另一頭等它。」字跡跟床頭的木牌一樣。',
  ],
  play:orchard,
}
