import {strict as assert} from 'node:assert'
import {offlineTrip} from './trip.mjs'

// A v0.8.8 journey left exactly where the first bowl now stands. On resume
// Rapier must find a usable point nearby. The original drops bought the seed.
const at={x:28.564,z:26.133,yaw:2.935}
const arrival={schema:6,started:true,region:0,at,
  flags:['met','bellStart','well','mill','echo','boss0','rescued0','chapter0'],
  found:['monster0/0','monster0/1','monster0/2','boss0','photo/0',...Array.from({length:8},(_,i)=>'dew0/'+i)],
  party:['frog','egg','dog','fish'],lead:'frog',partner:'fish',coins:120,
  kits:['fish'],inventory:['reed','shell','scarf'],gear:['reed','shell',''],houses:[0,1,0],bonds:{fish:4},
  settings:{quality:0,sound:false,reduced:true,largeText:true}}
await offlineTrip(arrival,async({page,prompt,tap,step,shot,save,enter,version,base})=>{
  assert.match(prompt,/澆灌飯粒花/)
  const interact='#interact button'
  const choose='[data-line="0"]'
  await tap(interact)
  await page.waitForSelector(choose)
  await shot('offer')
  await step('[data-line="1"]')
  await page.waitForSelector(interact)
  const before=await save()
  assert.deepEqual(before.found,arrival.found)
  const d=Math.hypot(before.at.x-at.x,before.at.z-at.z)
  assert.ok(d>.85&&d<2,'Could not leave the old spot')
  await tap(interact)
  await page.waitForSelector(choose)
  await step(choose)
  const reply='button[data-line="-1"]'
  await page.waitForSelector(reply)
  assert.match(await page.locator(reply).innerText(),/奶狗/)
  await shot('bloom')
  const first=await save()
  assert.deepEqual(first.found,[...arrival.found,'garden/0'])
  assert.deepEqual(first.kits,arrival.kits)
  assert.deepEqual(first.gear,arrival.gear)
  assert.equal(first.coins,arrival.coins)
  // Simulate closing during the very first bloom. The new income and
  // bond must have been written before advancing through the message.
  await page.reload({waitUntil:'domcontentloaded'})
  assert.match(await enter(),/飯粒花的便條/)
  await shot('return')
  await tap(interact)
  await page.waitForSelector(reply)
  assert.equal(await page.locator(choose).count(),0)
  await step(reply)
  await page.waitForSelector(interact)
  const second=await save()
  assert.deepEqual(second.found,first.found)
  assert.deepEqual(second.bonds,first.bonds)
  assert.equal(second.lastIncome,first.lastIncome)
  assert.equal(second.coins,arrival.coins)
  assert.deepEqual(second.kits,arrival.kits)
  await tap('#hud [data-do=menu]')
  await tap('#content [data-do=town]')
  await page.waitForSelector('.receipts')
  assert.match(await page.locator('.receipts').innerText(),/含花圃 1/)
  await shot('earnings')
  console.log('Legacy position, eight old drops, decline, offline restart mid-bloom and no duplicate credit passed',version,base)
})
