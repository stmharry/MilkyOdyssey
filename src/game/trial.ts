import { t } from '../i18n/battle.ts'
import { locale } from '../i18n/core.ts'
import { piece } from './economy.ts'
import type { Save } from './save.ts'

export const seconds=(ms:number)=>t('seconds',{n:(ms/1000).toFixed(2)})
export const record=(s:Save,i:number)=>i?s.times['echo'+i]??0:s.fastest
export const clearRecord=(s:Save,i:number)=>s.times['perfect'+i]??0
export const keys=[0,1,2,3,4,5,6] as const
export const earned=(s:Save)=>keys.filter(i=>record(s,i)>0)
export const medals=(s:Save)=>earned(s).length
export const purse=(region:number)=>60+region*8
export function bestTimes(s:Save,i:number){
  const fastest=record(s,i),clean=clearRecord(s,i)
  if(!fastest)return t('noRecord')
  const time=seconds(fastest)
  return clean?t('fastestBoth',{time,clean:seconds(clean)}):t('fastest',{time})
}

/** Replay on the fixed game clock. Menu and dialogue do not count,
 * slow motion and hit stops do, and leaving abandons this attempt. */
export class Trial {
  ticks=0
  hurt=false
  private summary?:()=>string
  get result(){return this.summary?.()??''}
  constructor(readonly region=0){}
  get ms(){return Math.round(this.ticks*1000/60)}
  get clock(){return (this.ticks/60).toFixed(1)}
  finish(s:Save){
    if(this.summary)return 0
    const i=this.region,time=Math.max(1,this.ms)
    const old=record(s,i),clean=clearRecord(s,i)
    const best=!old||old>time
    const blade=i===0&&!s.flags.includes('rematch')
    if(!i){
      s.trials++
      if(best)s.fastest=time
      if(blade)s.flags.push('rematch')
    }else if(best)s.times['echo'+i]=time
    if(!this.hurt&&(!clean||clean>time))s.times['perfect'+i]=time
    const all=!old&&medals(s)===7
    const amount=purse(i)+(this.hurt?0:30)+(all?120:0)
    s.coins+=amount
    const hurt=this.hurt
    this.summary=()=>[
      seconds(time),best?t('newRecord'):'',hurt?'':t('noHits'),
      blade?t('unlockBlade',{blade:piece('blade')!.name}):'',
      all?t('allNotes'):!old?t('chime'):'',t('coins',{amount}),
    ].filter(Boolean).join(locale()==='en'?' · ':'　')
    return amount
  }
}
