import { Adventure } from './game/adventure.ts'
import { initPhysics } from './engine/physics.ts'
import { loadSurfaces } from './world/pigment.ts'
import { el } from './ui/shell.ts'

async function boot() {
  el('progress').style.width='40%'
  if(!document.createElement('canvas').getContext('webgl2'))throw new Error('請開啟 WebGL 2，並使用支援 3D 加速的瀏覽器。')
  await Promise.all([initPhysics(),loadSurfaces()])
  el('progress').style.width='70%'
  await new Promise(requestAnimationFrame)
  const game=new Adventure(el<HTMLCanvasElement>('game'))
  if(import.meta.env.DEV)Object.assign(window,{game})
  el('progress').style.width='100%'
  requestAnimationFrame(()=>{
    el('load').style.opacity='0'
    el('load').style.pointerEvents='none'
    setTimeout(()=>el('load')?.remove(),680)
  })
  if(import.meta.env.PROD&&'serviceWorker' in navigator){
    void navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{scope:import.meta.env.BASE_URL,updateViaCache:'none'})
      .catch(()=>game.ui.toast('目前無法儲存離線版本，連線遊玩不受影響。'))
  }
}
boot().catch(e=>{
  console.error(e)
  el('loadText').textContent=e instanceof Error&&e.message.startsWith('請')?e.message:'白河暫時起霧，請重新載入。'
  const retry=document.createElement('button')
  retry.textContent='重新載入';retry.style.cssText='margin:18px auto;background:#ffe8aa;color:#233d3b;border-radius:20px;padding:.6em 2em'
  retry.onclick=()=>location.reload();el('loadText').after(retry)
})
