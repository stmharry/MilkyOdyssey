import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'

// Production smoke test. Use the actual save produced on foot by concert.mjs
// and the public DOM. The browser resolves window.game to the named canvas.
const manifest=JSON.parse(readFileSync('dist/build.json'))
const root=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const locale=process.env.GAME_LOCALE||'zh-TW'
const copy={
  'zh-TW':{title:'七音風鈴',mist:'迷霧森林',blight:'腐化之地',sigma:'西格瑪神域',
    trial:'西北方的鐘野石臺',play:'奏〈白河〉',stop:'停止演奏',time:/鈴\s+\d+\.\d{2} 秒/},
  'zh-CN':{title:'七音风铃',mist:'迷雾森林',blight:'腐化之地',sigma:'西格玛神域',
    trial:'西北方的钟野石台',play:'演奏《白河》',stop:'停止演奏',time:/铃\s+\d+\.\d{2} 秒/},
  en:{title:'Seven-Note Wind Chimes',mist:'Mistwood',blight:'The Blight',sigma:'Sigma Realm',
    trial:'Stone platform in Bellfield',play:'Play “White River”',stop:'Stop playing',time:/Bell \d+\.\d{2} s\b/},
}[locale]
assert.ok(copy,'Unsupported GAME_LOCALE: '+locale)
const dir=resolve(process.env.SHOTS||'test-results/carillon',locale==='zh-TW'?'':locale)
mkdirSync(dir,{recursive:true})
const key='milky-odyssey:journey'
const seed=JSON.parse(readFileSync(resolve(process.env.CHECKPOINTS,'after-concert.json')))
assert.ok(seed.trials&&seed.times.echo6)
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:812,height:375},locale})
  const page=await ctx.newPage(),errors=[]
  page.setDefaultTimeout(65000)
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await page.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed))},{key,seed})
  const click=id=>page.locator('button[data-do="'+id+'"]:visible').first().tap()
  const shot=async name=>{
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all(document.querySelector('#overlay').getAnimations().map(a=>a.finished))
    })
    await page.screenshot({path:resolve(dir,name+'.png'),animations:'disabled'})
  }
  const has=async(selector,text)=>assert.ok((await page.locator(selector).innerText()).includes(text),selector+' should include '+text)
  const scoreLabel=text=>page.waitForFunction(text=>document.querySelector('#concert').textContent.trim()===text,text)
  const layout=async(width,height)=>{
    await page.setViewportSize({width,height})
    await shot('rack-'+width)
    const issues=await page.evaluate(()=>{
      const content=document.querySelector('#content')
      const box=content.getBoundingClientRect()
      const bad=[]
      // Keep the complete instrument, record and directions in view together.
      for(const item of document.querySelectorAll('.pageTitle,#content,.chimeKey,#chimeStory,#concert')){
        const r=item.getBoundingClientRect()
        const bounds=item!==content&&content.contains(item)?box:{left:0,top:0,right:innerWidth,bottom:innerHeight}
        if(!r.height||r.left<bounds.left-1||r.right>bounds.right+1||r.top<bounds.top-1||r.bottom>bounds.bottom+1||
          item.scrollWidth>item.clientWidth+1||item.scrollHeight>item.clientHeight+1)
          bad.push([item.id||item.textContent.trim(),r.x,r.y,r.width,r.height])
      }
      // Centered labels may overlap a neighbour without widening the rack.
      let right=0
      for(const label of document.querySelectorAll('.chimeKey span')){
        const r=label.getBoundingClientRect()
        if(r.left<right)bad.push([label.textContent,'overlaps previous note',right-r.left])
        right=r.right
      }
      return bad
    })
    assert.deepEqual(issues,[],locale+' wind chimes at '+width+'×'+height)
  }
  const data=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const begin=async()=>{
    await page.waitForSelector('#load',{state:'detached'})
    await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
    assert.ok((await page.locator('.version').innerText()).includes(manifest.version))
    assert.ok(await page.evaluate(()=>window.game===document.querySelector('canvas#game')))
    await page.locator('.begin').tap()
    await page.waitForSelector('#interact button')
    assert.equal(await page.locator('html').getAttribute('lang'),locale)
    await has('#interact',copy.title)
  }
  await page.goto(root,{waitUntil:'domcontentloaded'})
  await begin()
  await shot('field')
  await click('interact')
  await page.waitForSelector('#concert')
  assert.equal(await page.locator('.chimeKey.struck').count(),7)
  await has('#head h2',copy.title)
  await has('#chimeStory',copy.trial)
  if(locale==='en'){
    assert.doesNotMatch(await page.locator('#overlay').innerText(),/\p{Script=Han}/u)
    const labels=await page.locator('.chimeKey').evaluateAll(keys=>keys.map(k=>k.getAttribute('aria-label')))
    for(const label of labels){
      assert.ok(label)
      assert.doesNotMatch(label,/\p{Script=Han}/u)
    }
  }
  assert.equal(await page.locator('#concert').innerText(),copy.play)
  // Bellfield can show both best and unscathed times above the long hint.
  // Check before any notes are struck so playback still has to light the rack.
  const original=page.viewportSize()
  await layout(568,320)
  await layout(320,568)
  await page.setViewportSize(original)
  await click('note:1')
  await page.waitForSelector('[data-note="1"][data-pulse]')
  await has('#chimeStory',copy.mist)
  await page.keyboard.press('Digit6')
  await has('#chimeStory',copy.blight)
  await click('concert')
  await scoreLabel(copy.stop)
  await scoreLabel(copy.play)
  assert.equal(await page.locator('.chimeKey[data-pulse]').count(),7)
  await shot('collection')
  await click('concert')
  await click('note:0')
  assert.equal(await page.locator('#concert').innerText(),copy.play)
  await click('close')
  await click('menu')
  await click('routes')
  assert.equal(await page.locator('.waystop').filter({hasText:copy.time}).count(),7)
  await shot('routes')
  console.log('Station, seven voices, keyboard, touch, 18-note score, interruption and route records verified',manifest.id)
  await ctx.setOffline(true)
  await page.reload({waitUntil:'domcontentloaded'})
  await begin()
  await click('menu');await click('chimes')
  await click('note:6')
  await page.waitForSelector('[data-note="6"][data-pulse]')
  await has('#chimeStory',copy.sigma)
  const resumed=await data()
  // Resuming a pre-album journey grants credit for recorded facts once.
  const expected=new Set(seed.found)
  for(const [flag,id] of [['r1/sprung','field-guest'],['r4/post','field-mail'],['r6/meal','home-seat']])
    if(seed.flags.includes(flag))expected.add('award/'+id)
  expected.add('award/home-flute')
  assert.deepEqual(resumed.found.slice(0,seed.found.length),seed.found)
  assert.deepEqual(resumed.found.slice().sort(),[...expected].sort())
  for(const field of ['flags','times','trials','fastest','party','coins'])assert.deepEqual(resumed[field],seed[field],field)
  await shot('offline')
  assert.deepEqual(errors,[])
  console.log('Played the saved bells from the offline journal after reload.')
}finally{await browser.close()}
