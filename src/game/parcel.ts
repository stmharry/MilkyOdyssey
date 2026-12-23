import {t} from '../i18n/family.ts'
import {type Journal, type Save, migrate, NewerSave, readable} from './save.ts'
import {archiveKey,copyId,copyPrefix,profileKey,selected,selectionKey} from './library.ts'

const format='MilkyOdyssey'
const version=1
export const fileLimit=64*1024*1024
const record=(v:unknown):v is Record<string,unknown>=>v!=null&&typeof v==='object'&&!Array.isArray(v)
export class BadParcel extends Error {}
const invalid=()=>new BadParcel(t('badBackup'))
export type Series={current:number; journeys:Save[]}
export const stampsFor=({journeys}:Series)=>Array.from({length:7},(_,i)=>i).filter(i=>
  journeys.some(s=>s.found.includes('photo/'+i)))

/** Capture a snapshot before waiting for the separate photo database. A
 * previous or next playthrough may have its own progress and inventory. */
export function collect(book:Journal):Series{
  if(book.stale||book.checkForChanges())throw new BadParcel(t('staleTab'))
  const current=book.data.run
  const journeys=[migrate(book.data)]
  for(let run=current-1;run>=1;run--){
    const save=book.archived(run)
    if(!save)break
    journeys.unshift(save)
  }
  for(let run=current+1;run<=999;run++){
    const save=book.archived(run)
    if(!save)break
    journeys.push(save)
  }
  return {current,journeys}
}

export function pack(series:Series,prints:unknown[],created=Date.now()){
  const file=new Blob([JSON.stringify({format,version,created,...series,prints})],{type:'application/json'})
  if(file.size>fileLimit)throw new BadParcel(t('largeBackup'))
  return file
}

export function unpack(text:string){
  let raw:unknown
  try{raw=JSON.parse(text)}catch{throw invalid()}
  if(!record(raw)||raw.format!==format)throw invalid()
  if(Number(raw.version)>version)throw new NewerSave()
  if(raw.version!==version||!Number.isSafeInteger(raw.current)||
    typeof raw.created!=='number'||!Number.isFinite(new Date(raw.created).getTime())||
    !Array.isArray(raw.journeys)||!raw.journeys.length||raw.journeys.length>999||
    !Array.isArray(raw.prints)||raw.prints.length>7)throw invalid()
  const current=raw.current as number
  const journeys:Save[]=raw.journeys.map(s=>{
    if(!record(s))throw invalid()
    const save=migrate(s)
    // Migration is intentionally permissive for the earliest local saves.
    // A file created by this exporter always contains a full snapshot.
    if(!Number.isInteger(s.run)||s.run!==save.run||s.region!==save.region||
      typeof s.started!=='boolean'||!record(s.at)||!Number.isFinite(s.at.x)||!Number.isFinite(s.at.z)||
      !Array.isArray(s.flags)||!Array.isArray(s.found)||!Array.isArray(s.party)||!s.party.includes('frog')||
      s.lead!==save.lead||s.coins!==save.coins||!record(s.settings))throw invalid()
    return save
  })
  if(!journeys.some(s=>s.run===current)||journeys.some((s,i)=>s.run!==journeys[0].run+i))throw invalid()
  const visits=stampsFor({current,journeys})
  const seen=new Set<number>()
  for(const item of raw.prints){
    if(!record(item)||typeof item.site!=='number'||!visits.includes(item.site)||seen.has(item.site))throw invalid()
    seen.add(item.site)
  }
  return {current,journeys,created:raw.created,prints:raw.prints as unknown[]}
}

export type Copy={id:string;raw:string|null;save?:Save}
export const shortName=(id:string)=>id?t('copyName',{id:id.slice(0,5).toUpperCase()}):t('originalJourney')
function keys(storage:Storage){
  const all:string[]=[]
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i)
    if(key)all.push(key)
  }
  return all
}
export function otherCopies(storage:Storage,active:string):Copy[]{
  const ids=keys(storage).filter(k=>k.startsWith(copyPrefix)).map(k=>k.slice(copyPrefix.length)).filter(id=>copyId.test(id))
  const copies:Copy[]=[]
  for(const id of ['',...ids]){
    if(id===active)continue
    try{copies.push({id,...readable(storage,id)})}
    catch{/* A corrupt or newer save stays untouched. */}
  }
  return copies.sort((a,b)=>a.id&&!b.id?1:!a.id&&b.id?-1:(b.save?.updatedAt??0)-(a.save?.updatedAt??0))
}

/** Only called after the player has approved the preview. Commit the
 * selection last. Quota errors or a racing tab roll back our new keys. */
export function activateCopy(storage:Storage,book:Journal,series:Series,id:string){
  if(!copyId.test(id)||book.checkForChanges()||book.stale)throw invalid()
  const key=profileKey(id)
  if(keys(storage).some(k=>k===key||k.startsWith(key+':')))throw invalid()
  const added:string[]=[]
  try{
    let current=''
    for(const s of series.journeys){
      if(s.run===series.current){current=JSON.stringify(s);continue}
      const archive=archiveKey(id,s.run)
      storage.setItem(archive,JSON.stringify(s))
      added.push(archive)
    }
    if(!current)throw invalid()
    storage.setItem(key,current)
    added.push(key)
    if(!book.select(id,current))throw invalid()
  }catch(error){
    for(const k of added)storage.removeItem(k)
    throw error
  }
}

/** Only an unchanged, inactive, imported copy can be discarded. */
export function discardCopy(storage:Storage,book:Journal,copy:Copy){
  const {id,raw}=copy
  if(!copyId.test(id)||!raw||id===book.profile||book.stale||book.checkForChanges())return false
  const key=profileKey(id)
  if(storage.getItem(key)!==raw||selected(storage.getItem(selectionKey))===id)return false
  for(const k of keys(storage)){
    if(k===key+':backup'||(k.startsWith(key+':run:')&&/^\d{1,3}$/.test(k.slice(key.length+5))))storage.removeItem(k)
  }
  storage.removeItem(key)
  return true
}
