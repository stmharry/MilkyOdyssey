import { withGame } from './harness.mjs'
import { strict as assert } from 'node:assert'

const key='milky-odyssey:journey'
const save={schema:6,started:true,region:0,at:{x:-6.6,z:14.2,yaw:0},
  lead:'frog',partner:'dog',party:['frog','egg','dog'],bonds:{dog:9},
  flags:['met','well','bellStart','mill','echo','boss0','rescued0','chapter0'],
  found:['nose0/2','nose0/1','boss0'],coins:123}
await withGame(async page=>{
  const open=async()=>{
    await page.locator('.begin').tap()
    await page.evaluate(()=>{
      const g=game
      const tick=()=>{g.simulate(1/60);g.input.end()}
      g.input.tap('partner');tick();tick()
      if(g.party.trace?.id!=='nose0/0')throw Error('The last letter must still be discoverable')
      g.input.tap('interact');tick()
      if(g.ui.mode!=='scene'||!g.director.current.say.includes('樹枝'))throw Error('Missing final letter')
    })
  }
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  await open()
  await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide')))
  const interrupted=await read()
  assert.deepEqual(interrupted.found,save.found)
  assert.equal(interrupted.coins,save.coins)
  await page.reload()
  await page.waitForFunction(()=>window.game?.display)
  await page.evaluate(()=>game.display.sample=()=>false)
  await page.waitForSelector('#load',{state:'detached'})
  await open()
  await page.evaluate(()=>{game.director.next();game.director.next()})
  const complete=await read()
  assert.equal(complete.coins,save.coins+26+72)
  assert.equal(complete.bonds.dog,12)
  assert.ok(complete.flags.includes('post'))
  assert.deepEqual(complete.found,[...save.found,'nose0/0','award/home-scent'])
  console.log('Third letter replayed after pagehide, paid once, and credited the dog')
},{save})
