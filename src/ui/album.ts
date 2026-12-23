import { Studio } from '../art/studio.ts'
import { bondLevel, souls } from '../game/souls.ts'
import { fieldKits, names, roles, type Role } from '../game/roster.ts'
import type { Party } from '../game/party.ts'
import { el, round } from './shell.ts'
import { icon } from './icons.ts'
import './album.css'

export class Album {
  studio?:Studio
  role:Role='frog'
  constructor(private party:Party){}
  useStudio(){
    return this.studio??=new Studio(el('overlay'))
  }
  open(id:string){
    const party=this.party,g=party.g,s=g.saveData
    if(g.ui.mode==='playing')g.pause()
    const wanted=id.split(':')[1] as Role|undefined
    const role=this.role=wanted&&s.party.includes(wanted)?wanted:s.lead
    const trait=souls[role]
    const i=s.party.indexOf(role),n=s.party.length
    const stars=bondLevel(s,role)
    const mark=s.lead===role?'領隊':s.partner===role?'同行':'在村裡'
    const turn=(next:boolean)=>round('party:'+s.party[(i+n+(next?1:-1))%n],next?'下一位':'上一位',next?'arrow':'back')
    const action=(slot:'lead'|'partner',label:string,now:string)=>
      `<button data-do="pick:${slot}:${role}" ${n<=1||s[slot]===role?'disabled':''}>${icon(s[slot]===role?'check':slot==='lead'?'star':'partner')} ${s[slot]===role?now:label}</button>`
    const bond=`<span class="hearts" aria-label="羈絆 ${stars} 級">${Array.from({length:5},(_,k)=>`<i class="${k<stars?'filled':''}">${icon('heart')}</i>`).join('')}</span>`
    const kit=fieldKits[role],worn=s.kits.includes(role)
    this.useStudio().show(role,undefined,-1,worn)
    g.audio.voice(role)
    g.ui.panel('party',names[role],trait.epithet,`
      <div class="albumTools">${n>1?turn(false):''}<span>${mark}<span class="albumNumber">${i+1} / ${n}</span></span>${bond}${n>1?turn(true):''}</div>
      <div class="enlist">${action('lead','設為領隊','目前領隊')}${action('partner','邀請同行','正在同行')}</div>
      <article class="entry">
        ${kit?`<button class="fieldKit" data-do="kit:${role}" aria-pressed="${worn}">${icon(worn?'check':'diamond')} ${kit}　·　${worn?'收起':'帶上'}</button>
          ${worn&&role===s.lead&&s.gear[2]?'<p class="dim">領隊穿著衣裝時，行囊會暫時收起。</p>':''}`:''}
        <h3>${icon('skill')} ${trait.skill}</h3>
        <p>${trait.use}</p>
        <p class="bio">${trait.about}</p>
        ${stars>=2?`<blockquote>「${trait.remark}」</blockquote>`:`<p class="dim">羈絆達兩顆心，聽聽${names[role]}的心裡話。</p>`}
      </article>
      <div class="portraits">${s.party.map(k=>`<button class="${role===k?'current':''}" data-do="party:${k}">${names[k]}</button>`).join('')}</div>
      <p class="dim">已相聚　${n} / ${roles.length}　·　拖曳角色轉動視角</p>
    `,'menu')
    this.draw(.016)
  }
  draw(dt:number){
    const g=this.party.g
    this.studio?.draw(g.display.renderer,dt,g.saveData.settings.reduced)
  }
  command(id:string){
    if(id==='party'||id.startsWith('party:')){this.open(id);return true}
    if(id.startsWith('kit:')){
      const role=id.slice(4) as Role,s=this.party.state
      if(!fieldKits[role]||!s.party.includes(role))return true
      const current=el('content').scrollTop
      const keep=document.activeElement?.matches(':focus-visible')
      s.kits=s.kits.includes(role)?s.kits.filter(k=>k!==role):s.kits.concat(role)
      this.party.costume()
      this.party.g.save()
      this.open('party:'+role)
      el('content').scrollTop=current
      if(keep)el('content').querySelector<HTMLButtonElement>('.fieldKit')?.focus()
      return true
    }
    if(!id.startsWith('pick:'))return false
    const [,slot,key]=id.split(':')
    const r=key as Role
    if((slot==='partner'||slot==='lead')&&this.party.state.party.includes(r)){
      this.party.select(slot,r)
      this.open('party:'+r)
    }
    return true
  }
}
