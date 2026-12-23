// Only deliberate combat events produce feedback. Keep successive hits
// separate, and allow a large impact to replace a lighter recent pulse.
const pulses={
  charge:[13,.06,.29],ready:[22,.23,.33],hit:[18,.14,.28],break:[38,.57,.43],
  guard:[25,.22,.61],dodge:[29,.12,.68],hurt:[47,.69,.23],finish:[62,.75,.64],
} as const
export type Pulse=keyof typeof pulses
type Route='touch'|'keys'|Gamepad

export class Haptics{
  private route:Route='keys'
  private playing?:Route
  private last=-Infinity
  private force=0
  private on=false
  constructor(private device:Pick<Navigator,'vibrate'>){}
  set enabled(value:boolean){
    if(!value)this.stop()
    this.on=value
  }
  select(route:Route){this.route=route}
  disconnect(){
    if(typeof this.route!=='string'){
      this.stop()
      this.route='keys'
    }
  }
  pulse(kind:Pulse,at=performance.now()){
    if(!this.on||this.route==='keys')return
    const [duration,strongMagnitude,weakMagnitude]=pulses[kind]
    const intensity=strongMagnitude+weakMagnitude
    if(at-this.last<53&&this.force>=intensity)return
    try{
      const route=this.route
      if(route==='touch'){
        if(!this.device.vibrate?.(duration))return
      }else{
        const actuator=route.vibrationActuator
        if(!route.connected||!actuator?.playEffect)return
        void actuator.playEffect('dual-rumble',{duration,strongMagnitude,weakMagnitude})?.catch(()=>{})
      }
      this.last=at;this.force=intensity
      this.playing=route
    }catch{ /* Browser policy or the selected actuator may disallow feedback. */ }
  }
  stop(){
    const active=this.playing
    this.last=-Infinity;this.playing=undefined
    try{
      if(active==='touch')this.device.vibrate?.(0)
      else if(active&&typeof active!=='string')void active.vibrationActuator?.reset?.()?.catch(()=>{})
    }catch{ /* The tab or device may already be inactive. */ }
  }
}
