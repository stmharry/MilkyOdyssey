import { live } from '../i18n/core.ts'
import { t } from '../i18n/shop.ts'
import {flowerCount,flowerKey,ripe} from './seeds.ts'
import type { Save } from './save.ts'
import type { Role } from './roster.ts'

export const projects=live(()=>[
  {name:t('millName'),at:t('millSite'),income:3,stages:[t('millFlag'),t('millFlour'),t('millWheel')]},
  {name:t('dinerName'),at:t('dinerSite'),income:2,stages:[t('dinerCurtain'),t('dinerStove'),t('dinerLight')]},
  {name:t('postName'),at:t('postSite'),income:2,stages:[t('postBox'),t('postChime'),t('postFlag')]},
] as const)
export const disciplines=live(()=>[
  {name:t('fistName'),base:t('fistBase'),talents:[
    [t('breakGuard'),t('breakEffect')],
    [t('combo'),t('comboEffect')],
  ]},
  {name:t('guardName'),base:t('guardBase'),talents:[
    [t('warmth'),t('warmthEffect')],
    [t('hardShell'),t('hardShellEffect')],
  ]},
  {name:t('stepName'),base:t('stepBase'),talents:[
    [t('lightFeet'),t('lightFeetEffect')],
    [t('inSync'),t('inSyncEffect')],
  ]},
] as const)

export const slots=live(()=>[t('weaponSlot'),t('keepsakeSlot'),t('outfitSlot')] as const)
export type Piece={
  id:string;slot:number;name:string;price:number;desc:string
  project?:number;rank?:number;needs?:string;reason?:string
}
export const items=live<Piece[]>(()=>[
  {id:'reed',slot:0,name:t('reedName'),price:26,desc:t('reedEffect')},
  {id:'ladle',slot:0,name:t('ladleName'),price:68,desc:t('ladleEffect'),project:1,rank:1},
  {id:'blade',slot:0,name:t('bladeName'),price:112,desc:t('bladeEffect'),needs:'rematch',reason:t('bladeUnlock')},
  {id:'shell',slot:1,name:t('shellName'),price:38,desc:t('shellEffect')},
  {id:'bell',slot:1,name:t('bellName'),price:63,desc:t('bellEffect'),project:2,rank:1},
  {id:'star',slot:1,name:t('starName'),price:105,desc:t('starEffect'),needs:'post',reason:t('starUnlock')},
  {id:'wick',slot:1,name:t('wickName'),price:0,desc:t('wickEffect'),needs:'allLights',reason:t('wickUnlock')},
  {id:'scarf',slot:2,name:t('scarfName'),price:24,desc:t('cosmetic')},
  {id:'straw',slot:2,name:t('strawName'),price:52,desc:t('cosmetic'),project:0,rank:1},
  {id:'chef',slot:2,name:t('chefName'),price:0,desc:t('cosmetic'),project:1,rank:3},
])
export const rankCost=[18,32,51,76,112]
export const projectCost=[40,78,128]
export const piece=(id:string)=>items.find(p=>p.id===id)
export const price=(s:Save,p:Piece)=>Math.floor(p.price*(hasMember(s,'mouse')?.82:1))
export const hasMember=(s:Save,r:Role)=>s.lead===r||(s.party.length>1&&s.partner===r)
export const active=(s:Save,tree:number,path:number)=>s.skills[tree]>=2&&s.talents[tree]===path
export const incomeRate=(s:Save)=>s.houses.reduce((n,r,i)=>n+projects[i].income*r,flowerCount(s))
const interval=300000,limit=interval*96

// Store fractional earnings in coin-milliseconds. Settle at the old rate
// before starting an upgrade. There is no payout for time before opening.
function balance(s:Save,now:number){
  const rate=incomeRate(s)
  return Math.min(limit*rate,s.reserve+Math.min(limit,Math.max(0,Math.floor(now-s.lastIncome)))*rate)
}
export const unclaimed=(s:Save,now=Date.now())=>Math.floor(balance(s,now)/interval)
export function collect(s:Save,now=Date.now()){
  const amount=balance(s,now)
  const coins=Math.floor(amount/interval)
  if(coins>0){
    s.reserve=amount%interval
    s.lastIncome=Math.max(s.lastIncome,now)
    s.coins+=coins
  }
  return coins
}
// Account for elapsed time at the old rate, including fractions of a
// coin. The newly opened flower only starts paying from this visit.
export function water(s:Save,i:number,now=Date.now()){
  if(s.region!==0||!s.flags.includes('chapter0')||!ripe(s,i))return false
  s.reserve=balance(s,now)
  s.lastIncome=Math.max(s.lastIncome,now)
  s.found.push(flowerKey(i))
  return true
}
export function renovate(s:Save,index:number,now=Date.now()){
  if(!Number.isInteger(index)||!projects[index]||s.region!==0||!s.flags.includes('chapter0'))return false
  const cost=projectCost[s.houses[index]]
  if(!cost||s.coins<cost)return false
  s.reserve=balance(s,now)
  s.lastIncome=Math.max(s.lastIncome,now)
  s.coins-=cost;s.houses[index]++
  return true
}
export function train(s:Save,index:number){
  if(!Number.isInteger(index)||!disciplines[index])return false
  const cost=rankCost[s.skills[index]]
  if(!cost||s.coins<cost)return false
  s.coins-=cost
  s.skills[index]++
  return true
}
export function chooseTalent(s:Save,index:number,branch:number){
  if(!Number.isInteger(index)||!disciplines[index]||(branch!==1&&branch!==2)||s.skills[index]<2||s.talents[index]===branch)return false
  s.talents[index]=branch
  return true
}
export function locked(s:Save,p:Piece){
  if(s.inventory.includes(p.id))return ''
  if(s.region!==0&&!hasMember(s,'mouse'))return t('buyInVillage')
  if(!s.flags.includes('met'))return t('meetEgg')
  if(p.project!==undefined&&s.houses[p.project]<p.rank!)return t('repairRequired',{name:projects[p.project].name,rank:p.rank!})
  if(p.needs&&!s.flags.includes(p.needs))return p.reason!
  return ''
}
export function buy(s:Save,id:string){
  const p=piece(id)
  if(!p||s.inventory.includes(id)||locked(s,p))return false
  const cost=price(s,p)
  if(s.coins<cost)return false
  s.coins-=cost
  s.inventory.push(id)
  s.gear[p.slot]=id
  return true
}
export function wear(s:Save,id:string){
  const p=piece(id)
  if(!p||!s.inventory.includes(id))return false
  s.gear[p.slot]=s.gear[p.slot]===id?'':id
  return true
}
export function reward(s:Save,base:number){return base+(s.gear[1]==='bell'?3:0)}
