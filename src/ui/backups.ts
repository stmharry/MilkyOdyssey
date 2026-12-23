import type {Adventure} from '../game/adventure.ts'
import {uniqueId} from '../game/library.ts'
import {activateCopy,BadParcel,collect,discardCopy,fileLimit,otherCopies,pack,
  shortName,stampsFor,unpack,type Copy,type Series} from '../game/parcel.ts'
import {names,regions} from '../game/roster.ts'
import {NewerSave,type Save} from '../game/save.ts'
import {erasePrints,installPrints,unpackPrints} from '../photo/prints.ts'
import {el,option} from './shell.ts'
import {icon} from './icons.ts'
import './backups.css'

type Incoming=Series&{photos:Map<number,ArrayBuffer>}
type Outgoing={full:Blob;light:Blob;stamp:string}
const two=(i:number)=>('0'+i).slice(-2)
const date=(n:number)=>{
  const d=new Date(n)
  return `${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`
}
const size=(b:Blob)=>b.size>1048576?(b.size/1048576).toFixed(1)+' MB':Math.ceil(b.size/1024)+' KB'
const summary=(s:Save)=>`<section class="travelStamp">
  <div class="seal">${icon('hill')}</div>
  <div><b>${regions[s.region]}　·　${names[s.lead]}</b>
  <small>第 ${s.run} 趟　·　${s.party.length} 位家人　·　${s.coins} 蛙幣</small></div></section>`
const reason=(e:unknown)=>e instanceof NewerSave?'備份來自更新的版本。請先更新遊戲。':
  e instanceof BadParcel?e.message:'檔案無法讀取。請選擇從遊戲下載的 JSON 備份。'
const empty='這台裝置尚未啟程'
const retry='無法切換存檔。請檢查儲存空間，或重新開啟遊戲。'

/** All file, thumbnail and download URLs stay in this tab. Opening the
 * picker, cancelling or previewing must not select a different profile. */
export class Backups{
  private turn=0
  private urls:string[]=[]
  private pending?:Incoming
  private outgoing?:Outgoing
  private copies:Copy[]=[]
  private chosen?:Copy
  private committing=false
  constructor(private g:Adventure){}
  private reset(){
    this.turn++
    for(const url of this.urls)URL.revokeObjectURL(url)
    this.urls=[]
    this.pending=this.outgoing=this.chosen=undefined
    this.copies=[]
  }
  private screen(name:string,tag:string,body:string,back='backups'){
    this.g.ui.panel('backupDetail',name,tag,body,back)
  }
  private open(message=''){
    this.reset()
    const {ui,book}=this.g
    let local=true
    try{this.copies=otherCopies(localStorage,book.profile)}
    catch{local=false}
    const cards=this.copies.map(({id,save},i)=>option('backup:choose:'+i,shortName(id),id?'book':'home',
      save?regions[save.region]+' · 第 '+save.run+' 趟':'尚未啟程')).join('')
    const status=message?`<p class="backupNote" role="status">${message}</p>`:''
    const canPack=!book.protected||book.data.started
    const actions=book.stale?option('reconnect','讀取新進度','book'):
      (canPack?option('backup:prepare','製作備份','save','JSON'):'<p>無法讀取原存檔，檔案已保留。</p>')+
      (local?option('backup:pick','從檔案匯入','plus'):'<p>裝置無法儲存副本。</p>')
    ui.panel('backups','旅程備份',shortName(book.profile),`${status}${summary(book.data)}
      ${actions}
      <input hidden type="file" id="pickBackup" accept=".json,application/json">
      ${cards?'<h3>其他存檔</h3>'+cards:''}
      <p class="backupHint">進度與明信片只在這台裝置。換機前，先下載備份。匯入會建立獨立副本，隨時可以切換回來。</p>`,'settings')
  }
  private async prepare(){
    const turn=++this.turn
    this.screen('製作備份','旅程備份','<p role="status">正在整理旅程與明信片…</p>')
    try{
      const book=this.g.book,series=collect(book),stamps=stampsFor(series)
      const prints=await this.g.photo.prints.pack(stamps)
      if(turn!==this.turn)return
      const now=Date.now(),light=pack(series,[],now)
      const full=prints.length?pack(series,prints,now):light
      const stamp=date(now).replace(' ','-').replace(':','')
      this.outgoing={full,light,stamp}
      this.screen('下載備份',shortName(book.profile),`${summary(book.data)}
        ${option('backup:download','下載備份檔','save',size(full))}
        ${prints.length?option('backup:light','只下載進度','scroll',size(light)):''}
        <p class="backupHint">共 ${series.journeys.length} 趟旅程，含 ${prints.length} 張相片與 ${stamps.length} 枚郵戳。${prints.length<stamps.length?'部分相片無法讀取，郵戳與回信仍會保留。':''}檔案會存入裝置的下載項目。</p>`)
    }catch(error){if(turn===this.turn)this.open(reason(error))}
  }
  private download(light:boolean){
    const out=this.outgoing
    if(!out)return
    const link=document.createElement('a')
    const url=URL.createObjectURL(light?out.light:out.full)
    link.download='奶蛙傳說-'+(light?'進度-':'備份-')+out.stamp+'.json'
    link.href=url
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
  }
  private pick(){
    const field=el<HTMLInputElement>('pickBackup')
    if(!field)return
    field.value=''
    const turn=this.turn
    field.onchange=()=>{
      const file=field.files?.[0]
      if(file&&turn===this.turn)void this.preview(file)
    }
    field.click()
  }
  private async preview(file:File){
    const turn=++this.turn
    this.screen('檢查備份','旅程備份','<p role="status">正在檢查旅程與相片…</p>')
    try{
      if(file.size>fileLimit)throw new BadParcel('備份檔案過大。請選擇小於 64 MB 的檔案。')
      const text=await file.text()
      if(turn!==this.turn)return
      const {current,journeys,created,prints}=unpack(text)
      const photos=unpackPrints(prints)
      for(const data of photos.values()){
        const url=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}))
        this.urls.push(url)
        const img=new Image()
        img.src=url
        await img.decode()
        if(turn!==this.turn)return
      }
      this.pending={current,journeys,photos}
      const save=journeys.find(s=>s.run===current)!
      const gallery=this.urls.map((src,i)=>`<img src="${src}" alt="${regions[[...photos.keys()][i]]}">`).join('')
      this.screen('匯入旅程',date(created),`${summary(save)}
        <p class="backupHint">共 ${journeys.length} 趟旅程，含 ${photos.size} 張相片。確認後會開啟新副本，原存檔與相片都會保留。</p>
        ${gallery?'<div class="parcelPrints">'+gallery+'</div>':''}
        ${option('backup:install','匯入並開啟副本','check')}
        ${photos.size?option('backup:noPhotos','只匯入進度','scroll'):''}
        ${option('backups','取消','back')}`)
    }catch(error){if(turn===this.turn)this.open(reason(error))}
  }
  private async install(light:boolean){
    const incoming=this.pending,book=this.g.book
    if(!incoming||this.committing)return
    this.committing=true
    this.screen('匯入旅程','旅程備份','<p role="status">正在儲存副本…</p>')
    const photos=light?new Map<number,ArrayBuffer>():incoming.photos
    let installed=false,id=''
    try{
      id=uniqueId()
      if(book.stale||book.checkForChanges())throw Error()
      await installPrints(id,photos)
      installed=photos.size>0
      activateCopy(localStorage,book,incoming,id)
      location.reload()
    }catch{
      if(installed)await erasePrints(id).catch(()=>{})
      this.open(book.stale?book.error:'匯入未完成，原存檔已保留。請確認儲存空間，也可以只匯入進度。')
    }finally{this.committing=false}
  }
  private details(i:number){
    const copy=this.chosen=this.copies[i]
    if(!copy)return
    const {id,save}=copy
    this.screen(shortName(id),save?date(save.updatedAt):empty,`${save?summary(save):''}
      ${option('backup:switch',save?'開啟這份存檔':'回到原始旅程','play')}
      ${option('backups','取消','back')}
      ${id?option('backup:remove','刪除此副本','close'):''}`)
  }
  private async discard(copy:Copy){
    if(this.committing)return
    this.committing=true
    try{
      if(!discardCopy(localStorage,this.g.book,copy)){this.open(retry);return}
      const erased=await erasePrints(copy.id).then(()=>true,()=>false)
      this.open(erased?'已刪除副本。':'已刪除副本。裝置暫時無法清除相片。')
    }catch{this.open(retry)}
    finally{this.committing=false}
  }
  command(id:string){
    const {ui,book,travel}=this.g
    if(this.committing)return true
    if(id!=='backups'&&!id.startsWith('backup:')){
      if(ui.page==='backups'||ui.page==='backupDetail')this.reset()
      return false
    }
    if(travel.busy||(ui.mode!=='title'&&ui.mode!=='paused'))return true
    if(id==='backups'){this.open();return true}
    if(ui.page==='backups'){
      if(id==='backup:prepare')void this.prepare()
      if(id==='backup:pick')this.pick()
      if(id.startsWith('backup:choose:'))this.details(Number(id.split(':')[2]))
    }else if(ui.page==='backupDetail'){
      if(id==='backup:download'||id==='backup:light')this.download(id==='backup:light')
      if(id==='backup:install'||id==='backup:noPhotos')void this.install(id==='backup:noPhotos')
      const target=this.chosen
      if(!target)return true
      if(id==='backup:switch'){
        if(book.select(target.id,target.raw))location.reload()
        else this.open(retry)
      }else if(id==='backup:remove'&&target.id){
        this.screen('刪除副本',shortName(target.id),`${target.save?summary(target.save):''}
          <p class="backupHint">這份副本的每一趟旅程和所有相片都會永久刪除。其他存檔不受影響。</p>
          ${option('backups','取消','back')}
          <div class="discard">${option('backup:confirm','確定永久刪除','close')}</div>`)
      }else if(id==='backup:confirm'&&ui.page==='backupDetail'&&el('content').querySelector('.discard')){
        void this.discard(target)
      }
    }
    return true
  }
}
