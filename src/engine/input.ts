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
type Pointer={kind:'move'|'look'|'key';x:number;y:number;key?:Action;element:HTMLElement}
const dead=(x:number)=>Math.sign(x)*clamp((Math.abs(x)-.15)/.85)
const editable=(e:EventTarget|null)=>e instanceof HTMLInputElement||e instanceof HTMLSelectElement||e instanceof HTMLTextAreaElement

export class Input {
  dx=0;dy=0;wheel=0
  x=0;z=0
  active=false
  gamepad=false
  touch=matchMedia('(pointer:coarse)').matches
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
  constructor(readonly area:HTMLElement,unlock:()=>void) {
    this.stick=document.querySelector('#stick')!
    this.dot=document.querySelector('#stick b')!
    document.documentElement.classList.toggle('touch',this.touch)
    addEventListener('pointerdown',e=>{
      unlock()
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
      const key=el.closest<HTMLElement>('[data-action]')?.dataset.action as Action|undefined
      if(!key && el.closest('button,a,input,select,.interactive'))return
      if(e.pointerType==='mouse'&&e.button===1){this.tap('lock');return}
      if(e.pointerType==='mouse'&&e.button===0&&!key && document.pointerLockElement===area){
        this.button('attack','mouse',true);return
      }
      const moving=e.pointerType!=='mouse'&&e.clientX<area.clientWidth*.405&&!key
      const kind=key?'key':moving?'move':'look'
      if(kind!=='key'&&[...this.pointers.values()].some(p=>p.kind===kind))return
      e.preventDefault()
      const target=key?el.closest<HTMLElement>('[data-action]')!:area
      if(!Number.isFinite(e.pointerId))return
      try{target.setPointerCapture(e.pointerId)}catch{return}
      this.pointers.set(e.pointerId,{kind,x:e.clientX,y:e.clientY,key,element:target})
      if(key) {
        this.button(key,'p'+e.pointerId,true);target.classList.add('pressed')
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
      }
    })
    const finish=(e:PointerEvent)=>{
      if(e.pointerType==='mouse'&&e.button===0)this.button('attack','mouse',false)
      const p=this.pointers.get(e.pointerId);if(!p)return
      this.pointers.delete(e.pointerId)
      if(p.kind==='move')this.resetStick()
      if(p.key){this.button(p.key,'p'+e.pointerId,false);p.element.classList.remove('pressed')}
      if(p.kind==='look'&&this.mouseLook&&this.cursor<8&&e.type==='pointerup')this.tap('attack')
    }
    for(const event of ['pointerup','lostpointercapture','pointercancel'])area.addEventListener(event,finish as EventListener)
    area.addEventListener('wheel',e=>{
      if(this.active){e.preventDefault();this.wheel+=e.deltaY*.004}
    },{passive:false})
    addEventListener('keydown',e=>{
      if(editable(e.target)||e.ctrlKey||e.altKey||e.metaKey)return
      if(!e.repeat)unlock()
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
      this.down.delete(e.code)
      const key=binding[e.code]
      if(key)this.button(key,e.code,false)
    })
    addEventListener('blur',()=>this.clear())
  }
  private button(key:Action,source:string,on:boolean) {
    let pressed=this.keys.get(key)
    if(!pressed){pressed=new Set();this.keys.set(key,pressed)}
    if(on){
      if(!pressed.size)this.tap(key)
      pressed.add(source)
    } else pressed.delete(source)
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
    this.dx=this.dy=this.wheel=this.x=this.z=0
    this.keys.clear();this.edges.clear();this.down.clear()
    this.resetStick()
    for(const [id,p] of this.pointers){
      p.element.classList.remove('pressed')
      if(p.element.hasPointerCapture(id))p.element.releasePointerCapture(id)
    }
    this.pointers.clear()
    if(!this.active&&document.pointerLockElement===this.area)document.exitPointerLock()
  }
  frame(dt:number){
    const key=(code:string)=> +this.down.has(code)
    let x=key('KeyD')-key('KeyA')+this.thumbX, z=key('KeyS')-key('KeyW')+this.thumbZ
    const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected)
    this.gamepad=!!pad
    if(pad){
      x+=dead(pad.axes[0]||0);z+=dead(pad.axes[1]||0)
      this.dx+=dead(pad.axes[2]||0)*dt*580;this.dy+=dead(pad.axes[3]||0)*dt*450
      for(const i of Object.keys(buttons).map(Number)){
        const held=pad.buttons[i]?.pressed??false
        if(held!==this.pad.has(i)){
          this.button(buttons[i]!,'pad'+i,held)
          if(held)this.pad.add(i);else this.pad.delete(i)
        }
      }
      this.axisRepeat-=dt
      if(!this.active&&this.axisRepeat<=0&&Math.max(Math.abs(x),Math.abs(z))>.44){
        this.tap(Math.abs(x)>Math.abs(z)?x>0?'right':'left':z>0?'down':'up')
        this.axisRepeat=.21
      }
    }else if(this.pad.size){
      for(const i of this.pad)this.button(buttons[i]!,'pad'+i,false)
      this.pad.clear()
    }
    this.dx+=(key('ArrowRight')-key('ArrowLeft'))*dt*530
    this.dy+=(key('ArrowDown')-key('ArrowUp'))*dt*390
    const l=Math.max(1,Math.hypot(x,z))
    this.x=x/l;this.z=z/l
  }
  end(){this.dx=this.dy=this.wheel=0;this.edges.clear()}
}
