import {t} from '../i18n/archive.ts'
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
  <div><b>${t('saveHeading',{region:regions[s.region],lead:names[s.lead]})}</b>
  <small>${t('saveSummary',{run:s.run,family:s.party.length,coins:s.coins})}</small></div></section>`
const reason=(e:unknown)=>e instanceof NewerSave?t('newerBackup'):
  e instanceof BadParcel?e.message:t('unreadableBackup')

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
      save?t('copySummary',{region:regions[save.region],run:save.run}):t('notStarted'))).join('')
    const status=message?`<p class="backupNote" role="status">${message}</p>`:''
    const canPack=!book.protected||book.data.started
    const actions=book.stale?option('reconnect',t('reloadProgress'),'book'):
      (canPack?option('backup:prepare',t('makeBackup'),'save','JSON'):`<p>${t('originalUnreadable')}</p>`)+
      (local?option('backup:pick',t('importFile'),'plus'):`<p>${t('cannotStoreCopy')}</p>`)
    ui.panel('backups',t('backupTitle'),shortName(book.profile),`${status}${summary(book.data)}
      ${actions}
      <input hidden type="file" id="pickBackup" accept=".json,application/json">
      ${cards?`<h3>${t('otherSaves')}</h3>`+cards:''}
      <p class="backupHint">${t('backupHint')}</p>`,'settings')
  }
  private async prepare(){
    const turn=++this.turn
    this.screen(t('makeBackup'),t('backupTitle'),`<p role="status">${t('packing')}</p>`)
    try{
      const book=this.g.book,series=collect(book),stamps=stampsFor(series)
      const prints=await this.g.photo.prints.pack(stamps)
      if(turn!==this.turn)return
      const now=Date.now(),light=pack(series,[],now)
      const full=prints.length?pack(series,prints,now):light
      const stamp=date(now).replace(' ','-').replace(':','')
      this.outgoing={full,light,stamp}
      this.screen(t('downloadTitle'),shortName(book.profile),`${summary(book.data)}
        ${option('backup:download',t('downloadBackup'),'save',size(full))}
        ${prints.length?option('backup:light',t('downloadProgress'),'scroll',size(light)):''}
        <p class="backupHint">${t('backupContents',{runs:series.journeys.length,photos:prints.length,stamps:stamps.length})}${prints.length<stamps.length?t('missingPhotos'):''}${t('downloadLocation')}</p>`)
    }catch(error){if(turn===this.turn)this.open(reason(error))}
  }
  private download(light:boolean){
    const out=this.outgoing
    if(!out)return
    const link=document.createElement('a')
    const url=URL.createObjectURL(light?out.light:out.full)
    const stamp=out.stamp
    link.download=(light?t('progressFilename',{stamp}):t('backupFilename',{stamp}))+'.json'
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
    this.screen(t('checkBackup'),t('backupTitle'),`<p role="status">${t('checkingBackup')}</p>`)
    try{
      if(file.size>fileLimit)throw new BadParcel(t('oversizedBackup'))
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
      this.screen(t('importTitle'),date(created),`${summary(save)}
        <p class="backupHint">${t('importPreview',{runs:journeys.length,photos:photos.size})}</p>
        ${gallery?'<div class="parcelPrints">'+gallery+'</div>':''}
        ${option('backup:install',t('importCopy'),'check')}
        ${photos.size?option('backup:noPhotos',t('importProgress'),'scroll'):''}
        ${option('backups',t('cancel'),'back')}`)
    }catch(error){if(turn===this.turn)this.open(reason(error))}
  }
  private async install(light:boolean){
    const incoming=this.pending,book=this.g.book
    if(!incoming||this.committing)return
    this.committing=true
    this.screen(t('importTitle'),t('backupTitle'),`<p role="status">${t('savingCopy')}</p>`)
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
      this.open(book.stale?book.error:t('importFailed'))
    }finally{this.committing=false}
  }
  private details(i:number){
    const copy=this.chosen=this.copies[i]
    if(!copy)return
    const {id,save}=copy
    this.screen(shortName(id),save?date(save.updatedAt):t('emptyDevice'),`${save?summary(save):''}
      ${option('backup:switch',save?t('openSave'):t('returnToOriginal'),'play')}
      ${option('backups',t('cancel'),'back')}
      ${id?option('backup:remove',t('removeCopy'),'close'):''}`)
  }
  private async discard(copy:Copy){
    if(this.committing)return
    this.committing=true
    try{
      if(!discardCopy(localStorage,this.g.book,copy)){this.open(t('retrySaveSwitch'));return}
      const erased=await erasePrints(copy.id).then(()=>true,()=>false)
      this.open(erased?t('copyDeleted'):t('photosRemain'))
    }catch{this.open(t('retrySaveSwitch'))}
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
        else this.open(t('retrySaveSwitch'))
      }else if(id==='backup:remove'&&target.id){
        this.screen(t('deleteTitle'),shortName(target.id),`${target.save?summary(target.save):''}
          <p class="backupHint">${t('deleteWarning')}</p>
          ${option('backups',t('cancel'),'back')}
          <div class="discard">${option('backup:confirm',t('confirmDelete'),'close')}</div>`)
      }else if(id==='backup:confirm'&&ui.page==='backupDetail'&&el('content').querySelector('.discard')){
        void this.discard(target)
      }
    }
    return true
  }
}
