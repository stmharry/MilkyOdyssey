// Touch browsers can omit the next click after a captured drag. Preserve
// simultaneous fingers, act only on an inside release, and ignore echoes.
// Mouse, gamepad, keyboard and assistive activations keep the click path.
export function onTouchRelease(button:HTMLElement,handle:()=>void){
  let lastTouch=-Infinity
  button.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch')return
    lastTouch=performance.now()
    const r=button.getBoundingClientRect()
    if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)handle()
  })
  button.addEventListener('click',e=>{
    if(e.detail&&performance.now()-lastTouch<650){e.preventDefault();e.stopPropagation()}
  })
}

/** Some touchscreens synthesize a click for the primary pointer alone.
 * Keep the regular DOM activation path for the primary finger. Reproduce
 * just the missing secondary tap for the current, possibly changing HUD. */
export function secondaryTaps(hud:HTMLElement){
  // Store the pointer on the button. A changing interaction prompt may
  // be removed while it is held, before a cancellation can bubble.
  const held=new WeakMap<HTMLButtonElement,number>()
  const echoes=new WeakMap<HTMLButtonElement,number>()
  const button=(e:Event)=>(e.target as Element).closest<HTMLButtonElement>('button[data-do]')
  hud.addEventListener('pointerdown',e=>{
    const target=button(e)
    if(!target)return
    echoes.delete(target)
    held.delete(target)
    if(e.pointerType!=='touch'||e.isPrimary||target.disabled)return
    try{target.setPointerCapture(e.pointerId)}catch{return}
    held.set(target,e.pointerId)
  })
  const clear=(e:PointerEvent)=>{
    const target=button(e)
    if(target&&held.get(target)===e.pointerId)held.delete(target)
  }
  hud.addEventListener('pointercancel',clear)
  hud.addEventListener('lostpointercapture',clear)
  hud.addEventListener('pointerup',e=>{
    const target=button(e)
    if(!target||held.get(target)!==e.pointerId)return
    held.delete(target)
    echoes.set(target,performance.now())
    if(!target.isConnected||!target.offsetWidth)return
    const r=target.getBoundingClientRect()
    const margin=target.classList.contains('round')?3:0
    if(e.clientX>=r.left-margin&&e.clientX<=r.right+margin&&e.clientY>=r.top-margin&&e.clientY<=r.bottom+margin)target.click()
  })
  hud.addEventListener('click',e=>{
    const target=button(e)
    if(target&&e.detail&&performance.now()-(echoes.get(target)??-Infinity)<650){
      e.preventDefault();e.stopPropagation()
    }
  })
}
