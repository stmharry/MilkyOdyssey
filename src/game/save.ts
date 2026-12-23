import { clamp } from '../engine/math.ts'
import { roles, type Role } from './roster.ts'
import { piece } from './economy.ts'
import { spawn } from '../world/valley.ts'

export const SAVE_KEY='milky-odyssey:journey'
export const SCHEMA=5
export interface Settings {
  sound:boolean
  music:number
  effects:number
  quality:number
  sensitivity:number
  reduced:boolean
  guides:boolean
  invert:boolean
}
export function fresh(now=Date.now()) {
  return {
    schema:SCHEMA, updatedAt:now, started:false, seconds:0, run:1, region:0,
    at:{...spawn,yaw:0}, flags:[] as string[], found:[] as string[], coins:0,
    party:['frog'] as Role[], lead:'frog' as Role, partner:'egg' as Role,
    bonds:{} as Partial<Record<Role,number>>, skills:[0,0,0],talents:[0,0,0],
    inventory:[] as string[], gear:['','',''], houses:[0,0,0], lastIncome:now, reserve:0,
    trials:0, fastest:0, visits:[0],
    times:{} as Record<string,number>,
    settings:{sound:true,music:.68,effects:.85,quality:-1,sensitivity:1,reduced:false,guides:true,invert:false} as Settings,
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
  if(!dict(input))throw new Error('存檔格式無法辨識')
  if(Number(input.schema)>SCHEMA)throw new NewerSave('存檔來自更新的旅程版本')
  if(!Number.isInteger(input.schema)||Number(input.schema)<0)throw new Error('存檔缺少版本')
  const s=fresh(now)
  s.updatedAt=num(input.updatedAt,now,0,Number.MAX_SAFE_INTEGER)
  s.started=input.started===true
  s.seconds=int(input.seconds);s.run=Math.max(1,int(input.run,1,999))
  s.region=int(input.region,0,6)
  if(Array.isArray(input.visits))s.visits=[...new Set([0,...input.visits.filter(n=>Number.isInteger(n)&&n>0&&n<=6)])]
  if(!s.visits.includes(s.region))s.visits.push(s.region)
  if(dict(input.times))for(const k of ['race','ledge','clock'])if(int(input.times[k]))s.times[k]=int(input.times[k],0,86400000)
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
  s.skills=triple(input.skills,5)
  s.talents=triple(input.talents,2).map((branch,tree)=>s.skills[tree]>=2?branch:0)
  s.houses=triple(input.houses,3)
  s.reserve=int(input.reserve,0,8*3600*1000*21)
  s.trials=int(input.trials);s.fastest=int(input.fastest,0,86400000)
  s.inventory=strings(input.inventory)
  if(Array.isArray(input.gear))for(let i=0;i<3;i++)if(s.inventory.includes(input.gear[i])&&piece(input.gear[i])?.slot===i)s.gear[i]=input.gear[i]
  s.lastIncome=num(input.lastIncome,now,0,now)
  const cfg=input.settings
  if(dict(cfg)){
    for(const field of ['sound','guides','reduced','invert'] as const)if(typeof cfg[field]==='boolean')s.settings[field]=cfg[field]
    s.settings.music=num(cfg.music,.68,0,1)
    s.settings.effects=num(cfg.effects,.85,0,1)
    s.settings.quality=Math.round(num(cfg.quality,-1,-1,2))
    s.settings.sensitivity=num(cfg.sensitivity,1,.35,2.25)
  }
  return s
}

export type Store=Pick<Storage,'setItem'|'getItem'>
export class Journal {
  data=fresh()
  error=''
  protected=false
  constructor(private storage?:Store) {
    try {
      this.storage??=window.localStorage
      const backup=this.storage.getItem(SAVE_KEY+':backup')
      const current=this.storage.getItem(SAVE_KEY)
      for(const raw of [current,backup]){
        if(!raw)continue
        try{
          this.data=migrate(JSON.parse(raw))
          if(raw!==current)this.error='已從上一份存檔復原'
          return
        }catch(e){
          if(e instanceof NewerSave){this.protected=true;this.error='存檔版本較新，請連線更新遊戲。原存檔已保留。';return}
        }
      }
      if(current||backup){
        this.protected=true
        this.error='存檔讀取失敗。已保留原檔，本次進度暫存於記憶體。'
      }
    }catch{this.error='儲存空間無法使用，本次進度只保留到離開。'}
  }
  write() {
    if(this.protected||!this.storage)return false
    try{
      const old=this.storage.getItem(SAVE_KEY)
      if(old) {
        try{
          migrate(JSON.parse(old))
          this.storage.setItem(SAVE_KEY+':backup',old)
        }catch(e){
          if(e instanceof NewerSave){this.protected=true;this.error='請連線更新遊戲，原存檔已保留。';return false}
        }
      }
      this.data.updatedAt=Date.now()
      this.storage.setItem(SAVE_KEY,JSON.stringify(this.data))
      this.error=''
      return true
    }catch{
      this.error='無法存檔，請確認裝置的可用空間。'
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
