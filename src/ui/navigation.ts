import type { Input } from '../engine/input.ts'
import './navigation.css'

const controls='button:enabled, input:enabled, select:enabled'

// The album's turn buttons and portraits can share a command. The labels
// on the turn buttons stay put even as their destination changes.
// Settings and the globe can change language while their panel is open.
// On return their translated accessible names may be different.
const identity=(item:HTMLElement)=>item.dataset.do==='language'||item.dataset.do==='settings'?item.dataset.do:
  item.getAttribute('aria-label')??item.dataset.do??item.dataset.pref

export class Navigation {
  private cover=document.getElementById('cover')!
  private overlay=document.getElementById('overlay')!
  private content=document.getElementById('content')!
  private head=document.getElementById('head')!
  private saved=new Map<string,string>()
  constructor(private dom:HTMLElement){
    dom.addEventListener('pointerdown',()=>dom.classList.remove('navigating'),true)
  }
  get visible(){return this.dom.classList.contains('navigating')}
  private items(){
    const root=this.overlay.hidden?this.cover:this.content
    const items=[...root.querySelectorAll<HTMLElement>(controls)]
    if(!this.overlay.hidden)items.push(...this.head.querySelectorAll<HTMLElement>(controls))
    return items.filter(item=>item.offsetWidth>0)
  }
  private focus(item:HTMLElement){
    item.focus({preventScroll:true})
    if(this.content.contains(item))item.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  remember(page:string,item:Element|null=document.activeElement){
    if(item instanceof HTMLElement&&(this.cover.contains(item)||this.content.contains(item))){
      const key=identity(item)
      if(key)this.saved.set(page,key)
    }
  }
  restore(page:string){
    const key=this.saved.get(page)
    this.saved.delete(page)
    if(!this.visible)return
    const items=this.items()
    const match=key&&items.find(item=>identity(item)===key)
    // Keep the start of an article in view, even if its only action is
    // several screens below the fold.
    const first=items[0]
    if(match)this.focus(match)
    else if(first){
      const below=this.content.contains(first)&&first.getBoundingClientRect().bottom>this.content.getBoundingClientRect().bottom
      this.focus(below?items[items.length-1]:first)
    }
  }
  clear(){this.saved.clear()}
  private move(step:number,horizontal=false){
    const items=this.items()
    if(!items.length)return
    const i=items.indexOf(document.activeElement as HTMLElement)
    const current=items[i]
    if(horizontal&&(current instanceof HTMLSelectElement||current instanceof HTMLInputElement&&current.type==='range')){
      this.focus(current)
      const before=current.value
      if(current instanceof HTMLSelectElement)current.selectedIndex=Math.min(current.length-1,Math.max(0,current.selectedIndex+step))
      else if(step>0)current.stepUp()
      else current.stepDown()
      if(before!==current.value)current.dispatchEvent(new Event('input',{bubbles:true}))
      return
    }
    const next=i<0?(step>0?0:items.length-1):(i+step+items.length)%items.length
    this.focus(items[next])
  }
  private back(){
    if(!this.overlay.hidden)this.head.querySelector('button')?.click()
  }
  private accept(){
    const items=this.items()
    const current=document.activeElement as HTMLElement
    if(items.includes(current))current.click()
    else if(this.overlay.hidden||this.overlay.dataset.page==='menu')items[0]?.click()
    else if(items.length)this.focus(items[0])
  }
  keydown=(e:KeyboardEvent)=>{
    const code=e.code
    if(this.overlay.dataset.page==='chimes'&&!this.overlay.hidden&&/^(Digit|Numpad)[1-7]$/.test(code)){
      e.preventDefault()
      if(!e.repeat)this.content.querySelector<HTMLButtonElement>('[data-note="'+(Number(code.slice(-1))-1)+'"]')?.click()
      return
    }
    const activate=['Space','Enter','NumpadEnter','KeyK','KeyE'].includes(code)
    const back=code==='Escape'||code==='KeyL'||code==='Backspace'
    const page=code==='PageUp'||code==='PageDown'
    const arrow=code.startsWith('Arrow')
    if(!arrow&&!page&&!activate&&!back&&code!=='Tab')return
    this.dom.classList.add('navigating')
    if(activate&&e.target instanceof HTMLSelectElement)return
    // One activation path for buttons and checkboxes. Native Enter (down)
    // and Space (up) must not also click whatever replaces this control.
    e.preventDefault()
    if(activate||back){
      if(!e.repeat){
        if(back)this.back()
        else this.accept()
      }
    }else if(page){
      this.content.scrollTop+=(code==='PageUp'?-1:1)*this.content.clientHeight*.85
    }else if(code==='Tab')this.move(e.shiftKey?-1:1)
    else this.move(code==='ArrowUp'||code==='ArrowLeft'?-1:1,code==='ArrowLeft'||code==='ArrowRight')
  }
  navigate(input:Input){
    if(!this.overlay.hidden&&input.dy)this.content.scrollTop+=input.dy
    const back=input.pressed('dodge')||input.pressed('menu')
    const accept=input.pressed('jump')||input.pressed('accept')||input.pressed('interact')
    const horizontal=+input.pressed('right')-+input.pressed('left')
    const move=horizontal||(+input.pressed('down')-+input.pressed('up'))
    if(!back&&!accept&&!move)return
    this.dom.classList.add('navigating')
    if(back)this.back()
    else if(move)this.move(move,!!horizontal)
    else this.accept()
  }
}
