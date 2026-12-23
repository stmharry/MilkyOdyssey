import {locale} from '../i18n/core.ts'
import {nativeNames,languages} from '../i18n/language.ts'
import {t as tr} from '../i18n/menu.ts'
import {names} from '../game/roster.ts'
import { icon, type Icon } from './icons.ts'
import { releases } from './notes.ts'
import type { Display } from '../engine/display.ts'
import type { Settings } from '../game/save.ts'
import type { Action, Input } from '../engine/input.ts'
import { standardPad, type PadLabels } from '../engine/prompts.ts'
import './style.css'
import './fonts/supplement.css'
import './hands.css'
import './language.css'
import { Navigation } from './navigation.ts'
import { secondaryTaps } from './release.ts'

export const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
export const action=(id:Action&Icon,name:string,key:string)=>`<button type="button" aria-label="${name}" title="${name} · ${key}" class="action" data-action="${id}">${icon(id)}<small>${key}</small></button>`
export const round=(id:string,name:string,img:Icon)=>`<button type="button" aria-label="${name}" title="${name}" class="round" data-do="${id}">${icon(img)}</button>`
export const option=(id:string,label:string,im:Icon='diamond',detail='')=>
  `<button class="option" data-do="${id}">${icon(im)}<span>${label}</span>${detail?`<em>${detail}</em>`:icon('arrow')}</button>`
export const title=(s:string,tag:string)=>`<div class="pageTitle"><small>${tag}</small><h2>${s}</h2></div>`
const toggle=(s:Settings,id:keyof Settings,name:string)=>`<label class="row">${name}<input type="checkbox" data-pref="${id}" ${s[id]?'checked':''}></label>`
function padGuide(p:PadLabels){
  return `<h3>${p.name}</h3>
    <p>${tr('moveSticks')}</p>
    <p>${tr('actSticks',p)}</p>
    <p>${tr('menuSticks',p)}</p>`
}
const stamp=`<svg viewBox="0 0 46 54" aria-hidden="true" class="stamp">
<path fill="#ba422e" d="M3 4L42 1L45 50L1 52Z"/>
<g fill="none" stroke="#ffecc2" stroke-width="2"><path d="M6 7L39 5L40 46L5 48Z M9 30Q16 17 22 26Q30 17 37 28M9 36Q24 44 37 34 M11 13l3-1 2 5-5 1zM28 13l4-2 2 5-5 1z"/></g>
</svg>`

export function shell(started:boolean,profile='') {
  el('ui').innerHTML=`
    <div class="shade"></div>
    <section id="cover">
      <div class="brand">
        <div class="cloudSeal" aria-hidden="true"><i></i>
          <svg viewBox="0 0 160 48" stroke-width="1.55" stroke-linecap="round">
            <path d="M5 35h35Q58 33 80 9Q101 33 120 35h35M34 39h29l17-12 17 12h28M76 42h8M45 28h9m-7-5h13m46 5h9m-15-5h13"/>
            <path d="M80 15l-7 12 7-5 7 5zM9 31l4 4-4 4-4-4zM151 31l-4 4 4 4 4-4z" fill="currentColor"/>
          </svg>
          <svg class="sunEgg" viewBox="-38 -8 76 70" stroke="none">
            <defs>
              <radialGradient id="yolk" cx=".38" cy=".22" r=".81">
                <stop stop-color="#ffef9a"/><stop offset=".71" stop-color="#ffca43"/><stop offset="1" stop-color="#de921f"/>
              </radialGradient>
            </defs>
            <path fill="url(#yolk)" stroke="#ffedaf" stroke-width="1.3" d="M0 2C16 2 26 24 26 39Q26 60 6 60H-6Q-26 60-26 39C-26 24-16 2 0 2Z"/>
            <g stroke="#629331" stroke-width="2.4" fill="#182317">
              <circle cx="-8.6" cy="15" r="3.3"/><circle cx="8.6" cy="15" r="3.3"/>
            </g>
            <path fill="none" stroke="#61381f" stroke-width="1.7" stroke-linecap="round" d="M-5 23Q0 24.3 5 23"/>
            <g class="earmuffs" stroke="#542c23" stroke-width="2" fill="#cb4d31">
              <path d="M-29 35C-29-17 29-17 29 35" stroke-width="4.5" fill="none"/>
              <path d="M-29 35C-29-17 29-17 29 35" stroke="#ffdb85" stroke-width="1.4" fill="none"/>
              <rect x="-36" y="25" width="15" height="24" rx="6"/><rect x="21" y="25" width="15" height="24" rx="6"/>
              <path d="M-31 31v12m62-12v12" stroke="#ffb477" stroke-width="3" stroke-linecap="round"/>
            </g>
          </svg>
          <i></i></div>
        <h1></h1>
        <div class="roman">THE MILKY ODYSSEY</div>
        <button class="begin" data-do="begin"><span></span><b id="startKey" hidden></b>${icon('arrow')}</button>
      </div>
      <div class="toolbar">${round('sound','','sound')}${round('settings','','settings')}${round('fullscreen','','expand')}
        <button type="button" data-do="language" class="chooseLanguage">${icon('language')}<span></span></button>
      </div>
      ${profile?`<small class="activeCopy">${profile}</small>`:''}
      <button class="version" data-do="changes">${icon('scroll')} <span></span>v${__VERSION__}</button>
      <small id="playHint"></small>
      <div id="portrait"></div>
    </section>
    <section id="hud" hidden>
      <div id="status"></div>
      <div class="toolbar">${round('center','','center')}${round('map','','map')}${round('menu','','book')}</div>
      <div id="stick"><b></b></div>
      <div id="actions">
        ${action('jump','','K')}${action('dodge','','L')}${action('attack','','J')}
      </div>
      <div id="interact" hidden></div>
      <div id="guide"></div>
      <div id="markers"></div>
    </section>
    <div id="overlay" class="interactive" hidden>
      <div class="panel">
        <header id="head"></header><div id="content"></div>
      </div>
    </div>
    <div id="toast" role="status" hidden></div>
    <div id="alert" role="status" hidden></div>
  `
  localizeShell(started,profile)
}

// Reword the existing controls. Pointer capture, the scene, the current
// fight, and the controller's focus all keep their original DOM nodes.
export function localizeShell(started:boolean,profile:string){
  const cover=el('cover'),game=tr('fullTitle'),en=locale()==='en'
  const heading=cover.querySelector('h1')!
  heading.ariaLabel=game
  heading.innerHTML=(en?
    '<span class="englishBrand"><strong>The Milky</strong><strong>Odyssey</strong></span>':
    Array.from(game,ch=>'<b>'+ch+'</b>').join(''))+stamp
  cover.querySelector<HTMLElement>('.roman')!.hidden=en
  cover.querySelector('.begin span')!.textContent=started?tr('resume'):tr('begin')
  cover.querySelector('.version span')!.textContent=tr('patches')
  if(profile)cover.querySelector('.activeCopy')!.textContent=profile
  el('portrait').textContent=tr('portrait')
  el('playHint').textContent=''
  cover.querySelector('.chooseLanguage span')!.textContent=nativeNames[locale()]
  const labels={
    sound:tr('audio'),settings:tr('settings'),fullscreen:tr('fullscreen'),
    language:tr('language')+' · '+nativeNames[locale()],
    center:tr('center')+' · C',map:tr('map')+' · M',menu:tr('journal')+' · Esc',
  }
  for(const [id,label] of Object.entries(labels)){
    const button=document.querySelector<HTMLButtonElement>(`#cover [data-do="${id}"],#hud .toolbar [data-do="${id}"]`)!
    button.title=label
    button.setAttribute('aria-label',label)
  }
  for(const [id,shortcut] of [['jump','K'],['dodge','L'],['attack','J']] as const){
    const button=el('actions').querySelector<HTMLButtonElement>(`[data-action="${id}"]`)!
    button.title=tr(id)+' · '+shortcut
    button.setAttribute('aria-label',tr(id))
  }
}

export class Shell {
  mode:'title'|'playing'|'paused'|'scene'='title'
  page=''
  private navigation:Navigation
  private input?:Input
  private toastId=0
  private reveal=1
  constructor(readonly dom:HTMLElement,readonly handle:(id:string)=>void){
    this.navigation=new Navigation(dom)
    secondaryTaps(el('hud'))
    dom.addEventListener('click',e=>{
      const btn=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]')
      if(!btn||btn.disabled)return
      this.navigation.remember(this.page,btn)
      this.handle(btn.dataset.do!)
      if(!this.navigation.visible)btn.blur()
    })
  }
  private pad?:PadLabels
  controller(pad?:PadLabels,force=false){
    if(!force&&this.pad===pad)return
    this.pad=pad
    this.dom.classList.toggle('hasPad',!!pad)
    const start=el('startKey')
    start.hidden=!pad
    start.textContent=pad?.jump??''
    const mate=this.dom.querySelector('#mate b')
    if(mate)mate.textContent=pad?.partner??'R'
    const shortcuts={jump:'K',dodge:'L',attack:'J',skill:'Q',partner:'R',fusion:'G'}
    for(const button of this.dom.querySelectorAll<HTMLButtonElement>('#actions [data-action]')){
      const id=button.dataset.action as keyof typeof shortcuts
      if(!(id in shortcuts))continue
      const key=pad?.[id]??shortcuts[id]
      const title=button.title
      button.title=title.slice(0,title.lastIndexOf(' · ')+3)+key
      if(button.ariaLabel===title)button.ariaLabel=button.title
      const tag=button.querySelector('small')
      if(tag)tag.textContent=key
    }
    const invite=this.dom.querySelector('#objective .keycap')
    if(invite)invite.textContent=pad?'→':'T'
    const use=this.dom.querySelector('#interact .keycap')
    if(use)use.textContent=pad?.interact??'E'
    for(const [id,shortcut] of Object.entries({
      lock:pad?tr('rightPress'):'F',center:pad?tr('leftPress'):'C',map:pad?.map??'M',menu:pad?.menu??'Esc',
    })){
      const button=this.dom.querySelector<HTMLButtonElement>(`#hud .toolbar [data-do="${id}"]`)
      if(!button)continue
      button.title=button.title.split(' · ')[0]+' · '+shortcut
      button.setAttribute('aria-label',button.title)
      if(pad?.name==='Joy-Con'&&(id==='map'||id==='menu'))button.dataset.padKey=shortcut
      else delete button.dataset.padKey
    }
    if(this.page==='controls')el('padGuide').innerHTML=padGuide(pad??standardPad)
    if(this.page==='menu'||this.page==='settings')this.menuKeys()
  }
  private menuKeys(){
    const note=el('head').querySelector('.pageTitle small')
    if(!note)return
    note.querySelector('.padKeys')?.remove()
    const pad=this.pad
    if(pad)note.insertAdjacentHTML('beforeend',`<span class="padKeys">　${pad.name} · ${pad.jump} ${tr('ok')}　${pad.dodge} ${tr('back')}</span>`)
  }
  syncVolume(sound:boolean) {
    const button=this.dom.querySelector('[data-do=sound]')!
    button.innerHTML=icon(sound?'sound':'muted')
    button.setAttribute('aria-pressed',String(sound))
  }
  arrive(phase:number) {
    if(this.reveal===phase)return
    this.reveal=phase
    if(phase>=1)el('hud').style.removeProperty('--dawn')
    else el('hud').style.setProperty('--dawn',phase.toFixed(3))
  }
  screen(mode:Shell['mode'],input:Input) {
    const returning=mode==='title'&&this.mode==='title'&&!!this.page
    if(mode!==this.mode)this.navigation.clear()
    this.input=input
    this.mode=mode;this.page=''
    input.menuKey=mode==='title'||mode==='paused'?this.navigation.keydown:undefined
    if(mode!=='playing')el('toast').hidden=true
    input.active=mode==='playing';input.clear()
    el('cover').hidden=mode!=='title'
    el('cover').inert=false
    el('hud').hidden=mode!=='playing'
    el('overlay').hidden=true
    this.dom.dataset.mode=mode
    if(returning)this.navigation.restore('')
  }
  panel(id:string,name:string,tag:string,html:string,back='close') {
    if(this.mode==='title'&&!this.page)this.input?.clear()
    if(this.page===id)this.navigation.remember(id)
    this.page=id
    el('cover').inert=true
    el('overlay').dataset.page=id
    el('overlay').hidden=false
    el('head').innerHTML=title(name,tag)+round(back,tr('back'),back==='close'?'close':'back')
    if(id==='menu'||id==='settings')this.menuKeys()
    el('content').innerHTML=html
    el('content').scrollTop=0
    this.navigation.restore(id)
  }
  language(){
    const back=this.page==='settings'?'settings':'close'
    const html=languages.map(code=>`
      <button data-do="locale:${code}" class="option locale" aria-pressed="${code===locale()}">
        ${icon(code===locale()?'check':'diamond')}<span lang="${code}">${nativeNames[code]}</span>
        ${code===locale()?'<em>'+tr('selected')+'</em>':''}
      </button>`).join('')
    this.panel('language',tr('language'),tr('tongue'),html+'<p class="dim">'+tr('privacy')+'</p>',back)
  }
  settings(s:Settings,snapshot:ReturnType<Display['snapshot']>,offline='') {
    const levels=[tr('auto'),tr('power'),tr('balanced'),tr('quality')]
    const {count,fps,p95,width,height,quality,capped}=snapshot
    const stats=count>=8?`<output class="readout">${tr('last',{count})}　·　${levels[quality+1]} ${width} × ${height}<br>${tr('frameRate',{fps:fps.toFixed(1),ms:Math.ceil(p95)})}${capped?'<br>'+tr('capped'):''}</output>`:''
    const range=(id:keyof Settings,name:string,cap=1,min=0)=>`<label class="row">${name}<input type="range" data-pref="${id}" min="${min}" max="${cap}" step=".05" value="${s[id]}"></label>`
    this.panel('settings',tr('gameSettings'),tr('wind'),`
      <label class="row">${tr('graphics')}<select data-pref="quality">${levels.map((v,i)=>`<option value="${i-1}" ${s.quality===i-1?'selected':''}>${v}</option>`).join('')}</select></label>
      ${stats}
      ${option('language',tr('language'),'language',nativeNames[locale()])}
      ${range('sensitivity',tr('sensitivity'),2.25,.35)}
      ${toggle(s,'invert',tr('invert'))}
      ${option('hands',tr('hands'),'compass',s.rightStick?tr('rightMove'):tr('leftMove'))}
      ${toggle(s,'reduced',tr('reduced'))}
      ${toggle(s,'guides',tr('hints'))}
      ${toggle(s,'haptics',tr('vibration'))}
      ${toggle(s,'sound',tr('sound'))}
      ${range('music',tr('music'))}${range('effects',tr('effects'))}
      ${option('backups',tr('backups'),'save')}
      ${offline}
      ${option('controls',tr('guide'),'compass')}
      ${option('changes',tr('changes'),'scroll')}
    `,this.mode==='title'?'close':'menu')
  }
  layout(s:Settings){
    el('cover').classList.toggle('still',s.reduced)
    for(const key of ['rightStick','largeActions','largeText'] as const)this.dom.classList.toggle(key,s[key])
  }
  hands(s:Settings) {
    this.panel('hands',tr('hands'),tr('gameSettings'),`
      <div class="handPreview" aria-hidden="true">
        <div class="handMove"><i></i>${tr('move')}</div>
        <svg viewBox="0 0 180 68" aria-hidden="true">
          <path d="M2 50Q37 51 56 33L70 24L82 31L100 11Q132 49 178 49M21 55H157M39 60H92M102 60H133M69 65H108"/>
          <path d="M58 33L69 30L75 35L83 32M82 31L91 28L97 32L105 24L116 28"/>
          <circle cx="57" cy="16" r="9"/>
        </svg>
        <div class="handFight"><i>${icon('attack')}${icon('jump')}${icon('dodge')}</i>${tr('act')}</div>
      </div>
      ${toggle(s,'rightStick',tr('swap'))}
      ${toggle(s,'largeActions',tr('larger'))}
      ${toggle(s,'largeText',tr('subtitles'))}
      <div class="lineSample"><strong>${names.egg}</strong><span>${tr('eggReply')}</span></div>`,'settings')
  }
  controls(s:Settings) {
    this.panel('controls',tr('guide'),tr('road'),`<article><section id="padGuide">${padGuide(this.pad??standardPad)}</section>
      <div><h3>${tr('touch')}</h3><p>${tr('touchMove',{move:tr(s.rightStick?'right':'left'),look:tr(s.rightStick?'left':'right')})}</p>
      <p>${tr('touchAct',{jump:icon('jump'),dodge:icon('dodge'),attack:icon('attack')})}</p><p>${tr('timing')}</p>
      <p>${tr('assist',{partner:icon('partner')})}</p>
      <p>${tr('fusion',{fusion:icon('fusion')})}</p>
      <h3>${tr('keys')}</h3><p>${tr('mouse')}</p>
      <p>${tr('keyboard')}</p>
      </div>
      </article>`,this.page==='settings'||this.mode==='title'?'settings':'menu')
  }
  changes() {
    this.panel('changes',tr('patches'),tr('fullTitle'),`<article>${releases.map(r=>`<h3>v${r.v}　${r.name}</h3><p>${r.desc}</p>`).join('')}
      <p class="dim">${tr('free')}</p></article>`,this.page==='settings'?'settings':this.mode==='title'?'close':'menu')
  }
  toast(message:string,duration=2400,pickup=false) {
    const toast=el('toast')
    if(!pickup&&el('signal'))el('signal').hidden=true
    toast.classList.toggle('pickup',pickup)
    toast.hidden=false;toast.textContent=message
    clearTimeout(this.toastId)
    this.toastId=window.setTimeout(()=>{toast.hidden=true},duration)
  }
  alert(message:string){
    const alert=el('alert')
    alert.hidden=!message;alert.textContent=message
  }
  navigate(input:Input) {
    this.navigation.navigate(input)
  }
}
