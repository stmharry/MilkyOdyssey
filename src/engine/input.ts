import { TitleGestures } from './title-gestures.ts'
import { Haptics } from './haptics.ts'
import { padLabels, type PadLabels } from './prompts.ts'
import { clamp } from './math.ts'

const binding:Record<string,Action>={
  Space:'jump', KeyK:'jump', ShiftLeft:'dodge',ShiftRight:'dodge',KeyL:'dodge',
  KeyJ:'attack',KeyQ:'skill',KeyR:'partner',KeyE:'interact',KeyF:'lock',
  KeyM:'map',Tab:'menu',Escape:'menu', Enter:'accept',KeyC:'center', KeyG:'fusion',KeyT:'invite',
}
const buttons:Partial<Record<number,Action>>={
  0:'jump',1:'dodge',2:'attack',3:'skill',4:'partner',5:'interact',7:'attack',
  8:'map',9:'menu',10:'center',11:'lock',12:'up',13:'down',14:'left',15:'right',6:'fusion',
}
export type Action='jump'|'attack'|'skill'|'dodge'|'partner'|'menu'|'lock'|'interact'|'map'|'accept'|'center'|'fusion'|'invite'|'up'|'down'|'left'|'right'
type Pointer={kind:'move'|'look'|'key';x:number;y:number;key?:Action;element:HTMLElement;turning?:boolean}
// A circular dead zone preserves the stick angle as it crosses an axis.
// The returned factor also normalizes pads with square physical gates.
export function stickScale(x:number,z:number,dead=.15){
  const l=Math.hypot(x,z)
  return l>dead?clamp((l-dead)/(1-dead))/l:0
}
const padButtons=Object.keys(buttons).map(Number)
const moveStick=1,lookStick=2
const editable=(e:EventTarget|null)=>e instanceof HTMLInputElement||e instanceof HTMLSelectElement||e instanceof HTMLTextAreaElement

export class Input {
  dx=0;dy=0;wheel=0
  x=0;z=0
  attackInterrupted=0
  aimed=false
  active=false
  menuKey?:(e:KeyboardEvent)=>void
  labels?:PadLabels
  get gamepad(){return !!this.labels}
  rightStick=false
  touch=matchMedia('(pointer:coarse)').matches
  titleDevice:'touch'|'keys'|'pad'=this.touch?'touch':'keys'
  readonly haptics=new Haptics(navigator)
  private down=new Set<string>()
  private edges=new Set<Action>()
  private keys=new Map<Action,Set<string>>()
  private pointers=new Map<number,Pointer>()
  private pad=new Set<number>()
  private thumbX=0
  private thumbZ=0
  private stick:HTMLElement
  private dot:HTMLElement
  private mouseLook=false
  private cursor=0
  private axisRepeat=0
  private title=new TitleGestures(key=>this.tap(key))
  private padBlocked=false
  private heldSticks=0
  private blockedSticks=0
  constructor(readonly area:HTMLElement,unlock:()=>void) {
    this.stick=document.querySelector('#stick')!
    this.dot=document.querySelector('#stick b')!
    document.documentElement.classList.toggle('touch',this.touch)
    addEventListener('pointerdown',e=>{
      if(area.inert)return
      unlock()
      this.titleDevice=e.pointerType==='touch'?'touch':'keys'
      this.haptics.select(this.titleDevice)
      if(e.pointerType==='touch'&&!this.touch){
        this.touch=true;document.documentElement.classList.add('touch')
      }
    },true)
    for(const event of ['gesturestart','gesturechange','contextmenu','selectstart','dragstart']) {
      document.addEventListener(event,e=>{if(!editable(e.target))e.preventDefault()},{passive:false})
    }
    area.addEventListener('pointerdown',e=>{
      if(!this.active)return
      const el=e.target as HTMLElement
      let key=el.closest<HTMLElement>('[data-action]')?.dataset.action as Action|undefined
      if(!key && el.closest('button,a,input,select,.interactive'))return
      if(e.pointerType==='mouse'&&e.button===1){this.tap('lock');return}
      if(e.pointerType==='mouse'&&e.button===2&&!key)key='attack'
      if(e.pointerType==='mouse'&&e.button===0&&!key && document.pointerLockElement===area){
        this.button('attack','mouse',true);return
      }
      // Classify only at press time. Crossing the middle of the screen
      // must keep the original finger in charge of its stick or camera.
      const reach=this.rightStick?area.clientWidth-e.clientX:e.clientX
      const moving=e.pointerType!=='mouse'&&!key&&reach<area.clientWidth*.405
      const kind=key?'key':moving?'move':'look'
      if(kind!=='key'&&[...this.pointers.values()].some(p=>p.kind===kind))return
      e.preventDefault()
      const target=key?el.closest<HTMLElement>('[data-action]')??area:area
      if(!Number.isFinite(e.pointerId))return
      try{target.setPointerCapture(e.pointerId)}catch{return}
      this.pointers.set(e.pointerId,{kind,x:e.clientX,y:e.clientY,key,element:target})
      if(key) {
        this.button(key,'p'+e.pointerId,true)
        if(target!==area)target.classList.add('pressed')
      } else if(moving) {
        this.stick.style.left=e.clientX+'px'
        this.stick.style.top=e.clientY+'px'
        this.stick.classList.add('moving')
      } else {
        this.mouseLook=e.pointerType==='mouse'&&e.button===0
        this.cursor=0
      }
    })
    area.addEventListener('pointermove',e=>{
      if(!this.active)return
      if(document.pointerLockElement===area){this.dx+=e.movementX;this.dy+=e.movementY;return}
      const p=this.pointers.get(e.pointerId)
      if(!p)return
      const dx=e.clientX-p.x,dy=e.clientY-p.y
      if(p.kind==='move'){
        const radius=this.stick.clientWidth*.42
        const scale=Math.max(radius,Math.hypot(dx,dy),1)
        this.thumbX=dx/scale;this.thumbZ=dy/scale
        this.dot.style.transform=`translate(${this.thumbX*radius}px,${this.thumbZ*radius}px)`
      }else if(p.kind==='look'){
        this.dx+=dx;this.dy+=dy;this.cursor+=Math.abs(dx)+Math.abs(dy)
        p.x=e.clientX;p.y=e.clientY
      }else if(p.key==='attack'||p.key==='jump'){
        // The action finger can also orbit. A second finger already on the
        // free-look area always owns the view. A few pixels of grip drift
        // should never steer a punch or disturb a double jump.
        const radius=p.turning?0:e.pointerType==='mouse'?3:8
        const travel=Math.hypot(dx,dy)
        if(travel<=radius)return
        let other=false
        for(const drag of this.pointers.values())if(drag.kind==='look'||drag!==p&&drag.turning)other=true
        p.x=e.clientX;p.y=e.clientY
        if(other)return
        p.turning=true
        if(p.key==='attack')this.aimed=true
        const weight=1-radius/travel
        this.dx+=dx*weight;this.dy+=dy*weight
      }
    })
    const finish=(e:PointerEvent)=>{
      if(e.pointerType==='mouse'&&(e.button===0||e.type!=='pointerup'))this.release('attack','mouse',e.type!=='pointerup')
      const p=this.pointers.get(e.pointerId);if(!p)return
      this.pointers.delete(e.pointerId)
      if(p.kind==='move')this.resetStick()
      if(p.key){
        this.release(p.key,'p'+e.pointerId,e.type!=='pointerup')
        if(!this.held(p.key))p.element.classList.remove('pressed')
      }
      if(p.kind==='look'&&this.mouseLook&&this.cursor<8&&e.type==='pointerup')this.tap('attack')
    }
    for(const event of ['pointerup','lostpointercapture','pointercancel'])area.addEventListener(event,finish as EventListener)
    area.addEventListener('wheel',e=>{
      if(this.active){e.preventDefault();this.wheel+=e.deltaY*.004}
    },{passive:false})
    addEventListener('keydown',e=>{
      if(area.inert||e.ctrlKey||e.altKey||e.metaKey||(!this.menuKey&&editable(e.target)))return
      if(!e.repeat){this.titleDevice='keys';this.haptics.select('keys');unlock()}
      // Menus handle navigation synchronously, including on form controls.
      // Dialogue and play keep their own frame-based action bindings.
      const play=this.title.active&&/^(Key[WASDJQL]|ShiftLeft|ShiftRight)$/.test(e.code)
      if(this.menuKey&&!play){this.menuKey(e);return}
      if(e.repeat&&!this.down.has(e.code))return
      if(!this.active&&e.target instanceof HTMLButtonElement&&(e.code==='Space'||e.code==='Enter'))return
      if(e.code==='KeyV'&&this.active&&!e.repeat){
        if(document.pointerLockElement)document.exitPointerLock()
        else void area.requestPointerLock?.()?.catch?.(()=>{})
        return
      }
      const key=binding[e.code]
      if(key||e.code.startsWith('Arrow')||['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
        if(e.code!=='Tab'||this.active)e.preventDefault()
        this.down.add(e.code)
        if(key&&!e.repeat)this.button(key,e.code,true)
      }
    })
    addEventListener('keyup',e=>{
      if(area.inert)return
      this.down.delete(e.code)
      const key=binding[e.code]
      if(key)this.button(key,e.code,false)
    })
    document.addEventListener('pointerlockchange',()=>{
      if(document.pointerLockElement!==area)this.release('attack','mouse',true)
    })
    // Captured fingers can survive a rotation with their old screen coordinates.
    // Only cancel those contacts. A keyboard or gamepad can still be held.
    matchMedia('(orientation: portrait)').addEventListener('change',()=>{
      this.title.reset()
      if(this.pointers.size)this.cancelPointers()
    })
    addEventListener('pagehide',()=>this.clear())
    addEventListener('blur',()=>this.clear())
  }
  private button(key:Action,source:string,on:boolean) {
    let pressed=this.keys.get(key)
    if(!pressed){pressed=new Set();this.keys.set(key,pressed)}
    if(on){
      if(!pressed.size){
        if(this.active&&(key==='menu'||key==='map'))this.area.classList.add('navigating')
        if(key==='attack')this.aimed=false
        this.tap(key)
      }
      pressed.add(source)
    } else pressed.delete(source)
  }
  private release(key:Action,source:string,cancel=false){
    if(!this.keys.get(key)?.delete(source))return
    if(cancel&&key==='attack'&&!this.held(key)){
      this.edges.delete('attack')
      this.attackInterrupted++
    }
  }
  tap(key:Action){this.edges.add(key)}
  pressed(key:Action){return this.edges.delete(key)}
  held(key:Action){return !!this.keys.get(key)?.size}
  private resetStick(){
    this.thumbX=this.thumbZ=0
    this.stick.classList.remove('moving')
    this.stick.removeAttribute('style')
    this.dot.removeAttribute('style')
  }
  clear(){
    this.title.reset()
    this.blockedSticks=this.heldSticks
    this.axisRepeat=0
    this.wheel=0
    this.haptics.stop()
    this.attackInterrupted++;this.aimed=false
    this.keys.clear();this.edges.clear();this.down.clear()
    this.cancelPointers()
    if(!this.active&&document.pointerLockElement===this.area)document.exitPointerLock()
  }
  private cancelPointers(){
    this.dx=this.dy=this.x=this.z=0
    this.mouseLook=false
    this.resetStick()
    for(const [id,p] of this.pointers){
      if(p.key){
        this.release(p.key,'p'+id,true)
        if(!this.held(p.key))this.edges.delete(p.key)
      }
      p.element.classList.remove('pressed')
      if(p.element.hasPointerCapture(id))p.element.releasePointerCapture(id)
    }
    this.pointers.clear()
  }
  private connectedPad(){
    if(this.padBlocked)return
    try{return navigator.getGamepads?.().find(p=>p?.connected)}
    catch(error){
      // An embedding page can disable Gamepad access. Touch and keys still work.
      if(!(error instanceof DOMException&&error.name==='SecurityError'))throw error
      this.padBlocked=true
    }
  }
  frame(dt:number){
    const key=(code:string)=> +this.down.has(code)
    const gain=stickScale(this.thumbX,this.thumbZ,.057)
    let x=key('KeyD')-key('KeyA')+this.thumbX*gain,z=key('KeyS')-key('KeyW')+this.thumbZ*gain
    const title=this.title.active
    if(title){x+=this.title.x;z+=this.title.z}
    const pad=this.connectedPad()
    if(!pad){
      this.blockedSticks=this.heldSticks=0
      if(this.gamepad){
        this.haptics.disconnect()
        this.titleDevice=this.touch?'touch':'keys'
      }
    }
    if(pad&&!this.labels)this.titleDevice='pad'
    this.labels=pad?padLabels(pad):undefined
    if(pad){
      const [lx=0,lz=0,rx=0,rz=0]=pad.axes
      const move=stickScale(lx,lz),pan=stickScale(rx,rz)
      // Only a stick held across a screen or focus change must centre.
      // Each can be released independently, even if the other is still held.
      this.heldSticks=(move?moveStick:0)|(pan?lookStick:0)
      this.blockedSticks&=this.heldSticks
      const movement=(this.blockedSticks&moveStick)?0:move
      const look=(this.blockedSticks&lookStick)?0:pan
      if(movement||look){this.titleDevice='pad';this.haptics.select(pad)}
      x+=lx*movement;z+=lz*movement
      this.dx+=rx*look*dt*580;this.dy+=rz*look*dt*450
      for(const i of padButtons){
        const held=pad.buttons[i]?.pressed??false
        if(held!==this.pad.has(i)){
          this.button(buttons[i]!,'pad'+i,held)
          if(held){this.titleDevice='pad';this.pad.add(i);this.haptics.select(pad)}else this.pad.delete(i)
        }
      }
      this.axisRepeat-=dt
      if(this.menuKey&&Math.max(Math.abs(x),Math.abs(z))<=.44)this.axisRepeat=0
      if(!title&&!this.active&&this.axisRepeat<=0&&Math.max(Math.abs(x),Math.abs(z))>.44){
        this.tap(Math.abs(x)>Math.abs(z)?x>0?'right':'left':z>0?'down':'up')
        this.axisRepeat=.21
      }
    }else if(this.pad.size){
      for(const i of this.pad)this.release(buttons[i]!,'pad'+i,true)
      this.pad.clear()
    }
    this.dx+=(key('ArrowRight')-key('ArrowLeft'))*dt*530
    this.dy+=(key('ArrowDown')-key('ArrowUp'))*dt*390
    if(this.held('attack')&&Math.abs(this.dx)+Math.abs(this.dy)>1.5)this.aimed=true
    const l=Math.max(1,Math.hypot(x,z))
    this.x=x/l;this.z=z/l
  }
  end(){
    this.dx=this.dy=this.wheel=0;this.edges.clear()
    if(!this.held('attack'))this.aimed=false
  }
}
