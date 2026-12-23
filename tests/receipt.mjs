// CHECKPOINTS from voyage.mjs. Run again with PAID=1 for the other bill,
// big phone, reduced motion and the lead's skill instead of support.
// GAME_LOCALE selects zh-TW (default), en or zh-CN.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { withGame } from './harness.mjs'
import { controls } from './overland.mjs'

const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS||'.','after-6.json'),'utf8'))
const paid=process.env.PAID==='1'
const locale=process.env.GAME_LOCALE??'zh-TW'
// Check the amounts and quoted seals independently of the translation table.
const bill={
  'zh-TW':{amount:paid?'六十':'三十六',seal:paid?'「付清」':'「贈」'},
  en:{amount:paid?'sixty coins':'thirty-six',seal:paid?'“PAID”':'“GIFT”'},
  'zh-CN':{amount:paid?'六十':'三十六',seal:paid?'“付清”':'“赠”'},
}[locale]
assert.ok(bill,'Unsupported GAME_LOCALE '+locale)
assert.ok(save.flags.includes('chapter2'))
save.flags=save.flags.map(k=>k==='r2/shared'||k==='r2/paid'?paid?'r2/paid':'r2/shared':k)
save.region=2
save.at={x:-6.8,z:-13.95,yaw:.28}
Object.assign(save.settings,{quality:paid?1:0,reduced:paid,largeText:true})
if(paid){save.lead='powder';save.partner='mouse'}
const viewport=paid?{width:844,height:390}:{width:568,height:320}
await withGame(async(page,capture)=>{
  const shot=name=>capture((paid?'paid-':'shared-')+name,1/60)
  const start=async()=>{
    await page.locator('.begin').tap()
    await page.waitForFunction(()=>game.here===2&&game.ui.mode==='playing')
    await page.evaluate(controls)
    assert.equal(await page.locator('html').getAttribute('lang'),locale)
    await page.evaluate(async()=>{
      const {t}=await import('./src/i18n/desert.ts')
      const g=game,r=g.village,{check,press,tick,walk,aim,stop,dist}=v
      v.caption=(key,accept)=>{
        const box=g.director.box,line=box.querySelector('.line')?.textContent
        check(g.ui.mode==='scene'&&line===t(key),'Wrong '+key+' caption: '+line)
        if(accept){
          const buttons=box.querySelectorAll('.replies button span')
          check(buttons.length===2&&buttons[0].textContent===t(accept)&&buttons[1].textContent===t('letItBlow'),'Wrong '+key+' choices')
        }
        return line
      }
      v.settled=stamp=>{
        const record=r.story.record()
        check(record.includes(t('receiptTitle',{status:t('receiptClosed')}))&&
          record.includes(t('receiptSettled',{stamp:t(stamp)})),'Missing settled receipt')
        return record
      }
      const skill=g.party.leadId==='powder'?'skill':'partner'
      const pin=r.root.getObjectByName('eyelet')
      const target=r.get('mouse:slip').root.position
      const ready=()=>{
        r.story.animate(g.elapsed,0)
        return pin.visible&&pin.scale.x>1&&dist(target)<4.85
      }
      // Follow the visible brass eyelet, waiting for a low pass and
      // allowing enough time to turn. Never set an actor or prop pose.
      v.approach=()=>{
        for(let frame=0;frame<530;frame++){
          aim(target,dist(target)>3.7?1:.093)
          tick(1)
          if(frame>81&&ready()&&Math.cos(g.motor.facing-Math.atan2(target.x-g.motor.position.x,target.z-g.motor.position.z))>.86){
            stop()
            return
          }
        }
        check(false,'No reachable eyelet')
      }
      v.hook=()=>{
        press(skill)
        for(let i=0;i<32&&!g.party.powers.swinging;i++)tick(1)
        check(g.party.powers.swinging,'Did not latch')
        tick(14)
      }
      v.back=()=>{
        walk([-3.84,-18.62],.68)
        walk([-6.56,-14.52],.44)
        check(r.active?.id==='mouse:till','No till')
      }
      v.empty=()=>{
        press(skill,18)
        check(!g.party.powers.swinging&&!r.has('receipt-copy'),'Early cast caught the bill')
        check((skill==='skill'?g.fight.skillTime:g.party.cooldown)>0,'Skill not used')
      }
      tick(4)
    })
  }
  await start()
  const before=await page.evaluate(()=>{
    const r=game.village
    v.check(r.complete&&!r.has('receipt')&&r.objective.point.id==='next','Missing exit')
    v.check(r.get('bean:race').enabled()&&r.get('seal').enabled(),'Missing replays')
    return r.state.coins
  })
  await shot('till')
  await page.evaluate(()=>{v.use('mouse:till',null);v.tick(27);v.caption('refundWind')})
  await shot('request')
  await page.evaluate(()=>{for(let i=0;i<4;i++)game.director.next();v.tick(26);v.caption('proof')})
  await shot('counter')
  await page.evaluate(()=>{
    const {tick,press,check,use}=v,r=game.village
    press('menu')
    check(game.director.current?.choices,'Skip must stop at the choice')
    v.caption('twoCopies','acceptRefund')
    v.talk(1);tick(3)
    check(r.objective.point.id==='next','Decline')
    use('mouse:till');tick(3)
    use('mouse:till');tick(3)
    check(r.objective.point.id==='next','Cancel')
    use('mouse:till')
  })
  if(!paid)await page.locator('#objective [data-do=invite]').tap()
  await page.evaluate(()=>{v.tick(3);v.empty()})
  await shot('miss')
  if(process.env.SHOTS)await page.locator('#toast').waitFor({state:'hidden'})
  await page.evaluate(()=>v.approach())
  await shot('slip')
  const cost=await page.evaluate(()=>{
    const r=game.village
    let meshes=0,triangles=0
    for(const group of [r.get('mouse:till').root,r.root.getObjectByName('receipt')]){
      group.traverseVisible(o=>{
        if(!o.isMesh)return
        meshes++
        triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
      })
    }
    return {meshes,triangles}
  })
  await page.evaluate(()=>v.hook())
  await shot('hook')
  await page.evaluate(()=>{
    v.tick(72)
    v.check(game.village.has('receipt-copy')&&!game.village.has('receipt-pair'),'First copy')
    v.check(JSON.parse(localStorage.getItem('milky-odyssey:journey')).flags.includes('r2/receipt-copy'),'Not saved')
  })
  await shot('caught')
  if(!paid){
    // Unmount after the first catch and resume via the actual title.
    await page.evaluate(()=>{
      const group=game.village.root.getObjectByName('receipt')
      let freed=0
      group.traverse(o=>o.material?.map?.addEventListener('dispose',()=>freed++))
      game.command('title')
      v.check(freed===2&&game.here===0,'Paper texture leak')
    })
    await start()
    await page.evaluate(()=>{
      v.check(game.village.objective.point.id==='next','Resume took over exit')
      v.walk([-6.56,-14.52],.44)
      v.use('mouse:till',null)
      v.caption('copySaved','chaseShopCopy');v.talk()
      v.check(game.village.has('receipt-copy'),'Lost first copy')
    })
  }
  await page.evaluate(()=>v.approach())
  await shot('second')
  await page.evaluate(()=>{v.hook();v.tick(95);v.check(game.village.has('receipt-pair'),'Both copies')})
  await shot('drag')
  await page.evaluate(()=>{v.back();v.use('mouse:till',null);v.tick(37);v.caption('guestList')})
  await shot('reveal')
  await page.evaluate(()=>{game.director.next();v.tick(31);v.caption('smallChair')})
  await shot('look')
  await page.evaluate(()=>{game.director.next();v.caption('canYouRead');game.director.next();v.tick(36);v.caption('canSeeYou')})
  await shot('face')
  const line=await page.evaluate(key=>{
    game.director.next();v.tick(22)
    return v.caption(key)
  },paid?'paidRefund':'splitRefund')
  assert.ok(line.includes(bill.amount),line)
  await shot('refund')
  const result=await page.evaluate(stamp=>{
    const {tick,check,use,hook,approach}=v,g=game,r=g.village
    v.talk();tick(5)
    const coins=r.state.coins,record=v.settled(stamp)
    check(r.has('receipt')&&r.objective.point.id==='next','Exit not restored')
    use('mouse:till',null);v.caption('repeatGust','acceptRefund');v.talk()
    for(let i=0;i<2;i++){approach();hook();tick(83)}
    v.back();use('mouse:till',null);tick(15);v.press('menu')
    check(g.ui.mode==='playing'&&r.objective.point.id==='next'&&r.state.coins===coins,'Replay paid twice')
    check(r.get('bean:race').enabled()&&r.get('seal').enabled(),'Blocked replay')
    check(v.settled(stamp)===record,'Replay changed the receipt')
    return {coins,record}
  },paid?'paid':'gift')
  assert.equal(result.coins,before+18)
  assert.ok(result.record.includes(bill.seal),result.record)
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  assert.ok(stored.flags.includes('r2/receipt')&&save.flags.every(k=>stored.flags.includes(k)))
  assert.equal(stored.coins,result.coins)
  console.log(locale,viewport,cost,line,result)
},{save,viewport,locale})
