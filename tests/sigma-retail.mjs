// Real post-credits checkpoint from voyage.mjs. DAIS=1 also checks a
// tight sightline next to a building in the replay courtyard.
import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {offlineTrip} from './trip.mjs'

const journey=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json')))
assert.equal(journey.partner,'sigma')
assert.equal(journey.lead,'frog')
assert.equal(journey.region,0)
const dais=process.env.DAIS==='1'
if(dais)journey.at={x:-14.55,z:-19.07,yaw:0}
Object.assign(journey.settings,{sound:false,quality:0,largeText:true})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
await offlineTrip(journey,async({page,prompt,tap,shot,save,enter,version,base})=>{
  if(dais)assert.match(prompt,/回聲試煉/)
  const frames=n=>page.evaluate(count=>new Promise(done=>{
    function frame(){if(--count===0)done(true);else requestAnimationFrame(frame)}
    requestAnimationFrame(frame)
  }),n)
  async function cast(action){
    const key='[data-action='+action+']'
    await frames(15)
    await tap(key)
    await page.locator(key+'[data-remain]:not([data-remain=""])').waitFor({timeout:18000})
    await frames(5)
    await shot(action)
  }
  await cast('partner')
  await tap('#hud [data-do=menu]')
  await tap('#content [data-do=party]')
  await tap('.portraits [data-do="party:sigma"]')
  assert.match(await page.locator('#content').innerText(),/停刻/)
  await shot('album')
  await tap('.enlist [data-do="pick:lead:sigma"]')
  const choice=await save()
  assert.equal(choice.lead,'sigma')
  assert.equal(choice.partner,'frog')
  await page.reload({waitUntil:'domcontentloaded'})
  const ready=await enter()
  if(dais)assert.match(ready,/回聲試煉/)
  await cast('skill')
  const resume=await save()
  for(const k of ['lead','partner','flags','party','found','gear','coins','bonds'])
    assert.deepEqual(resume[k],choice[k],k)
  console.log('Offline partner, album, lead, reload and skill',version,base)
},dais?'#interact button':'#actions [data-action=partner]')
