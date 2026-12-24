import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'

// Finish loading a region during a real graphics interruption.
await withGame(async(page)=>{
  await page.evaluate(()=>{
    game.command('begin')
    game.saveData.visits.push(1)
    game.save()
  })
  const state=()=>page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('milky-odyssey:journey'))
    return [game.here,s.region,game.travel.busy,game.ui.page,game.ui.dom.inert]
  })
  const frames=()=>page.evaluate(async()=>{
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
  })
  await page.evaluate(()=>{
    const travel=game.travel,read=travel.read.bind(travel)
    travel.read=async i=>{
      const pack=await read(i)
      return new Promise(resolve=>{window.arrive=()=>resolve(pack)})
    }
    window.crossing=travel.go(1)
  })
  await page.waitForFunction(()=>!!window.arrive)
  await page.evaluate(()=>{
    window.extension=game.display.renderer.getContext().getExtension('WEBGL_lose_context')
    extension.loseContext()
  })
  await page.waitForSelector('#recovery')
  const before=await state()
  assert.deepEqual(before,[0,0,true,'crossing',true])
  await page.evaluate(()=>window.arrive())
  await frames()
  const held=await state()
  await page.evaluate(()=>extension.restoreContext())
  await page.waitForSelector('#recovery',{state:'detached'})
  await page.evaluate(()=>window.crossing)
  const after=await state()
  console.log('Crossing before download, while interrupted and after the picture returns',before,held,after)
  assert.deepEqual(held,before,'Wait to replace the landscape and checkpoint')
  assert.deepEqual(after.slice(0,3),[1,1,false])
  assert.equal(after[4],false)
  await page.evaluate(()=>game.draw(.016))
  assert.ok(await page.evaluate(()=>game.display.renderer.info.render.calls>0))
})
