import {strict as assert} from 'node:assert'
import {offlineTrip} from './trip.mjs'

// An interrupted first game, just after the user brought back the stick.
const first={schema:6,started:true,region:0,at:{x:-13.46,z:33.56,yaw:0},
  lead:'frog',partner:'dog',party:['frog','egg','dog'],bonds:{dog:9},
  flags:['met','well','bellStart','mill','echo','boss0','rescued0','chapter0','post','twigBack'],
  found:['nose0/2','nose0/1','nose0/0','boss0'],coins:123,
  settings:{quality:0,reduced:true,sound:false,largeActions:true,largeText:true,rightStick:true}}

await offlineTrip(first,async({page,prompt,save,tap,step,enter,shot,version,base})=>{
  assert.match(prompt,/再丟一次/)
  const launch=async()=>{
    await tap('#interact button')
    await page.waitForSelector('[aria-label="丟樹枝"]')
    await shot('throw')
    await tap('[aria-label="丟樹枝"]')
    await page.waitForFunction(()=>document.querySelector('#objective')?.textContent.includes('奶狗出發'))
  }
  await launch()
  await page.waitForSelector('.skip')
  assert.equal((await save()).coins,123)
  await shot('arrival')
  await step('.skip')
  await page.waitForSelector('.replies')
  await shot('reply')
  await step('.replies [data-line="1"]')
  await page.waitForSelector('#interact button')
  const after=await save()
  assert.ok(after.flags.includes('fetch'))
  assert.equal(after.bonds.dog,13)
  assert.deepEqual(after.found,[...first.found,'award/home-stick','award/home-scent','petal/0'])
  assert.equal(after.coins,168)
  console.log('First throw completed offline',version,base)
  await page.reload()
  assert.match(await enter(),/再丟一次/)
  await launch()
  await page.waitForSelector('[aria-label="丟樹枝"]')
  await page.waitForSelector('#interact button')
  const repeat=await save()
  assert.deepEqual(repeat.found,after.found)
  assert.equal(repeat.coins,after.coins)
  assert.equal(repeat.bonds.dog,after.bonds.dog)
  await tap('#interact button')
  await page.waitForSelector('[aria-label="攻擊"]')
  await tap('#hud [data-do=menu]')
  await tap('#content [data-do=journal]')
  const entry=page.locator('#questNotes .record').filter({hasText:'白雛菊'})
  assert.match(await entry.innerText(),/1 \/ 3/)
  await entry.scrollIntoViewIfNeeded()
  await shot('journal')
  console.log('Offline replay, rewards, control reset and journal passed',version,base)
})
