import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame,attachClock} from './harness.mjs'

const wide=process.env.WIDE==='1'
const checkpoint=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json'),'utf8'))
Object.assign(checkpoint.settings,{largeText:true,largeActions:true,quality:wide?1:0,sound:false})
const viewport=wide?{width:844,height:390}:{width:568,height:320}

await withGame(async(page,shot)=>{
  const lang=()=>page.evaluate(()=>document.documentElement.lang)
  const data=()=>page.evaluate(()=>[game.here,game.motor.position.toArray(),game.fight.health,game.saveData,
    localStorage.getItem('milky-odyssey:journey')])
  const tap=(root,doId)=>page.locator('#'+root+' [data-do="'+doId+'"]').tap()
  const title=code=>tap('cover','language').then(()=>tap('content','locale:'+code))
  const check=async(code,expected)=>{
    assert.equal(await lang(),code)
    assert.equal(await page.locator('.begin span').textContent(),expected)
    const link=await page.locator('link[rel=manifest]').getAttribute('href')
    const name='manifest'+(code==='zh-TW'?'':'-'+code)+'.webmanifest'
    assert.ok(link.endsWith('/MilkyOdyssey/'+name),link)
    const manifest=await page.evaluate(async()=>await(await fetch(document.querySelector('link[rel=manifest]').href)).json())
    assert.equal(manifest.id,'./')
    assert.equal(manifest.lang,code)
    assert.equal(manifest.description,await page.locator('meta[name=description]').getAttribute('content'))
    assert.equal(await page.locator('meta[name=apple-mobile-web-app-title]').getAttribute('content'),manifest.short_name)
  }
  const fits=async()=>{
    const issues=await page.evaluate(async()=>{
      await document.fonts.ready
      return [...document.querySelectorAll('#cover .toolbar button,#cover h1,#cover h1 strong,#cover h1 .stamp,#cover .begin,#head button,#content')].flatMap(el=>{
        const box=el.getBoundingClientRect()
        // Icon buttons use a wider invisible hit target on touch.
        const hitArea=el.matches('.round')&&!el.textContent.trim()
        // The red seal extends beyond the English text on purpose.
        // Check both lines and the rotated seal above in viewport space.
        const wordmark=el.matches('html[lang=en] h1')&&getComputedStyle(el).overflowX==='visible'
        const inBounds=box.left>=-.6&&box.right<=innerWidth+.6&&box.bottom<=innerHeight+.6&&box.top>=-.6
        if(!box.height||inBounds&&(hitArea||wordmark||el.scrollWidth<=el.clientWidth+2))return []
        return [[el.id||el.getAttribute('class')||el.tagName,Math.round(box.x),Math.round(box.right),Math.round(box.bottom),el.scrollWidth,el.clientWidth]]
      })
    })
    assert.deepEqual(issues,[])
  }
  const snap=async name=>{await shot(name);await fits()}
  await check('en','Continue')
  const original=await data()
  await snap('01-title')
  // A translated aria-label is not a stable focus key. Returning from
  // Settings must land on its icon, so Enter cannot start play by mistake.
  const active=()=>page.evaluate(()=>document.activeElement?.dataset.do)
  const select=async id=>{
    for(let i=0;i<12&&await active()!==id;i++)await page.keyboard.press('ArrowDown')
    assert.equal(await active(),id)
    await page.keyboard.press('Enter')
  }
  await select('settings')
  await select('language')
  await select('locale:zh-CN')
  await check('zh-CN','继续旅程')
  assert.equal(await active(),'language')
  await page.keyboard.press('Escape')
  assert.equal(await active(),'settings')
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('#overlay').getAttribute('data-page'),'settings')
  await page.keyboard.press('Escape')
  await title('en')
  assert.deepEqual(await data(),original)
  await tap('cover','language')
  assert.deepEqual(await page.locator('#content .locale span').allTextContents(),['繁體中文','English','简体中文'])
  await snap('02-picker')
  await tap('content','locale:zh-CN')
  await check('zh-CN','继续旅程')
  await snap('03-simple')
  await title('zh-TW')
  await check('zh-TW','繼續旅程')
  await snap('04-original')
  await title('en')
  assert.deepEqual(await data(),original)
  await tap('cover','settings')
  await snap('05-settings')
  await tap('content','controls')
  await snap('06-help')
  await page.locator('#head button').tap()
  await page.locator('#head button').tap()
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.ui.mode==='playing')
  await page.evaluate(()=>frameLogic(25))
  await snap('07-hud')
  await tap('hud','menu')
  await snap('08-menu')
  await tap('content','settings')
  const previous=await data()
  await page.evaluate(()=>{
    const g=game,pad={id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:true,
      axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
    const frame=()=>{g.input.frame(1/60);g.ui.controller(g.input.labels);g.ui.navigate(g.input);g.input.end()}
    window.press=i=>{pad.buttons[i].pressed=true;frame();pad.buttons[i].pressed=false;frame()}
    window.choose=id=>{
      for(let i=0;i<28&&document.activeElement.dataset.do!==id;i++)press(13)
      if(document.activeElement.dataset.do!==id)throw Error(id+' unreachable by controller')
      press(0)
    }
    frame()
    choose('language')
  })
  await snap('09-pad')
  await page.evaluate(()=>choose('locale:zh-CN'))
  await check('zh-CN','继续旅程')
  assert.match(await page.locator('#head').innerText(),/Joy-Con · A 确认　B 返回/)
  await snap('10-simple')
  await page.evaluate(()=>{choose('language');choose('locale:zh-TW')})
  await check('zh-TW','繼續旅程')
  assert.deepEqual(await data(),previous)
  await page.evaluate(()=>{choose('language');choose('locale:zh-CN')})
  await page.evaluate(()=>{press(1);press(1);frameLogic(5)})
  assert.equal(await page.evaluate(()=>game.ui.mode),'playing')
  await snap('11-hud')
  assert.equal(await page.locator('[data-action=jump]').getAttribute('aria-label'),'跳跃')
  await page.reload({waitUntil:'domcontentloaded'})
  await attachClock(page)
  await check('zh-CN','继续旅程')
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.ui.mode==='playing')
  await page.evaluate(()=>frameLogic(6))
  const state=(await data())[3]
  assert.equal(state.region,checkpoint.region)
  assert.equal(state.lead,checkpoint.lead)
  assert.equal(state.partner,checkpoint.partner)
  assert.ok(checkpoint.flags.every(k=>state.flags.includes(k)))
  // Migration normalizes the historic rescue order to the album order.
  assert.deepEqual(state.party,original[3].party)
  assert.deepEqual(new Set(state.party),new Set(checkpoint.party))
  assert.deepEqual(state.inventory,original[3].inventory)
  await snap('12-restored')
  console.log('Localized titles, touch, paired Joy-Con actions, in-place changes and reload passed',viewport)
},{save:checkpoint,locale:'en-GB',viewport})
