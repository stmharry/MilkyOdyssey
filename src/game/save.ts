import {t} from '../i18n/archive.ts'
import { clamp } from '../engine/math.ts'
import { fieldKits, roles, type Role } from './roster.ts'
import { piece } from './economy.ts'
import { spawn } from '../world/valley.ts'
import {archiveKey,profileKey,selected,selectionKey,uniqueId} from './library.ts'
export {SAVE_KEY} from './library.ts'
export const SCHEMA=6
const timedTrials=['race','ledge','clock','dawn','second',
  ...Array.from({length:6},(_,i)=>'echo'+(i+1)),
  ...Array.from({length:7},(_,i)=>'perfect'+i)]
export interface Settings {
  sound:boolean
  music:number
  effects:number
  quality:number
  sensitivity:number
  reduced:boolean
  guides:boolean
  invert:boolean
  haptics:boolean
  rightStick:boolean
  largeActions:boolean
  largeText:boolean
}
export function fresh(now=Date.now()) {
  return {
    schema:SCHEMA, updatedAt:now, started:false, seconds:0, run:1, region:0,
    at:{...spawn,yaw:0}, flags:[] as string[], found:[] as string[], coins:0,
    party:['frog'] as Role[], lead:'frog' as Role, partner:'egg' as Role,
    bonds:{} as Partial<Record<Role,number>>, skills:[0,0,0],talents:[0,0,0],
    kits:[] as Role[], inventory:[] as string[], gear:['','',''], houses:[0,0,0], lastIncome:now, reserve:0,
    trials:0, fastest:0, visits:[0],
    times:{} as Record<string,number>,
    settings:{sound:true,music:.68,effects:.85,quality:-1,sensitivity:1,reduced:false,guides:true,invert:false,haptics:false,
      rightStick:false,largeActions:false,largeText:false} as Settings,
  }
}
export type Save=ReturnType<typeof fresh>
type Dict=Record<string,unknown>
const dict=(v:unknown):v is Dict=>!!v&&typeof v==='object'&&!Array.isArray(v)
const num=(v:unknown,fallback:number,lo:number,hi:number)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,lo,hi):fallback
const int=(v:unknown,fallback=0,hi=1e9)=>Math.floor(num(v,fallback,0,hi))
const strings=(v:unknown)=>Array.isArray(v)?[...new Set(v.filter((s):s is string=>typeof s==='string'&&/^[a-z0-9_:.\/-]{1,96}$/i.test(s)))].slice(0,2000):[]
const triple=(v:unknown,limit:number)=>[0,1,2].map(i=>Array.isArray(v)?int(v[i],0,limit):0)

export class NewerSave extends Error {}
export function migrate(input:unknown,now=Date.now()):Save {
  if(!dict(input))throw new Error(t('unknownFormat'))
  if(Number(input.schema)>SCHEMA)throw new NewerSave(t('newerSave'))
  if(!Number.isInteger(input.schema)||Number(input.schema)<0)throw new Error(t('missingVersion'))
  const s=fresh(now)
  s.updatedAt=num(input.updatedAt,now,0,Number.MAX_SAFE_INTEGER)
  s.started=input.started===true
  s.seconds=int(input.seconds);s.run=Math.max(1,int(input.run,1,999))
  s.region=int(input.region,0,6)
  if(Array.isArray(input.visits))s.visits=[...new Set([0,...input.visits.filter(n=>Number.isInteger(n)&&n>0&&n<=6)])]
  if(!s.visits.includes(s.region))s.visits.push(s.region)
  if(dict(input.times))for(const k of timedTrials)if(int(input.times[k]))s.times[k]=int(input.times[k],0,86400000)
  if(dict(input.at)) {
    const x=num(input.at.x,spawn.x,-51,51),z=num(input.at.z,spawn.z,-51,51)
    if(Math.hypot(x,z)<=50)s.at={x,z,yaw:num(input.at.yaw,0,-1e5,1e5)}
  }
  s.flags=strings(input.flags);s.found=strings(input.found)
  s.coins=int(input.coins??input.frogCoins)
  const party=strings(input.party)
  // A prior release could finish the introductions before recruitment existed.
  if(s.flags.includes('met'))party.push('egg')
  if(s.flags.includes('rescued0'))party.push('dog')
  s.party=roles.filter(r=>r==='frog'||party.includes(r))
  s.lead=s.party.find(r=>r===input.lead)??'frog'
  s.partner=s.party.find(r=>r===input.partner&&r!==s.lead)??s.party.find(r=>r!==s.lead)??'egg'
  if(dict(input.bonds))for(const role of s.party){
    if(Object.hasOwn(input.bonds,role))s.bonds[role]=int(input.bonds[role],0,100)
  }
  if(s.party.includes('egg')&&!s.bonds.egg)s.bonds.egg=1
  // Through 0.8.4, closing the page inside the last letter saved the third
  // urn and its 26 coins before the final conversation paid out. A completed
  // post office always has the flag. Repair only this otherwise stuck case.
  if(s.flags.includes('rescued0')&&!s.flags.includes('post')&&s.flags.length<2000&&
    [0,1,2].every(i=>s.found.includes('nose0/'+i))){
    s.flags.push('post')
    s.coins=Math.min(1e9,s.coins+72)
    s.bonds.dog=Math.min(100,(s.bonds.dog??0)+3)
  }
  s.skills=triple(input.skills,5)
  s.talents=triple(input.talents,2).map((branch,tree)=>s.skills[tree]>=2?branch:0)
  s.houses=triple(input.houses,3)
  s.reserve=int(input.reserve,0,8*3600*1000*28)
  s.trials=int(input.trials);s.fastest=int(input.fastest,0,86400000)
  const kits=strings(input.kits)
  s.kits=s.party.filter(role=>fieldKits[role]&&kits.includes(role))
  s.inventory=strings(input.inventory)
  if(Array.isArray(input.gear))for(let i=0;i<3;i++)if(s.inventory.includes(input.gear[i])&&piece(input.gear[i])?.slot===i)s.gear[i]=input.gear[i]
  s.lastIncome=num(input.lastIncome,now,0,now)
  const cfg=input.settings
  if(dict(cfg)){
    for(const field of ['sound','guides','reduced','invert','haptics','rightStick','largeActions','largeText'] as const)if(typeof cfg[field]==='boolean')s.settings[field]=cfg[field]
    s.settings.music=num(cfg.music,.68,0,1)
    s.settings.effects=num(cfg.effects,.85,0,1)
    s.settings.quality=Math.round(num(cfg.quality,-1,-1,2))
    s.settings.sensitivity=num(cfg.sensitivity,1,.35,2.25)
  }
  return s
}

/** A new morning carries memories and property forward, but all gates,
 * one-time encounters and story choices belong to this journey alone. */
export function anotherMorning(old:Save,now=Date.now()):Save {
  if(!old.flags.includes('chapter6')||!old.flags.includes('r6/meal')||old.run>=999)throw new Error(t('breakfastFirst'))
  const pass=migrate(old,now)
  return {...fresh(now),run:old.run+1,found:pass.found.filter(id=>/^(?:photo\/(?:[0-6]|set)|garden\/(?:[0-6]|eighth)|award\/[a-z0-9-]+)$/.test(id)),
    party:pass.party,lead:pass.lead,partner:pass.partner,
    coins:pass.coins,bonds:pass.bonds,skills:pass.skills,talents:pass.talents,
    kits:pass.kits,inventory:pass.inventory,gear:pass.gear,houses:pass.houses,reserve:pass.reserve,
    lastIncome:pass.lastIncome,fastest:pass.fastest,trials:pass.trials,times:pass.times,
    settings:pass.settings}
}
export type Store=Pick<Storage,'setItem'|'getItem'>
/** Preview a saved profile with the same previous-save fallback used
 * on launch. An incompatible newer revision must never be hidden. */
export function readable(storage:Store,id:string,active=storage.getItem(profileKey(id))){
  const backup=storage.getItem(profileKey(id)+':backup')
  for(const raw of [active,backup]){
    if(!raw)continue
    try{return {raw,save:migrate(JSON.parse(raw))}}
    catch(error){if(error instanceof NewerSave)throw error}
  }
  if(id||active||backup)throw new Error(t('noReadableSave'))
  return {raw:null,save:undefined}
}

export class Journal {
  data=fresh()
  // A warning can outlive the language that was active when it occurred.
  private notice?:()=>string
  get error(){return this.notice?.()??''}
  protected=false
  stale=false
  private leaving=false
  private unsaved=false
  private marker:string|null=null
  readonly profile:string=''
  get key(){return profileKey(this.profile)}
  // Compare the active key verbatim, even when data came from a migrated backup.
  private expected:string|null=null
  private recovered=false
  get canBegin(){return this.has('chapter6')&&this.has('r6/meal')&&this.data.run<999}
  constructor(private storage?:Store) {
    try {
      this.storage??=window.localStorage
      this.marker=this.storage.getItem(selectionKey)
      this.profile=selected(this.marker)
      this.expected=this.storage.getItem(this.key)
      try{
        const {raw,save}=readable(this.storage,this.profile,this.expected)
        if(save)this.data=save
        if(raw!==this.expected){this.recovered=true;this.notice=()=>t('recovered')}
      }catch(e){
        this.protected=true
        this.notice=e instanceof NewerSave?()=>t('updateToLoad'):()=>t('readFailed')
      }
    }catch{this.protected=true;this.notice=()=>t('storageUnavailable')}
  }
  private changed(live:string|null){
    if(this.storage?.getItem(selectionKey)!==this.marker){
      this.protected=this.stale=true
      this.notice=()=>t('saveChanged')
      return true
    }
    if(live===this.expected)return false
    this.protected=this.stale=true
    this.notice=()=>t('progressChanged')
    if(live){
      try{
        if(migrate(JSON.parse(live)).run!==this.data.run)this.notice=()=>t('journeyChanged')
      }catch(e){
        if(e instanceof NewerSave)this.notice=()=>t('updateRequired')
      }
    }
    return true
  }
  /** Report a newly detected conflict once, even if storage events arrive late. */
  checkForChanges():boolean{
    if(this.protected||this.leaving||!this.storage)return false
    try{return this.changed(this.storage.getItem(this.key))}
    catch{return false}
  }
  private commit(db:Store,data:Save){
    const raw=JSON.stringify(data)
    db.setItem(this.key,raw)
    this.expected=raw
    this.recovered=this.unsaved=false
  }
  /** The save preview belongs to a particular revision. A stale preview
   * cannot activate a removed or more recently played copy. */
  select(id:string,preview:string|null) {
    if(this.stale||this.leaving||!this.storage||this.profile===id)return false
    // A failed pause save must be retried before leaving the in-memory run.
    if(this.protected&&this.data.started||this.unsaved&&!this.write())return false
    try{
      const db=this.storage
      if(this.changed(db.getItem(this.key)))return false
      if(readable(db,id).raw!==preview)return false
      db.setItem(selectionKey,id+':'+uniqueId())
      this.leaving=true
      return true
    }catch{return false}
  }
  archived(run:number){
    if(run<1||run>999||!Number.isInteger(run))return
    const saved=this.storage?.getItem(archiveKey(this.profile,run))
    if(saved==null)return
    const data=migrate(JSON.parse(saved))
    if(data.run!==run)throw new Error(t('saveIdMismatch'))
    return data
  }
  /** Commit to the active key last. A failure writing any preceding copy
   * leaves the active save untouched. Never replace an existing later run. */
  turnPage(run:number,create=false){
    if(this.protected||this.leaving||!this.storage)return false
    const db=this.storage,current=this.data
    if(!Number.isInteger(run)||Math.abs(run-current.run)!==1||run<1||run>999)return false
    try{
      const live=db.getItem(this.key)
      if(this.changed(live)||(!live&&!this.recovered))return false
      const archived=this.archived(run)
      if(create&&(!this.canBegin||archived||run!==current.run+1))return false
      const next=create?anotherMorning(current):archived
      if(!next)return false
      this.archived(current.run) // protect a newer-format archive in this slot
      const before=JSON.stringify(current)
      next.settings={...current.settings}
      next.updatedAt=Date.now()
      db.setItem(archiveKey(this.profile,current.run),before)
      db.setItem(this.key+':backup',before)
      this.commit(db,next)
      // A pagehide autosave on the way to the title must not undo the switch.
      this.leaving=true
      return true
    }catch(e){
      this.notice=e instanceof NewerSave?()=>t('newerJourney'):()=>t('switchFailed')
      return false
    }
  }
  write() {
    if(this.leaving)return true
    if(this.protected||!this.storage)return false
    try{
      const old=this.storage.getItem(this.key)
      if(this.changed(old))return false
      if(old&&!this.recovered){
        try{this.storage.setItem(this.key+':backup',old)}catch{} // best effort under quota
      }
      this.data.updatedAt=Date.now()
      this.commit(this.storage,this.data)
      this.notice=undefined
      return true
    }catch{
      this.unsaved=true
      this.notice=()=>t('writeFailed')
      return false
    }
  }
  has(id:string){return this.data.flags.includes(id)}
  mark(id:string){if(!this.has(id))this.data.flags.push(id)}
  find(id:string,coins=0){
    if(this.data.found.includes(id))return false
    this.data.found.push(id)
    this.data.coins+=coins
    return true
  }
}
