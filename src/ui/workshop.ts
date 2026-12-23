import { live } from '../i18n/core.ts'
import { t } from '../i18n/shop.ts'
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
const pips=(n:number,max:number)=>`<span class="pips" aria-label="${t('rank',{n})}">${Array.from({length:max},(_,i)=>`<i class="${i<n?'lit':''}"></i>`).join('')}</span>`
const cta=(id:string,label:string,allowed=true,extra='')=>`<button class="trade ${extra}" data-do="${id}" ${allowed?'':'disabled'}>${label}</button>`
const coin=(n:number)=>`${icon('coin')}${n}`
const craft=live(()=>[t('millDone'),t('dinerDone'),t('postDone')])

// The preview, equipped and put-away lines follow the actual inventory.
const fitting=live<Record<string,[string,string,string]>>(()=>({
  reed:[t('reedPreview'),t('reedWorn'),t('reedStowed')],
  ladle:[t('ladlePreview'),t('ladleWorn'),t('ladleStowed')],
  blade:[t('bladePreview'),t('bladeWorn'),t('bladeStowed')],
  shell:[t('shellPreview'),t('shellWorn'),t('shellStowed')],
  bell:[t('bellPreview'),t('bellWorn'),t('bellStowed')],
  star:[t('starPreview'),t('starWorn'),t('starStowed')],
  wick:[t('wickPreview'),t('wickWorn'),t('wickStowed')],
  scarf:[t('scarfPreview'),t('scarfWorn'),t('scarfStowed')],
  straw:[t('strawPreview'),t('strawWorn'),t('strawStowed')],
  chef:[t('chefPreview'),t('chefWorn'),t('chefStowed')],
  'veil:scarf':[t('veilScarfPreview'),t('veilScarfWorn'),t('veilScarfStowed')],
  'egg:chef':[t('eggChefPreview'),t('eggChefWorn'),t('eggChefStowed')],
  'dog:bell':[t('dogBellPreview'),t('dogBellWorn'),t('dogBellStowed')],
}))
const lessons=live(()=>[
  [t('fistLesson'),t('breakLesson'),t('chainLesson')],
  [t('guardLesson'),t('warmthLesson'),t('shellLesson')],
  [t('stepLesson'),t('lightLesson'),t('syncLesson')],
])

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
    g.ui.panel(id,title,t('balance',{tag,n:this.s.coins}),body,'menu')
    if(from){
      const node=Array.from(el('content').querySelectorAll<HTMLButtonElement>('button:not(:disabled)')).find(b=>b.dataset.do===from)
      ;(node??el('content').querySelector('button:not(:disabled)') as HTMLButtonElement)?.focus()
    }
  }
  private pay(need:number,action:string,label:string,why=''){
    const no=!this.safe?t('leaveFight'):why|| (need>this.s.coins?t('shortfall',{n:need-this.s.coins}):'')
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
      const note=wearing?t('equipped'):s.inventory.includes(p.id)?t('owned'):locked(s,p)?icon('lock'):p.price?coin(price(s,p)):t('gift')
      return `<button data-do="gear:${p.id}" aria-pressed="${p===item}"><b>${p.name}</b><span>${note}</span></button>`
    }).join('')
    this.open('gear',t('shopTitle'),`
      ${tabs([...slots],item.slot,'rack')}
      <div class="wares">${choices}</div>
      <p class="flavour" role="status">${t('itemNote',{effect:item.desc,aside:lines?.[on?1:has?2:0]??''})}</p>
      ${this.pay(has?0:price(s,item),'wear:'+item.id,has?on?t('takeOff'):t('wear'):item.price?t('buyAndWear'):t('claimAndWear'),locked(s,item))}
      <small class="try">${t('rotate',{state:on?t('wearing'):t('preview')})}${discount?t('discount'):''}</small>`,names[s.lead])
    this.g.party.album.draw(.016)
  }
  school(){
    const s=this.s,i=this.discipline,level=s.skills[i],branch=s.talents[i],tree=disciplines[i],cost=rankCost[level]
    const hint=level<2?t('chooseAtTwo'):!this.safe?t('changeAfterFight'):branch?t('freeChange'):t('chooseStyle')
    const paths=tree.talents.map(([name,text],j)=>{
      const learned=branch===j+1
      return `<button data-do="path:${i}:${j+1}" aria-pressed="${learned}" ${!this.safe||level<2||learned?'disabled':''}>
        <b>${icon(learned?'check':'diamond')}${name}</b><span>${text}</span></button>`
    }).join('')
    this.open('learn',t('dojoTitle'),`
      ${tabs(disciplines.map(d=>d.name),i,'learn')}
      <div class="method">${pips(level,5)}<span>${tree.base}</span></div>
      ${cost?this.pay(cost,'study:'+i,t('studyRank',{n:level+1})):cta('max',t('mastered'),false)}
      <section class="branches"><div>${paths}</div></section>
      <small class="try">${t('lesson',{hint,aside:lessons[i][branch]})}</small>`,t('training'))
  }
  town(message=''){
    const s=this.s,i=this.lot,project=projects[i],rank=s.houses[i],rate=incomeRate(s)
    const flowers=flowerCount(s)
    const due=this.balance=unclaimed(s)
    const why=!s.flags.includes('chapter0')?t('eatFirst'):s.region?t('returnFirst'):''
    const step=project.stages[rank]
    this.open('town',t('townTitle'),`
      ${tabs(projects.map(p=>p.name),i,'town')}
      <div class="method">${pips(rank,3)}<span>${t('siteIncome',{site:project.at,rate:rank*project.income})}</span></div>
      ${step?this.pay(projectCost[rank],'build:'+i,step,why):`<p class="flavour">${craft[i]}</p>`}
      <div class="receipts"><div><b>${t('villageIncome',{rate})}</b><small>${flowers?t('withFlowers',{flowers}):t('offlineLimit')}</small></div>${cta('collect',t('collect')+' '+coin(due),due>0&&this.safe,'claim')}</div>
      <small role="status" class="try">${message|| (step?t('repairEarnings',{rate:project.income}):t('fullyRestored'))}</small>`,t('village'))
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
          this.town(t('repairDone',{rank:s.houses[i],rate:projects[i].income}))
        }
        return true
      case 'collect':{
        if(!this.safe)return true
        const n=collect(s)
        if(n){g.audio.play('coin');g.save();this.town(t('collected',{n}))}
        return true
      }
      default:return false
    }
  }
}
