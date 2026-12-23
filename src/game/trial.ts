import type { Save } from './save.ts'

export const seconds=(ms:number)=>(ms/1000).toFixed(2)+' 秒'

/** Replay on the fixed game clock. Menu and dialogue do not count,
 * slow motion and hit stops do, and leaving abandons this attempt. */
export class Trial {
  ticks=0
  hurt=false
  result=''
  get ms(){return Math.round(this.ticks*1000/60)}
  get clock(){return (this.ticks/60).toFixed(1)}
  finish(s:Save){
    if(this.result)return 0
    const time=Math.max(1,this.ms)
    const best=!s.fastest||s.fastest>time
    const first=!s.flags.includes('rematch')
    const amount=60+(this.hurt?0:30)
    s.coins+=amount
    s.trials++
    if(best)s.fastest=time
    if(first)s.flags.push('rematch')
    this.result=[seconds(time),best?'新紀錄':'',this.hurt?'':'無傷',first?'解鎖碎星刃':'','＋'+amount+' 蛙幣'].filter(Boolean).join('　')
    return amount
  }
}
