import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json'),'utf8'))
// A returning visitor can earn the last stamp and file a real print.
assert.equal(save.region,0)
save.settings={...save.settings,largeText:true,sound:false,quality:0}
save.at={x:9,z:23.35,yaw:0}
save.found=save.found.filter(k=>!k.startsWith('photo/')).concat([1,2,3,4,5,6].map(i=>'photo/'+i))
const locale=process.env.GAME_LOCALE||'en',out=process.env.SHOTS
if(out)mkdirSync(out,{recursive:true})
await withGame(async page=>{
  const click=id=>page.locator('[data-do="'+id+'"]:visible').first().tap({timeout:10000})
  const issues=[]
  const check=async(name,capture=true)=>{
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all(document.querySelector('#overlay').getAnimations().map(a=>a.finished))
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    })
    const size=await page.evaluate(()=>{
      const $=s=>document.querySelector(s),rect=e=>e.getBoundingClientRect()
      const root=$('#content'),cards=Array.from(document.querySelectorAll('.mail')),bad=[]
      for(const e of [root,...document.querySelectorAll('.mail,.finishPrint,.option')]){
        if(e.scrollWidth>e.clientWidth+1)bad.push((e.id||e.className)+' overflow '+(e.scrollWidth-e.clientWidth))
      }
      if(game.ui.page==='print'&&rect($('.finishPrint')).bottom>rect(root).bottom+1)bad.push('print buttons cut off')
      const label=$('.pageTitle'),back=$('#head button')
      if(label&&back&&rect(label).right>rect(back).left)bad.push('back button overlaps header')
      for(const [i,c] of cards.entries()){
        const b=rect(c),grid=rect($('.mailGrid')),prev=i&&rect(cards[i-1]),title=rect(c.querySelector('b'))
        if(b.left<grid.left||b.right>grid.right||prev&&prev.top===b.top&&prev.right>b.left)bad.push('card '+i+' crosses column')
        if(title.top<b.top||title.right>b.right)bad.push('card '+i+' clipped')
        const icon=rect(c.lastElementChild)
        if(title.top<icon.bottom)bad.push('card '+i+' check may overlap')
      }
      return {page:game.ui.page,viewport:[innerWidth,innerHeight],box:[root.clientWidth,root.clientHeight],extent:[root.scrollWidth,root.scrollHeight],card:cards.length?[rect(cards[0]).width,rect(cards[0]).height]:undefined,bad,text:$('#head').innerText.replaceAll('\n',' ')}
    })
    issues.push(...size.bad.map(s=>name+' '+s))
    console.log(name,JSON.stringify(size))
    if(out&&capture)await page.screenshot({path:join(out,name+'.png'),animations:'disabled'})
  }
  const rotate=async(width,height)=>{
    await page.setViewportSize({width,height})
    await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height])
  }
  assert.equal(await page.evaluate(()=>document.documentElement.lang),locale)
  console.log('Post Office',locale,'large text')
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.ui.mode==='playing'&&!game.travel.busy)
  await page.evaluate(()=>{frameLogic(9);renderFrame(.25)})
  assert.ok(await page.evaluate(()=>document.querySelector('#ui').classList.contains('largeText')))
  await click('menu')
  await click('postbox')
  await check('portrait')
  await rotate(568,320)
  await check('landscape')
  for(let i=1;i<7;i++){
    await click('letter:'+i)
    await page.waitForFunction(()=>document.querySelector('#reprint')?.textContent)
    await check(i===3?'caption':'card'+i,i===3)
    await click('postbox')
  }
  await click('letter:0')
  await check('clue')
  await click('postbox')
  await click('menu')
  await click('close')
  await page.evaluate(()=>{frameLogic(6);renderFrame(.25)})
  assert.equal(await page.evaluate(()=>game.village.active?.id),'tripod')
  await click('interact')
  await page.waitForSelector('#glass')
  const k=320*1.16/1.17/save.settings.sensitivity
  await page.mouse.move(284,160)
  await page.mouse.down()
  await page.mouse.move(284+.34*k,160-.125*k)
  await page.mouse.up()
  await page.evaluate(()=>game.photo.frame(.016))
  await page.waitForSelector('#glass.framed',{timeout:6000})
  await check('finder')
  await click('snap')
  await page.waitForSelector('#printSide img')
  await page.waitForFunction(()=>!game.photo.busy)
  assert.ok(await page.evaluate(()=>game.saveData.found.includes('photo/set')))
  await check('reward')
  await click('leaveLens')
  await click('menu')
  await click('postbox')
  await page.waitForSelector('#proof0 img')
  await check('stamps')
  await rotate(320,568)
  await check('complete')
  await page.locator('[data-do="letter:6"]').scrollIntoViewIfNeeded()
  await check('bottom')
  await click('letter:6')
  await check('last')
  await click('postbox')
  await click('letter:0')
  await page.waitForSelector('#printSide img')
  await check('postcard')
  assert.deepEqual(issues,[])
},{save,locale,viewport:{width:320,height:568}})
