import {t} from '../i18n/archive.ts'
import { regions } from './roster.ts'
import { option } from '../ui/shell.ts'

interface Inventory{version:string; village:boolean; stored:number[]}

// Use the worker that serves this tab. Counting all CacheStorage entries
// would also count bundles deliberately kept for an older open tab.
function ask<T>(worker:ServiceWorker,request:object,timeout:number):Promise<T>{
  return new Promise((resolve,reject)=>{
    const pair=new MessageChannel()
    const close=()=>{clearTimeout(alarm);pair.port1.close()}
    const alarm=setTimeout(()=>{close();reject()},timeout)
    pair.port1.onmessage=event=>{close();resolve(event.data)}
    try{worker.postMessage(request,[pair.port2])}catch(error){close();reject(error)}
  })
}

export class Offline{
  private busy=false
  private current=0
  private get progress(){return t('preparingRegion',{region:regions[this.current]})}
  constructor(private region:()=>number){
    navigator.serviceWorker?.addEventListener('controllerchange',()=>{void this.refresh()})
  }
  markup(){
    if(!import.meta.env.PROD)return ''
    if(!navigator.serviceWorker)return `<p class="dim">${t('offlineUnsupported')}</p>`
    return `<section id="provision" aria-label="${t('offlineTitle')}">
      <output aria-live="polite">${t('offlineChecking')}</output>
      ${option('provision',t('prepareRegions'),'map')}
    </section>`
  }
  private show(text:string,ready:boolean,count?:number){
    const box=document.getElementById('provision')
    if(!box)return
    const button=box.querySelector('button')!
    button.disabled=!ready
    box.querySelector('output')!.textContent=text
    box.dataset.count=count===undefined?'':String(count)
    button.hidden=count===regions.length
  }
  async refresh(failed=false){
    const box=document.getElementById('provision')
    if(!box)return
    if(this.busy){this.show(this.progress,false);return}
    const controller=navigator.serviceWorker?.controller
    if(!controller){
      this.show(t('offlineWaiting'),false)
      return
    }
    try{
      const state=await ask<Inventory>(controller,{type:'inventory'},4700)
      if(this.busy||!box.isConnected||controller!==navigator.serviceWorker.controller)return
      if(!state)throw Error()
      if(!state.version?.startsWith('milky-odyssey@'+__VERSION__+'-')){
        this.show(t('offlineUpdated'),false)
        return
      }
      if(!state.village){
        this.show(t('offlineMissing'),true,0)
        return
      }
      const enough=state.stored.length+1,all=enough===regions.length
      const here=this.region()
      const usable=here===0||state.stored.includes(here)
      const list=[0,...state.stored].map(i=>regions[i]).join(t('regionSeparator'))
      const status=all?t('offlineReady'):
        enough===1?t('offlineVillage'):
        t('offlineAvailable',{ready:enough,total:regions.length,list})
      this.show(status+(!usable?t('offlineNeedsNetwork',{region:regions[here]}):'')+
        (failed&&!all?t('offlineRetry'):''),!all,enough)
    }catch{
      if(!this.busy&&box.isConnected&&controller===navigator.serviceWorker.controller)
        this.show(t('offlineFailed'),false)
    }
  }
  async prepare(){
    const worker=navigator.serviceWorker?.controller
    if(!worker||this.busy)return
    this.busy=true
    let failed=false
    try{
      this.current=0
      this.show(this.progress,false)
      if(await ask<boolean>(worker,{type:'restore'},20000)!==true)throw Error()
      for(let i=1;i<regions.length;i++){
        if(worker!==navigator.serviceWorker?.controller)throw Error()
        this.current=i
        this.show(this.progress,false)
        if(await ask<boolean>(worker,{type:'journey',region:i},20000)!==true)throw Error()
      }
    }catch{failed=true}
    finally{this.busy=false;await this.refresh(failed)}
  }
}
