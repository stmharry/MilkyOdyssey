import { strict as assert } from 'node:assert'
import { withGame } from './harness.mjs'

await withGame(async (page,shot,ctx)=>{
  const tap=id=>page.locator(`[data-do="${id}"]:visible`).tap()
  const filter=key=>tap('awards:'+key)
  const key=code=>page.keyboard.press(code)
  const found=()=>page.evaluate(()=>game.saveData.found)
  const catalog=await page.evaluate(async()=>(
    await import(new URL('src/game/awards/catalog.ts',location.href).href)
  ).awards)
  assert.equal(catalog.length,54)
  assert.equal(new Set(catalog.map(a=>a.id)).size,catalog.length)
  const earned=[]
  const check=async tab=>{
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    const result=await page.evaluate(()=>{
      const content=document.querySelector('#content')
      const header=document.querySelector('#head').getBoundingClientRect()
      const filters=document.querySelector('.awardFilters')
      const box=filters.getBoundingClientRect()
      const view=content.getBoundingClientRect()
      const rows=[...document.querySelectorAll('.awardList li')]
      const buttons=[...filters.querySelectorAll('button')]
      return {
        active:filters.querySelector('[aria-pressed=true]').dataset.do,
        count:document.querySelector('#head small').innerText.trim(),
        rows:rows.map(row=>[row.querySelector('h3').textContent,row.querySelector('.awardText').textContent,!!row.querySelector('.awardSeal')]),
        fits:content.scrollWidth<=content.clientWidth&&buttons.every(btn=>btn.offsetHeight>=44&&btn.offsetWidth>=44)&&
          box.top>=header.bottom&&Math.abs(box.bottom-view.top)<1&&
          rows.every(row=>row.offsetHeight<=view.height+1),
        top:content.scrollTop,visible:view.height,
      }
    })
    assert.equal(result.active,'awards:'+tab)
    assert.equal(result.count,`已達成 ${earned.length} / ${catalog.length}`)
    const list=tab==='recent'?earned.map(id=>catalog.find(a=>a.id===id)).reverse():
      catalog.filter(a=>tab==='all'||(tab==='todo'?!earned.includes(a.id):a.group===tab))
    assert.deepEqual(result.rows,list.map(a=>earned.includes(a.id)?
      [a.title,a.text,true]:[a.secret?'祕密成就':a.title,a.clue,false]))
    assert.ok(result.fits,'Filter targets and each complete row should fit the viewport')
    console.log(page.viewportSize(),tab,result.count,list.length,'rows, scroll',result.top,'visible',result.visible)
    return result
  }
  const focus=async id=>assert.deepEqual(await page.evaluate(()=>{
    const el=document.activeElement
    return [el.dataset.do,getComputedStyle(el).outlineWidth]
  }),[id,'2px'])
  const award=async ids=>{
    assert.ok(await page.evaluate(ids=>ids.every(id=>game.awards.earn(id)),ids))
    earned.push(...ids)
  }

  await tap('begin')
  await tap('menu')
  await tap('awards')
  await check('all')
  await shot('hints-large')
  await filter('recent')
  await check('recent')
  await shot('empty')
  await page.locator('#head button').tap()

  // Earn one by playing. Stage the other stamps through the live journal,
  // in a different order from both the catalog and its group filters.
  for(let i=0;i<3;i++){
    await tap('map')
    await page.locator('#head button').tap()
  }
  earned.push('play-map')
  await award(['field-return','kin-egg','fight-egg','home-paper','play-before'])
  await tap('menu')
  assert.equal(await page.locator('[data-do=awards] em').innerText(),`${earned.length} / ${catalog.length}`)
  const before=await found()
  await tap('awards')
  await check('all')
  await shot('earned-large')
  await filter('recent')
  await check('recent')
  await shot('recent-large')
  await filter('todo')
  await check('todo')
  await shot('unfinished')
  await page.setViewportSize({width:844,height:390})
  await page.evaluate(()=>{game.saveData.settings.largeText=false;game.configure()})
  for(const group of new Set(catalog.map(a=>a.group))){
    await filter(group)
    await check(group)
    if(group==='family')await shot('family')
  }
  await filter('all')
  await check('all')
  await shot('wide')
  await page.setViewportSize({width:390,height:844})
  await page.evaluate(()=>{game.saveData.settings.largeText=true;game.configure()})
  await filter('recent')
  await check('recent')
  await shot('portrait')
  await filter('all')
  await check('all')
  // Playwright exposes continuous native touch input via Chromium's CDP.
  if(ctx.browser().browserType().name()==='chromium'){
    const touch=await ctx.newCDPSession(page)
    const swipe=(type,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:190,y,id:1}]:[]})
    // A tap during inertial scrolling only cancels the fling.
    await page.evaluate(()=>{
      document.querySelector('#content').addEventListener('scrollend',()=>{window.swipeDone=true},{once:true})
    })
    await swipe('touchStart',660)
    for(const y of [620,570,490,410,360])await swipe('touchMove',y)
    await swipe('touchEnd')
    await page.waitForFunction(()=>window.swipeDone)
    assert.ok((await check('all')).top>100)
    await shot('portrait-swipe')
    await filter('family')
    assert.equal((await check('family')).top,0)
    await filter('all')
  }
  await page.setViewportSize({width:568,height:320})

  // Drive the real input and navigation paths with a standard controller.
  await page.evaluate(()=>{
    const pad={connected:true,id:'standard',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    const {input,ui}=game
    const tick=()=>{input.frame(1/60);ui.controller(input.labels);ui.navigate(input);input.end()}
    window.press=i=>{pad.buttons[i].pressed=true;tick();pad.buttons[i].pressed=false;tick()}
    window.scrollPad=frames=>{
      pad.axes[3]=Math.sign(frames)
      for(let i=0;i<Math.abs(frames);i++)tick()
      pad.axes[3]=0;tick()
    }
  })
  const press=i=>page.evaluate(i=>press(i),i)
  await press(13)
  await focus('awards:all')
  await press(15)
  await press(0)
  await focus('awards:recent')
  await page.evaluate(()=>scrollPad(40))
  assert.ok((await check('recent')).top>100)
  await shot('controller')
  await press(15)
  await press(0)
  await focus('awards:todo')
  assert.equal((await check('todo')).top,0)
  await press(1)
  await focus('awards')
  await key('Enter')
  await focus('awards:all')
  await key('ArrowRight')
  await key('Space')
  await focus('awards:recent')
  await check('recent')
  await key('ArrowLeft')
  await key('Enter')
  const first=await check('all')
  await key('PageDown')
  const next=await check('all')
  assert.ok(next.top>0&&next.top<first.visible,'Page Down should overlap the preceding page')
  await shot('keyboard')
  await key('PageUp')
  assert.ok((await check('all')).top<=1)
  await page.evaluate(()=>scrollPad(1000))
  assert.ok(await page.evaluate(()=>{
    const last=document.querySelector('.awardList li:last-child').getBoundingClientRect()
    return last.bottom<=document.querySelector('#content').getBoundingClientRect().bottom+1&&
      last.top>=document.querySelector('.awardFilters').getBoundingClientRect().bottom
  }))
  await shot('last')
  assert.deepEqual(await found(),before)
  await key('Escape')
  await focus('awards')
  await award(catalog.map(a=>a.id).filter(id=>!earned.includes(id)))
  await key('Enter')
  await check('all')
  await filter('todo')
  await check('todo')
  await shot('complete')
  console.log('Keyboard page overlap',first.visible-next.top)
},{viewport:{width:568,height:320},save:{schema:6,settings:{largeText:true,quality:0,sound:false,reduced:true}}})
