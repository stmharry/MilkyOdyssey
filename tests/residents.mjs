import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'

const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-concert.json')))
await withGame(async(page,shot)=>{
  await page.locator('.begin').tap()
  const view=await page.evaluate(()=>{
    const g=game,w=g.village
    frameLogic(60)
    for(let i=0;i<28;i++){
      g.camera.follow(1/60,g.motor,g.physics)
      w.animate(g.elapsed+i/60,1/60)
    }
    const host=w.homes.find(h=>h.home.role==='rooster')
    const camera=g.display.camera
    const projection=(p,y)=>p.clone().setY(p.y+y).project(camera).y
    return {id:w.active?.id,yaw:g.camera.yaw,live:host.actor?.root.visible,
      player:projection(g.motor.position,1.02),comb:projection(host.point.root.position,2.35)}
  })
  console.log(view)
  assert.equal(view.id,'chimes')
  assert.equal(view.live,true)
  assert.equal(view.yaw,save.at.yaw)
  await shot('stand',.05)
  assert.ok(view.player>view.comb)
},{save,viewport:{width:812,height:375}})
