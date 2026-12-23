import { icon, type Icon } from './icons.ts'
import { releases } from './notes.ts'
import type { Display } from '../engine/display.ts'
import type { Settings } from '../game/save.ts'
import type { Action, Input } from '../engine/input.ts'
import './style.css'

export const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
export const action=(id:Action&Icon,name:string,key:string)=>`<button type="button" aria-label="${name}" title="${name} · ${key}" class="action" data-action="${id}">${icon(id)}<small>${key}</small></button>`
export const round=(id:string,name:string,img:Icon)=>`<button type="button" aria-label="${name}" title="${name}" class="round" data-do="${id}">${icon(img)}</button>`
export const option=(id:string,label:string,im:Icon='diamond',detail='')=>
  `<button class="option" data-do="${id}">${icon(im)}<span>${label}</span>${detail?`<em>${detail}</em>`:icon('arrow')}</button>`
export const title=(s:string,tag:string)=>`<div class="pageTitle"><small>${tag}</small><h2>${s}</h2></div>`
const stamp=`<svg viewBox="0 0 46 54" aria-hidden="true" class="stamp">
<path fill="#ba422e" d="M3 4L42 1L45 50L1 52Z"/>
<g fill="none" stroke="#ffecc2" stroke-width="2"><path d="M6 7L39 5L40 46L5 48Z M9 30Q16 17 22 26Q30 17 37 28M9 36Q24 44 37 34 M11 13l3-1 2 5-5 1zM28 13l4-2 2 5-5 1z"/></g>
</svg>`

export function shell(started:boolean) {
  el('ui').innerHTML=`
    <div class="shade"></div>
    <section id="cover">
      <div class="brand">
        <div class="cloudSeal" aria-hidden="true"><i></i>
          <svg viewBox="0 0 160 48" stroke-width="1.55" stroke-linecap="round">
            <path d="M5 35h35Q58 33 80 9Q101 33 120 35h35M34 39h29l17-12 17 12h28M64 15a17 17 0 0 1 32 0M76 42h8M45 28h9m-7-5h13m46 5h9m-15-5h13"/>
            <path d="M80 15l-7 12 7-5 7 5zM9 31l4 4-4 4-4-4zM151 31l-4 4 4 4 4-4z" fill="currentColor"/>
          </svg><i></i></div>
        <h1 aria-label="奶蛙傳說"><b>奶</b><b>蛙</b><b>傳</b><b>說</b>${stamp}</h1>
        <div class="roman">THE MILKY ODYSSEY</div>
        <button class="begin" data-do="begin"><span>${started?'繼續旅程':'啟程'}</span>${icon('arrow')}</button>
      </div>
      <div class="toolbar">${round('sound','切換聲音','sound')}${round('settings','設定','settings')}${round('fullscreen','全螢幕','expand')}</div>
      <button class="version" data-do="changes">${icon('scroll')} 旅途紀錄　v${__VERSION__}</button>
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
  private toastId=0
  private reveal=1
  constructor(readonly dom:HTMLElement,readonly handle:(id:string)=>void){
    dom.addEventListener('click',e=>{
      const btn=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]')
      if(!btn||btn.disabled)return
      this.handle(btn.dataset.do!)
      btn.blur()
    })
  }
  syncVolume(sound:boolean) {
    this.dom.querySelector('[data-do=sound]')!.innerHTML=icon(sound?'sound':'muted')
  }
  arrive(phase:number) {
    if(this.reveal===phase)return
    this.reveal=phase
    if(phase>=1)el('hud').style.removeProperty('--dawn')
    else el('hud').style.setProperty('--dawn',phase.toFixed(3))
  }
  screen(mode:Shell['mode'],input:Input) {
    this.mode=mode;this.page=''
    if(mode!=='playing')el('toast').hidden=true
    input.active=mode==='playing';input.clear()
    el('cover').hidden=mode!=='title'
    el('hud').hidden=mode!=='playing'
    el('overlay').hidden=true
    this.dom.dataset.mode=mode
  }
  panel(id:string,name:string,tag:string,html:string,back='close') {
    this.page=id
    el('overlay').dataset.page=id
    el('overlay').hidden=false
    el('head').innerHTML=title(name,tag)+round(back,'返回',back==='close'?'close':'back')
    el('content').innerHTML=html
    el('content').scrollTop=0
  }
  settings(s:Settings,snapshot:ReturnType<Display['snapshot']>) {
    const levels=['自動','省電','平衡','精緻']
    const {count,fps,p95,width,height,quality,capped}=snapshot
    const stats=count>=8?`<output class="readout">最近 ${count} 幀　·　${levels[quality+1]} ${width} × ${height}<br>畫面更新 ${fps.toFixed(1)} fps　·　95% 幀間隔 ≤ ${Math.ceil(p95)} ms${capped?'<br>自動調節　·　目標 30 fps':''}</output>`:''
    const range=(id:keyof Settings,name:string,cap=1,min=0)=>`<label class="row">${name}<input type="range" data-pref="${id}" min="${min}" max="${cap}" step=".05" value="${s[id]}"></label>`
    const toggle=(id:keyof Settings,name:string)=>`<label class="row">${name}<input type="checkbox" data-pref="${id}" ${s[id]?'checked':''}></label>`
    this.panel('settings','遊戲設定','風與聲',`
      <label class="row">畫面品質<select data-pref="quality">${levels.map((v,i)=>`<option value="${i-1}" ${s.quality===i-1?'selected':''}>${v}</option>`).join('')}</select></label>
      ${stats}
      ${range('sensitivity','鏡頭靈敏度',2.25,.35)}
      ${toggle('invert','反轉鏡頭垂直方向')}
      ${toggle('reduced','減少鏡頭晃動')}
      ${toggle('guides','操作提示')}
      ${toggle('haptics','戰鬥震動（支援的裝置）')}
      ${toggle('sound','開啟音效與音樂')}
      ${range('music','音樂音量')}${range('effects','音效音量')}
      ${option('controls','操作說明','compass')}
      ${option('changes','版本紀錄','scroll')}
    `,this.mode==='title'?'close':'menu')
  }
  controls() {
    this.panel('controls','操作說明','上路之前',`<article>
      <h3>觸控</h3><p>按住畫面左側並滑動來移動。拖曳右側空白處環視。按住跳躍或拳頭時，也可以用同一根手指拖曳轉動鏡頭。右上方的羅盤能把鏡頭轉回背後。</p>
      <p>${icon('jump')} 跳躍，按久一點可以跳得更高。${icon('dodge')} 向移動方向翻滾。${icon('attack')} 出拳。長按蓄力，拖曳瞄準。光環越過刻度時鬆手可打出重拳，集滿再鬆手威力最大。跳起出拳可向地面重擊。</p><p>戰鬥時可鎖定敵人。紅光落下前閃避可短暫放慢時間。打空敵人生命條下的金條，靠近出拳使出終結技。</p>
      <p>${icon('partner')} 同伴支援。打開旅伴圖鑑，切換領隊與同行夥伴。左上方出現邀約時，點一下就能請那位夥伴同行。一起走路、收集晨露、戰鬥可培養羈絆。</p>
      <p>攻擊命中、格擋、瞬隙會累積默契。支援鍵外圈滿了，在敵人身旁點亮起的 ${icon('fusion')} 使出合鳴技。夥伴不同，招式也會變化。</p>
      <h3>鍵盤與滑鼠</h3><p>WASD 移動，方向鍵或滑鼠拖曳轉動鏡頭，滾輪縮放。按住滑鼠右鍵拖曳，鬆開打出蓄力拳。按 V 鎖定滑鼠，C 重設視角。</p>
      <p>空白鍵跳躍，Shift 翻滾，J 或點擊出拳。Q 技能，R 同伴支援，G 合鳴，T 邀請任務夥伴，F 鎖定，E 互動，M 地圖，Esc 旅途手札。</p>
      <h3>手把</h3><p>左搖桿移動，右搖桿轉動鏡頭。A 跳躍，B 翻滾，X 出拳，Y 技能，LB 同伴支援，LT 合鳴，右搖桿按下鎖定，RB 互動，按下左搖桿重設視角。行走時按方向鍵右邀請任務夥伴。選單可用方向鍵、A 與 B 操作。</p>
      </article>`,this.mode==='title'?'settings':'menu')
  }
  changes() {
    this.panel('changes','旅途紀錄','奶蛙傳說',`<article>${releases.map(r=>`<h3>v${r.v}　${r.name}</h3><p>${r.desc}</p>`).join('')}
      <p class="dim">這趟旅程免費、無廣告。進度會自動保存在這個瀏覽器。</p></article>`,this.mode==='title'?'close':'menu')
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
    const visible=this.page?el('overlay'):el('cover')
    const items=[...visible.querySelectorAll<HTMLElement>('button:not(:disabled),select,input')].filter(it=>it.offsetWidth>0)
    if(input.pressed('dodge')||input.pressed('menu')){
      if(this.page)this.handle(el('head').querySelector('button')?.dataset.do??'close')
      return
    }
    const current=document.activeElement as HTMLElement
    const i=items.indexOf(current)
    const horizontal=+input.pressed('right')-+input.pressed('left')
    if(horizontal&&(current instanceof HTMLSelectElement || current instanceof HTMLInputElement&&current.type==='range')){
      if(current instanceof HTMLSelectElement)current.selectedIndex=Math.min(current.length-1,Math.max(0,current.selectedIndex+horizontal))
      else if(horizontal>0)current.stepUp()
      else current.stepDown()
      current.dispatchEvent(new Event('input',{bubbles:true}))
    }else{
      const move=horizontal||(+input.pressed('down')-+input.pressed('up'))
      if(move&&items.length)items[i===-1?0:(i+items.length+move)%items.length].focus()
    }
    if(input.pressed('jump')||input.pressed('accept')||input.pressed('interact')){
      if(i>=0)current.click()
      else if(!this.page)this.handle('begin')
      else if(this.page==='menu')this.handle('close')
      else items[1]?.focus()
    }
  }
}
