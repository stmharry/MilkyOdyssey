import type {Adventure} from './adventure.ts'
import {t} from '../i18n/adventure.ts'
import {t as loading} from '../i18n/loading.ts'
import {sunEgg} from '../ui/sun-egg.ts'

/** A WebGL interruption can leave the document visible and still receiving
 * input. Keep the world and the live journal in memory while Three rebuilds
 * its resources. In particular, a storage error must never force a reload. */
export class ViewRecovery {
  private panel?:HTMLElement
  private retry?:number
  private focus?:HTMLElement
  get active(){return !!this.panel}

  constructor(private g:Adventure){
    const {canvas,renderer}=g.display
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      this.stop()
    })
    canvas.addEventListener('webglcontextrestored',()=>this.resume())
    // Textures and physics can finish loading after the first loss event.
    if(renderer.getContext().isContextLost())this.stop()
  }

  private stop(){
    if(this.active)return
    const g=this.g,ui=g.ui.dom
    const panel=this.panel=document.createElement('section')
    if(document.activeElement instanceof HTMLElement&&ui.contains(document.activeElement))
      this.focus=document.activeElement
    ui.inert=true
    g.suspend()
    panel.id='recovery'
    panel.innerHTML=`<div>
      <div class="waitingEgg" aria-hidden="true">${sunEgg('waitingYolk')}</div>
      <div role="status"><strong>${t('restore')}</strong><p>${t('restoring')}</p></div>
      <div class="retry" hidden><p></p><button type="button">${loading('retry')}</button></div>
    </div>`
    ui.after(panel)
    // Some devices cannot restore a context at all. Reload is a deliberate
    // last resort, with the save warning visible before the player chooses.
    this.retry=window.setTimeout(()=>this.offerReload(),9000)
    g.world.mirror.dispose()
    g.party.album.studio?.release()
    g.display.interrupt()
  }

  private offerReload(){
    const fallback=this.panel?.querySelector<HTMLElement>('.retry')
    if(!fallback)return
    fallback.querySelector('p')!.textContent=[this.g.book.error,t('lastSave')].filter(Boolean).join(' ')
    fallback.querySelector('button')!.onclick=()=>location.reload()
    fallback.hidden=false
  }

  private resume(){
    if(!this.panel)return
    const g=this.g
    g.last=g.accumulator=0
    // Don't sample a stale reflection or wait for the next shadow interval.
    g.world.mirror.visibility.value=0
    window.clearTimeout(this.retry)
    try{g.display.restore()}
    catch{
      this.offerReload()
      return
    }
    g.input.frame(0)
    g.input.clear()
    g.ui.dom.inert=!!document.getElementById('load')
    this.panel.remove()
    this.panel=undefined
    if(this.focus?.isConnected)this.focus.focus({preventScroll:true})
    this.focus=undefined
    if(!document.hidden)g.audio.pause(false)
  }
}
