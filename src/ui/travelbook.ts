import {t as tr} from '../i18n/travelbook.ts'
import type { Save } from '../game/save.ts'
import { regions } from '../game/roster.ts'
import { icon } from './icons.ts'
import './travelbook.css'

// A folded slip just under the current chapter. Don't give a new journey
// six empty lines before the player has even left home.
export const hasSlip=(s:Save)=>s.visits.some(id=>id>0)
export function travelSlip(s:Save){
  if(!hasSlip(s))return ''
  return `<button class="travelSlip" data-do="travelbook">
    <b>${tr('title')}</b><span>${tr('sub')}</span>${icon('arrow')}
  </button>`
}

// Engraved marks for the frame, receipt, buoy, postcard, flower and clock.
// A closed stop gets neither the drawing nor the region's name.
const marks=[
  'M3 4h18v14H3zM6 7h12v8H6zM8 21h8M12 18v3M9 12q4-1 2-3 5 2 4 4',
  'M5 2l3 2 4-2 4 2 3-2v19l-3-2-4 2-4-2-3 2zM8 8h8M8 11h5M12 15h4',
  'M2 18q3-2 5 0t5 0 5 0 5 0M6 17l3-10h6l3 10M8 12h8M12 7V3h4v2h-4',
  'M2 5h20v14H2zM13 8v8M16 8h3v3h-3zM5 15l3-4 3 4M6 9h1',
  'M12 6C7-3 1 7 7 10c-9 3-1 13 3 6 2 10 13 3 7-2 10 0 5-12-1-6 3-8-5-8-4-2ZM10 11a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 6v6l4 2M12 18v1M5 12h1M18 12h1',
]

// Only the current sheet gets the impression. The shell's native button
// navigation also delivers keyboard and controller presses here.
let stampFrame=0
export function approveTravel(impact:()=>void){
  cancelAnimationFrame(stampFrame)
  const desk=document.querySelector<HTMLElement>('#content .travelDesk')
  if(!desk)return
  desk.querySelector('output')!.textContent=tr('approved')
  // A second tap winds back just the stamp, never the panel transition.
  let press:Animation|undefined
  for(const animation of desk.getAnimations?.({subtree:true})??[]){
    animation.currentTime=0
    if('animationName' in animation&&animation.animationName==='travelPress')press=animation
  }
  if(!press)return impact()
  // Sound and haptics follow the same animation timeline as the ink,
  // even when the page was slow to lay out or is running at 30 fps.
  function contact(){
    if(!desk?.isConnected||desk.closest('[hidden]'))return
    const progress=press?.effect?.getComputedTiming().progress
    if(progress==null||progress>=.46)return impact()
    stampFrame=requestAnimationFrame(contact)
  }
  stampFrame=requestAnimationFrame(contact)
}

function desk(s:Save){
  return `<div class="travelDesk${s.settings.reduced?' still':''}">
    <span>${tr('agent')}</span>
    <output></output>
    <button type="button" class="travelSeal" data-do="approveTravel"><i aria-hidden="true"></i>${tr('stamp')}</button>
  </div>`
}

export function travelbook(s:Save){
  const has=(flag:string)=>s.flags.includes(flag)
  // The exhibition's first conversation opens it. The first visitor
  // is recorded separately, whether that's the player or a patrol.
  const show=has('r1/sprung')?(has('r1/critic')?tr('visitor'):tr('me')):
    has('r1/exhibit')?tr('exhibit'):tr('show')
  const bill=has('r2/receipt')?tr('again'):
    has('r2/receipt-pair')?tr('both'):
    has('r2/receipt-copy')?tr('copy'):tr('chase')
  // The clerk files an outcome in place of directions once the work is done.
  const stops=[
    ['sprung',show],
    ['receipt',bill],
    ['answered',tr('buoy'),tr('lunchSaved')],
    ['delivered',tr('yak'),tr('toothMail')],
    ['bless',tr('rack'),tr('inBloom')],
    ['second',tr('rice'),tr('warm')],
  ]
  const later=[tr('first'),tr('later'),tr('also'),tr('blank'),tr('serious'),tr('full')]
  let filed=0
  const lines=stops.map(([key,hint,outcome],i)=>{
    const id=i+1
    if(!s.visits.includes(id))return `<li class="unseen"><b>${tr('stop',{n:id})}</b><span>${later[i]}</span></li>`
    const done=has('r'+id+'/'+key)
    if(done)filed++
    let wait=''
    if(!done){
      if(id===1){
        if(!has('r1/soar')&&!has('r1/exhibit'))wait=tr('glide')
      }else if(!has('chapter'+id))wait=tr('chapter')
      else if(id===6&&!has('r6/meal'))wait=tr('meal')
    }
    const status=done?tr('done'):wait?tr('wait'):tr('go')
    return `<li class="${done?'filed':wait?'later':''}">
      <b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${marks[i]}"/></svg>${regions[id]}</b>
      <span>${done&&outcome?outcome:wait||hint}</span><em>${status}</em>
    </li>`
  })
  const paper=`<ol class="travelPaper">${lines.join('')}</ol>`
  return filed===stops.length?`<div class="travelCard">${paper}${desk(s)}</div>`:paper
}
