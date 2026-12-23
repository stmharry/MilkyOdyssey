import {strict as assert} from 'node:assert'
import {offlineTrip} from './trip.mjs'

// Begin with a pre-kit autosave, no editor globals. Dress four companions
// independently, change leaders and take the same party through an offline reload.
const affected=['fish','mouse','rabbit','cat']
const arrival={schema:6,started:true,region:0,at:{x:-14.55,z:-19.07,yaw:0},
  flags:['met','bellStart','well','mill','echo','boss0','rescued0','chapter0'],
  found:['monster0/0','monster0/1','monster0/2','boss0'],
  party:['frog','egg','dog','rooster','veil',...affected],lead:'veil',partner:'egg',coins:145,
  inventory:['reed','shell','scarf'],gear:['reed','shell',''],houses:[0,1,0],bonds:{veil:18},
  settings:{quality:0,sound:false,reduced:true,largeText:true}}
await offlineTrip(arrival,async({page,prompt,tap,shot,save,enter,version,base})=>{
  assert.match(prompt,/回聲試煉/)
  const pick=id=>tap((id.startsWith('party:')?'.portraits':'#content')+' [data-do="'+id+'"]')
  const album=async()=>{
    await tap('#hud [data-do=menu]')
    await pick('party')
  }
  const button=page.locator('.fieldKit')
  const kit=()=>button.getAttribute('aria-pressed')
  await album()
  assert.equal(await button.count(),0)
  await shot('tailor')
  for(const id of affected){
    await pick('party:'+id)
    assert.equal(await kit(),'false')
    await pick('kit:'+id)
    assert.equal(await kit(),'true')
    await shot(id+'-out')
  }
  await pick('pick:partner:cat')
  await pick('party:fish')
  await pick('pick:lead:fish')
  const after=await save()
  assert.equal(after.lead,'fish')
  assert.equal(after.partner,'cat')
  assert.deepEqual([...after.kits].sort(),[...affected].sort())
  assert.deepEqual(after.gear,arrival.gear)
  assert.equal(after.bonds.veil,18)
  await page.reload({waitUntil:'domcontentloaded'})
  await enter()
  await shot('fish-reload')
  await album()
  assert.equal(await kit(),'true')
  await pick('kit:fish')
  assert.equal(await kit(),'false')
  await pick('party:cat')
  assert.equal(await kit(),'true')
  await pick('party:veil')
  await pick('pick:lead:veil')
  const returned=await save()
  assert.equal(returned.lead,'veil')
  assert.equal(returned.partner,'cat')
  assert.deepEqual(returned.kits.sort(),['cat','mouse','rabbit'])
  assert.deepEqual(returned.gear,arrival.gear)
  assert.equal(returned.coins,145)
  console.log('Four independent kits, offline reload, gear, bond and party kept',version,base)
})
