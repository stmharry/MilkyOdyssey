import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'

const dev=process.env.DEV_URL,base=dev||process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const key='milky-odyssey:journey',prefix=key+':copy:',chosen=key+':selected'
const folder=process.env.SHOTS
if(folder)mkdirSync(folder,{recursive:true})
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const seed=process.env.CHECKPOINTS?read(resolve(process.env.CHECKPOINTS,'after-concert.json')):{
  schema:6,started:true,flags:['met','rescued0','chapter0','chapter6','r6/meal'],found:[],
  party:['frog','dog','powder','egg'],settings:{},partner:'egg',coins:925,region:0,run:1,times:{echo1:15641},
}
const places=Array.from({length:7},(_,i)=>i)
const from={...seed,lead:'powder',settings:{...seed.settings,sound:false,quality:0,reduced:true},
  found:[...seed.found,...places.map(i=>'photo/'+i),'photo/set']}
const local={schema:5,started:true,run:1,region:0,coins:77,party:['frog','egg'],flags:['met'],
  found:['photo/0'],settings:{sound:false,reduced:true,quality:0}}
const images=process.env.PRINTS?places.map(i=>readFileSync(resolve(process.env.PRINTS,'print'+i+'.jpg')).toString('base64')):[]
const browser=process.env.WEBKIT_BIN?await webkit.launch({executablePath:process.env.WEBKIT_BIN,headless:true}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const errors=[]
async function visit(seed,origin){
  const ctx=await browser.newContext({viewport:{width:812,height:375},isMobile:true,hasTouch:true,locale:'zh-TW',acceptDownloads:true})
  // This is a new origin store for each half of the trip. Populate only
  // the pre-transfer save format, before the first document loads.
  await ctx.addInitScript(({key,seed,origin})=>{
    if(localStorage.getItem(key)===null){
      localStorage.setItem(key,JSON.stringify(seed))
      if(origin)localStorage.setItem(key+':run:2',JSON.stringify({...seed,run:2,coins:82,lead:'frog',flags:['met']}))
    }
  },{key,seed,origin})
  const page=await ctx.newPage()
  page.setDefaultTimeout(80000)
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  page.on('requestfailed',r=>{
    if(r.method()==='POST'&&r.url().includes('/cdn-cgi/rum'))return
    if(r.url().startsWith(base))errors.push([r.url(),r.failure()?.errorText])
  })
  const tap=id=>page.locator('button[data-do="'+id+'"]:visible').first().tap()
  const shot=async name=>{
    if(folder)await page.screenshot({path:resolve(folder,name+'.png'),animations:'disabled'})
  }
  const loaded=async()=>{
    await page.waitForSelector('.begin')
    await page.waitForSelector('#load',{state:'detached'})
    if(!dev)assert.ok((await page.locator('.version').innerText()).includes(read('dist/build.json').version))
  }
  await page.goto(base,{waitUntil:'domcontentloaded'})
  await loaded()
  if(!dev){
    await page.evaluate(async()=>{await navigator.serviceWorker.ready})
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    await ctx.setOffline(true)
  }
  const bytes=await page.evaluate(async({origin,images})=>{
    const canvas=document.createElement('canvas'),sizes=[]
    const db=await new Promise((resolve,reject)=>{
      const open=indexedDB.open('milky-odyssey:postcards',1)
      open.onupgradeneeded=()=>open.result.createObjectStore('prints')
      open.onsuccess=()=>resolve(open.result)
      open.onerror=()=>reject(open.error)
    })
    const tx=db.transaction('prints','readwrite')
    for(let i=0;i<(origin?7:1);i++){
      canvas.width=origin?87+i:63;canvas.height=41
      const ctx=canvas.getContext('2d')
      ctx.fillStyle=origin?'#df9738':'#193253'
      ctx.fillRect(0,0,canvas.width,41)
      const jpeg=origin&&images[i]||canvas.toDataURL('image/jpeg').split(',')[1]
      const buffer=Uint8Array.from(atob(jpeg),a=>a.charCodeAt(0)).buffer
      sizes.push(buffer.byteLength)
      tx.objectStore('prints').add(buffer,i)
    }
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=reject})
    db.close()
    return sizes
  },{origin,images})
  const menu=async()=>{
    await tap('settings')
    await tap('backups')
    await page.waitForSelector('#pickBackup',{state:'attached'})
  }
  const switchTo=async id=>{
    await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),tap(id)])
    await loaded()
  }
  const photoRows=()=>page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const op=indexedDB.open('milky-odyssey:postcards',1)
      op.onsuccess=()=>resolve(op.result)
      op.onerror=()=>reject(op.error)
    })
    const tx=db.transaction('prints'),store=tx.objectStore('prints')
    const keys=store.getAllKeys(),values=store.getAll()
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=reject})
    db.close()
    return keys.result.map((k,i)=>[k,values.result[i].byteLength])
  })
  return {page,ctx,bytes,menu,shot,tap,switchTo,photoRows}
}

try{
  const a=await visit(from,true)
  await a.menu()
  await a.shot('pack')
  await a.tap('backup:prepare')
  await a.page.waitForSelector('button[data-do="backup:download"]')
  await a.shot('export')
  async function download(id){
    const [data]=await Promise.all([a.page.waitForEvent('download'),a.tap(id)])
    assert.match(data.suggestedFilename(),/\.json$/)
    const content=readFileSync(await data.path())
    await data.delete()
    return content
  }
  const file=await download('backup:download')
  const record=JSON.parse(file.toString('utf8'))
  assert.equal(record.journeys.length,2)
  assert.equal(record.current,1)
  assert.equal(record.prints.length,7)
  if(images.length)assert.deepEqual(record.prints.map(p=>p.jpeg),images)
  const light=JSON.parse((await download('backup:light')).toString('utf8'))
  assert.equal(light.prints.length,0)
  assert.deepEqual(light.journeys,record.journeys)
  await a.ctx.close()
  console.log('Downloaded two journeys with seven postcards and progress-only file',file.length,'bytes')

  const b=await visit(local,false)
  const {page,menu,shot,tap,switchTo,photoRows}=b
  const state=()=>page.evaluate(({key,chosen,prefix})=>{
    const id=localStorage.getItem(chosen)?.split(':')[0]||''
    return {id,original:localStorage.getItem(key),copies:Object.keys(localStorage).filter(k=>k.startsWith(prefix)).sort(),
      save:JSON.parse(localStorage.getItem(id?prefix+id:key))}
  },{key,chosen,prefix})
  const open=async buffer=>{
    const [picker]=await Promise.all([page.waitForEvent('filechooser'),tap('backup:pick')])
    await picker.setFiles({name:'travel.json',mimeType:'application/json',buffer})
  }
  const initial=await state(),rows=await photoRows()
  await menu()
  await open(Buffer.from('{"format":"MilkyOdyssey"'))
  await page.waitForSelector('.backupNote')
  assert.deepEqual(await state(),initial)
  await open(file)
  await page.waitForSelector('.parcelPrints img')
  assert.equal(await page.locator('.parcelPrints img').count(),7)
  await page.locator('.parcelPrints img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
  await shot('preview')
  await page.locator('#content button[data-do="backups"]').tap()
  assert.deepEqual(await state(),initial)
  assert.deepEqual(await photoRows(),rows)
  console.log('Malformed and cancelled files left the destination untouched')
  await open(file)
  await page.waitForSelector('.parcelPrints')
  await switchTo('backup:install')
  const moved=await state()
  assert.match(moved.id,/^[0-9a-f]{24}$/)
  assert.equal(moved.original,initial.original)
  assert.equal(moved.save.lead,'powder')
  assert.equal(moved.save.coins,from.coins)
  assert.deepEqual(moved.save.times,from.times)
  assert.equal(moved.copies.length,2)
  const photos=await photoRows()
  assert.deepEqual(photos,[...rows,...a.bytes.map((n,i)=>[[moved.id,i],n])])
  await page.locator('.begin').tap()
  await tap('menu');await tap('postbox')
  await page.waitForFunction(()=>[...document.querySelectorAll('[id^=proof] img')].filter(img=>img.complete&&img.naturalWidth>0&&img.naturalHeight>0).length===7)
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  await shot('restored')
  await page.locator('#head button').tap()
  await tap('morning');await tap('morning:select:2');await switchTo('morning:visit:2')
  assert.equal((await state()).save.run,2)
  assert.equal((await state()).save.coins,82)
  console.log('All seven JPEGs opened. The imported archive can switch to a second run.')
  await menu();await shot('copies')
  await tap('backup:choose:0');await switchTo('backup:switch')
  assert.equal((await state()).original,initial.original)
  assert.equal((await state()).id,'')
  await menu();await tap('backup:choose:0');await tap('backup:remove')
  assert.equal((await state()).copies.length>0,true)
  await shot('confirm')
  await tap('backup:confirm')
  await page.waitForSelector('.backupNote')
  assert.deepEqual(await state(),initial)
  assert.deepEqual(await photoRows(),rows)
  console.log('Returned to the original. Removed only the inactive test copy.',base,dev?'development':'offline')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
