import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { withGame } from './harness.mjs'

const visits=[0,1,2,3,4,5,6]
const flags=['met','bellStart','well','mill','echo','boss0','rescued0','r1/exhibit','r1/sprung','r6/meal',...visits.map(i=>'chapter'+i)]
const save=process.env.CHECKPOINTS?JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json'),'utf8')):
  {schema:6,started:true,visits,flags,settings:{}}
save.flags.push('r3/answered','r5/bless')
Object.assign(save.settings,{quality:0,sound:false,reduced:true,largeText:true})

await withGame(async(page,shot)=>{
  const tap=id=>page.locator('#content [data-do="'+id+'"]').tap()
  const back=()=>page.locator('#head button').tap()
  const capture=()=>page.evaluate(()=>[game.village.objective.label,game.saveData,localStorage.getItem('milky-odyssey:journey')])
  async function size(width,height,large){
    await page.setViewportSize({width,height})
    await page.evaluate(large=>{
      const s=document.documentElement.style
      for(const key of ['left','right','bottom'])s.setProperty('--'+key,large?(key==='bottom'?'21px':'47px'):'12px')
      game.ui.layout({...game.saveData.settings,largeText:large})
    },large)
  }
  async function fits(){
    const outside=await page.evaluate(async()=>{
      await document.fonts.ready
      const c=document.querySelector('#content'),box=c.getBoundingClientRect()
      const lines=[...c.querySelectorAll('.travelPaper li')]
      if(lines.length!==6||c.scrollWidth>c.clientWidth+1)throw Error('Missing rows or horizontal overflow')
      const seal=c.querySelector('.travelSeal')
      if(seal)lines.push(seal)
      return lines.filter(el=>{
        const r=el.getBoundingClientRect()
        return r.top<box.top-1||r.bottom>box.bottom+1||el.scrollWidth>el.clientWidth+1
      }).map(el=>({text:el.textContent.trim(),overflow:el.scrollWidth-el.clientWidth,
        above:box.top-el.getBoundingClientRect().top,below:el.getBoundingClientRect().bottom-box.bottom}))
    })
    assert.deepEqual(outside,[])
  }
  await page.locator('.begin').tap()
  await page.locator('#hud [data-do=menu]').tap()
  await shot('menu')
  await tap('journal')
  const initial=await capture()
  assert.ok((await page.locator('#questNotes > :first-child').textContent()).includes(initial[0]))
  await size(568,320,true)
  await shot('slip')
  await tap('travelbook')
  await shot('small')
  await fits()
  assert.equal(await page.locator('.travelPaper .filed').count(),3)
  assert.equal(await page.locator('.travelSeal').count(),0)
  await back()
  assert.equal(await page.evaluate(()=>game.ui.page),'journal')
  assert.deepEqual(await capture(),initial)

  // Enter from the menu with paired Joy-Con input, then back out twice.
  await back()
  const before=await capture()
  await page.evaluate(()=>{
    const g=game,pad={id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:true,
      axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
    const frame=()=>{g.input.frame(1/60);g.ui.controller(g.input.labels);g.ui.navigate(g.input);g.input.end()}
    window.press=i=>{pad.buttons[i].pressed=true;frame();pad.buttons[i].pressed=false;frame()}
    frame()
    for(let i=0;i<12&&document.activeElement.dataset.do!=='journal';i++)press(13)
    press(0)
  })
  const focused=()=>page.evaluate(()=>{
    const el=document.activeElement,r=el.getBoundingClientRect(),box=document.querySelector('#content').getBoundingClientRect()
    return r.height>=44&&r.top>=box.top-1&&r.bottom<=box.bottom+1&&parseFloat(getComputedStyle(el).outlineWidth)>=2&&el.dataset.do
  })
  assert.equal(await focused(),'travelbook')
  await shot('focus')
  await page.evaluate(()=>press(0))
  await fits()
  await size(844,390,false)
  await shot('large')
  await fits()
  await page.evaluate(()=>press(1))
  assert.equal(await focused(),'travelbook')
  assert.deepEqual(await capture(),before)
  await page.evaluate(()=>press(1))
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'journal')

  // The same entry stays under the live objective outside the village.
  await tap('routes')
  await tap('ride:2')
  await page.waitForFunction(()=>game.here===2&&game.ui.mode==='playing')
  await page.locator('#hud [data-do=menu]').tap()
  await tap('journal')
  const desert=await capture()
  assert.ok((await page.locator('#questNotes > :first-child').textContent()).includes(desert[0]))
  await shot('desert')
  await tap('travelbook')
  await fits()
  assert.deepEqual(await capture(),desert)

  // Validate independently migrated journeys, then render the fully
  // stamped slip at the smallest size (the stamps are taller than text).
  await size(568,320,true)
  await page.evaluate(async()=>{
    const {travelSlip,travelbook}=await import('./src/ui/travelbook.ts')
    const {t}=await import('./src/i18n/travelbook.ts')
    const {t:journal}=await import('./src/i18n/adventure.ts')
    const {migrate,anotherMorning}=await import('./src/game/save.ts')
    const {regions}=await import('./src/game/roster.ts')
    const {saveData:s}=game
    const card=(flags,visits=s.visits)=>{
      const panel=document.createElement('div')
      panel.innerHTML=travelbook(migrate({...s,region:0,flags,visits}))
      return [...panel.querySelectorAll('li')]
    }
    const has=(el,text)=>{if(!el.textContent.includes(text))throw Error(text+' missing from '+el.textContent)}
    if(travelSlip(anotherMorning(s)))throw Error('Carried over the previous journey')
    const early=card(['r1/exhibit'],[0,1])
    has(early[0],t('exhibit'))
    early.slice(1).forEach((el,i)=>{
      if(el.querySelector('svg,em')||el.textContent.includes(regions[i+2]))throw Error('Unseen destination')
    })
    const ready=s.visits.map(i=>'chapter'+i)
    const partial=card([...ready,'r1/soar','r2/receipt-copy'])
    has(partial[0],t('show'));has(partial[1],t('copy'));has(partial[5],t('meal'))
    has(card([...ready,'r2/receipt-pair'])[1],t('both'))
    has(card([])[3],t('chapter'))
    has(card([...ready,'r6/meal'])[5],t('rice'))
    const marks=['r1/sprung','r2/receipt','r3/answered','r4/delivered','r5/bless','r6/second']
    for(const [index,key] of marks.entries()){
      card([...ready,key]).forEach((el,i)=>{
        if(el.classList.contains('filed')!==(index===i))throw Error('Incorrect stamp for '+key)
      })
    }
    window.filed=[...s.flags,...marks]
    window.showCard=(flags,visits=s.visits,reduced=true)=>game.ui.panel('travelbook',journal('odd'),journal('tip'),
      travelbook(migrate({...s,region:0,flags,visits,settings:{...s.settings,reduced}})),'journal')
    showCard(filed,[0,1,2,3,4,5])
    if(document.querySelector('.travelSeal'))throw Error('Unseen stop was approved')
    showCard(filed)
  })
  await shot('stamped')
  await fits()
  await page.evaluate(async()=>{
    const {t}=await import('./src/i18n/travelbook.ts')
    const lines=document.querySelectorAll('.travelCard li span')
    for(const [i,message] of ['lunchSaved','toothMail','inBloom','warm'].entries())
      if(lines[i+2].textContent!==t(message))throw Error('Missing outcome '+message)
  })

  // The approval belongs to this sheet only. No new flag, reward or route.
  const seal=page.locator('.travelSeal'),ink=page.locator('.travelDesk output')
  const animations=()=>page.locator('.travelDesk').evaluate(el=>el.getAnimations({subtree:true}).length)
  const intact=await capture()
  const approved=await page.evaluate(async()=>(await import('./src/i18n/travelbook.ts')).t('approved'))
  await page.evaluate(()=>{
    window.imprints=[]
    const play=game.audio.play.bind(game.audio)
    game.audio.play=(sound,...args)=>{
      if(sound==='ink'){
        const desk=document.querySelector('.travelDesk')
        const anim=desk?.getAnimations({subtree:true}).find(a=>a.animationName==='travelPress')
        imprints.push(anim?.effect.getComputedTiming().progress??-1)
      }
      return play(sound,...args)
    }
  })
  await size(320,568,true)
  await page.evaluate(()=>{for(const key of ['left','right'])document.documentElement.style.setProperty('--'+key,'12px')})
  await shot('portrait')
  await fits()
  await size(568,320,true)
  await seal.tap()
  assert.equal(await ink.textContent(),approved)
  assert.equal(await animations(),0)
  await fits()
  await shot('approved')
  assert.deepEqual(await page.evaluate(()=>imprints),[-1])
  await page.evaluate(()=>{press(1);showCard(filed,undefined,false)})
  assert.equal(await ink.textContent(),'')
  assert.ok(await seal.evaluate(el=>el===document.activeElement&&el.getBoundingClientRect().height>=44))
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.evaluate(()=>press(0))
  assert.equal(await ink.textContent(),approved)
  assert.equal(await animations(),2)
  // Replay without changing the six marks or adding a second impression.
  await page.evaluate(()=>press(0))
  assert.equal(await ink.count(),1)
  await page.waitForFunction(()=>imprints.length>=2)
  const hits=await page.evaluate(()=>imprints)
  assert.ok(hits.length===2&&hits[1]>=.46,JSON.stringify(hits))
  await page.evaluate(()=>{press(0);press(1)})
  await page.waitForTimeout(480)
  assert.deepEqual(await page.evaluate(()=>imprints),hits)
  await page.evaluate(()=>showCard(filed))
  assert.equal(await page.locator('.travelPaper .filed').count(),6)
  await page.evaluate(()=>press(1))
  assert.equal(await page.evaluate(()=>game.ui.page),'journal')
  assert.deepEqual(await capture(),intact)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(()=>{showCard(filed,undefined,false);press(0)})
  assert.equal(await animations(),0)
  assert.deepEqual(await page.evaluate(()=>imprints),[...hits,-1])
  assert.equal(await ink.textContent(),approved)
  assert.deepEqual(await capture(),intact)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.evaluate(()=>showCard(['r1/soar'],[0,1]))
  await fits()
  await shot('forest')
  console.log('Six stamps, locked stops, NG+, touch, Joy-Con, saved state and phone fit passed')
},{save,viewport:{width:568,height:320}})
