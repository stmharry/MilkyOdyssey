import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'

// The production build exposes no game object. A returning traveller is
// already beside the first tripod. Drive the viewfinder with ordinary
// pointer gestures and use the browser's actual download and offline APIs.
const manifest=JSON.parse(readFileSync('dist/build.json'))
const root=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const dir=resolve(process.env.SHOTS||'test-results/shutter')
mkdirSync(dir,{recursive:true})
const key='milky-odyssey:journey'
const seed={schema:6,at:{x:7.96,z:22.54,yaw:-1.08},started:true,coins:14,party:['frog','egg'],
  flags:['met'],settings:{sound:false,quality:1,sensitivity:1,reduced:true}}
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:812,height:375},locale:'zh-TW',acceptDownloads:true})
  const page=await ctx.newPage(),errors=[]
  page.setDefaultTimeout(60000)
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
  const data=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const ready=async()=>{
    await page.waitForSelector('#load',{state:'detached'})
    await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
    assert.ok((await page.locator('.version').innerText()).includes(manifest.version))
    await page.locator('.begin').tap()
    await page.waitForSelector('#interact button')
    assert.match(await page.locator('#interact').innerText(),/風景郵局/)
    await click('interact')
    await page.waitForSelector('#glass')
  }
  const scan=async()=>{
    await page.evaluate(()=>{
      window.paths=[]
      for(const action of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
        document.addEventListener(action,e=>{if(paths.length<12)paths.push([action,e.pointerType,e.clientX,e.clientY,e.target.id])},{capture:true})
      }
    })
    await page.mouse.move(349,195)
    await page.mouse.down()
    await page.mouse.move(475,148,{steps:2})
    await page.mouse.up()
    try{await page.waitForSelector('#glass.framed',{timeout:13000})}
    catch(e){
      console.warn('aim',await page.evaluate(()=>[window.paths,document.getElementById('expose')?.textContent,document.getElementById('aimStar')?.style.cssText]))
      await shot('miss');throw e
    }
    console.log('Framed windmill')
  }
  const print=async()=>{
    await click('snap')
    try{await page.waitForSelector('#printSide img',{timeout:13000})}
    catch(e){console.warn('shutter',await page.locator('#content').innerText());await shot('failed');throw e}
    console.log('Photo produced')
    await page.waitForFunction(()=>document.querySelector('#printSide img')?.naturalWidth>0)
  }
  const read=()=>page.evaluate(async()=>{
    const img=document.querySelector('#printSide img')
    await img.decode()
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const file=await (await fetch(img.src)).blob()
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())))
      .map(n=>n.toString(16).padStart(2,'0')).join('')
    const c=document.createElement('canvas')
    c.width=48;c.height=24
    const ctx=c.getContext('2d')
    ctx.drawImage(img,0,0,c.width,c.height)
    const bytes=ctx.getImageData(0,0,c.width,c.height).data
    const range=new Set(bytes.filter((_,i)=>i%4===0)).size
    return [file.size,file.type,img.naturalWidth,img.naturalHeight,range,hash]
  })
  const download=async expected=>{
    const event=page.waitForEvent('download')
    await click('savePrint')
    const file=await event
    assert.ok(file.suggestedFilename().endsWith('.jpg'))
    const bytes=readFileSync(await file.path())
    assert.equal(bytes.length,expected)
    assert.equal(bytes.readUInt16BE(),0xffd8)
    await file.saveAs(resolve(dir,'download.jpg'))
  }
  await page.goto(root,{waitUntil:'domcontentloaded'})
  await ready()
  await shot('tripod')
  await scan()
  await print()
  console.log('Photo status',await page.locator('#filing').innerText())
  await page.waitForFunction(()=>document.querySelector('#filing').textContent.includes('已收進'),null,{timeout:13000})
  const first=await read()
  assert.equal(first[1],'image/jpeg')
  assert.ok(first[0]>15000&&first[2]>=600&&first[3]>=240&&first[4]>50)
  assert.ok((await data()).found.includes('photo/0'))
  const coins=(await data()).coins
  await shot('first')
  await download(first[0])
  await click('againLens')
  await page.waitForSelector('#glass.framed')
  await click('wide')
  await page.waitForFunction(()=>document.querySelector('#focal')?.textContent.startsWith('0.9'))
  await print()
  await page.waitForSelector('[data-do=keepPrint]')
  const second=await read()
  assert.notEqual(first[0],second[0])
  await click('leaveLens')
  await click('menu')
  await click('postbox')
  await click('letter:0')
  await page.waitForSelector('#printSide img')
  assert.deepEqual(await read(),first)
  console.log('Downloaded original and declined replacement',first)
  await ctx.setOffline(true)
  await page.reload()
  await ready()
  await scan()
  await click('near')
  console.log('Zoom tapped',await page.locator('#focal').innerText())
  await page.waitForFunction(()=>document.querySelector('#focal')?.textContent.startsWith('1.4'))
  await print()
  await click('keepPrint')
  await page.waitForFunction(()=>document.querySelector('#filing').textContent.includes('已收進'))
  const third=await read()
  assert.notEqual(third[0],first[0])
  assert.equal((await data()).coins,coins)
  await page.reload()
  await page.waitForSelector('#load',{state:'detached'})
  await page.locator('.begin').tap()
  await click('menu');await click('postbox')
  await page.waitForSelector('#proof0 img')
  await shot('mailbox')
  await click('letter:0')
  await page.waitForSelector('#printSide img')
  assert.deepEqual(await read(),third)
  assert.equal((await data()).found.filter(k=>k==='photo/0').length,1)
  await shot('reloaded')
  console.log('Offline replacement survived reload, paid once',third)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
