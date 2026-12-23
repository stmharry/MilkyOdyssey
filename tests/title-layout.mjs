import {strict as assert} from 'node:assert'
import {chromium,webkit} from 'playwright'

// A transferred copy shows both its ID and the movement hint on the cover.
// Exercise the shipped UI, including language changes, without game hooks.
const site=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const browser=process.env.WEBKIT_BIN?
  await webkit.launch({executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})

async function inspect(){
  const root=document.querySelector('#cover')
  const box=selector=>root.querySelector(selector).getBoundingClientRect()
  const gap=(a,b)=>Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom)
  const egg=box('.sunEgg'),hint=box('#playHint'),copy=box('.activeCopy')
  const buttons=[...root.querySelectorAll('.toolbar button:not([hidden])')].map(b=>b.getBoundingClientRect())
  return {
    id:root.querySelector('.activeCopy').innerText,
    controls:Math.min(...buttons.map(b=>gap(b,egg))),
    actions:Math.min(gap(copy,hint),gap(hint,box('.begin')),gap(hint,box('.version')),gap(copy,box('.version'))),
    inView:[copy,hint,egg,...buttons].every(b=>b.left>=0&&b.top>=0&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5),
  }
}

try{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,locale:'en-US',reducedMotion:'reduce'})
  page.setDefaultTimeout(70000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const key='milky-odyssey:journey',id='abcde1234567890123456789'
    localStorage.setItem(key+':copy:'+id,JSON.stringify({schema:6,started:true,settings:{sound:true}}))
    localStorage.setItem(key+':selected',id+':'+'1'.repeat(24))
  })
  await page.goto(site,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'detached'})
  for(const locale of ['en','zh-TW','zh-CN']){
    if(locale!=='en'){
      await page.locator('#cover [data-do=language]').tap()
      await page.locator('#content [data-do="locale:'+locale+'"]').tap()
    }
    await page.waitForFunction(locale=>document.documentElement.lang===locale&&document.querySelector('#playHint').innerText,locale)
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    for(const [width,height] of [[320,568],[390,844],[568,320],[812,375],[1024,768]]){
      await page.setViewportSize({width,height})
      const result=await page.evaluate(inspect)
      const where=locale+' '+width+'×'+height+' '+JSON.stringify(result)
      assert.match(result.id,/ABCDE/,where)
      assert.ok(result.controls>0&&result.actions>=-.5&&result.inView,where)
    }
    const sound=page.locator('#cover [data-do=sound]')
    const on=await sound.getAttribute('aria-pressed')
    await sound.tap()
    assert.notEqual(await sound.getAttribute('aria-pressed'),on)
    console.log(locale,'cover checked on five viewports')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
