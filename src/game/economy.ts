import {flowerCount,flowerKey,ripe} from './seeds.ts'
import type { Save } from './save.ts'
import type { Role } from './roster.ts'

export const projects=[
  {name:'白河磨坊',at:'風車下',income:3,stages:['掛上麥穗旗','安置穀斗與麵粉袋','轉動磨輪']},
  {name:'橋頭食堂',at:'橋北的攤車',income:2,stages:['掛好花布簾','裝上蒸籠與茶爐','點亮夜燈']},
  {name:'山風驛站',at:'北方山門',income:2,stages:['漆好信箱','掛上紙鶴風鈴','升起風向旗']},
] as const
export const disciplines=[
  {name:'山鳴拳',base:'每階增加 8% 傷害',talents:[
    ['破勢','蓄力、重擊與落地攻擊增加 35% 破勢。'],
    ['連環','每段連擊多 4% 傷害，最高 24%。'],
  ]},
  {name:'朝陽守',base:'每階增加 10 點生命',talents:[
    ['回暖','完美閃避時回復 8% 生命。'],
    ['硬殼','生命低於一半時，受到的傷害降低 25%。'],
  ]},
  {name:'逐風步',base:'每階縮短領隊技能冷卻 6%',talents:[
    ['輕身','跑步速度提升 12%，翻滾更快。'],
    ['同心','默契累積加快 25%，支援冷卻縮短 15%。'],
  ]},
] as const

export const slots=['武器','信物','衣裝'] as const
export type Piece={
  id:string;slot:number;name:string;price:number;desc:string
  project?:number;rank?:number;needs?:string;reason?:string
}
export const items:Piece[]=[
  {id:'reed',slot:0,name:'青竹杖',price:26,desc:'近身出招延長 1.1 公尺。末端還長著新芽。'},
  {id:'ladle',slot:0,name:'百味長勺',price:68,desc:'出招破勢提高 32%。湯匙背面刻著「趁熱」。',project:1,rank:1},
  {id:'blade',slot:0,name:'碎星刃',price:112,desc:'出招傷害提高 18%。刀身藏著一聲鐘響。',needs:'rematch',reason:'在鐘野完成一次回聲試煉'},
  {id:'shell',slot:1,name:'白河貝',price:38,desc:'降低 14% 受到的傷害。貼近耳朵會聽見雨聲。'},
  {id:'bell',slot:1,name:'信差鈴',price:63,desc:'收集晨露、打破木箱或擊退守衛，多得 3 蛙幣。',project:2,rank:1},
  {id:'star',slot:1,name:'遲到的星',price:105,desc:'合鳴技額外造成 30% 傷害。星光遲到了七年。',needs:'post',reason:'送完奶狗的三封信'},
  {id:'wick',slot:1,name:'長明燈',price:0,desc:'完美閃避時，同行支援的冷卻縮短 3 秒。兩個人在燈下，點一次名。',needs:'allLights',reason:'在白河橋放完十七盞河燈'},
  {id:'scarf',slot:2,name:'碧波圍巾',price:24,desc:'圍上奶蛋織的春天。僅改變外觀。'},
  {id:'straw',slot:2,name:'風穗笠',price:52,desc:'磨坊曬乾的第一束麥穗。僅改變外觀。',project:0,rank:1},
  {id:'chef',slot:2,name:'白河主廚',price:0,desc:'食堂重新開張的謝禮。僅改變外觀。',project:1,rank:3},
]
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
  if(s.region!==0&&!hasMember(s,'mouse'))return '請回奶蛙村購買'
  if(!s.flags.includes('met'))return '先到坡下找奶蛋'
  if(p.project!==undefined&&s.houses[p.project]<p.rank!)return projects[p.project].name+'修復至第 '+p.rank+' 階'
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
