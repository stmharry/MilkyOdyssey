import { el,option } from '../ui/shell.ts'
import { icon } from '../ui/icons.ts'
import type { Region } from '../world/region.ts'
import type { Adventure } from './adventure.ts'
import type { Chapter } from './expedition.ts'
import { regions,chapters } from './roster.ts'
import '../ui/travel.css'

export interface Passage {region:Region;chapter:Chapter}
const maps=import.meta.glob<{region:Region}>('../world/regions/region-*.ts')
const tales=import.meta.glob<{chapter:Chapter}>('./chapters/region-*.ts')
const files=(i:number)=>({
  land:maps['../world/regions/region-'+i+'.ts'],
  plot:tales['./chapters/region-'+i+'.ts'],
})
export const ready=(i:number)=>!i||typeof files(i).land==='function'&&typeof files(i).plot==='function'
export const stopName=['風起坡','啞鳴坡','風沙驛','暖潮堤','霜麓','藥草園','觀星臺']
const nextFrame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
const subtitles=['清晨的河是白色的','忘記叫醒太陽的鳥','風沙向天空借走一根繩','一座城正在屏住呼吸','一封比雪更早的信','藥方上缺了一種味道','鐘停在第七個清晨']

export class Travel {
  busy=false
  private cache=new Map<number,Passage>()
  private downloading=false
  constructor(private g:Adventure){}
  get s(){return this.g.saveData}
  get current(){return this.g.world.land.id}
  allowed(i:number){
    return Number.isInteger(i)&&i>=0&&i<regions.length&&ready(i)&&
      (this.s.visits.includes(i)||i===0||this.g.book.has('chapter'+(i-1)))
  }
  private async read(i:number){
    if(!i)return
    const existing=this.cache.get(i)
    if(existing)return existing
    const {land,plot}=files(i)
    const [{region},{chapter}]=await Promise.all([land(),plot()])
    if(region.land.id!==i||chapter.id!==i)throw Error('旅途記錄不符')
    const result={region,chapter}
    this.cache.set(i,result)
    return result
  }
  private reserve(i:number){
    return new Promise<void>((resolve,reject)=>{
      const sw=navigator.serviceWorker?.controller
      if(!sw)return reject()
      const channel=new MessageChannel()
      const timeout=setTimeout(()=>{channel.port1.close();reject()},20000)
      channel.port1.onmessage=e=>{
        clearTimeout(timeout);channel.port1.close()
        if(e.data===true)resolve()
        else reject()
      }
      sw.postMessage({type:'journey',region:i},[channel.port2])
    })
  }
  async preload(){
    if(this.downloading||!navigator.serviceWorker?.controller)return
    this.downloading=true
    try{
      for(let i=1;i<regions.length;i++){
        if(!ready(i))continue
        if(this.g.ui.page==='routes')el('provision').textContent='準備中　'+regions[i]
        await this.reserve(i)
      }
      if(this.g.ui.page==='routes')el('provision').textContent='已備妥目前的旅程'
    }catch{
      if(this.g.ui.page==='routes')el('provision').textContent='重新連線後，請重新開啟遊戲再試。'
    }finally{this.downloading=false}
  }
  open(){
    const g=this.g
    if(g.ui.mode==='playing')g.pause()
    const home=this.current
    const routes=regions.map((name,i)=>{
      if(!ready(i))return ''
      const status=i===home?'所在區域':this.s.visits.includes(i)?'重遊':this.allowed(i)?'前往':'尚未抵達'
      const cleared=g.book.has('chapter'+i)
      const dew=this.s.found.filter(id=>id.startsWith('dew'+i+'/')).length
      const total=chapters[i].filter(role=>this.s.run===1?this.s.party.includes(role):
        g.book.has(i===0?role==='egg'?'met':'rescued0':'r'+i+'/join-'+role)).length
      return `<button data-do="ride:${i}" ${!this.allowed(i)||home===i||g.fight.activeFight?'disabled':''} class="waystop ${home===i?'here':''}">
        <i>${cleared?icon('check'):i+1}</i>
        <span>${name}<small>${this.s.visits.includes(i)?'晨露 '+dew+'/8　旅伴 '+total+'/'+chapters[i].length:subtitles[i]}</small></span>
        <b>${status}</b>
      </button>`
    }).join('')
    g.ui.panel('routes','山河驛路','第 '+this.s.run+' 趟旅程',`
      <div class="waystops">${routes}</div>
      <p class="dim">${g.fight.activeFight?'先脫離戰鬥，再使用驛路。':'旅程由區域入口開始。第一次前往新地方，需要網路連線。'}</p>
      ${navigator.serviceWorker?.controller?`<div id="provision">${option('provision','準備離線旅程','map')}</div>`:''}`,'menu')
  }
  command(id:string){
    if(this.busy)return true
    if(id==='routes'){this.open();return true}
    if(id==='provision'){void this.preload();return true}
    if(id==='reconnect'){location.reload();return true}
    if(id==='reopen'){this.g.ui.screen('title',this.g.input);return true}
    if(id.startsWith('ride:')){void this.go(Number(id.split(':')[1]));return true}
    return false
  }
  async go(i:number,resume=false){
    const g=this.g,s=this.s
    if(this.busy)return
    if(!resume&&(!this.allowed(i)||i===this.current))return
    if(!resume&&g.fight.activeFight){g.ui.toast('先脫離戰鬥，等風停下。');return}
    if(!resume)g.save()
    this.busy=true
    g.display.pace.pause()
    g.ui.screen('paused',g.input)
    const caption=i===0&&g.book.has('r6/meal')?
      g.book.has('nightfall')?'河上有一條銀河':'白河又見了底':subtitles[i]
    g.ui.panel('crossing',regions[i],caption,`<div class="passage">${icon('hill')}<span>正在翻過山嶺</span></div>`)
    let pack:Passage|undefined
    try{
      // Paint the intertitle before parsing or building the next world.
      await nextFrame()
      const [result]=await Promise.all([this.read(i),nextFrame()])
      pack=result
    }catch{
      this.busy=false
      g.ui.panel('roadsClosed','山路暫時起霧','旅程已保留',`<article><p>還沒備妥${regions[i]}。請連線後重新開啟遊戲，原本的進度和位置都已保留。</p></article>
        ${option('reconnect','重新開啟','play')}${option(resume?'reopen':'close',resume?'回到標題':'留在原地','back')}`,resume?'reopen':'close')
      return
    }
    const first=!s.visits.includes(i)
    const prev=this.current
    try{
      g.install(pack)
      s.region=i
      if(first)s.visits.push(i)
      if(!resume){
        let {x,z}=g.world.land.spawn,yaw=0
        // Arrive just inside the gate used to leave the previous region.
        if(prev===i+1){
          const next=pack?.region.points.next??[11,-35.7]
          // Step past the village gate's dew so the arrival caption survives the first frame.
          x=next[0];z=next[1]+(i===0?4.21:3.7);yaw=Math.PI
        }
        s.at={x,z,yaw}
      }
    }catch(error){
      this.busy=false
      console.error(error)
      // The old save still describes a valid, mounted world before this trip.
      location.reload()
      return
    }
    this.busy=false
    g.start()
    if(first)g.village.arrive()
    else if(!resume)g.ui.toast(regions[i]+'　·　'+caption,3000)
  }
}
