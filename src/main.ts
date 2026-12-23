import {t,GraphicsUnavailable} from './i18n/loading.ts'
import { Adventure } from './game/adventure.ts'
import { initPhysics } from './engine/physics.ts'
import { loadSurfaces } from './world/pigment.ts'
import { el } from './ui/shell.ts'

async function boot() {
  const meter=el('progress')
  let prepared=29
  function advance(n:number){
    prepared+=n
    meter.style.width=prepared+'%'
  }
  advance(0)
  if(!window.WebGL2RenderingContext)throw new GraphicsUnavailable()
  await Promise.all([initPhysics().then(()=>advance(22)),loadSurfaces(()=>advance(6))])
  await new Promise(requestAnimationFrame)
  const game=new Adventure(el<HTMLCanvasElement>('game'))
  if(import.meta.env.DEV)Object.assign(window,{game})
  advance(19)
  requestAnimationFrame(()=>{
    el('load').style.opacity='0'
    el('load').style.pointerEvents='none'
    setTimeout(()=>el('load')?.remove(),680)
  })
  if(import.meta.env.PROD&&'serviceWorker' in navigator){
    // A CDN can still serve the previous sw.js after this entry is live.
    const scope=import.meta.env.BASE_URL
    const worker=scope+'sw.js?release='+encodeURIComponent(__VERSION__)
    void navigator.serviceWorker.register(worker,{scope,updateViaCache:'none'})
      .catch(()=>game.ui.toast(t('offline')))
  }
}
boot().catch(e=>{
  console.error(e)
  el('loadText').textContent=e instanceof GraphicsUnavailable?e.message:t('mist')
  el('retry').hidden=false
})
