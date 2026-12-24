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
  advance(19)
  if(import.meta.env.PROD&&'serviceWorker' in navigator){
    // During a rollout even a new query string can cache the previous
    // sw.js. A release-specific file never contains another build's worker.
    const scope=import.meta.env.BASE_URL
    const worker=scope+'sw-'+encodeURIComponent(__VERSION__)+'.js'
    void navigator.serviceWorker.register(worker,{scope,updateViaCache:'none'})
      .catch(()=>game.ui.toast(t('offline')))
  }
  // The portrait progress bar overlaps Set out. Keep intercepting taps
  // until the actual fade ends. Reduced motion has no transition to await.
  await new Promise(requestAnimationFrame)
  const loader=el('load')
  loader.style.opacity='0'
  await Promise.allSettled(loader.getAnimations().map(animation=>animation.finished))
  game.revealTitle()
  loader.remove()
  if(import.meta.env.DEV)Object.assign(window,{game})
}
boot().catch(e=>{
  console.error(e)
  el('load').style.opacity='1'
  el('loadText').textContent=e instanceof GraphicsUnavailable?e.message:t('mist')
  el('retry').hidden=false
})
