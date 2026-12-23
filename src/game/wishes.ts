import {t} from '../i18n/village.ts'
import {live} from '../i18n/core.ts'
import { lights, type Address } from './households.ts'
import type { Save } from './save.ts'

export const slips=live(()=>[
  {short:t('seaShort'),wish:t('seaWish'),reply:t('seaReply')},
  {short:t('slowShort'),wish:t('slowWish'),reply:t('slowReply')},
  {short:t('washShort'),wish:t('washWish'),reply:t('washReply')},
])
export const wishIndex=(s:Save)=>slips.findIndex((_,i)=>s.flags.includes('wish'+i))
export const evening=(s:Save)=>s.flags.includes('r6/meal')&&s.flags.includes('nightfall')
export const canGather=(s:Save)=>s.flags.includes('r6/meal')&&lights(s).length>=3
export const readyToLaunch=(s:Save)=>canGather(s)&&(!s.flags.includes('festival')||
  lights(s).length===16&&!s.flags.includes('allLights'))

export function setEvening(s:Save,value:boolean){
  s.flags=s.flags.filter(key=>key!=='nightfall')
  if(value&&canGather(s))s.flags.push('nightfall')
}

// A wish belongs to a particular morning. A memento can survive the next one.
// Replaying the ceremony can neither duplicate the gift nor change the note.
export function launch(s:Save,choice:number){
  if(!canGather(s)||!Number.isInteger(choice)||!slips[choice])return false
  const complete=lights(s).length===16
  if(wishIndex(s)<0)s.flags.push('wish'+choice)
  if(!s.flags.includes('festival'))s.flags.push('festival')
  setEvening(s,true)
  if(!complete||s.flags.includes('allLights'))return false
  s.flags.push('allLights')
  if(s.inventory.includes('wick'))return false
  s.inventory.push('wick')
  return true
}

export type Wick=Pick<Address,'color'> & {role:Address['role']|'frog'}
export function flotilla(s:Save):Wick[]{
  const wishes:Wick[]=lights(s)
  if(wishIndex(s)!==-1)wishes.push({role:'frog',color:0xffbb37})
  return wishes
}
export function festivalNotes(s:Save){
  if(!s.flags.includes('r6/meal'))return ''
  const card=slips[wishIndex(s)]
  const next=!canGather(s)?t('gather'):readyToLaunch(s)?
    t('launch'):t('revisit')
  const all=s.flags.includes('allLights')
  return `<div class="record"><h3>${all?t('lastLantern'):t('afterDark')}</h3>
    ${card?`<p>${t('myWish',{wish:card.wish})}</p>`:''}
    <p>${next}</p>
    <p class="dim">${all?t('equipWick'):t('wickHint')}</p></div>`
}
