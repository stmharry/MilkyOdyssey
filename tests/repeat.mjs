// CHECKPOINTS from voyage.mjs. SLAM=1 revisits without a captive spectator.
import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS||'.','after-1.json'),'utf8'))
const alternate=process.env.SLAM==='1'
const language=process.env.GAME_LOCALE??'zh-TW'
if(alternate)save.flags=save.flags.filter(k=>k!=='r1/critic')
Object.assign(save.settings,{quality:1,largeText:true,reduced:alternate})
save.at={x:27,z:-12.2,yaw:0}
const viewport=alternate?{width:844,height:390}:{width:568,height:320}

await withGame(async(page,shot)=>{
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.here===1&&game.ui.mode==='playing')
  assert.equal(await page.evaluate(()=>document.documentElement.lang),language)
  await page.evaluate(controls)
  await page.evaluate(async alternate=>{
    const {t}=await import('./src/i18n/forest.ts')
    const {tick,walk,use,press,check}=v,g=game,r=g.village,id='snare:score'
    v.line=key=>check(g.director.current?.say===t(key),'Expected '+key+', got '+g.director.current?.say)
    v.exhibit=t('beExhibit')
    tick(25)
    walk('snare',1.2)
    v.progress=()=>{
      const {coins,bonds,flags,trials}=g.saveData
      return {coins,bonds,flags,trials,goal:r.objective.point?.id}
    }
    v.height=()=>{
      check(g.ui.mode==='scene','Expected a verdict')
      g.director.frame(0)
      const sign=r.get(id).root.getObjectByName('落地分數')
      const pixel=y=>innerHeight*.5*(1-sign.localToWorld(sign.position.clone().set(0,y,0)).project(g.display.camera).y)
      const box=g.director.box
      check(pixel(.73)>box.querySelector('.cinema').clientTop,'Sign under matte')
      check(pixel(-.73)<box.querySelector('.subtitles').getBoundingClientRect().top,'Sign under dialogue')
      return sign.position.y
    }
    check(r.has('sprung')&&r.complete,'Missing the first exhibition')
    use(id,1)
    press('jump',80)
    check(g.ui.mode==='playing','Scored after declining')
    use(id)
    tick(4)
    use(id)
    tick(3)
    // Only the final text node is the label. The keycap varies by input device.
    const prompt=document.querySelector('#interact button')
    check(prompt?.lastChild?.textContent.trim()===v.exhibit,'Stale cancel prompt')
    press('jump',80)
    check(g.ui.mode==='playing','Scored after cancelling')
    use(id)
    walk([27,-13],.23)
    press('jump',90)
    check(g.ui.mode==='playing','Scored a miss')
    walk('snare',1.2)
    check(r.active.label===t('quitShow'),'Miss ended the attempt')
    walk([27,-10],.28)
    walk('snare',1.14)
    press('jump',80)
    check(g.ui.mode==='playing'&&r.active.label===v.exhibit,'Scored after leaving')
    use(id,null)
    tick(65)
    v.line(alternate?'yourTurn':'visitorRequest')
  },alternate)
  const before=await page.evaluate(()=>v.progress())
  await shot('01-invite')
  await page.evaluate(()=>{game.director.next();v.tick(36);v.line('judging')})
  await shot('02-offer')
  await page.locator('[data-line="0"]').tap()
  await page.evaluate(()=>v.tick(35))
  await shot('03-ready')
  await page.locator('[data-action=jump]').tap()
  await page.evaluate(()=>v.tick(125))
  assert.ok(Math.abs(await page.evaluate(()=>v.height())-1.51)<.01)
  await page.evaluate(()=>v.line('normalScore'))
  await shot('04-score')
  for(const slam of [false,true]){
    await page.evaluate(()=>{
      v.talk(0)
      v.tick(32)
    })
    if(!slam)await shot('05-ready')
    await page.locator('[data-action=jump]').tap()
    await page.evaluate(()=>v.tick(14))
    if(slam)await page.locator('[data-action=attack]').tap()
    await page.evaluate(()=>v.tick(120))
    const height=await page.evaluate(()=>{v.line('highEnough');return v.height()})
    assert.ok(Math.abs(height-(slam?5.32:3.48))<.01,'paddle at '+height)
    await shot(slam?'09-slam':'06-higher')
    if(!slam){
      await page.evaluate(()=>{game.director.next();v.tick(70);v.line('stillSix')})
      await shot('07-frog')
      await page.evaluate(()=>{game.director.next();v.tick(70);v.line('chinHeight')})
      await shot('08-artist')
      await page.evaluate(()=>{v.talk();v.tick(30);v.use('snare:score');v.press('jump',120)})
    }
  }
  await page.evaluate(()=>{
    game.director.next();v.tick(20)
    game.director.next();v.tick(20)
    v.line('hangInTree')
    v.talk();v.tick(35)
    v.use('snare:score')
    v.press('jump',100)
    v.talk(1);v.tick(10)
    v.check(game.village.active.label===v.exhibit,'Unable to return')
  })
  assert.deepEqual(await page.evaluate(()=>v.progress()),before)
  console.log('Exhibition revisited',language,viewport,'critic',!alternate)
},{save,viewport})
