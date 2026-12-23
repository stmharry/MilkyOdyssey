import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {offlineTrip} from './trip.mjs'

// STAGED FIXTURE ONLY. These six errands are pre-completed in the initial
// voyage save. This test starts with all marks already earned.
const first=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json')))
const marks=['r1/sprung','r2/receipt','r3/answered','r4/delivered','r5/bless','r6/second']
first.flags=[...new Set([...first.flags,...marks])]
Object.assign(first.settings,{sound:true,quality:0})

const menu='#hud [data-do=menu]'
await offlineTrip(first,async({page,tap,save,enter,shot,version,base})=>{
  // Loading the voyage once normalizes party order and legacy awards.
  const progress=await save()
  assert.deepEqual(progress.flags,first.flags)
  const seal='#content [data-do=approveTravel]'
  const ink=page.locator('.travelDesk output')
  const fixed=async()=>{
    const rows=page.locator('.travelPaper li.filed')
    assert.deepEqual(await rows.locator('b').allTextContents(),['迷霧森林','奶粉荒漠','沉沒奶城','凝乳雪山','腐化之地','西格瑪神域'])
    assert.deepEqual(await rows.locator('em').allTextContents(),Array(6).fill('已辦'))
  }
  const open=async()=>{
    await tap('#content [data-do=travelbook]')
    await page.waitForSelector(seal)
    await fixed()
    assert.equal(await ink.textContent(),'')
  }
  for(const sound of [true,false]){
    await tap(menu)
    const before=await save()
    assert.equal(before.settings.sound,sound)
    for(const key of ['flags','found','region','visits','party','lead','partner','bonds','coins','gear','times'])
      assert.deepEqual(before[key],progress[key],key)
    await tap('#content [data-do=journal]')
    await open()

    // The impact lands as the stamp touches the paper, after the click.
    // Sample the real Web Audio calls through that animation. The four
    // ink notes are scheduled synchronously inside the same callback.
    for(let i=0;i<2;i++){
      const listen=await page.locator(seal).evaluateHandle(button=>{
        const hits=[],p=AudioParam.prototype,set=p.setValueAtTime
        let notes
        p.setValueAtTime=function(value,time){
          if(value===318){
            const press=button.getAnimations({subtree:true}).find(a=>a.animationName==='travelPress')
            notes={progress:press?.effect.getComputedTiming().progress,values:[]}
            hits.push(notes)
            queueMicrotask(()=>{notes=undefined})
          }
          if(value>1&&notes)notes.values.push(value)
          return set.call(this,value,time)
        }
        return ()=>{p.setValueAtTime=set;return hits}
      })
      await tap(seal)
      assert.equal(await ink.textContent(),'特准站著不動')
      await page.locator(seal).evaluate(async button=>{
        await Promise.all(button.getAnimations({subtree:true}).map(a=>a.finished))
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      })
      const strikes=await listen.evaluate(stop=>stop())
      await listen.dispose()
      assert.deepEqual(strikes.map(s=>s.values),sound?[[318,604,3740,508]]:[])
      for(const hit of strikes)if(hit.progress!=null)assert.ok(hit.progress>=.46)
    }
    await fixed()
    await shot(sound?'ink':'muted')
    await tap('#head [data-do=journal]')
    await open()
    assert.deepEqual(await save(),before,'The seal must never write to the journey')
    if(sound){
      await tap('#head [data-do=journal]')
      await tap('#head [data-do=menu]')
      await tap('#content [data-do=settings]')
      await tap('#content [data-pref=sound]')
      assert.equal((await save()).settings.sound,false)
      await page.reload({waitUntil:'domcontentloaded'})
      await enter()
    }
  }
  console.log('Staged six-stop card, repeated seal, mute and offline reload passed',version,base)
},menu)
