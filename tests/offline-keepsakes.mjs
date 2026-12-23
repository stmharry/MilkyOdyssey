import {strict as assert} from 'node:assert'
import {offlineTrip} from './trip.mjs'

// V0.8.9 save at the forest seal, with a later party and a planted
// flower. Only the title and travel into this save have a connection.
const first={schema:6,started:true,at:{x:-13.72,z:-15.537,yaw:.033},region:1,
  flags:['met','bellStart','well','mill','echo','boss0','rescued0','chapter0',
    'r1/heard','r1/hollow','r1/brook','r1/crown','r1/join-rooster','r1/soar','r1/exhibit',
    'r1/sprung','r1/join-trickster','r1/class','r1/lesson','r1/join-little','boss1','chapter1',
    'boss2','chapter2','r3/join-veil'],
  found:['monster1/0','monster1/4','monster1/5','boss1','garden/0',...Array.from({length:8},(_,i)=>'dew0/'+i)],
  party:['frog','egg','dog','rooster','fish','trickster','veil','mouse','little','bean','powder'],
  lead:'veil',partner:'dog',coins:607,bonds:{egg:1,dog:8,veil:4},gear:['reed','shell',''],
  inventory:['reed','shell','scarf'],times:{echo1:54540},visits:[0,1,2,3],settings:{quality:0,reduced:true,sound:false,largeText:true}}
await offlineTrip(first,async({page,prompt,save,tap,step,shot,enter,version,base})=>{
  const seal='#interact button',replay='button[data-line="2"]',caption='button[data-line="-1"]'
  assert.match(prompt,/回聲試煉/)
  const check=async()=>{
    const now=await save()
    for(const key of ['region','lead','partner','coins','bonds','party','gear','flags','found','times'])
      assert.deepEqual(now[key],key==='found'?[...first.found,'award/field-guest']:first[key],key)
  }
  await check()
  async function revisit(){
    await tap(seal)
    await page.waitForSelector(replay)
    assert.match(await page.locator('button[data-line="1"]').innerText(),/挑戰回聲/)
    assert.match(await page.locator(replay).innerText(),/重看信物/)
    await shot('choices')
    await step(replay)
    await page.waitForSelector(caption)
    await shot('table')
    await check()
  }
  await revisit()
  // Cut the first replay short by closing the document. Offline resume
  // returns the same leader to the seal, with its region still installed.
  await page.reload({waitUntil:'domcontentloaded'})
  assert.match(await enter(),/回聲試煉/)
  await revisit()
  await step(caption)
  await step(caption)
  assert.match(await page.locator(caption).innerText(),/筷子/)
  await shot('reverse')
  await step('[data-line="skip"]')
  await page.waitForSelector(seal)
  await check()
  await shot('back')
  console.log('Streamed forest, legacy save, offline replay, interrupted replay and no duplicate rewards passed',version,base)
})
