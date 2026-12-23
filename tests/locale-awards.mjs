import { strict as assert } from 'node:assert'
import { withGame,attachClock } from './harness.mjs'

// Compare rendered cards against a specific language column, independently
// of the runtime locale. In particular, a stale title and its getter must
// not be able to agree with each other and pass after switching languages.
await withGame(async (page,shot)=>{
  const tap=id=>page.locator(`[data-do="${id}"]:visible`).tap()
  const back=()=>page.locator('#head button').tap()
  const found=()=>page.evaluate(()=>game.saveData.found.filter(key=>key.startsWith('award/')))
  const pref=()=>page.evaluate(()=>localStorage.getItem('milky-odyssey:language'))
  const {messages,cards,languages}=await page.evaluate(async()=>{
    const load=path=>import(new URL('src/'+path+'.ts',location.href).href)
    const {t}=await load('i18n/honours')
    const {languages}=await load('i18n/language')
    const {awards}=await load('game/awards/catalog')
    return {messages:t.messages,languages,cards:awards.map(({id,group,secret})=>({id,group,secret}))}
  })
  assert.equal(cards.length,54)
  assert.equal(cards.filter(a=>a.secret).length,6)
  const earned=[]
  const grant=async ids=>{
    assert.ok(await page.evaluate(ids=>ids.every(id=>game.awards.earn(id)),ids))
    earned.push(...ids)
  }
  const check=async(lang,tab='all')=>{
    const msg=key=>messages[key][languages.indexOf(lang)]
    if(tab==='all'){
      assert.equal(await page.locator('[data-do=awards] span').textContent(),msg('album'))
      assert.equal(await page.locator('[data-do=awards] em').textContent(),earned.length+' / '+cards.length)
      await tap('awards')
    }else await tap('awards:'+tab)
    const ui=await page.evaluate(async()=>{
      await document.fonts.ready
      const get=selector=>document.querySelector(selector)
      const head=get('#head'),view=get('#content'),bar=get('.awardFilters')
      const buttons=[...bar.querySelectorAll('button')]
      const rows=[...view.querySelectorAll('.awardList li')]
      // Check the text itself. The round Back button deliberately extends
      // its invisible tap target beyond the header on phones.
      const overflows=[get('.pageTitle'),get('#head h2'),get('#head small'),view,bar,...buttons,...rows,...view.querySelectorAll('.awardTitle,.awardText,h3,small')]
        .filter(el=>el.scrollWidth>el.clientWidth+1||(el!==view&&el.scrollHeight>el.clientHeight+1))
        .map(el=>[el.textContent.slice(0,60),el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight])
      return {
        lang:document.documentElement.lang,title:head.querySelector('h2').textContent,
        count:head.querySelector('small').textContent.trim(),
        active:bar.querySelector('[aria-pressed=true]').dataset.do,
        tabs:buttons.map(b=>b.textContent),label:bar.getAttribute('aria-label'),
        fits:!!view.closest('.largeText')&&buttons.every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)&&
          head.getBoundingClientRect().bottom<=bar.getBoundingClientRect().top+1&&
          bar.getBoundingClientRect().bottom<=view.getBoundingClientRect().top+1,
        overflows,height:view.clientHeight,tallest:Math.max(0,...rows.map(el=>el.offsetHeight)),
        rows:rows.map(el=>[el.querySelector('h3').textContent,el.querySelector('.awardText').textContent,
          el.querySelector('small').textContent,!!el.querySelector('.awardSeal')]),
        empty:get('.awardEmpty')?.textContent.trim(),
      }
    })
    assert.equal(ui.lang,lang)
    assert.equal(ui.title,msg('album'))
    assert.equal(ui.label,msg('categories'))
    assert.equal(ui.count,msg('earned')+' '+earned.length+' / '+cards.length)
    assert.equal(ui.active,'awards:'+tab)
    assert.deepEqual(ui.tabs,['all','recent','unfinishedTab','family','field','fight','homeTab','play'].map(msg))
    const list=tab==='recent'?earned.map(id=>cards.find(a=>a.id===id)).reverse():
      tab==='todo'?cards.filter(a=>!earned.includes(a.id)):cards
    assert.deepEqual(ui.rows,list.map(({id,secret,group})=>{
      const won=earned.includes(id)
      const stem=id.replace(/-(\w)/g,(_,letter)=>letter.toUpperCase())
      const status=msg('status').replace('{group}',msg(group)).replace('{state}',msg(won?'earned':'locked'))
      return [secret&&!won?msg('secret'):msg(stem+'Title'),msg(stem+(won?'Text':'Clue')),status,won]
    }))
    if(!list.length)assert.equal(ui.empty,msg(tab==='recent'?'empty':'complete'))
    if(ui.overflows.length)await shot(lang+'-'+tab+'-outside',1/60)
    assert.deepEqual(ui.overflows,[])
    assert.ok(ui.fits&&ui.tallest<=ui.height,`${lang} ${tab} row ${ui.tallest} vs viewport ${ui.height}`)
    assert.deepEqual(await found(),earned.map(id=>'award/'+id))
    console.log(lang,tab,ui.count,'rows',list.length,'tallest',ui.tallest,'available',ui.height)
  }
  const switchTo=async lang=>{
    await back()
    await tap('settings')
    await tap('language')
    await tap('locale:'+lang)
    assert.equal(await pref(),lang)
    await back()
    await check(lang)
  }
  const open=async lang=>{
    await tap('begin')
    await tap('menu')
    await check(lang)
  }

  await page.locator('#cover [data-do=language]').tap()
  await tap('locale:en')
  assert.equal(await pref(),'en')
  await open('en')
  await check('en','recent')
  await switchTo('zh-CN')
  // Use the game's stamp writer, without requiring 54 separate playthroughs.
  await grant(['kin-egg','field-turn','fight-egg','home-paper','play-before'])
  await check('zh-CN','recent')
  await check('zh-CN','todo')
  await page.reload({waitUntil:'domcontentloaded'})
  await attachClock(page)
  assert.equal(await pref(),'zh-CN')
  assert.equal(await page.evaluate(()=>document.documentElement.lang),'zh-CN')
  await open('zh-CN')
  await check('zh-CN','recent')
  await switchTo('en')
  await shot('locale-awards')
  await check('en','recent')
  await check('en','todo')
  await grant(cards.map(a=>a.id).filter(id=>!earned.includes(id)))
  await back()
  await check('en')
  await check('en','todo')
  await switchTo('zh-CN')
  await check('zh-CN','todo')
  await switchTo('zh-TW')
},{locale:'zh-TW',viewport:{width:568,height:320},save:{schema:6,settings:{largeText:true,sound:false,quality:0,reduced:true}}})
