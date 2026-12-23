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
