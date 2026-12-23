import { live } from '../i18n/core.ts'
import { t } from '../i18n/honours.ts'
import type { Adventure } from '../game/adventure.ts'
import { awards } from '../game/awards/catalog.ts'
import { icon, type Icon } from './icons.ts'
import { option } from './shell.ts'
import './awards.css'

type Award=typeof awards[number]
const groups=live(()=>({family:t('family'),field:t('field'),fight:t('fight'),home:t('home'),play:t('play')}))
const marks:Record<Award['group'],Icon>={family:'heart',field:'hill',fight:'attack',home:'home',play:'chime'}
const filters=live(()=>({all:t('all'),recent:t('recent'),todo:t('unfinishedTab'),...groups,home:t('homeTab')}))
const byKey=new Map<string,Award>(awards.map(a=>['award/'+a.id,a]))

// A sunrise with the same fixed stare as the village seal.
const sunrise=`<svg class="awardRiver" viewBox="0 0 250 42" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.35">
    <path opacity=".48" d="M2 29H248M22 25H49L76 12 93 21 101 18 113 25M139 25 161 12 176 21 187 16 211 25H226M72 30H92M157 30H181"/>
    <path d="M11 29H50L64 23 71 24 87 15 110 29M142 28 153 23 160 24 174 13 183 21 190 20 206 29H238M49 33H80M166 33H205"/>
    <path d="M85 10H101M94 6H109M148 8H158M103 33H147M111 37H128M135 37H140M119 41H130"/>
  </g>
  <path fill="currentColor" d="M106 29a19 19 0 0 1 38 0Z"/>
  <g fill="#254643"><circle cx="117" cy="20" r="2.1"/><circle cx="133" cy="20" r="2.1"/>
    <path d="M120 24Q125 25 130 24Q125 28 120 24Z"/>
  </g>
</svg>`
const seal=`<svg class="awardSeal" viewBox="0 0 48 48" aria-hidden="true">
  <path fill="currentColor" d="M6 2 43 3Q46 3 46 7L45 42Q45 46 41 46L5 45Q2 45 2 41L3 6Q3 3 6 2Z"/>
  <g fill="none" stroke="#ffe7af" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7 7 42 7 41 41 6 40Z M10 34Q13 22 24 22T38 34Q24 39 10 34Z"/>
    <path d="M11 20V11H20V20M28 20V11H37V20M18 30Q23 31 30 30"/>
    <path stroke-width="3.6" d="M15 16h.6M32 16h.6"/>
  </g>
</svg>`

function entry(a:Award,earned:boolean){
  const secret=!earned&&a.secret
  const stamp=earned?seal:`<span class="awardBlank" aria-hidden="true">${secret?t('secretMark'):icon(marks[a.group])}</span>`
  const status=t('status',{group:groups[a.group],state:earned?t('earned'):t('locked')})
  return `<li class="${earned?'earned':''}">
    ${stamp}
    <div>
      <div class="awardTitle"><h3>${secret?t('secret'):a.title}</h3><small>${status}</small></div>
      <div class="awardText">${earned?a.text:a.clue}</div>
    </div>
  </li>`
}

export class AwardAlbum {
  constructor(private g:Adventure){}
  private earned(){
    const found=new Set<Award>()
    for(const key of this.g.saveData.found){
      const award=byKey.get(key)
      if(award)found.add(award)
    }
    return found
  }
  menu(){
    return option('awards',t('album'),'star',this.earned().size+' / '+awards.length)
  }
  command(id:string){
    if(id!=='awards'&&!id.startsWith('awards:'))return false
    const filter=id==='awards'?'all':id.slice(7)
    if(!Object.hasOwn(filters,filter))return false
    const earned=this.earned()
    const list=filter==='recent'?[...earned].reverse():
      filter==='todo'?awards.filter(a=>!earned.has(a)):
      filter==='all'?awards:awards.filter(a=>a.group===filter)
    const tabs=Object.entries(filters).map(([key,label])=>
      `<button data-do="awards:${key}" aria-pressed="${key===filter}">${label}</button>`
    ).join('')
    const count=`${sunrise}<span>${t('earned')} <b>${earned.size}</b> / ${awards.length}</span>`
    const empty=filter==='recent'?t('empty'):t('complete')
    this.g.ui.panel('awards',t('album'),count,`
      <div class="awardFilters" role="group" aria-label="${t('categories')}">
        <div class="awardProgress" aria-hidden="true"><i style="width:${earned.size/awards.length*100}%"></i></div>
        ${tabs}
      </div>
      ${list.length?`<ul class="awardList">${list.map(a=>entry(a,earned.has(a))).join('')}</ul>`:
        `<div class="awardEmpty">${seal}${empty}</div>`}`,'menu')
    return true
  }
}
