import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'

export const alternate=process.env.RIGHT_STICK==='1'
export async function capture(page,name){
  if(!process.env.SHOTS)return
  mkdirSync(process.env.SHOTS,{recursive:true})
  await page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),animations:'disabled'})
}

// Exercise only the shipped user interface. A change while still on the
// title screen must keep the stored journey location and starting state.
export async function changeHands(page){
  const tap=selector=>page.locator(selector).tap()
  const original=await page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  await tap('#cover [data-do=settings]')
  await tap('[data-do=hands]')
  const side=()=>page.evaluate(()=>document.querySelector('.handMove').getBoundingClientRect().left)
  const before=await side()
  await capture(page,'before')
  for(const pref of ['rightStick','largeActions','largeText']){
    const box=page.locator('[data-pref='+pref+']')
    assert.equal(await box.isChecked(),false)
    await box.tap()
    assert.equal(await box.isChecked(),true)
    assert.equal(await page.locator('#ui.'+pref).count(),1)
  }
  assert.ok((await side())>before+60)
  await capture(page,'after')
  await tap('#head button')
  await tap('#content [data-do=controls]')
  const directions=await page.locator('#content').innerText()
  const lang=await page.locator('html').getAttribute('lang')
  const hints={
    'zh-TW':['畫面右側並滑動','拖曳左側空白處'],
    'zh-CN':['屏幕右侧滑动','拖动左侧空白处'],
    en:['Drag on the right to move','Drag an empty area on the left to look around'],
  }
  for(const hint of hints[lang])assert.ok(directions.includes(hint),hint)
  await tap('#head button')
  await tap('#head button')
  const now=await page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  assert.equal(now.started,original?.started??false)
  if(original)assert.deepEqual(now.at,original.at)
  for(const key of ['rightStick','largeActions','largeText'])assert.equal(now.settings[key],true)
}
export async function checkHands(page){
  assert.equal(await page.locator('#ui.rightStick.largeText.largeActions').count(),1)
  const bounds=selector=>page.locator(selector).boundingBox()
  const width=await page.evaluate(()=>innerWidth)
  const stick=await bounds('#stick'),jump=await bounds('[data-action=jump]')
  assert.ok(jump.x<width*.25&&jump.width>54&&stick.x>width*.6)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
}
