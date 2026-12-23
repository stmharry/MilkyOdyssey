import { lights, type Address } from './households.ts'
import type { Save } from './save.ts'

export const slips=[
  {short:'一起去看海',wish:'帶著大家去看海。',reply:'那我去買十七張船票。奶魚的那張，一樣靠窗。'},
  {short:'讓明天慢一點',wish:'明天慢一點過。',reply:'鐘不動了可不行。明天，我陪你慢慢走。'},
  {short:'早飯有人洗碗',wish:'吃完早飯，有人替我洗碗。',reply:'好。說好了。你陪我把第十八雙筷子擦乾。'},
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
  const next=!canGather(s)?'點亮三盞河燈，和家人到白河橋上會合。':readyToLaunch(s)?
    '大家都在白河橋上等你。到橋中央放河燈。':'到白河橋上賞燈、等天亮，或重溫放河燈的夜晚。'
  const all=s.flags.includes('allLights')
  return `<div class="record"><h3>${all?'第十七盞燈':'入夜以後'}</h3>
    ${card?`<p>奶蛙的心願　「${card.wish}」</p>`:''}
    <p>${next}</p>
    <p class="dim">${all?'「長明燈」已收入旅裝舖的信物欄。':'把十六份心願都送進白河，還有一份謝禮。'}</p></div>`
}
