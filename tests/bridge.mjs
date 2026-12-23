import {strict as assert} from 'node:assert'
import {offlineTrip} from './trip.mjs'

// Test the public touch layout with a v0.7.0 family journal.
const party='frog egg dog rooster little trickster mouse powder bean fish veil bottle cat rabbit soy tea sigma'.split(' ')
const first={
  schema:6,run:1,started:true,region:0,at:{x:.012,z:3.06,yaw:-1.3},
  party,lead:'powder',partner:'egg',visits:[0,1,2,3,4,5,6],coins:1103,
  flags:['met','well','bellStart','mill','echo','rescued0','post','r6/meal',
    ...Array.from({length:7},(_,i)=>['chapter'+i,'boss'+i]).flat()],
  found:['boss0','dew0/1',...party.slice(1).map(i=>'wish/'+i)],
  inventory:['bell','reed'],gear:['reed','bell',''],
  settings:{quality:1,reduced:true,sound:false},
}
await offlineTrip(first,async({page,prompt,save,tap,step,enter,shot,version,base})=>{
  assert.match(prompt,/放河燈/)
  await tap('#interact button')
  await page.waitForSelector('.skip')
  await step('.skip')
  await page.waitForSelector('.replies')
  await shot('choice')
  await step('.replies [data-line="2"]')
  await page.waitForFunction(()=>document.querySelector('.line')?.textContent.includes('洗碗'))
  await step('.skip')
  await page.waitForSelector('#interact button')
  const reward=await save()
  assert.equal(reward.coins,first.coins)
  assert.deepEqual(reward.gear,first.gear)
  for(const key of ['allLights','nightfall','wish2'])assert.ok(reward.flags.includes(key))
  assert.deepEqual(reward.inventory,[...first.inventory,'wick'])
  console.log('Bridge ceremony while offline',version,base,reward.lead,reward.inventory)
  await tap('#hud [data-do=menu]')
  for(const action of ['gear','rack:1','gear:wick','wear:wick'])await tap('#content [data-do="'+action+'"]')
  const gear=await save()
  assert.equal(gear.gear[1],'wick')
  await shot('keepsake')
  console.log('Reloading from service worker')
  await page.reload()
  assert.match(await enter(),/橋上賞燈/)
  assert.ok((await save()).flags.includes('nightfall'))
  await shot('later')
  await tap('#interact button')
  await page.waitForSelector('.replies')
  assert.match(await page.locator('.replies').innerText(),/等到天亮/)
  await step('.replies [data-line="1"]')
  await page.waitForSelector('#interact button')
  const morning=await save()
  assert.ok(!morning.flags.includes('nightfall'))
  assert.ok(morning.flags.includes('wish2'))
  assert.deepEqual(morning.gear,gear.gear)
  assert.deepEqual(morning.inventory,gear.inventory)
  assert.deepEqual(morning.found,[...first.found,'award/home-seat','award/home-supper'])
  await shot('light')
  await tap('#hud [data-do=menu]')
  await tap('#content [data-do=journal]')
  assert.match(await page.locator('#questNotes').innerText(),/有人替我洗碗/)
  console.log('Offline reload, gift, morning and choice in journal passed',version,base)
})
