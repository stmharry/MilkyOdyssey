import { strict as assert } from 'node:assert'
import { withGame } from './harness.mjs'

// LOGIC_ONLY=1 node tests/captions.mjs, or SHOTS=... with the real renderer.
await withGame(async(page,shot,ctx)=>{
  const cdp=await ctx.newCDPSession(page)
  const tick=()=>page.evaluate(()=>frameLogic(12))
  const key=async code=>{await page.keyboard.press(code);await tick()}
  const focus=()=>page.evaluate(()=>document.activeElement.dataset.line)
  const replies=page.locator('#scene .replies button')
  const skip=page.locator('#scene .skip')
  await page.evaluate(()=>{
    const g=game
    g.display.select(1)
    g.command('begin')
    const p=g.village.get('egg').root.position
    g.motor.reset({x:p.x,z:p.z+2})
    g.village.meetEgg()
    frameLogic(12)
  })
  await shot('captions-meeting')
  await skip.tap()
  await tick()
  assert.equal(await replies.count(),2)
  assert.equal(await skip.count(),0)
  await key('Escape')
  await key('ArrowDown')
  assert.equal(await focus(),'0')
  await key('Tab')
  assert.equal(await focus(),'1')
  await key('Escape')
  assert.equal(await focus(),'1')
  assert.equal(await page.evaluate(()=>game.book.has('faucet')),false)
  await shot('captions-focus')
  // Holding Space across the cut must neither repeat nor click on keyup.
  await page.keyboard.down('Space')
  await tick()
  await page.keyboard.down('Space')
  await tick()
  await page.keyboard.up('Space')
  await tick()
  assert.equal(await page.evaluate(()=>game.book.has('faucet')),true)
  assert.match(await page.locator('#scene .line').innerText(),/水龍頭/)
  await key('Escape')
  assert.equal(await page.evaluate(()=>game.ui.mode),'playing')

  // Exercise the director's real callbacks with a test-only transaction.
  await page.evaluate(()=>{
    window.offer=(extra=0)=>{
      const g=game
      const who='白河橋　｜　入夜以後'
      const say='燈都收好了。奶蛋在橋柱上掛了一張字條。水面上有兩個月亮。第二個，奶狗已經追了半條河。'
      const labels=['花 30 蛙幣買一盞河燈','明天再來看一看','順著白河一起去看海']
      window.receipt=[]
      const choices=Array.from({length:3+extra},(_,i)=>({
        label:labels[i%3],reply:[{who,say:labels[i%3]}],
        onChoose:()=>receipt.push(i===0?30:0),
      }))
      g.director.begin(g.village.get('well').root,[{who,say},{who,say,choices}])
      frameLogic(12)
    }
  })
  const measure=async(side,bottom)=>page.evaluate(async({side,bottom})=>{
    await document.fonts.ready
    const panel=document.querySelector('#scene .subtitles')
    const rect=panel.getBoundingClientRect()
    const check=(ok,msg)=>{if(!ok)throw Error(innerWidth+'×'+innerHeight+' '+msg)}
    check(rect.x>=side-.5&&rect.right<=innerWidth-side+.5&&rect.y>=0&&rect.bottom<=innerHeight-bottom+.5,'unsafe panel')
    check(panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1,'clipped captions')
    const buttons=[...document.querySelectorAll('#scene button')]
    for(const b of buttons){
      const r=b.getBoundingClientRect()
      check(r.width>=44&&r.height>=44&&r.left>=side-.5&&r.right<=innerWidth-side+.5&&r.top>=0&&r.bottom<=innerHeight-bottom+.5,'unsafe '+b.textContent)
      check(b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1,'overflow '+b.textContent)
      check(b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),'covered '+b.textContent)
      if(b.matches('.skip'))check(r.bottom<=rect.top,'overlapping skip')
    }
    const size=selector=>parseFloat(getComputedStyle(panel.querySelector(selector)).fontSize)
    const line=panel.querySelector('.line')
    return {line:size('.line'),speaker:size('.speaker'),reply:panel.querySelector('.replies')?size('.replies button'):0,
      wrapped:line.offsetHeight>parseFloat(getComputedStyle(line).lineHeight)*1.9}
  },{side,bottom})

  for(const [width,height,side,bottom] of [[568,320,47,21],[667,375,0,0],[844,390,47,21],[320,568,0,0],[1024,768,0,20]]){
    await page.setViewportSize({width,height})
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:side,right:side,top:0,bottom}})
    await page.evaluate(()=>{game.display.resize();offer()})
    const large=value=>page.evaluate(value=>document.querySelector('#ui').classList.toggle('largeText',value),value)
    await large(false)
    await measure(side,bottom)
    await large(true)
    await measure(side,bottom)
    await key('Escape')
    await large(false)
    const normal=await measure(side,bottom)
    await large(true)
    const big=await measure(side,bottom)
    for(const part of ['line','speaker','reply'])assert.ok(big[part]>normal[part],part+' at '+width)
    if(width<=667)assert.ok(big.wrapped)
    await shot('captions-'+width)
    await key('Escape')
    await key('Enter')
    assert.equal(await focus(),'0')
    await key('Escape')
    assert.deepEqual(await page.evaluate(()=>receipt),[])
    await replies.first().tap()
    await tick()
    assert.deepEqual(await page.evaluate(()=>receipt),[30])
    await key('Escape')
    assert.equal(await page.evaluate(()=>game.ui.mode),'playing')
  }

  // Pad actions use the same edge queue as Input.frame. Reach a reply that
  // starts below the fold and verify the focus scrolls into the safe area.
  await page.setViewportSize({width:568,height:320})
  await page.evaluate(()=>{
    game.display.resize()
    offer(12)
    window.pad=key=>{game.input.tap(key);frameLogic(12)}
    pad('menu')
    pad('menu')
    pad('up')
  })
  assert.equal(await focus(),'14')
  assert.ok(await page.evaluate(()=>{
    const panel=document.querySelector('.subtitles'),r=document.activeElement.getBoundingClientRect()
    return panel.scrollTop>0&&r.bottom<=panel.getBoundingClientRect().bottom+1
  }))
  await page.evaluate(()=>{pad('menu');pad('jump')})
  assert.deepEqual(await page.evaluate(()=>receipt),[0])
  await key('Escape')
  assert.equal(await page.evaluate(()=>game.input.menuKey===undefined&&game.ui.mode==='playing'),true)
},{viewport:{width:844,height:390}})
