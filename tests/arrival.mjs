import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'

const dir=resolve(process.env.SHOTS||'test-results/arrival')
mkdirSync(dir,{recursive:true})
const url=process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/'
const key='milky-odyssey:language'
const browser=process.env.WEBKIT_BIN?
  await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})

// Independent expectations for the document that ships before any game code.
const copy={
  'zh-TW':{loading:'正在渡過白河',failure:'連線中斷',retry:'重新載入',
    description:'白河逆流的清晨',title:'奶蛙傳說 · The Milky Odyssey',short:'奶蛙傳說',canvas:'奶蛙傳說 3D 冒險'},
  en:{loading:'Crossing the White River',failure:'Connection lost',retry:'Reload',
    description:'The White River ran backwards.',title:'The Milky Odyssey',short:'Milky Odyssey',canvas:'The Milky Odyssey · 3D adventure'},
  'zh-CN':{loading:'正在渡过白河',failure:'连接中断',retry:'重新加载',
    description:'白河倒流的清晨',title:'奶蛙传说 · The Milky Odyssey',short:'奶蛙传说',canvas:'奶蛙传说 3D 冒险'},
}

// A correct DOM string can still be a row of missing-glyph boxes before
// the game's font CSS arrives. Compare with this browser's own fallback.
async function checkGlyphs(page){
  const missing=await page.evaluate(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=48
    const ctx=canvas.getContext('2d')
    const draw=ch=>{
      ctx.clearRect(0,0,48,48)
      ctx.fillText(ch,4,36)
      return canvas.toDataURL()
    }
    const result=[]
    for(const el of document.querySelectorAll('#loadText,#retry:not([hidden])')){
      const style=getComputedStyle(el)
      ctx.font=style.fontWeight+' 32px '+style.fontFamily
      const unknown=draw('\u{10ffff}')
      for(const ch of el.textContent)if(/\p{Script=Han}/u.test(ch)&&draw(ch)===unknown)result.push(ch)
    }
    return result
  })
  assert.deepEqual(missing,[],'Missing glyphs on the loading screen: '+missing.join(''))
}

async function check(page,code,failed=false){
  const text=copy[code]
  assert.equal(await page.locator('html').getAttribute('lang'),code)
  assert.equal(await page.title(),text.title)
  assert.ok((await page.locator('meta[name=description]').getAttribute('content')).startsWith(text.description))
  assert.equal(await page.locator('meta[name=apple-mobile-web-app-title]').getAttribute('content'),text.short)
  assert.equal(await page.locator('#game').getAttribute('aria-label'),text.canvas)
  const file=code==='zh-TW'?'manifest.webmanifest':'manifest-'+code+'.webmanifest'
  assert.equal(await page.locator('link[rel=manifest]').evaluate(link=>link.href),new URL(file,url).href)
  assert.equal(await page.locator('#loadText').innerText(),failed?text.failure:text.loading)
  assert.equal(await page.locator('#retry').textContent(),text.retry)
  assert.equal(await page.locator('#retry').isVisible(),failed)
  // WebKit defers fonts.ready until the pending module finishes.
  await page.waitForFunction(()=>document.fonts.status==='loaded')
  const {width,height}=page.viewportSize()
  for(const selector of ['#loadText',failed?'#retry':'#progress']){
    const box=await page.locator(selector).boundingBox()
    assert.ok(box&&box.width>0&&box.height>0&&box.x>=0&&box.y>=0&&
      box.x+box.width<=width&&box.y+box.height<=height,code+' '+selector+' '+JSON.stringify(box))
  }
}

async function knock(page,width,dir){
  const sun=page.locator('#daybreak')
  const tap=()=>page.touchscreen.tap(width/2,page.viewportSize().height*.29)
  await tap()
  await sun.evaluate(node=>{
    const [animation]=node.getAnimations()
    if(animation?.animationName!=='snooze')throw Error('Sun stayed up')
    animation.pause()
  })
  await tap()
  for(const [name,time,dy] of [['absent',420,121],['peeking',1120,27]]){
    const offset=await sun.evaluate((node,time)=>{
      const moves=node.getAnimations()
      if(moves.length!==1)throw Error('Repeated taps queued another reaction')
      moves[0].currentTime=time
      return new DOMMatrix(getComputedStyle(node).transform).m42
    },time)
    assert.ok(Math.abs(offset-dy)<.1,name+' '+offset)
    await page.screenshot({path:resolve(dir,name+'-'+width+'.png')})
  }
  await sun.evaluate(node=>node.getAnimations()[0].finish())
  await page.waitForFunction(()=>!document.querySelector('#daybreak.hide'))
  await page.emulateMedia({reducedMotion:'reduce'})
  await tap()
  assert.equal(await sun.evaluate(node=>node.getAnimations().length),0)
  assert.equal(await page.locator('#daybreak.hide').count(),0)
}

async function boot(code,{locale=code,languages,saved,blocked=false,retry=false,art=false,width=568,height=320}={}){
  // Seed the installation once, so a reload cannot silently restore a lost preference.
  const storageState=saved?{cookies:[],origins:[{origin:new URL(url).origin,localStorage:[{name:key,value:saved}]}]}:undefined
  const page=await browser.newPage({locale,storageState,viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.addInitScript(({languages,blocked})=>{
    if(languages)Object.defineProperty(navigator,'languages',{value:languages})
    if(blocked)Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError')}})
  },{languages,blocked})
  // Isolate the inline loader from dev-server hot reloads.
  const empty={contentType:'application/javascript',body:''}
  await page.route('**/@vite/client*',route=>route.fulfill(empty))
  let requests=0,fail
  const held=new Promise(resolve=>{fail=resolve})
  await page.route(/\/(?:src\/main\.ts|assets\/index-[\w-]+\.js)(?:\?.*)?$/,async route=>{
    requests++
    if(retry&&requests===1){
      await held
      return route.abort('failed')
    }
    return route.fulfill(empty)
  })
  const shot=name=>page.screenshot({path:resolve(dir,name+'.png'),animations:'disabled'})
  try{
    await page.goto(url,{waitUntil:retry?'commit':'load'})
    // The parser reaches interactive while the deferred entry module is pending.
    await page.waitForFunction(()=>document.readyState!=='loading')
    await check(page,code)
    assert.equal(requests,1,'Expected the Vite entry request')
    if(retry){
      assert.equal(await page.evaluate(()=>document.readyState),'interactive')
      fail()
      await page.waitForLoadState('load')
      await check(page,code,true)
      await page.touchscreen.tap(width/2,height*.29)
      assert.equal(await page.locator('#daybreak.hide').count(),0)
      await shot('failure-'+code)
      await checkGlyphs(page)
      await Promise.all([page.waitForEvent('domcontentloaded'),page.getByRole('button',{name:copy[code].retry}).tap()])
      assert.equal(requests,2,'Retry must request the entry module again')
      await check(page,code)
      await shot('loading-'+code)
      await checkGlyphs(page)
    }else if(art){
      assert.ok(await page.evaluate(()=>document.fonts.check('14px River','正在渡過白河')))
      await shot('boot-'+width)
      await knock(page,width,dir)
      await check(page,code)
    }
    if(!process.env.WEBKIT_BIN){
      // Compare Chromium’s parsed install metadata with the visible title.
      // The DOM can point at a translated file after a different one was read.
      const target=await page.context().newCDPSession(page)
      const parsed=await target.send('Page.getAppManifest')
      await target.detach()
      assert.deepEqual(parsed.errors,[])
      assert.equal(parsed.url,await page.locator('link[rel=manifest]').evaluate(e=>e.href))
      assert.equal(parsed.manifest.name,copy[code].title)
      assert.equal(JSON.parse(parsed.data).short_name,copy[code].short)
      assert.equal(parsed.manifest.scope,new URL('./',url).href)
      assert.equal(parsed.manifest.startUrl,new URL('./',url).href)
      assert.equal(parsed.manifest.orientation,'ANY')
    }
    assert.deepEqual(errors,[])
    console.log(JSON.stringify({code,locale,languages,saved,blocked,requests,width,height}))
  }finally{
    fail()
    await page.close()
  }
}

try{
  for(const [width,height] of [[844,390],[390,844],[1280,720]])await boot('zh-TW',{art:true,width,height})
  await boot('zh-TW',{retry:true,width:640})
  await boot('en',{retry:true,locale:'zh-CN',saved:'en'})
  await boot('zh-CN',{retry:true,locale:'en-US',languages:['fr','cmn-Hans-HK','en'],blocked:true})
  await boot('en',{locale:'en-GB',languages:[],blocked:true})
  await boot('zh-CN')
  await boot('zh-CN',{locale:'zh-TW',saved:'zh-CN'})
  await boot('zh-TW',{locale:'en-US',saved:'zh-TW'})
  await boot('en',{locale:'zh-TW',languages:['de','en-US','zh-TW'],saved:'invalid'})
  await boot('zh-CN',{locale:'en-US',languages:['zh-SG']})
  await boot('zh-CN',{locale:'en-US',languages:[' zh_my ']})
  await boot('zh-CN',{locale:'en-US',languages:['zh-CHS']})
  await boot('zh-TW',{locale:'en-US',languages:['zh-Hant-CN','en']})
  await boot('zh-TW',{locale:'en-US',languages:['yue-CHT-SG','en']})
  await boot('zh-TW',{locale:'en-US',languages:['fr','ja']})
}finally{await browser.close()}
