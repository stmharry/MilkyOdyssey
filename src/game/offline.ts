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
  private current=''
  constructor(private region:()=>number){
    navigator.serviceWorker?.addEventListener('controllerchange',()=>{void this.refresh()})
  }
  markup(){
    if(!import.meta.env.PROD)return ''
    if(!navigator.serviceWorker)return '<p class="dim">這個瀏覽器無法儲存離線旅程。</p>'
    return `<section id="provision" aria-label="離線旅程">
      <output aria-live="polite">正在確認離線旅程…</output>
      ${option('provision','備妥全部區域','map')}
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
    if(this.busy){this.show(this.current,false);return}
    const controller=navigator.serviceWorker?.controller
    if(!controller){
      this.show('離線旅程尚未就緒。請保持連線。',false)
      return
    }
    try{
      const state=await ask<Inventory>(controller,{type:'inventory'},4700)
      if(this.busy||!box.isConnected||controller!==navigator.serviceWorker.controller)return
      if(!state)throw Error()
      if(!state.version?.startsWith('milky-odyssey@'+__VERSION__+'-')){
        this.show('遊戲已更新。請重新開啟，確認離線旅程。',false)
        return
      }
      if(!state.village){
        this.show('離線旅程缺少啟程檔案。請連線補齊。',true,0)
        return
      }
      const enough=state.stored.length+1,all=enough===regions.length
      const here=this.region()
      const usable=here===0||state.stored.includes(here)
      const list=[0,...state.stored].map(i=>regions[i]).join('、')
      const status=all?'離線旅程已備妥　7 / 7　·　全境可離線遊玩':
        enough===1?'離線旅程　1 / 7　·　奶蛙村可離線遊玩':
        `可離線遊玩　${enough} / ${regions.length}　·　${list}`
      this.show(status+(!usable?'。'+regions[here]+'需要網路連線。':'')+
        (failed&&!all?'　請連線後再試。':''),!all,enough)
    }catch{
      if(!this.busy&&box.isConnected&&controller===navigator.serviceWorker.controller)
        this.show('無法確認離線旅程。請重新開啟遊戲。',false)
    }
  }
  async prepare(){
    const worker=navigator.serviceWorker?.controller
    if(!worker||this.busy)return
    this.busy=true
    let failed=false
    try{
      this.current='準備中　'+regions[0]
      this.show(this.current,false)
      if(await ask<boolean>(worker,{type:'restore'},20000)!==true)throw Error()
      for(let i=1;i<regions.length;i++){
        if(worker!==navigator.serviceWorker?.controller)throw Error()
        this.current='準備中　'+regions[i]
        this.show(this.current,false)
        if(await ask<boolean>(worker,{type:'journey',region:i},20000)!==true)throw Error()
      }
    }catch{failed=true}
    finally{this.busy=false;await this.refresh(failed)}
  }
}
