import {t as tr} from '../i18n/chimes.ts'
import type { Adventure } from '../game/adventure.ts'
import { regions } from '../game/roster.ts'
import { bestTimes, keys, medals, record } from '../game/trial.ts'
import { song } from '../engine/sound/chimes.ts'
import { el, option } from './shell.ts'
import { onTouchRelease } from './release.ts'
import { icon } from './icons.ts'
import './chimes.css'

const places=['place0','place1','place2','place3','place4','place5','place6'] as const
const names=['note0','note1','note2','note3','note4','note5','note6'] as const
const colors=['#ffca67','#75dab0','#ff9061','#52daeb','#a1c2ff','#d69aff','#fff8da']
// Seven engraved escutcheons. The colours and engraving stay legible on a
// 320-point landscape screen without relying on a symbol font.
const crests=[
  'M-10 0Q-7-4 0 0T10 0 M-9 5Q-6 1 0 5T9 5 M-4-5a4 4 0 0 1 8 0',
  'M-5 6Q-11-5 8-9Q10 9-5 6ZM-8 9L4-5M-1 1l6-1',
  'M-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M0-11v3M0 8v3M-10 0h2M8 0h2M-8-8l2 2M8 8 6 6M-8 8l2-2M8-8 6-6',
  'M-10 0Q-3-10 6 0Q-3 10-10 0ZM6 0 10-5V5ZM-5-1h1',
  'M-10 5 0-9 10 5ZM-6 0l3-1 3 3 3-3 3 1M-6 9H6',
  'M0 8Q-8-1 0-10Q8-1 0 8ZM0 8Q-10 6-10-4L-4-2M0 8Q10 6 10-4L4-2',
  'M-8-9H8L-7 9H7ZM-4-6H4M-4 6H4M0-1V2',
]
function bell(i:number,lit:boolean){
  const offset=[3,9,14,17,14,9,3][i]
  return `<button class="chimeKey${lit?' struck':''}" style="--enamel:${colors[i]}" data-do="note:${i}" data-note="${i}"
      aria-label="${i+1}　${regions[i]}　${lit?tr(names[i]):tr('locked')}">
    <svg viewBox="0 0 86 126" aria-hidden="true">
      <g class="swing">
        <path d="M41 0v${offset+12}m4 0V0" fill="none" stroke="#bda77d" stroke-width="1.5"/>
        <g transform="translate(43 ${offset+49})">
          <path d="M-2 17V38L-6 46-5 57 0 52 5 57 6 46 2 38V17" fill="currentColor" opacity=".8"/>
          <path d="M0 24V48" stroke="#553a2e" stroke-width="1.7"/>
          <path d="M-5-27V-34Q0-43 5-34V-27M-7-27H7" fill="none" stroke="#ebc379" stroke-width="3"/>
          <path d="M-28 17C-19 9-26-20-8-25H8C26-20 19 9 28 17Q0 30-28 17Z" fill="currentColor"/>
          <path d="M-28 17C-19 9-26-20-8-25H8C26-20 19 9 28 17Q0 30-28 17Z" fill="url(#castMetal)"/>
          <path fill="none" stroke="#ffde94" d="M-15-20Q0-24 15-20M-22 10Q0 17 22 10M-24 13Q0 20 24 13"/>
          <path d="M-28 17Q0 22 28 17Q0 31-28 17Z" fill="#362d2d" stroke="#f2d199" stroke-width="1.4"/>
          <circle cy="23" r="4.5" fill="#f9ce80"/>
          <path d="${crests[i]}" fill="none" stroke="#203535" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
        </g>
      </g>
    </svg><span><small>${i+1}</small>${tr(names[i])}</span>
  </button>`
}

export class Chimes {
  private cursor=-1
  private until=0
  private focus=0
  private complete=false
  private lastNote=0
  private struck=-Infinity
  get ringing(){
    return this.g.elapsed-this.struck<.87?this.lastNote:undefined
  }
  sound(key:number){
    this.lastNote=key
    this.struck=this.g.elapsed
    this.g.audio.ring(key)
  }
  constructor(private g:Adventure){}
  menu(){
    const count=medals(this.g.saveData)
    return count||this.g.book.has('chapter0')?option('chimes',tr('title'),'chime',count+' / 7'):''
  }
  command(id:string){
    const g=this.g
    if(g.ui.page==='chimes'){
      if(id.startsWith('note:')){
        this.stop()
        this.play(Number(id.slice(5)))
        return true
      }
      if(id==='concert'){
        if(this.cursor>=0)this.stop()
        else if(this.complete){
          this.cursor=0
          this.until=0
          this.frame(0)
          el('concert').innerHTML=icon('pause')+tr('stop')
        }
        return true
      }
      this.stop()
      g.audio.instrument(false)
    }
    if(id!=='chimes')return false
    const stand=g.ui.mode==='playing'
    if(stand)g.pause()
    this.focus=g.here
    const s=g.saveData,count=medals(s)
    this.complete=count===7
    const hint=!s.settings.sound||!s.settings.effects?tr('mute'):tr('play')
    g.ui.panel('chimes',tr('title'),count+' / 7　　'+hint,`
      <div id="windRack" class="${s.settings.reduced?'quiet':''}">
        <svg width="0" height="0" aria-hidden="true"><defs>
          <linearGradient id="castMetal">
            <stop stop-color="#152122" stop-opacity=".8"/><stop offset=".17" stop-color="#2b2713" stop-opacity=".45"/>
            <stop offset=".35" stop-color="#fff5cb" stop-opacity=".62"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/>
            <stop offset=".87" stop-color="#21111d" stop-opacity=".64"/><stop offset="1" stop-color="#e8c487" stop-opacity=".25"/>
          </linearGradient></defs></svg>
        ${keys.map(i=>bell(i,!!record(s,i))).join('')}
      </div>
      <div class="windLedger"><div id="chimeStory" aria-live="polite"></div>
        ${this.complete?`<button id="concert" data-do="concert">${icon('play')}${tr('concert')}</button>`:`<small><span>${tr('all')}</span><span>${tr('reward')}</span></small>`}
      </div>`,stand?'close':'menu')
    this.describe()
    g.audio.instrument(true)
    this.listen()
    return true
  }
  private describe(){
    const {saveData:s,book}=this.g,i=this.focus
    const ready=book.has('chapter'+i)&&(i!==6||book.has('r6/meal'))
    const hint=ready?tr('trial',{place:tr(places[i])}):tr(i===6?'family':'chapter',{n:i+1})
    el('chimeStory').innerHTML=`<strong>${regions[i]}　·　<bdi>${record(s,i)?bestTimes(s,i):tr('locked')}</bdi></strong><span>${hint}</span>`
    for(const key of el('windRack').querySelectorAll('button'))key.classList.toggle('listening',key.dataset.note===String(i))
  }
  private listen(){
    if(this.complete)onTouchRelease(el('concert'),()=>this.g.command('concert'))
    const rack=el('windRack')
    const held=new Map<number,string>()
    const playAt=(e:PointerEvent)=>{
      const key=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLButtonElement>('[data-note]')
      if(key&&key.dataset.note!==held.get(e.pointerId)){
        held.set(e.pointerId,key.dataset.note!)
        key.click()
      }
    }
    rack.onpointerdown=e=>{
      if(e.button!==0)return
      try{rack.setPointerCapture(e.pointerId)}catch{return}
      playAt(e)
    }
    rack.onpointermove=e=>{if(held.has(e.pointerId))playAt(e)}
    rack.onlostpointercapture=e=>{held.delete(e.pointerId)}
    // A finger plays immediately on contact. Keyboard, controller, and
    // assistive activation arrive as zero-detail clicks.
    rack.onclick=e=>{if(e.detail)e.stopPropagation()}
  }
  private play(i:number,manual=true){
    if(!Number.isInteger(i)||i<0||i>6)return
    const key=el('windRack').querySelector<HTMLButtonElement>('[data-note="'+i+'"]')!
    if(manual){
      this.focus=i
      this.describe()
    }
    if(!record(this.g.saveData,i))return
    if(manual)this.g.awards.ring(i)
    this.sound(i)
    key.dataset.pulse=key.dataset.pulse==='a'?'b':'a'
  }
  private stop(){
    if(this.cursor<0)return
    this.cursor=-1
    el('concert').innerHTML=icon('play')+tr('concert')
  }
  frame(dt:number){
    if(this.cursor<0)return
    this.until-=dt
    if(this.until>0)return
    if(this.cursor===song.length){this.stop();return}
    const [key,span]=song[this.cursor++]
    this.play(key,false)
    this.until+=span
  }
}
