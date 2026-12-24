import {live} from '../i18n/core.ts'
import {t as tr} from '../i18n/travel.ts'
import { record,seconds } from './trial.ts'
import { Offline } from './offline.ts'
import { option } from '../ui/shell.ts'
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
export const stopName=live(()=>[tr('hill'),tr('silent'),tr('sands'),tr('tide'),tr('frost'),tr('herbs'),tr('stars')])
const nextFrame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
const subtitles=live(()=>[tr('river'),tr('bird'),tr('rope'),tr('city'),tr('letter'),tr('missing'),tr('clock')])

export class Travel {
  busy=false
  private cache=new Map<number,Passage>()
  readonly offline=new Offline(()=>this.s.region)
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
    if(region.land.id!==i||chapter.id!==i)throw Error(tr('mismatch'))
    const result={region,chapter}
    this.cache.set(i,result)
    return result
  }
  open(){
    const g=this.g
    if(g.ui.mode==='playing')g.pause()
    const home=this.current
    const routes=regions.map((name,i)=>{
      if(!ready(i))return ''
      const status=i===home?tr('here'):this.s.visits.includes(i)?tr('revisit'):this.allowed(i)?tr('go'):tr('locked')
      const cleared=g.book.has('chapter'+i)
      const time=record(this.s,i),bell=time?tr('bell',{time:seconds(time)}):''
      const dew=this.s.found.filter(id=>id.startsWith('dew'+i+'/')).length
      const total=chapters[i].filter(role=>this.s.run===1?this.s.party.includes(role):
        g.book.has(i===0?role==='egg'?'met':'rescued0':'r'+i+'/join-'+role)).length
      return `<button data-do="ride:${i}" ${!this.allowed(i)||home===i||g.fight.activeFight?'disabled':''} class="waystop ${home===i?'here':''}">
        <i>${cleared?icon('check'):i+1}</i>
        <span>${name}<small>${this.s.visits.includes(i)?tr('route',{dew,pals:total,total:chapters[i].length})+bell:subtitles[i]}</small></span>
        <b>${status}</b>
      </button>`
    }).join('')
    g.ui.panel('routes',tr('routes'),tr('run',{n:this.s.run}),`
      <div class="waystops">${routes}</div>
      <p class="dim">${g.fight.activeFight?tr('unsafe'):tr('move')}</p>
      ${this.offline.markup()}`,'menu')
    void this.offline.refresh()
  }
  command(id:string){
    if(this.busy)return true
    if(id==='routes'){this.open();return true}
    if(id==='provision'){void this.offline.prepare();return true}
    if(id==='reconnect'){location.reload();return true}
    if(id==='reopen'){this.g.ui.screen('title',this.g.input);return true}
    if(id.startsWith('ride:')){void this.go(Number(id.split(':')[1]));return true}
    return false
  }
  async go(i:number,resume=false){
    const g=this.g,s=this.s
    if(this.busy)return
    if(!resume&&(!this.allowed(i)||i===this.current))return
    if(!resume&&g.fight.activeFight){g.ui.toast(tr('fighting'));return}
    if(!resume)g.save()
    this.busy=true
    g.display.pace.pause()
    g.ui.screen('paused',g.input)
    const caption=i===0&&g.book.has('r6/meal')?
      g.book.has('nightfall')?tr('night'):tr('day'):subtitles[i]
    g.ui.panel('crossing',regions[i],caption,`<div class="passage">${icon('hill')}<span>${tr('crossing')}</span></div>`)
    let pack:Passage|undefined
    try{
      // Paint the intertitle before parsing or building the next world.
      await nextFrame()
      const [result]=await Promise.all([this.read(i),nextFrame()])
      // A late download must not replace the world or save an arrival
      // while the window is hidden or its WebGL context is unavailable.
      while(g.suspended)await nextFrame()
      pack=result
    }catch{
      this.busy=false
      g.ui.panel('roadsClosed',tr('closed'),tr('safe'),`<article><p>${tr('unavailable',{place:regions[i]})}</p></article>
        ${option('reconnect',tr('reload'),'play')}${option(resume?'reopen':'close',resume?tr('title'):tr('stay'),'back')}`,resume?'reopen':'close')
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
