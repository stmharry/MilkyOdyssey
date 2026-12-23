import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {offlineTrip} from './trip.mjs'

// Use the equipped items from voyage.mjs. Only the journey is seeded.
// The zh-TW browser must remember each language selected by touch offline.
const first=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json')))
assert.deepEqual(first.gear,['ladle','','scarf'])
Object.assign(first.settings,{quality:0,sound:false})
const menu='#hud [data-do=menu]'
await offlineTrip(first,async({page,tap,save,enter,shot,version,base})=>{
  const pick=id=>tap('#content [data-do="'+id+'"]')
  const text=selector=>page.locator(selector).innerText()
  const locale=async code=>{
    assert.equal(await page.locator('html').getAttribute('lang'),code)
    const title={en:'The Milky Odyssey','zh-CN':'奶蛙传说','zh-TW':'奶蛙傳說'}
    assert.ok((await page.title()).startsWith(title[code]),code+' page title')
    assert.equal(await page.evaluate(()=>localStorage.getItem('milky-odyssey:language')),code)
  }
  const change=async(from,to,where='#content')=>{
    const before=await save()
    await tap(where+' [data-do=language]')
    assert.equal(await page.locator('#content [aria-pressed=true]').getAttribute('data-do'),'locale:'+from)
    await pick('locale:'+to)
    await locale(to)
    assert.deepEqual(await save(),before,'Changing language wrote to the journey')
  }
  const gear=async(title,ladle,scarf)=>{
    const before=await save()
    await pick('gear')
    assert.equal(await text('#head h2'),title)
    await pick('gear:ladle')
    assert.equal(await text('.wares [aria-pressed=true] b'),ladle)
    if(title==='Outfitters'){
      assert.match(await text('#head'),/Milky Frog.*Frog Coins/)
      assert.deepEqual(await page.locator('.shopTabs button').allTextContents(),['Weapon','Keepsake','Outfit'])
      assert.equal(await text('[data-do="wear:ladle"]'),'Unequip')
      assert.doesNotMatch(await text('#content'),/\p{Script=Han}/u)
      await shot('en-ladle')
    }
    await pick('rack:2')
    assert.equal(await text('.wares [aria-pressed=true] b'),scarf)
    assert.deepEqual(await save(),before,'Inspecting equipment changed the journey')
  }

  await tap(menu)
  const initial=await save()
  await pick('settings')
  await change('zh-TW','en')
  assert.equal(await text('#head h2'),'Settings')
  await tap('#head [data-do=menu]')
  assert.equal(await text('#head h2'),'Journal')
  await gear('Outfitters','Soup Ladle','Wave Scarf')
  await tap('#head [data-do=menu]')
  await pick('settings')
  await change('en','zh-CN')
  assert.equal(await text('#head h2'),'游戏设置')

  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'detached'})
  await locale('zh-CN')
  assert.equal(await text('#cover .begin span'),'继续旅程')
  const atTitle=await save()
  await tap('#cover [data-do=settings]')
  assert.equal(await text('#head h2'),'游戏设置')
  assert.equal(await text('#content [data-do=language] em'),'简体中文')
  await shot('cn-settings')
  await tap('#head [data-do=close]')
  await change('zh-CN','zh-TW','#cover')
  assert.equal(await text('#cover .begin span'),'繼續旅程')
  assert.deepEqual(await save(),atTitle,'Title settings changed the journey')
  await enter()
  await tap(menu)
  await gear('旅裝舖','百味長勺','碧波圍巾')
  await shot('tw-scarf')
  // Pausing and leaving the page are normal autosave points.
  const resumed=await save()
  assert.deepEqual(resumed,{...initial,updatedAt:resumed.updatedAt,seconds:resumed.seconds})
  console.log('Offline Outfitters, Simplified Chinese reload and Traditional Chinese return passed',version,base)
},menu)
