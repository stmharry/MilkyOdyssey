import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame} from './harness.mjs'

// The visitor already owns the village stamp, but its print is on another
// device. Photograph the tide clock here, then stay in this document.
const {CHECKPOINTS,SHOTS}=process.env
const save=JSON.parse(readFileSync(join(CHECKPOINTS,'after-home.json'),'utf8'))
assert.equal(save.visits.length,7)
save.region=3
save.at={x:8.5,z:23.85,yaw:0}
save.found=save.found.filter(id=>!id.startsWith('photo/')).concat('photo/0')
Object.assign(save.settings,{largeText:true,quality:0,sound:false})
if(SHOTS)mkdirSync(SHOTS,{recursive:true})

const expected={
  'zh-TW':{
    office:'風景郵局',count:'風景郵戳　2 / 7',city:'04　沉沒奶城',
    cards:['隔河招手','神木夜燈','日輪小帳','潮汐雙針','寄一聲雪','一朵藥棚','群星繞路'],
    line:'鐘樓的長針借我剔個牙。現在都整點。',sender:'奶魚　寄自沉沒奶城',
    clue:'入城第一道拱門，從東柱往東北走七公尺。',alt:'風景相片',download:'下載相片',
    file:'奶蛙傳說－沉沒奶城－潮汐雙針.jpg',egg:'忘了跟它說，揮一下就好。',
  },
  en:{
    office:'Post Office',count:'Postmarks 2 / 7',city:'04 · Sunken Milk City',
    cards:['One Wave','Night Light','Small Change','Tide Clock','Snow Mail','Flower Roof','In Orbit'],
    line:'I borrowed the minute hand to pick my teeth. Now it’s always on the hour.',sender:'Milky Fish · Sent from Sunken Milk City',
    clue:'Find the first arch as you enter the city. Go 7 m northeast from its east pillar.',alt:'Scenic photo',download:'Download',
    file:'The Milky Odyssey - Sunken Milk City - Tide Clock.jpg',egg:'Forgot to say just once.',
  },
  'zh-CN':{
    office:'风景邮局',count:'风景邮戳　2 / 7',city:'04　沉没奶城',
    cards:['隔河招手','神木夜灯','日轮小账','潮汐双针','寄一声雪','一朵药棚','群星绕路'],
    line:'借钟楼上的分针剔了个牙。现在整天都是整点。',sender:'奶鱼　寄自沉没奶城',
    clue:'进城第一道拱门，从东边的柱子往东北走七米。',alt:'风景照',download:'下载照片',
    file:'奶蛙传说－沉没奶城－潮汐双针.jpg',egg:'忘了跟它说，招一下就行。',
  },
}

await withGame(async page=>{
  const tap=(id,root='#content')=>page.locator(root+' [data-do="'+id+'"]').tap({timeout:12000})
  const back=()=>page.locator('#head button').tap()
  const text=s=>page.locator(s).textContent()
  const capture=async name=>{
    if(!SHOTS)return
    await page.evaluate(async()=>{await document.fonts.ready})
    await page.screenshot({path:join(SHOTS,name+'.png'),animations:'disabled'})
  }
  const progress=()=>page.evaluate(()=>{
    // Returning to the pause menu may write a new timestamp.
    const journey=({updatedAt,...rest})=>rest
    return {stored:journey(JSON.parse(localStorage.getItem(game.book.key))),live:journey(game.saveData)}
  })
  const library=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)
    .filter(([k])=>k.startsWith('milky-odyssey:journey'))))
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.ui.mode==='playing'&&game.here===3&&!game.travel.busy)
  await page.evaluate(()=>{frameLogic(9);renderFrame(.25)})
  assert.equal(await page.evaluate(()=>game.village.active?.id),'tripod')
  const coins=await page.evaluate(()=>game.saveData.coins)
  await tap('interact','#hud')
  await page.waitForSelector('#glass')
  // A retained finder site should also read in the new language.
  const original=await page.evaluateHandle(()=>({game,site:game.photo.rig.site}))
  const k=320*1.16/1.17/save.settings.sensitivity
  await page.mouse.move(284,160)
  await page.mouse.down()
  await page.mouse.move(284-.34*k,160-.125*k)
  await page.mouse.up()
  await page.evaluate(()=>game.photo.frame(.016))
  await page.waitForSelector('#glass.framed',{timeout:6000})
  await tap('snap')
  await page.waitForSelector('#printSide img')
  await page.waitForFunction(()=>!game.photo.busy)
  assert.equal(await text('#filing'),'已收進風景郵局。')
  await capture('capture')
  // Read the original JPEG, not a screenshot of the scaled presentation.
  const imageBytes=selector=>page.evaluate(async selector=>{
    const img=selector&&document.querySelector(selector)
    if(img)await img.decode()
    const blob=selector?await (await fetch(img.src)).blob():await game.photo.prints.read(3)
    if(blob?.type!=='image/jpeg')throw Error('Invalid photo')
    return Array.from(new Uint8Array(await blob.arrayBuffer()))
  },selector).then(bytes=>Buffer.from(bytes))
  const photo=await imageBytes('#printSide img')
  assert.ok(photo.length>1000&&photo[0]===255&&photo[1]===216)
  await tap('leaveLens')
  await tap('menu','#hud')
  const saved=await progress()
  assert.deepEqual(saved.live.found,saved.stored.found)
  assert.equal(saved.stored.coins,coins+9)
  assert.deepEqual(saved.stored.found.filter(id=>id.startsWith('photo/')),['photo/0','photo/3'])
  console.log('Captured',photo.length,'JPEG bytes, coins',coins,'to',saved.stored.coins)

  for(const [i,code] of ['zh-TW','en','zh-CN','zh-TW'].entries()){
    const e=expected[code],tag=i+'-'+code
    if(i){
      await tap('settings')
      const before=await library()
      await tap('language')
      await tap('locale:'+code)
      assert.equal(await page.evaluate(()=>localStorage.getItem('milky-odyssey:language')),code)
      assert.deepEqual(await library(),before,'Language picker wrote to the journey')
      await back()
    }
    assert.deepEqual(await original.evaluate(first=>[first.game===game,first.site.name,first.site.clue]),[true,e.cards[3],e.clue])
    assert.ok(photo.equals(await imageBytes()),'Stored JPEG changed')
    assert.equal(await page.locator('html').getAttribute('lang'),code)
    assert.equal(await text('#content [data-do=postbox] span'),e.office)
    await tap('postbox')
    await page.waitForSelector('#proof3 img')
    assert.equal(await text('#head h2'),e.office)
    assert.equal(await text('#head small'),e.count)
    assert.equal(await page.locator('.mail img').count(),1)
    assert.deepEqual(await page.locator('.mail b').allTextContents(),e.cards)
    assert.deepEqual(await page.locator('.mail.stamped').evaluateAll(cards=>cards.map(c=>c.dataset.do)),['letter:0','letter:3'])
    assert.equal(await text('[data-do="letter:3"] small'),e.city)
    assert.ok(photo.equals(await imageBytes('#proof3 img')),'Thumbnail bytes changed')
    await page.locator('[data-do="letter:3"]').scrollIntoViewIfNeeded()
    await capture(tag+'-desk')
    await tap('letter:0')
    await page.waitForFunction(()=>document.querySelector('#reprint')?.textContent)
    assert.equal(await page.locator('#printSide img').count(),0)
    assert.ok((await text('blockquote')).includes(e.egg))
    await back()
    await tap('letter:3')
    await page.waitForSelector('#printSide img')
    assert.equal(await text('#head h2'),e.cards[3])
    assert.equal(await text('blockquote'),e.line+e.sender)
    assert.equal(await text('.postHint'),e.clue)
    assert.equal(await text('.cancellation text'),'04')
    assert.equal(await page.locator('#printSide img').getAttribute('alt'),e.alt)
    assert.equal(await text('[data-do=savePrint] span'),e.download)
    assert.ok(photo.equals(await imageBytes('#printSide img')),'Postcard bytes changed')
    await capture(tag+'-letter')
    const [download]=await Promise.all([page.waitForEvent('download',{timeout:10000}),tap('savePrint')])
    assert.equal(download.suggestedFilename(),e.file)
    assert.ok(photo.equals(readFileSync(await download.path())),'Downloaded JPEG changed')
    await download.delete()
    await back()
    await back()
    assert.deepEqual(await progress(),saved,'Journey changed after reading the postcard')
    console.log(tag,e.count,e.cards[3],e.sender,e.file,'JPEG and journey unchanged')
  }
},{save,locale:'zh-TW',viewport:{width:568,height:320}})
