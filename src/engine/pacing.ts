import { clamp } from './math.ts'

// Cap the back buffer, never the CSS canvas or the input coordinates.
// Leave small 1x screens alone when the fill-rate fallback is already met.
export function resolution(w:number,h:number,ratio:number,quality:number,relief:number){
  const pixels=quality===2?2250000:quality===1?1200000:[615000,440000,310000][relief]
  const scale=Math.min(Math.sqrt(pixels/(w*h)),ratio*[.8,1,1.15][quality],1.85)
  return {width:Math.max(1,Math.round(w*scale)),height:Math.max(1,Math.round(h*scale))}
}

/** Render submission intervals only. No storage, network, readback or GPU
 * timer extension. Keep paused tabs and menu time out of the sample. */
export class Pacing {
  quality:number
  auto=true
  capped=false
  relief=0
  private last?:number
  private lastTick?:number
  private headroom=0
  private carry=0
  private warmup=4
  private stable=0
  private span=0
  private severe=0
  private count=0
  private samples=new Float32Array(120)
  private total=0
  private penalty=0
  constructor(readonly mobile:boolean){
    this.quality=mobile?1:2
  }
  select(level:number){
    this.auto=level<0
    this.quality=this.auto?(this.mobile?1:2):clamp(level,0,2)
    this.capped=false
    this.relief=0
    this.stable=this.penalty=0
    this.clear()
  }
  private window(){
    this.span=this.count=this.severe=0
  }
  pause(){
    this.last=this.lastTick=undefined
    this.headroom=this.carry=0
    this.window()
  }
  clear(){
    this.pause()
    this.warmup=4;this.total=0
  }
  sample(now:number){
    if(this.last===undefined||this.lastTick===undefined){
      this.last=this.lastTick=now
      return true
    }
    const raw=now-this.lastTick,dt=now-this.last
    this.lastTick=now
    if(dt<=0)return false
    if(this.capped){
      // Monitor uncapped rAF cadence too. A healthy run can leave the 30 Hz
      // fallback, even though its own presented intervals average 33 ms.
      this.headroom=raw<21.5?this.headroom+raw:Math.max(0,this.headroom-raw*3)
      if(this.headroom>4200){
        this.capped=false
        this.warmup=3
        this.stable=this.headroom=this.carry=0
        this.window()
      }else{
        // Choose the nearest display refresh to each 30 Hz deadline. Some
        // displays run at 72, 75 or 144 Hz. Discarding fractional time at
        // every frame would systematically fall below the desired cadence.
        const period=1000/30
        this.carry+=raw
        if(this.carry+Math.min(raw,period)*.5<period)return false
        this.carry=clamp(this.carry-period,-period*.5,period*.5)
      }
    }
    this.last=now
    this.samples[this.total++%this.samples.length]=dt
    if(!this.auto)return true
    if(this.warmup>0){this.warmup--;return true}
    this.span+=dt;this.count++
    this.severe=dt>63?this.severe+1:0
    if((this.span<1650||this.count<18)&&this.severe<4)return true
    const avg=this.span/this.count
    if(this.capped){
      // A genuine 30 Hz display is already on time. Only shrink after
      // sustained misses, and leave a dead band before attempting recovery.
      if(this.quality===0&&avg>37.5&&this.relief<2){
        this.relief++
        this.warmup=4;this.penalty=8500
      }
    }else if(avg>23.6){
      if(this.quality>0){
        this.quality=this.severe>=4?0:this.quality-1
        this.warmup=3
      }else if(avg>28.8){
        this.capped=true
        if(avg>37.5&&this.relief<2)this.relief++
        this.warmup=4
      }
      this.stable=0;this.penalty=8500
    }else{
      this.penalty=Math.max(0,this.penalty-this.span)
      this.stable=avg<17.64?this.stable+this.span:0
      if(this.stable>=7200&&!this.penalty&&this.quality<2){
        if(this.relief)this.relief--
        else this.quality++
        this.warmup=3;this.stable=0
      }
    }
    this.window()
    return true
  }
  report(){
    const count=Math.min(this.total,this.samples.length)
    const times=this.samples.slice(0,count).sort()
    const sum=times.reduce((a,b)=>a+b,0)
    return {count,fps:sum?1000*count/sum:0,p95:times[Math.ceil(count*.95)-1]??0,
      above34:times.reduce((n,t)=>n+Number(t>34),0),quality:this.quality,capped:this.capped,relief:this.relief}
  }
}
