import {t,GraphicsUnavailable} from './i18n/loading.ts'
import { Adventure } from './game/adventure.ts'
import { Display } from './engine/display.ts'
import { initPhysics } from './engine/physics.ts'
import { warmLeaves } from './world/leaves.ts'
import { loadSurfaces } from './world/pigment.ts'
import { Landscape } from './world/world.ts'
import { el } from './ui/shell.ts'

// The geometry and leaf masks need no downloads. Give the browser a turn
// between stages to handle touches, decode images and paint the crossing.
async function village(advance:(n:number)=>void){
  await new Promise(requestAnimationFrame)
  const display=new Display(el<HTMLCanvasElement>('game'))
  advance(4)
  await new Promise(requestAnimationFrame)
  warmLeaves()
  advance(8)
  await new Promise(requestAnimationFrame)
  const world=new Landscape(display.scene,display.small)
  advance(13)
  return {display,world}
}

async function boot() {
  const meter=el('progress')
  let prepared=29
  function advance(n:number){
    prepared+=n
    meter.style.width=prepared+'%'
  }
  advance(0)
  if(!window.WebGL2RenderingContext)throw new GraphicsUnavailable()
  // Drawing and collision still wait for every texture and the physics module.
  const [{display,world}]=await Promise.all([
    village(advance),initPhysics().then(()=>advance(12)),loadSurfaces(()=>advance(3)),
  ])
  await new Promise(requestAnimationFrame)
  const game=new Adventure(display,world)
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
