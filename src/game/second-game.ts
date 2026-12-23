/** The little timer uses the simulation clock, so pausing the game pauses
 * the experiment. The recorded time excludes the assisted and frozen runs. */
export class OneSecond {
  phase:'idle'|'ready'|'running'|'landed'='idle'
  assisted=false
  frozen=false
  age=0
  attempts=0
  ready(assisted:boolean){
    this.assisted=assisted
    this.phase='ready'
    this.age=this.attempts=0
    this.frozen=false
  }
  start(){
    if(this.phase!=='ready')return
    this.phase='running'
    this.age=0
    this.frozen=false
  }
  get ms(){return Math.round(this.age*1000)}
  get held(){return this.frozen||this.assisted}
  get mark(){return this.ms>=850&&this.ms<=1150}
  // The long option lets anyone collect a whole second, without requiring
  // a timed tap. A stop-time cast can catch the hand early as well.
  hold(){
    if(this.phase==='running'&&this.ms<=1150){
      this.frozen=true
      if(this.age>1)this.age=1
    }
  }
  step(dt:number){
    if(this.phase!=='running')return
    this.age+=dt
    if(this.held)this.age=Math.min(1,this.age)
    if(this.ms>1800)return this.stop()
  }
  stop(){
    if(this.phase!=='running')return
    if(this.mark){
      this.phase='landed'
      return 'caught'
    }
    this.attempts++
    this.phase='ready'
    return this.ms<850?'short':'long'
  }
  leave(){
    this.age=this.attempts=0
    this.assisted=this.frozen=false
    this.phase='idle'
  }
}
