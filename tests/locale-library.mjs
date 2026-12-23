import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {withGame,attachClock} from './harness.mjs'

const key='milky-odyssey:journey',prefix=key+':copy:',selected=key+':selected'
const language='milky-odyssey:language'
const phone={locale:'zh-TW',viewport:{width:568,height:320}}
// No language preference and no modern coins field. Leave the original bytes
// intact until the player actually starts playing on a different profile.
const legacy={schema:5,started:true,run:1,region:0,frogCoins:973,flags:['met','rescued0','chapter6','r6/meal'],
  party:['frog','egg','dog'],lead:'dog',partner:'egg',inventory:['reed'],gear:['reed','',''],
  settings:{largeText:true,sound:false,reduced:true,quality:0}}

function controls(page){
  const text=selector=>page.locator(selector).innerText()
  const tap=(id,root='#content')=>page.locator(root+' [data-do="'+id+'"]').tap()
  const library=()=>page.evaluate(key=>Object.fromEntries(Object.entries(localStorage)
    .filter(([k])=>k===key||k.startsWith(key+':'))),key)
  const check=async code=>{
    assert.equal(await page.locator('html').getAttribute('lang'),code)
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),language),code)
  }
  const change=async(from,to,root='#cover')=>{
    const before=await library()
    await tap('language',root)
    assert.equal(await page.locator('#content [aria-pressed=true]').getAttribute('data-do'),'locale:'+from)
    await tap('locale:'+to)
    await check(to)
    assert.deepEqual(await library(),before,'Language change rewrote journey or profile selection')
  }
  return {text,tap,library,check,change}
}

await withGame(async(page,shot)=>{
  const {text,tap,library,check,change}=controls(page)
  const open=async()=>{await tap('settings','#cover');await tap('backups')}
  const back=()=>page.locator('#head button').tap()
  const restart=async(id,code)=>{
    await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),tap(id)])
    await attachClock(page)
    await check(code)
  }
  // Scrolling the panel is expected. Each warning must be readable in full
  // once scrolled into view, with no clipped lines or horizontal scrolling.
  const fit=async(name,selector)=>{
    const warning=page.locator(selector)
    await warning.waitFor()
    await page.evaluate(async()=>{await document.fonts.ready})
    await warning.scrollIntoViewIfNeeded()
    const problems=await warning.evaluate(el=>{
      const content=document.querySelector('#content')
      const box=content.getBoundingClientRect()
      const issues=[]
      for(const item of [content,...document.querySelectorAll('#head,#content button,.travelStamp')]){
        if(item.scrollWidth>item.clientWidth+2)issues.push(item.textContent.trim()+' overflows')
      }
      const lines=document.createRange()
      lines.selectNodeContents(el)
      const rects=lines.getClientRects()
      if(!rects.length)issues.push('No rendered text')
      for(const rect of rects){
        if(rect.left<Math.max(box.left,0)-1||rect.right>Math.min(box.right,innerWidth)+1||
           rect.top<Math.max(box.top,0)-1||rect.bottom>Math.min(box.bottom,innerHeight)+1)
          issues.push([rect.x,rect.y,rect.width,rect.height])
      }
      return issues
    })
    assert.deepEqual(problems,[],name)
    assert.doesNotMatch(await text('#overlay'),/\p{Script=Han}/u)
    await shot(name)
  }
  const download=async pattern=>{
    await tap('backup:prepare')
    const [file]=await Promise.all([page.waitForEvent('download'),tap('backup:download')])
    assert.match(file.suggestedFilename(),pattern)
    const buffer=readFileSync(await file.path())
    await file.delete()
    await back()
    return buffer
  }
  const pick=async buffer=>{
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),tap('backup:pick')])
    await chooser.setFiles({name:'journey.json',mimeType:'application/json',buffer})
  }
  const reject=async(buffer,expected)=>{
    const before=await library()
    await pick(buffer)
    assert.match(await text('.backupNote'),expected)
    assert.deepEqual(await library(),before)
  }
  const copyLabel=(id,code)=>(code==='en'?'Copy ':'副本 ')+id.slice(0,5).toUpperCase()
  const install=async(file,code)=>{
    const before=await library()
    await pick(file)
    await restart('backup:install',code)
    const after=await library(),id=after[selected].split(':')[0]
    assert.match(id,/^[0-9a-f]{24}$/)
    assert.equal(before[prefix+id],undefined)
    assert.equal(await text('.activeCopy'),copyLabel(id,code))
    assert.deepEqual(JSON.parse(after[prefix+id]),JSON.parse(file).journeys[0])
    assert.deepEqual(after,{...before,[prefix+id]:after[prefix+id],[selected]:after[selected]})
    return id
  }

  const original=await library()
  assert.equal(original[key],JSON.stringify(legacy))
  assert.equal(await text('.begin span'),'繼續旅程')
  await open()
  assert.equal(await text('#head h2'),'旅程備份')
  assert.match(await text('.travelStamp'),/973 蛙幣/)
  const file=await download(/^奶蛙傳說-備份-.*\.json$/)
  const record=JSON.parse(file)
  assert.equal(record.journeys.length,1)
  assert.equal(record.journeys[0].coins,973)
  assert.equal(record.journeys[0].lead,'dog')
  assert.doesNotMatch(file.toString(),/"(?:language|locale)"\s*:/)
  await reject(Buffer.from('{'),/原存檔已保留/)
  await back()
  await change('zh-TW','en','#content')
  await tap('backups')
  assert.equal(await text('#head h2'),'Journey backups')
  assert.match(await text('.travelStamp'),/Milky Village.*Milky Dog/)
  assert.match(await text('.travelStamp'),/973 Frog Coins/)
  await fit('en-backups','.backupHint')
  const en=await download(/^The-Milky-Odyssey-Backup-.*\.json$/)
  assert.deepEqual(JSON.parse(en).journeys,record.journeys)
  assert.doesNotMatch(en.toString(),/"(?:language|locale)"\s*:/)
  await reject(Buffer.from('invalid'),/invalid backup.*original save/i)
  await fit('en-invalid','.backupNote')
  const future=Buffer.from(JSON.stringify({...record,version:99}))
  await reject(future,/newer version.*Update the game/)
  await fit('en-newer','.backupNote')
  await pick(file)
  assert.match(await text('.backupHint'),/original save and photos stay intact/)
  await fit('en-preview','.backupHint')
  await tap('backups')
  assert.deepEqual(await library(),original,'Preview, cancel, validation or export changed the original')
  console.log('TW and English exports match. Invalid files and cancelled import left the legacy save intact.')

  const first=await install(file,'en')
  await change('en','zh-CN')
  assert.equal(await text('.activeCopy'),copyLabel(first,'zh-CN'))
  await open()
  assert.equal(await text('#head h2'),'旅程备份')
  assert.match(await text('.travelStamp'),/973 蛙币/)
  await reject(future,/备份来自更新的版本/)
  const second=await install(file,'zh-CN')
  assert.notEqual(first,second)
  await open()
  assert.equal(await page.locator('[data-do^="backup:choose:"]').count(),2)
  await tap('backup:choose:0')
  assert.equal(await text('#head h2'),'原始旅程')
  assert.equal(await page.locator('[data-do="backup:remove"]').count(),0)
  await restart('backup:switch','zh-CN')
  assert.equal((await library())[selected].split(':')[0],'')
  assert.equal((await library())[key],original[key])
  await change('zh-CN','zh-TW')
  assert.equal(await text('.begin span'),'繼續旅程')
  await open()
  await tap('backup:choose:0')
  // Copies of the same file can have equal timestamps. Identify the one
  // actually selected from its storage marker, never by sorting timestamps.
  await restart('backup:switch','zh-TW')
  const before=await library(),active=before[selected].split(':')[0]
  assert.ok([first,second].includes(active))
  const other=active===first?second:first
  assert.equal(await text('.activeCopy'),copyLabel(active,'zh-TW'))
  await change('zh-TW','en')
  assert.equal(await text('.activeCopy'),copyLabel(active,'en'))
  await open()
  const remove=async()=>{
    await tap('backup:choose:1')
    assert.equal(await text('#head h2'),copyLabel(other,'en'))
    await tap('backup:remove')
    assert.match(await text('.backupHint'),/permanently deleted.*Other saves/)
    assert.equal(await text('.discard button'),'Delete permanently')
  }
  await remove()
  await fit('en-delete','.backupHint')
  await tap('backups')
  assert.deepEqual(await library(),before,'Cancel deleted a profile')
  await remove()
  await tap('backup:confirm')
  assert.equal(await text('.backupNote'),'Copy deleted.')
  const remaining={...before}
  delete remaining[prefix+other]
  assert.deepEqual(await library(),remaining,'Delete affected another journey')
  console.log('Duplicate imports, original and copy selection, deletion cancel and confirm passed.')

  await back()
  await back()
  await tap('begin','#cover')
  await tap('menu','#hud')
  await tap('morning')
  await tap('morning:new:2')
  assert.equal(await text('#head h2'),'New Game+')
  await fit('en-new-game','#content article p:first-child')
  await fit('en-reset','#content article p:nth-child(2)')
  await fit('en-return','#content article p:last-child')
  await restart('morning:begin:2','en')
  const plus=await library()
  assert.equal(plus[key],original[key])
  assert.equal(plus[selected],before[selected])
  assert.equal(JSON.parse(plus[prefix+active+':run:1']).run,1)
  assert.equal(JSON.parse(plus[prefix+active]).run,2)
  assert.equal(await text('.begin span'),'Set out')
  assert.equal(await text('.activeCopy'),copyLabel(active,'en'))
  console.log('New Game+ kept the chosen profile and English preference across reload.')
},{...phone,save:legacy})

await withGame(async page=>{
  const {text,tap,library,check,change}=controls(page)
  await change('zh-TW','zh-CN')
  assert.deepEqual(await library(),{})
  assert.equal(await text('.begin span'),'启程')
  await tap('begin','#cover')
  await page.waitForSelector('#hud:visible')
  const first=JSON.parse((await library())[key])
  assert.equal(first.started,true)
  assert.equal(first.run,1)
  assert.ok(!('language' in first.settings))
  await page.reload({waitUntil:'domcontentloaded'})
  await attachClock(page)
  await check('zh-CN')
  assert.equal(await text('.begin span'),'继续旅程')
  console.log('A first-ever journey retained Simplified Chinese on a zh-TW device.')
},phone)
