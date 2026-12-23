import { icon, type Icon } from './icons.ts'
import { releases } from './notes.ts'
import type { Display } from '../engine/display.ts'
import type { Settings } from '../game/save.ts'
import type { Action, Input } from '../engine/input.ts'
import { standardPad, type PadLabels } from '../engine/prompts.ts'
import './style.css'
import './hands.css'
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
    <p>左搖桿移動，右搖桿轉動鏡頭。按下左搖桿重設視角，按下右搖桿鎖定。</p>
    <p>${p.jump} 跳躍，${p.dodge} 翻滾，${p.attack} 或 ${p.strike} 出拳，長按配合右搖桿瞄準。${p.skill} 技能，${p.partner} 同伴支援，${p.fusion} 合鳴，${p.interact} 互動，方向鍵右邀請任務夥伴。</p>
    <p>${p.map} 地圖，${p.menu} 旅途手札。選單用方向鍵移動，左右調整設定，${p.jump} 確認，${p.dodge} 返回，右搖桿捲動內容。</p>`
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
        <h1 aria-label="奶蛙傳說"><b>奶</b><b>蛙</b><b>傳</b><b>說</b>${stamp}</h1>
        <div class="roman">THE MILKY ODYSSEY</div>
        <button class="begin" data-do="begin"><span>${started?'繼續旅程':'啟程'}</span><b id="startKey" hidden></b>${icon('arrow')}</button>
      </div>
      <div class="toolbar">${round('sound','切換聲音','sound')}${round('settings','設定','settings')}${round('fullscreen','全螢幕','expand')}</div>
      ${profile?`<small class="activeCopy">${profile}</small>`:''}
      <button class="version" data-do="changes">${icon('scroll')} 旅途紀錄　v${__VERSION__}</button>
      <small id="playHint"></small>
      <div id="portrait">橫放手機，視野更開闊</div>
    </section>
    <section id="hud" hidden>
      <div id="status"></div>
      <div class="toolbar">${round('center','重設鏡頭 · C','center')}${round('map','地圖 · M','map')}${round('menu','旅途手札 · Esc','book')}</div>
      <div id="stick"><b></b></div>
      <div id="actions">
        ${action('jump','跳躍','K')}${action('dodge','閃避','L')}${action('attack','攻擊','J')}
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
  controller(pad?:PadLabels){
    if(this.pad===pad)return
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
      lock:pad?'按右搖桿':'F',center:pad?'按左搖桿':'C',map:pad?.map??'M',menu:pad?.menu??'Esc',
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
    if(pad)note.insertAdjacentHTML('beforeend',`<span class="padKeys">　${pad.name} · ${pad.jump} 確認　${pad.dodge} 返回</span>`)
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
    el('head').innerHTML=title(name,tag)+round(back,'返回',back==='close'?'close':'back')
    if(id==='menu'||id==='settings')this.menuKeys()
    el('content').innerHTML=html
    el('content').scrollTop=0
    this.navigation.restore(id)
  }
  settings(s:Settings,snapshot:ReturnType<Display['snapshot']>,offline='') {
    const levels=['自動','省電','平衡','精緻']
    const {count,fps,p95,width,height,quality,capped}=snapshot
    const stats=count>=8?`<output class="readout">最近 ${count} 幀　·　${levels[quality+1]} ${width} × ${height}<br>畫面更新 ${fps.toFixed(1)} fps　·　95% 幀間隔 ≤ ${Math.ceil(p95)} ms${capped?'<br>自動調節　·　目標 30 fps':''}</output>`:''
    const range=(id:keyof Settings,name:string,cap=1,min=0)=>`<label class="row">${name}<input type="range" data-pref="${id}" min="${min}" max="${cap}" step=".05" value="${s[id]}"></label>`
    this.panel('settings','遊戲設定','風與聲',`
      <label class="row">畫面品質<select data-pref="quality">${levels.map((v,i)=>`<option value="${i-1}" ${s.quality===i-1?'selected':''}>${v}</option>`).join('')}</select></label>
      ${stats}
      ${range('sensitivity','鏡頭靈敏度',2.25,.35)}
      ${toggle(s,'invert','反轉鏡頭垂直方向')}
      ${option('hands','觸控與字幕','compass',s.rightStick?'右手移動':'左手移動')}
      ${toggle(s,'reduced','減少鏡頭晃動')}
      ${toggle(s,'guides','操作提示')}
      ${toggle(s,'haptics','戰鬥震動（支援的裝置）')}
      ${toggle(s,'sound','開啟音效與音樂')}
      ${range('music','音樂音量')}${range('effects','音效音量')}
      ${option('backups','旅程備份與轉移','save')}
      ${offline}
      ${option('controls','操作說明','compass')}
      ${option('changes','版本紀錄','scroll')}
    `,this.mode==='title'?'close':'menu')
  }
  layout(s:Settings){
    el('cover').classList.toggle('still',s.reduced)
    for(const key of ['rightStick','largeActions','largeText'] as const)this.dom.classList.toggle(key,s[key])
  }
  hands(s:Settings) {
    this.panel('hands','觸控與字幕','遊戲設定',`
      <div class="handPreview" aria-hidden="true">
        <div class="handMove"><i></i>移動</div>
        <svg viewBox="0 0 180 68" aria-hidden="true">
          <path d="M2 50Q37 51 56 33L70 24L82 31L100 11Q132 49 178 49M21 55H157M39 60H92M102 60H133M69 65H108"/>
          <path d="M58 33L69 30L75 35L83 32M82 31L91 28L97 32L105 24L116 28"/>
          <circle cx="57" cy="16" r="9"/>
        </svg>
        <div class="handFight"><i>${icon('attack')}${icon('jump')}${icon('dodge')}</i>環視與動作</div>
      </div>
      ${toggle(s,'rightStick','右手移動，左手出招')}
      ${toggle(s,'largeActions','放大動作按鈕')}
      ${toggle(s,'largeText','放大劇情字幕與選項')}
      <div class="lineSample"><strong>奶蛋</strong><span>我有等你。早餐沒有。</span></div>`,'settings')
  }
  controls(s:Settings) {
    this.panel('controls','操作說明','上路之前',`<article><section id="padGuide">${padGuide(this.pad??standardPad)}</section>
      <div><h3>觸控</h3><p>按住畫面${s.rightStick?'右':'左'}側並滑動來移動。拖曳${s.rightStick?'左':'右'}側空白處環視。按住跳躍或拳頭時，也可以用同一根手指拖曳轉動鏡頭。右上方的羅盤能把鏡頭轉回背後。可在遊戲設定的「觸控與字幕」交換左右手或放大按鈕。</p>
      <p>${icon('jump')} 跳躍，按久一點可以跳得更高。${icon('dodge')} 向移動方向翻滾。${icon('attack')} 出拳。長按蓄力，拖曳瞄準。光環越過刻度時鬆手可打出重拳，集滿再鬆手威力最大。跳起出拳可向地面重擊。</p><p>戰鬥時可鎖定敵人。地面的箭紋表示可以跳過，紫光是第二波攻擊。閃避鍵的光圈轉亮、響起一聲木魚時翻滾，就能使出「瞬隙」，短暫放慢時間。打空敵人生命條下的金條，靠近出拳使出終結技。</p>
      <p>${icon('partner')} 同伴支援。打開旅伴圖鑑，切換領隊與同行夥伴。左上方出現邀約時，點一下就能請那位夥伴同行。一起走路、收集晨露、戰鬥可培養羈絆。</p>
      <p>攻擊命中、格擋、瞬隙會累積默契。支援鍵外圈滿了，在敵人身旁點亮起的 ${icon('fusion')} 使出合鳴技。夥伴不同，招式也會變化。</p>
      <h3>鍵盤與滑鼠</h3><p>WASD 移動，方向鍵或滑鼠拖曳轉動鏡頭，滾輪縮放。按住滑鼠右鍵拖曳，鬆開打出蓄力拳。按 V 鎖定滑鼠，C 重設視角。</p>
      <p>空白鍵跳躍，Shift 翻滾，J 或點擊出拳。Q 技能，R 同伴支援，G 合鳴，T 邀請任務夥伴，F 鎖定，E 互動，M 地圖，Esc 旅途手札。選單中用方向鍵或 Tab 移動，左右鍵調整設定，Page Up、Page Down 捲動內容。</p>
      </div>
      </article>`,this.page==='settings'||this.mode==='title'?'settings':'menu')
  }
  changes() {
    this.panel('changes','旅途紀錄','奶蛙傳說',`<article>${releases.map(r=>`<h3>v${r.v}　${r.name}</h3><p>${r.desc}</p>`).join('')}
      <p class="dim">這趟旅程免費、無廣告。進度會自動保存在這個瀏覽器。</p></article>`,this.page==='settings'?'settings':this.mode==='title'?'close':'menu')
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
