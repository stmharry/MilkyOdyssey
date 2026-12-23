import { clamp, smooth } from '../engine/math.ts'

export const late=.226
const leap=.516
function pulse(t:number,on:number,full:number,off:number){
  return smooth(on,full,t)-smooth(full,off,t)
}

/** Record the student's three demonstrations on the game clock. Cut
 * long walks between moves but preserve a quicker or slower example.
 * A journey resumed between the lesson and the reply uses a steady beat. */
export class EchoBeats {
  private hits:number[]=[]
  mirrored=1
  roll=.69
  land=1.716
  add(index:number,time:number,left=false){
    this.hits[index]=time
    if(index===0)this.mirrored=left?-1:1
    if(index===1)this.roll=.184+clamp(time-this.hits[0],.382,.61)
    if(index===2)this.land=this.roll+clamp(time-this.hits[1],.934,1.18)
  }

  at(time:number,copy:boolean){
    const t=time-(copy?late:0),fall=t-this.land
    const punch=pulse(t,.071,.193,.415)
    const roll=clamp((t-this.roll+.131)/.352)
    const rise=clamp(1+fall/leap)
    const arc=4*rise*(1-rise)
    const slam=pulse(fall,-.211,.025,.343)
    const reply=copy?pulse(fall,.142,.297,.535):0
    return {
      pose:{punch:(punch-.81*reply)*this.mirrored,roll:roll<1?roll:0,air:arc,slam},
      lift:(copy?.671:.493)*arc,
      glance:smooth(.186,.333,fall),
    }
  }
}
