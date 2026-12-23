import { upstream } from '../../art/keepsakes/upstream.ts'
import { bedside } from '../../art/keepsakes/bedside.ts'
import { basin, heart, ingredient, kettle, rot, trapCircle } from '../../art/apothecary.ts'
import { glow } from '../dew.ts'
import { clamp, distance } from '../../engine/math.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'

const herbs=['root','sprig','dewfall']
const ingredients=['老桑根','日照葉','清晨露']
const recipe='先放老桑根，再放日照葉。清晨露最後加。'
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
    if(r.joined('soy'))return r.say('soy',[line('soy','百味釜的藥霧能幫你補血，敵人吸了會中毒。碗放著，我洗。')])
    if(finished())return r.say('soy',[
      line('soy','這碗給河喝。我先試一口。你幫我看碗有沒有拿平。'),
      line('frog','河裡白白的不是牛奶？那是什麼？','hero'),
      line('soy','是早上。有人想一直過同一天，把早上煮到褪色了。'),
      line('soy','你去東邊找奶茶。我再拿個碗。這碗我喝過了。'),
    ],()=>r.recruit('soy'))
    if(ready())return r.say('soy',[line('soy',recipe),line('soy','順序錯了，銅釜會打嗝。上次打了三天。我拍了它三天的背。')])
    r.say('soy',[
      line('soy','今天只看河。哪一條？'),
      line('frog','我家門口那條。牠自己流來的。','hero'),
      line('soy','白河啊。發白、倒流、一直說夢話。去西邊採這三樣。'),
      line('soy',recipe),
    ],()=>{r.mark('doctor');r.update()})
  })
  const plants=herbs.map((id,i)=>{
    const plant=ingredient(i)
    r.spot(id,'採'+ingredients[i],()=>{
      g.audio.play('chime',0,1,.8+i*.24)
      r.award(id,15,ingredients[i]+'　·　放進藥袋了')
    },plant,()=>r.has('doctor')&&!r.has(id),1.58)
    return plant
  })
  const cauldron=kettle()
  r.spot('vat','幫白河煮藥',()=>{
    if(finished()){
      powers.brew(r.get('vat').root.position,5.22,5.18)
      r.notice('給河留一口。碗要還。')
      return
    }
    const i=poured()
    let chosen=-1
    const choices=[1,2,0].filter(j=>j>=i).map(j=>({
      label:ingredients[j],
      onChoose:()=>{chosen=j},
      reply:[prose('百味釜',j===i?['銅釜往下一沉。第一盞燈亮了。','葉子在水面翻了個身。又翻回去。','露水滴在葉尖，鍋裡冒出一團綠霧。'][i]:
        '嗝。順序錯了。藥材自己跳回袋子裡了。','prop')],
    }))
    r.say('vat',[{...prose('第'+(i+1)+'味　｜　百味釜',recipe,'prop'),choices,insert:[1.84,2.39,3.01,0,1.18,0,43]}],()=>{
      if(chosen!==i){g.audio.play('back');return}
      g.effects.burst('heal',r.get('vat').root.position,0,1.02,0xddff93)
      r.award(slots[i],8,'放進銅釜　·　'+ingredients[i])
    })
  },cauldron,()=>ready(),1.23,2.49)

  r.friend('tea',()=>{
    if(r.joined('tea'))return r.say('tea',[line('tea','放個分身引開敵人，你先走。有人來收錢也一樣。')])
    if(!r.joined('soy'))return r.say('tea',[line('tea','先去西邊找豆奶。幫我提醒一下，還欠七杯茶錢。我有數。')])
    if(count(r,mirrors)<2)return r.say('tea',[
      line('tea','兩座潭裡都有我的倒影。剛剛有一個喝了茶。'),
      line('frog','你嘴邊有。','hero'),
      line('tea','你看水裡就好。'),
      line('tea','去兩座潭看杯耳。水上水下都在同一邊，才是我的倒影。'),
    ],()=>{r.mark('twins');r.update()})
    let correct=false
    const mark=[
      prose('雙鏡潭','哪座潭裡的倒影是真的？','speaker'),
      line('tea','對。另一潭自己會喝，水位一年比一年低。那杯算它的。'),
      line('tea','帶我去北邊的金圈。進圈用空杯戲，留下分身。你跑出去。'),
      line('tea','在外面等一下。讓火粉繞著分身飛。借兩粒去照棘心花。'),
    ]
    r.say('tea',[{...mark[0],choices:[
      {label:'惑影潭',reply:[line('tea','那邊的杯耳反了。再選一次。我先擦一下嘴。')]},
      {label:'映月潭',onChoose:()=>{correct=true},reply:mark.slice(1)},
    ]}],()=>{if(correct)r.recruit('tea')})
  })
  mirrors.forEach((id,i)=>{
    const pool=basin(i===1)
    r.spot(id,'看'+(i?'惑影潭':'映月潭'),()=>{
      const name=i?'惑影潭':'映月潭'
      r.say(id,[{...prose(name,i?'水上的杯耳在右邊，水裡的在左邊。底下那杯自己喝了一口。':'杯子晃來晃去。看了好久，兩個杯耳都在右邊。','prop'),insert:[.014,1.749,3.73,0,1.233,.035,44]}],
        ()=>r.award(id,12,name+'　·　看清楚杯耳了'))
    },pool,()=>r.has('twins')&&!r.joined('tea'),1.44,3.34)
  })
  const circle=trapCircle()
  const pad=r.spot('lure','查看火粉',()=>r.notice('在金圈裡用奶茶的空杯戲。跑出圈外等一下。'),circle,()=>r.joined('tea')&&!r.has('pollen'),.74,2.78)
  const target=pad.root.position
  g.camera.forget(pad.root)
  const motes=Array.from({length:7},()=>{
    const mote=glow(0xff8e3a,.91)
    r.root.add(mote)
    return mote
  })
  let pollen=0,waiting=false
  const flower=heart(remembered)
  const seed=r.spot('heart','查看棘心花',()=>r.notice('在棘心花旁用豆奶的百味釜，讓藥霧蓋住花心。'),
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
      if(!r.has('doctor'))return ['去藥棚找豆奶','soy']
      if(!ready())return ['幫白河採藥　'+count(r,herbs)+'/3',['sprig','root','dewfall'].find(k=>!r.has(k))]
      if(!finished())return ['照順序把藥材放進銅釜　'+poured()+'/3','vat']
      if(!r.joined('soy'))return ['把煮好的藥拿給豆奶看','soy']
      if(!r.has('twins'))return ['往東走，找奶茶','tea']
      const pond=mirrors.find(id=>!r.has(id))
      if(pond)return ['看兩座潭裡的杯耳　'+count(r,mirrors)+'/2',pond]
      if(!r.joined('tea'))return ['回去跟奶茶說哪個倒影是真的','tea']
      if(!r.has('pollen')){
        if(!r.travelling('tea'))return ['帶奶茶去金圈用空杯戲','lure','tea']
        if(centered())return ['跑出金圈，等火粉圍住分身','lure']
        return ['在金圈裡用奶茶的空杯戲','lure']
      }
      if(!healed()){
        if(fragrance())return ['等藥霧滲進花心','heart']
        return [!r.travelling('soy')?'帶豆奶去找棘心花':'在棘心花旁用百味釜','heart','soy']
      }
    },
    step(dt){
      if(r.joined('tea')&&!r.has('pollen')){
        const inside=centered()
        if(inside!==waiting){waiting=inside;r.refresh();g.status()}
        pollen=inside&&r.range('lure')>3.62?pollen+dt:0
        if(pollen>=1.46){
          g.effects.burst('petals',target,0,1.71,0xffac48)
          r.award('pollen',33,'拿到火粉了')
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
            {...prose('棘心花','花瓣攤開了。裡面夾著一張明信片，全是露水。','prop'),insert:[.85,3.471,3.328,0,2.19,.07,46]},
            {...prose('花裡的回郵',remembered?'是你畫的桌子。靠門的椅子上多了個小小的人，坐得直挺挺的。':'「我醒了」底下多了一行。「有聽到。我快醒了。你有坐起來嗎？」','prop'),insert:[.32,3.415,2.287,0,2.597,.4,39]},
            line('frog','弟弟，天都亮了。坐起來就算起床吧？','hero'),
          ],()=>r.award('purified',44,'棘心花開了'))
        }
      }
      const boss=f.boss
      if(boss?.alive&&boss.phase===2&&boss.state!=='rage'){
        blight+=dt
        if(blight-dt<2.76&&blight>=2.76){
          f.signal('毒蕊　·　跑出紅圈或躲進藥霧',1.78)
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
      const fact=r.has('doctor')?'<div class="record"><h3>白河的藥方</h3><p>'+recipe+'</p><p>'+list+'</p></div>':''
      return fact+(r.has('twins')?'<div class="record"><h3>奶茶的杯耳</h3><p>看水上跟水下的杯耳。在同一邊才是真的。'+
        (r.has('real')?'映月潭兩個都在右邊。':'')+(r.has('fake')?'惑影潭一左一右。底下那杯喝過茶。':'')+'</p></div>':'')
    },
  }
}

export const chapter:Chapter={
  id:5,keepsake:bedside,title:'河流的病歷',start:'soy',
  intro:[
    {...prose('第六章　｜　腐化之地','天一直停在傍晚。果子一夜熟了七次。大家只敢數。','far'),view:[1.7,7.7,31,-4,4.2,-12,54]},
    line('soy','誰家的河？麻煩牽一下。牠在我腳上排隊。'),
  ],
  boss:[
    prose('魔蘭封印','花苞裂了。裡頭有條小小的河，白得發亮。','boss'),
    prose('噬夢魔蘭','暴怒時會連開三朵毒蕊。跑出紅圈，或躲進百味釜的藥霧裡。','boss'),
  ],
  outro:[
    prose('燒焦的床頭木牌','白河是從早上流出來的。這塊牌子，誰最早醒就掛誰床頭。','prop'),
    line('frog','我那天跟弟弟說，明天換我先起來。','hero'),
    prose('木牌背面','弟弟要等哥哥睡醒，一起過完這一天。沒寫幾點。','prop'),
    line('frog','你等了七年？我說的明天是隔天啊。','hero'),
    {...prose('燼風隘口','過了那扇門，白河就往天上流。','far'),view:[-20.4,7.818,-19.54,-24.824,9.081,-33.7,64],detail:[19.115,-21.56,-4.72,1.92]},
  ],
  memories:[
    '第一張藥方寫「白河睡不著。睡前泡腳。」第二張只寫了「沒腳」。',
    '奶茶從籃底拿出空杯，倒了一碗自己的倒影。客人說要外帶。奶茶跟著走了。',
    '「種子以為自己是太陽。發芽才發現上面還有一個。要澆哪個？」字跡跟床頭木牌一樣。',
  ],
  play:orchard,
}
