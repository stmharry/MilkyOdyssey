import { lights, type Address } from './households.ts'
import type { Save } from './save.ts'

export const slips=[
  {short:'全家去看海',wish:'想帶大家去看海。奶魚也要買票嗎？',reply:'我買十七張船票。牠要靠窗，說要看魚。'},
  {short:'明天慢慢過',wish:'明天可不可以過慢一點？我早飯都來不及嚼。',reply:'鐘照走。我陪你慢慢走。哥，你早上吃的是粥。'},
  {short:'早飯換人洗碗',wish:'希望吃完早飯有人替我洗碗。鍋子也算碗。',reply:'好。你陪我擦第十八雙筷子。一人一根。'},
]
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
  const next=!canGather(s)?'先點亮三盞河燈，再去白河橋找大家。':readyToLaunch(s)?
    '到白河橋正中央放河燈。大家都擠在那裡。':'到白河橋看燈、切換日夜，或重看放河燈的經過。'
  const all=s.flags.includes('allLights')
  return `<div class="record"><h3>${all?'第十七盞燈':'入夜以後'}</h3>
    ${card?`<p>奶蛙的心願　「${card.wish}」</p>`:''}
    <p>${next}</p>
    <p class="dim">${all?'到旅裝舖的信物欄就能戴上「長明燈」。':'集滿十六份心願再放河燈，就能拿到謝禮。'}</p></div>`
}
