import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { checkNetwork } from './offline-probe.mjs'

// Start with the previous production bundle in dist and a Vite preview on
// port 4182. Only the bundle changes mid-test. Keep the same browser profile,
// origin, tab, worker scope and local storage throughout the entire upgrade.
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const from=read('dist/build.json'),to=read('package.json')
assert.notEqual(from.version,to.version,'Start with a previous release in dist')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const rootKey='milky-odyssey:journey'
const [major,minor,patch]=from.version.split('.').map(Number)
const copies=major>0||minor>=8
const copy=copies&&process.env.PROFILE_COPY!=='0'?'0123456789abcdef01234567':''
const marker=copy+':fedcba9876543210fedcba98'
const key=copy?rootKey+':copy:'+copy:rootKey
const original=JSON.stringify({schema:6,started:true,coins:39,found:['photo/0'],settings:{sound:false}})
try{
  // The old bundle may predate the picker. Seed a device preference
  // separately from its legacy save, then check both survive the update.
  const langKey='milky-odyssey:language'
  const ctx=await browser.newContext({locale:'zh-TW',isMobile:true,hasTouch:true,viewport:{width:812,height:375},deviceScaleFactor:1})
  const page=await ctx.newPage(),errors=[]
  const installed=process.env.INSTALLED==='1'
  if(installed)await page.addInitScript(()=>{
    Object.defineProperty(navigator,'standalone',{value:true})
  })
  page.setDefaultTimeout(85000)
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,360))})
  page.on('requestfailed',r=>console.warn('Request failed',r.url().slice(0,160),r.failure()?.errorText))
  page.on('response',r=>{
    if(r.status()>=400)errors.push(r.status()+' '+r.url())
    if(/\.js$/.test(r.url())&&!/javascript/.test(r.headers()['content-type'])){
      const msg='Unexpected response for '+r.url()+' '+r.headers()['content-type']+' worker='+r.fromServiceWorker()
      console.warn(msg);errors.push(msg)
    }
  })
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const record={schema:2,started:true,at:{x:-3.6,z:10.26,yaw:-.86},coins:232,found:['dew0/1','crate0/1','memory0/0'],
    flags:['met','well','bellStart','mill','echo','boss0'],settings:{sound:false,quality:0,sensitivity:1.15,reduced:true}}
  const family=Number(from.version.split('.')[1])>=4
  if(family){
    Object.assign(record,{schema:3,lead:'dog',partner:'egg',party:['frog','egg','dog'],bonds:{dog:17,egg:5}})
    record.flags.push('rescued0','post','chapter0')
    record.found.push('boss0','nose0/0','nose0/1','nose0/2')
  }
  const equipped=Number(from.version.split('.')[1])>=5
  if(equipped){
    Object.assign(record,{schema:4,inventory:['scarf','reed','star'],gear:['reed','star','scarf'],
      houses:[2,3,1],skills:[1,2,3],talents:[0,2,1],trials:2,fastest:12565,reserve:150050,lastIncome:Date.now()-330000})
    record.flags.push('rematch')
  }
  const stream=from.streamed?.length>0
  const lastRegion=Math.max(0,...from.streamed.map(s=>Number(s.match(/region-(\d+)-/)[1])))
  if(stream){
    // Preserve a journey already in a lazily loaded province. Keep the
    // original order of party roles used by the schema migrator.
    Object.assign(record,{schema:5,region:1,visits:[0,1],at:{x:10,z:9.6,yaw:.72},party:['frog','egg','dog','rooster']})
    if(lastRegion>1){
      const order=['frog','egg','dog','rooster','fish','sigma','trickster','veil','mouse','little','bean','powder','cat','rabbit','soy','tea','bottle']
      const recruited=[['frog','egg','dog'],['rooster','trickster','little'],['powder','mouse','bean'],
        ['fish','veil','bottle'],['rabbit','cat'],['soy','tea'],['sigma']].slice(0,lastRegion).flat()
      if(lastRegion===3)recruited.push('fish')
      if(lastRegion===4)recruited.push('cat','rabbit')
      if(lastRegion===5)recruited.push('soy','tea')
      if(lastRegion===6)recruited.push('sigma')
      record.party=order.filter(role=>recruited.includes(role))
      record.visits=Array.from({length:lastRegion+1},(_,i)=>i)
      record.region=lastRegion
      record.at={x:0,z:[26,33,33,33,32,32,33][lastRegion],yaw:.31}
      for(let i=1;i<lastRegion;i++)record.flags.push('boss'+i,'chapter'+i)
      record.flags.push('r1/soar','r1/join-trickster','r1/join-little')
      if(lastRegion>2){
        record.times={race:2950}
        record.flags.push('r2/race','r2/shared','r2/rope')
        record.bonds.powder=12
        record.bonds.fish=8
        record.flags.push('r3/rope','r3/net','r3/join-fish','r3/deep1','r3/deep2')
      }
      if(lastRegion>3){
        record.flags.push('r3/deep3','r3/seam','r3/wall1','r3/wall2','r3/wall3','r3/join-veil','r3/ember','r3/lit','r3/join-bottle')
        record.flags.push('r4/wind','r4/hare1','r4/hare2','r4/hare3','r4/join-rabbit','r4/fly','r4/join-cat','r4/climb','r4/table','r4/post')
        record.bonds.cat=17
      }
      if(lastRegion>=5){
        record.flags.push('r5/doctor','r5/root','r5/sprig','r5/dewfall','r5/copper','r5/green','r5/gold','r5/join-soy','r5/twins','r5/real','r5/fake','r5/join-tea','r5/pollen')
        record.bonds.soy=8
        record.bonds.tea=5
      }
      if(lastRegion>=6){
        record.schema=6
        record.flags.push('r5/purified','r6/promise','r6/before','r6/now','r6/after','r6/five','r6/both','r6/duel','r6/join-sigma')
        record.bonds.sigma=6
        record.times.clock=1833
        if(Number(from.version.split('.')[1])>=7){
          record.flags.push('boss6','chapter6','r6/meal')
          record.found.push('boss6','wish/egg','wish/tea','wish/sigma')
          record.bonds.egg+=3
          record.bonds.tea+=3
          record.bonds.sigma+=3
          const [,minor,patch]=from.version.split('.').map(Number)
          if(minor>7||minor===7&&patch>=2){
            record.flags.push('wish1','festival','allLights','nightfall')
            for(const role of record.party){
              if(role!=='frog'&&!record.found.includes('wish/'+role))record.found.push('wish/'+role)
            }
            record.inventory.push('wick');record.gear[1]='wick'
          }
        }
      }
    }
    record.bonds.rooster=7
    record.flags.push('r1/heard','r1/hollow','r1/brook','r1/crown','r1/forhim','r1/join-rooster')
  }
  const [,sourceMinor,sourcePatch]=from.version.split('.').map(Number)
  const postcards=sourceMinor>7||sourceMinor===7&&sourcePatch>=7
  if(postcards)record.found.push('photo/0')
  if(sourceMinor>7||sourceMinor===7&&sourcePatch>=8){
    Object.assign(record.times,{echo3:16640,perfect3:18180})
  }
  if(major>0||minor>8||minor===8&&patch>=1){
    Object.assign(record.settings,{rightStick:true,largeActions:true,largeText:true})
  }
  const archived=JSON.stringify({...record,run:2,coins:15,flags:['met']})
  await page.addInitScript(({key,record,rootKey,copy,original,archived,marker})=>{
    if(!sessionStorage.getItem('seeded')){
      localStorage.setItem(key,JSON.stringify(record))
      if(copy){
        localStorage.setItem(rootKey,original)
        localStorage.setItem(key+':run:2',archived)
        localStorage.setItem(rootKey+':selected',marker)
      }
      sessionStorage.setItem('seeded','1')
    }
  },{key,record,rootKey,copy,original,archived,marker})
  async function loaded(version){
    console.log('Launching',version,await page.evaluate(()=>document.querySelector('script[type=module]')?.src))
    try{ await page.waitForSelector('#load',{state:'detached'}) }
    catch(e){
      console.error('Interrupted launch',await page.evaluate(()=>[
        document.getElementById('loadText')?.innerText,
        document.getElementById('progress')?.style.width,
        document.querySelector('script[type=module]')?.src,
      ]))
      throw e
    }
    const label=await page.locator('.version').innerText()
    assert.ok(label.includes(version),label)
    if(copy){
      assert.ok((await page.locator('.activeCopy').innerText()).includes(copy.slice(0,5).toUpperCase()))
      const keys=[rootKey,rootKey+':selected',key+':run:2']
      assert.deepEqual(await page.evaluate(names=>names.map(name=>localStorage.getItem(name)),keys),[original,marker,archived])
    }
    const chosen=version===to.version?'en':'zh-TW'
    const actual=await page.locator('html').getAttribute('lang')
    if(chosen==='en')assert.equal(actual,'en')
    else assert.ok(['zh-Hant','zh-TW'].includes(actual),actual)
    assert.ok((await page.locator('.begin').textContent()).includes(chosen==='en'?'Continue':'繼續'))
    if(chosen==='en')assert.equal(await page.evaluate(k=>localStorage.getItem(k),langKey),chosen)
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    if(installed&&version===to.version){
      await page.setViewportSize({width:352,height:765})
      const geometry=await page.evaluate(()=>{
        const height=getComputedStyle(document.documentElement).getPropertyValue('--game-height').trim()
        const rect=id=>{
          const {x,y,width,height}=document.getElementById(id).getBoundingClientRect()
          return [x,y,width,height]
        }
        return {height,app:rect('app'),game:rect('game'),ui:rect('ui'),online:navigator.onLine}
      })
      console.log('Home Screen simulation after update',geometry)
      assert.equal(geometry.height,'100vh')
      for(const part of ['app','game','ui'])assert.deepEqual(geometry[part],[0,0,352,765])
      await page.setViewportSize({width:812,height:375})
    }
  }
  // The first version with achievements derives four legacy stamps from
  // this particular fixture. All original discoveries stay in order.
  async function resume(version=to.version){
    await page.locator('.begin').tap()
    await page.locator('#hud [data-do=menu]').tap()
    const state=await save()
    for(const field of Object.keys(record)){
      const [major,minor,patch]=version.split('.').map(Number)
      if(field==='found'&&(major>0||minor>9||minor===9&&patch>=3)){
        const stamps=[]
        if(record.flags.includes('r4/post'))stamps.push('award/field-mail')
        if(family)stamps.push('award/home-scent')
        if(record.flags.includes('allLights'))stamps.push('award/home-supper')
        if(record.flags.includes('r6/meal'))stamps.push('award/home-seat')
        assert.deepEqual(state.found,[...record.found,...stamps])
      }else if(field!=='schema'&&field!=='settings')assert.deepEqual(state[field],record[field],field)
    }
    for(const [name,v] of Object.entries(record.settings))assert.equal(state.settings[name],v)
  }
  await page.goto('http://localhost:4182/MilkyOdyssey/',{waitUntil:'domcontentloaded'})
  await loaded(from.version)
  await resume(from.version)
  const album=()=>page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const open=indexedDB.open('milky-odyssey:postcards',1)
      open.onsuccess=()=>resolve(open.result)
      open.onerror=()=>reject(open.error)
    })
    const tx=db.transaction('prints')
    const keys=tx.objectStore('prints').getAllKeys(),values=tx.objectStore('prints').getAll()
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=reject})
    db.close()
    return keys.result.map((k,i)=>[k,[...new Uint8Array(values.result[i])]])
  })
  let photos
  if(postcards){
    // A committed postcard uses IndexedDB, independent of the journey and
    // of the installer's CacheStorage rotation. Exercise its real reader.
    await page.evaluate(async copy=>{
      const c=document.createElement('canvas')
      c.width=127;c.height=73
      const ctx=c.getContext('2d')
      ctx.fillStyle='#f1bb60';ctx.fillRect(0,0,c.width,c.height)
      const data=await (await new Promise(resolve=>c.toBlob(resolve,'image/jpeg'))).arrayBuffer()
      c.width=49
      ctx.fillStyle='#245864';ctx.fillRect(0,0,c.width,c.height)
      const old=await (await new Promise(resolve=>c.toBlob(resolve,'image/jpeg'))).arrayBuffer()
      await new Promise((resolve,reject)=>{
        const open=indexedDB.open('milky-odyssey:postcards',1)
        open.onupgradeneeded=()=>open.result.createObjectStore('prints')
        open.onerror=()=>reject(open.error)
        open.onsuccess=()=>{
          const db=open.result
          const tx=db.transaction('prints','readwrite')
          tx.objectStore('prints').add(data,copy?[copy,0]:0)
          if(copy)tx.objectStore('prints').add(old,0)
          tx.oncomplete=resolve
          tx.onabort=()=>reject(tx.error)
          db.close()
        }
      })
    },copy)
    photos=await album()
    assert.deepEqual(photos.map(it=>it[0]),copy?[0,[copy,0]]:[0])
  }
  console.log('Resumed previous release',from.id,copy?'transferred copy':'original profile')
  await page.evaluate(k=>localStorage.setItem(k,'en'),langKey)
  execFileSync('npm',['run','build'],{stdio:'inherit'})
  const next=read('dist/build.json')
  await page.reload({waitUntil:'domcontentloaded'})
  await loaded(to.version)
  // A cache already exists while install is still fetching. Wait for the
  // entire precache and activation, not just creation or the update check.
  await page.evaluate(async ({id,assets})=>{
    const reg=await navigator.serviceWorker.ready
    await reg.update()
    const start=performance.now(),name='milky-odyssey@'+id
    while(performance.now()-start<55000){
      if(!reg.installing&&!reg.waiting&&reg.active?.state==='activated'&&await caches.has(name)){
        const contents=(await (await caches.open(name)).keys()).map(k=>k.url)
        if(assets.every(path=>contents.includes(new URL(path,location.href).href)))return
      }
      await new Promise(r=>setTimeout(r,100))
    }
    throw new Error('Missing offline files or activation for '+name)
  },next)
  if(stream){
    const content=await page.evaluate(async id=>(await (await caches.open('milky-odyssey@'+id)).keys()).map(it=>it.url),next.id)
    for(const file of next.streamed){
      const visited=file.includes('/region-'+lastRegion+'-')
      assert.equal(content.includes(new URL(file,'http://localhost:4182/MilkyOdyssey/').href),visited,file)
    }
    console.log('Retained visited province without loading undiscovered provinces')
  }
  console.log('Worker caches',await page.evaluate(async()=>Promise.all((await caches.keys()).map(async key=>[
    key,(await (await caches.open(key)).keys()).length]))))
  // A second tab may still be loading the previous HTML, even if the
  // server would return a 200 HTML fallback for its obsolete asset URLs.
  const oldModules=from.assets.filter(path=>path.endsWith('.js')&&!next.assets.includes(path))
  assert.ok(oldModules.length)
  for(const path of oldModules){
    const type=await page.evaluate(async path=>(await fetch(path)).headers.get('content-type'),path)
    assert.match(type,/javascript/)
  }
  await resume()
  const saved=await save()
  assert.ok(saved.schema>=3,'A pending legacy journey was not migrated')
  assert.deepEqual(saved.party,family?record.party:['frog','egg'])
  assert.equal(saved.partner,'egg')
  assert.deepEqual(saved.kits,[])
  assert.equal(saved.bonds.egg,family?record.bonds.egg:1)
  console.log('New game data preserved. Reloading offline.',saved.schema,saved.party)
  await checkNetwork(page,true)
  await ctx.setOffline(true)
  await checkNetwork(page,false)
  const offlineHome=await page.reload({waitUntil:'domcontentloaded'})
  assert.ok(offlineHome.fromServiceWorker(),'Offline navigation must be served by the installed worker')
  await loaded(to.version)
  await checkNetwork(page,false)
  // pagehide performs one last autosave, refreshing the write timestamp.
  const restored=await save()
  assert.ok(restored.updatedAt>=saved.updatedAt)
  assert.deepEqual(restored,{...saved,updatedAt:restored.updatedAt})
  await resume()
  if(postcards){
    await page.locator('[data-do=postbox]').tap()
    await page.waitForFunction(()=>document.querySelector('#proof0 img')?.naturalWidth===127)
    assert.equal(await page.locator('#proof0 img').evaluate(el=>el.naturalHeight),73)
    assert.deepEqual(await album(),photos,'Offline album bytes changed')
    console.log(copy?'Original profile, selected copy, second journey and both prints retained':'Postmark and IndexedDB print opened offline')
  }
  assert.deepEqual(errors,[])
  console.log('Production upgrade and offline resume passed',from.version,'→',next.id,record.at,record.coins,record.flags)
}finally{await browser.close()}
