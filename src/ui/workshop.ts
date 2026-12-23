import { flowerCount } from '../game/seeds.ts'
import type { Adventure } from '../game/adventure.ts'
import {
  buy,chooseTalent,collect,disciplines,hasMember,incomeRate,items,locked,piece,price,projectCost,
  projects,rankCost,renovate,slots,train,unclaimed,wear,
} from '../game/economy.ts'
import { names } from '../game/roster.ts'
import { el } from './shell.ts'
import { icon } from './icons.ts'
import './workshop.css'

const tabs=(options:string[],i:number,go:string)=>
  `<div class="shopTabs">${options.map((name,k)=>`<button data-do="${go}:${k}" aria-pressed="${k===i}">${name}</button>`).join('')}</div>`
const pips=(n:number,max:number)=>`<span class="pips" aria-label="第 ${n} 階">${Array.from({length:max},(_,i)=>`<i class="${i<n?'lit':''}"></i>`).join('')}</span>`
const cta=(id:string,label:string,allowed=true,extra='')=>`<button class="trade ${extra}" data-do="${id}" ${allowed?'':'disabled'}>${label}</button>`
const coin=(n:number)=>`${icon('coin')}${n}`
const craft=['磨輪轉一圈，奶豆就跟著跑一圈。到現在沒換邊。','早餐賣到晚上。晚來的麻煩說早安。','第一封信寄到對街。奶兔繞了兩座山才煞住。']

// The preview, equipped and put-away lines follow the actual inventory.
const fitting:Record<string,[string,string,string]>={
  reed:['剛好碰得到隔壁桌的醬油。','隔壁桌把醬油移遠了。','隔壁桌把醬油放回來了。'],
  ladle:['試舀一口。','整碗湯沒了。','碗還在勺子裡。'],
  blade:['連蔥都能切得很細。','砧板也切得很細。','老闆把剩下的砧板藏好了。'],
  shell:['貼著聽，是海嗎？','「老闆，兩碗乾麵。」','裡面還在叫號。'],
  bell:['搖一下。','「哪一桌？」','「好，等你。」'],
  star:['說七點到。','準時七點。晚了七年。','還在跟昨天道歉。'],
  wick:['床底下亮了。','找到左腳的襪子。','又一隻左腳的。'],
  scarf:['奶蛋織的。哪邊是正面？','奶蛋看了一下午。','奶蛋還在看。'],
  straw:['很遮陽。','一隻麻雀開始量尺寸。','麻雀說它再想想。'],
  chef:['戴上就有人來點菜。','「一份炒飯，飯另外放。」','「那我改外帶。」'],
  'veil:scarf':['要圍上面還是下面？','圍在一樓。二樓說冷。','二樓自己帶了一條。'],
  'egg:chef':['主廚，今天吃什麼？','主廚看著空盤。','空盤也看著主廚。'],
  'dog:bell':['先別笑。','噹哈哈哈哈哈！','哈哈哈哈哈！'],
}
const lessons=[
  ['師父叫你打他手心。他收回去了。','沙包往後挪了一點。','沙包說剛剛那下算兩拳。'],
  ['先練挨打。師父躲好了。','閃過一拳。後面的鐘響了。','師父敲了兩下，問有人在嗎。'],
  ['師父說跑兩圈。他走內圈。','師父還在起點喊預備。','跑完才發現兩個人都在等對方。'],
]

/** One interface for touch, keyboard and pad. Inspecting an item on the
 * turntable never changes the loadout or spends anything. */
export class Workshop {
  selected='reed'
  discipline=0
  lot=0
  private balance=0
  constructor(readonly g:Adventure){}
  get s(){return this.g.saveData}
  get safe(){return !this.g.fight.activeFight&&!this.g.fight.boss}
  private open(id:string,title:string,body:string,tag=''){
    const g=this.g
    if(g.ui.mode==='playing')g.pause()
    const focused=document.activeElement as HTMLElement|null
    const from=focused?.matches(':focus-visible')?focused.dataset.do:undefined
    g.ui.panel(id,title,tag+'　'+this.s.coins+' 蛙幣',body,'menu')
    if(from){
      const node=Array.from(el('content').querySelectorAll<HTMLButtonElement>('button:not(:disabled)')).find(b=>b.dataset.do===from)
      ;(node??el('content').querySelector('button:not(:disabled)') as HTMLButtonElement)?.focus()
    }
  }
  private pay(need:number,action:string,label:string,why=''){
    const no=!this.safe?'先脫離戰鬥':why|| (need>this.s.coins?'還差 '+(need-this.s.coins)+' 蛙幣':'')
    return cta(action,no||label+ (need?'　'+coin(need):''),!no)
  }
  gear(id=''){
    const s=this.s
    const item=piece(id)||piece(this.selected)||items[0]
    this.selected=item.id
    const kit=s.gear.slice()
    kit[item.slot]=item.id
    this.g.party.album.useStudio().show(s.lead,kit,item.slot,s.kits.includes(s.lead))
    const on=s.gear[item.slot]===item.id
    const discount=hasMember(s,'mouse')
    const has=s.inventory.includes(item.id)
    const lines=fitting[s.lead+':'+item.id]??fitting[item.id]
    const choices=items.filter(p=>p.slot===item.slot).map(p=>{
      const wearing=s.gear[p.slot]===p.id
      const note=wearing?'已裝備':s.inventory.includes(p.id)?'已持有':locked(s,p)?icon('lock'):p.price?coin(price(s,p)):'贈禮'
      return `<button data-do="gear:${p.id}" aria-pressed="${p===item}"><b>${p.name}</b><span>${note}</span></button>`
    }).join('')
    this.open('gear','旅裝舖',`
      ${tabs([...slots],item.slot,'rack')}
      <div class="wares">${choices}</div>
      <p class="flavour" role="status">${item.desc}${lines?.[on?1:has?2:0]??''}</p>
      ${this.pay(has?0:price(s,item),'wear:'+item.id,has?on?'卸下':'裝備':item.price?'購入並裝備':'領取並裝備',locked(s,item))}
      <small class="try">${on?'目前裝備':'試穿中'}　·　拖曳角色轉動視角${discount?'　·　奶鼠折扣':''}</small>`,names[s.lead])
    this.g.party.album.draw(.016)
  }
  school(){
    const s=this.s,i=this.discipline,level=s.skills[i],branch=s.talents[i],tree=disciplines[i],cost=rankCost[level]
    const hint=level<2?'二階可選心法。':!this.safe?'脫離戰鬥後可換心法。':branch?'心法可免費換。':'選一種心法，可免費換。'
    const paths=tree.talents.map(([name,text],j)=>{
      const learned=branch===j+1
      return `<button data-do="path:${i}:${j+1}" aria-pressed="${learned}" ${!this.safe||level<2||learned?'disabled':''}>
        <b>${icon(learned?'check':'diamond')}${name}</b><span>${text}</span></button>`
    }).join('')
    this.open('learn','山風道場',`
      ${tabs(disciplines.map(d=>d.name),i,'learn')}
      <div class="method">${pips(level,5)}<span>${tree.base}</span></div>
      ${cost?this.pay(cost,'study:'+i,'修習第 '+(level+1)+' 階'):cta('max','修習圓滿',false)}
      <section class="branches"><div>${paths}</div></section>
      <small class="try">${hint}${lessons[i][branch]}</small>`,'修習')
  }
  town(message=''){
    const s=this.s,i=this.lot,project=projects[i],rank=s.houses[i],rate=incomeRate(s)
    const flowers=flowerCount(s)
    const due=this.balance=unclaimed(s)
    const why=!s.flags.includes('chapter0')?'先在日照祠吃過早飯':s.region?'回到奶蛙村即可修復':''
    const step=project.stages[rank]
    this.open('town','白河重建',`
      ${tabs(projects.map(p=>p.name),i,'town')}
      <div class="method">${pips(rank,3)}<span>${project.at}　＋${rank*project.income} / 5 分</span></div>
      ${step?this.pay(projectCost[rank],'build:'+i,step,why):`<p class="flavour">${craft[i]}</p>`}
      <div class="receipts"><div><b>村莊收益　${rate} / 5 分</b><small>${flowers?'含花圃 '+flowers+'　·　':''}離線最多累積 8 小時</small></div>${cta('collect','收取 '+coin(due),due>0&&this.safe,'claim')}</div>
      <small role="status" class="try">${message|| (step?'每次修復增加 '+project.income+' 蛙幣 / 5 分':'修復完成')}</small>`,'村務')
    if(!s.region)this.g.village.view?.draw(i,0)
  }
  frame(dt:number){
    if(!this.s.region)this.g.village.view?.draw(this.lot,dt)
    if(unclaimed(this.s)!==this.balance)this.town()
  }
  command(id:string){
    const [action,key,tag]=id.split(':')
    const s=this.s,g=this.g,i=Number(key)
    switch(action){
      case 'gear':this.gear(key);return true
      case 'rack':
        this.gear(s.gear[i]||items.find(p=>p.slot===i)?.id);return true
      case 'learn':
        if(disciplines[i])this.discipline=i
        this.school();return true
      case 'town':
        if(projects[i])this.lot=i
        this.town();return true
      case 'wear':
        if(!this.safe||key!==this.selected)return true
        if(s.inventory.includes(key)?wear(s,key):buy(s,key)){
          g.awards.wear(key,s.gear.includes(key))
          g.party.costume()
          g.audio.play('chime')
          if(key==='bell'&&s.gear[1]===key&&s.lead==='dog')g.audio.voice('dog')
          g.save()
        }
        this.gear();return true
      case 'study':case 'path':
        if(!this.safe||i!==this.discipline)return true
        if(action==='study'?train(s,i):chooseTalent(s,i,Number(tag))){
          g.fight.health=g.fight.maxHP
          g.audio.play('quest');g.save()
        }
        this.school();return true
      case 'build':
        if(!this.safe||i!==this.lot)return true
        if(renovate(s,i)){
          g.village.view?.build(i)
          g.audio.play('win');g.save()
          this.town(s.houses[i]+' 階完成　·　每 5 分鐘多得 '+projects[i].income+' 蛙幣')
        }
        return true
      case 'collect':{
        if(!this.safe)return true
        const n=collect(s)
        if(n){g.audio.play('coin');g.save();this.town('收了 '+n+' 蛙幣。奶鼠把空袋子也數了一遍。')}
        return true
      }
      default:return false
    }
  }
}
