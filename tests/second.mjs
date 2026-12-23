// Use a finished trip from voyage.mjs, then walk up to the device.
// LARGE=1 tries the untimed route on a wider phone with another duo.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame,attachClock} from './harness.mjs'
import {controls} from './overland.mjs'

const big=!!process.env.LARGE
const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-6.json'),'utf8'))
assert.ok(save.flags.includes('r6/meal')&&!save.flags.includes('r6/second'))
save.at={x:-13.56,z:23.28,yaw:0}
Object.assign(save.settings,{quality:big?1:0,largeText:true,reduced:big})
if(big){save.lead='sigma';save.partner='dog'}
const viewport=big?{width:844,height:390}:{width:568,height:320}

await withGame(async(page,capture)=>{
  const shot=name=>capture(name,1/60)
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  const start=async()=>{
    await page.locator('.begin').tap()
    await page.waitForFunction(()=>game.here===6&&game.ui.mode==='playing')
    await page.evaluate(controls)
    await page.evaluate(async()=>{window.tr=(await import('./src/i18n/second.ts')).t})
    await page.evaluate(()=>{
      const {tick,walk,use,press,check}=v,g=game,r=g.village,id='before:tick'
      v.device=id
      v.invite=()=>{
        walk(id,2.36)
        tick(14)
        use(id,null)
        tick(23)
        check(g.ui.mode==='scene','Timer missing')
      }
      v.line=(n=1)=>{
        for(let i=0;i<n;i++){
          check(g.ui.mode==='scene','Lost a line')
          g.director.next()
          tick(31)
        }
      }
      v.stopWatch=(n)=>{
        press('interact')
        tick(n)
        press('interact')
      }
      tick(22)
    })
  }
  await start()
  await shot('00-south')
  await page.evaluate(()=>v.invite())
  await shot('01-key')
  await page.evaluate(()=>v.line())
  await shot('02-frog')
  await page.evaluate(()=>v.line())
  await shot('03-sigma')
  await page.evaluate(()=>v.line(3))
  await shot('04-invite')
  await page.evaluate(()=>{
    v.talk(2)
    v.tick(9)
    v.check(!game.village.has('second')&&game.village.active.label===tr('collect'),'Cancel marked as win')
    v.invite()
    v.talk(0)
    v.tick(4)
    v.press('interact')
    v.walk([-13.56,23.28],.5)
    v.check(!game.village.has('second')&&game.village.get(v.device).label===tr('collect'),'Leaving did not unwind')
    v.invite()
  })
  await page.locator('.replies button').nth(big?1:0).tap()
  await page.evaluate(()=>{
    v.talk()
    v.tick(9)
    v.check(game.village.active.label===tr('ready'),'Timer not ready')
  })
  await shot('05-ready')
  const before=(await stored()).coins
  await page.evaluate(()=>v.press('interact',33))
  await shot('06-running')
  await page.evaluate(long=>{
    v.tick(long?129:28)
    v.check(!game.village.has('second')&&game.village.active.label===tr('stop'),'Lost timer')
  },big)
  await shot('07-now')
  await page.evaluate(()=>v.press('interact',18))
  const paid=await stored()
  assert.equal(paid.coins,before+1)
  assert.ok(paid.flags.includes('r6/second'))
  if(!big)assert.equal(paid.times.second,1000)
  else assert.ok(!paid.times.second)
  await shot('08-win')
  await page.evaluate(()=>v.tick(56))
  await shot('09-receipt')
  await page.evaluate(()=>v.line(2))
  await shot('10-stop')
  await page.evaluate(()=>v.line(3))
  await shot('11-pair')
  await page.evaluate(()=>{
    const {talk,check,tick}=v,g=game
    talk();tick(10)
    check(!g.director.stage&&!g.director.focus&&g.ui.mode==='playing','Leaked stage')
    check(g.village.active.label===tr('replay'),'No replay')
    check(g.village.journal().includes(tr('lent')),'Missing receipt')
  })
  await shot('12-back')
  await page.reload()
  await attachClock(page)
  await start()
  await page.evaluate(()=>{
    const {talk,tick,check,press,stopWatch}=v,r=game.village
    check(r.has('second'),'Forgot the stamp')
    v.invite();talk();tick(4)
    stopWatch(15)
    tick(8)
    check(r.active.label===tr('ready'),'Under')
    press('interact',84)
    check(r.active.label===tr('stop'),'Over')
  })
  await shot('13-late')
  await page.evaluate(()=>{
    const {talk,tick,check,press}=v,r=game.village
    tick(60)
    check(r.active.label===tr('ready'),'Timeout')
    press('interact',180)
    check(r.active.label===tr('stop'),'No help on third try')
    press('interact',51)
    check(game.ui.mode==='scene','No receipt')
    talk()
    tick(3)
    v.invite();talk();tick(6)
    press('interact',15)
    press(game.party.leadId==='sigma'?'skill':'partner',24)
    check(game.fight.timeLock>0,'No hold')
    tick(113)
    press('interact',49)
    check(game.ui.mode==='scene'&&game.director.current.say.includes(tr('finger')),'Replay missed hold')
    talk()
    tick(8)
  })
  const last=await stored()
  assert.equal(last.coins,paid.coins)
  assert.equal(last.times.second,paid.times.second)
  assert.ok(save.flags.every(k=>last.flags.includes(k)))
  console.log('One second',viewport,paid.times.second??'untimed',last.coins,'reload, cancel, assist and time lock')
},{save,viewport})
