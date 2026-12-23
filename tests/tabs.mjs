import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'

const k='milky-odyssey:journey'
await withGame(async(page,shot,context)=>{
  const storage=()=>page.evaluate(k=>[localStorage.getItem(k),localStorage.getItem(k+':backup')],k)
  const go=()=>page.locator('.begin').tap()
  await go()
  const second=await context.newPage()
  await second.goto(new URL('icon.svg',page.url()).href)
  const replace=async coins=>second.evaluate(({k,coins})=>{
    const old=localStorage.getItem(k)
    const state=JSON.parse(old)
    state.coins=coins
    state.flags.push('met')
    state.party=['frog','egg']
    state.at={x:.19,z:7.5,yaw:.89}
    const current=JSON.stringify(state)
    localStorage.setItem(k+':backup',old)
    localStorage.setItem(k,current)
    return [current,old]
  },{k,coins})
  const snapshot=await replace(693)
  const reload=page.locator('#alert [data-do="reconnect"]')
  await reload.waitFor()
  assert.equal(await page.locator('#overlay').isVisible(),true)
  await page.evaluate(()=>{
    game.saveData.coins=42;game.save()
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow'))
  })
  assert.deepEqual(await storage(),snapshot)
  assert.equal(await page.locator('#alert button').count(),1)
  await shot('stale',0)
  await Promise.all([page.waitForEvent('domcontentloaded'),reload.tap()])
  await page.waitForSelector('#load',{state:'detached'})
  assert.equal(await page.locator('#alert').isVisible(),false)
  assert.deepEqual(await storage(),snapshot)
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')))
  assert.deepEqual(await storage(),snapshot,'an idle title must not overwrite another session')
  await go()
  assert.equal(await page.evaluate(()=>game.saveData.coins),693)
  const state=(await storage())[0]
  await page.evaluate(()=>game.command('title'))
  const previous=await storage()
  assert.deepEqual(JSON.parse(previous[0]).coins,JSON.parse(state).coins)
  await second.evaluate(()=>localStorage.setItem('unrelated-key','value'))
  assert.equal(await page.locator('#alert').isVisible(),false)
  await replace(712)
  await reload.waitFor()
  await Promise.all([page.waitForEvent('domcontentloaded'),go()])
  await page.waitForSelector('#load',{state:'detached'})
  assert.equal(await page.evaluate(()=>game.saveData.coins),712)
  assert.equal(await page.locator('#alert').isVisible(),false)
  await second.close()
  console.log('Cross-tab storage event paused stale gameplay, preserved both snapshots, and reopened the newer save from play and title.')
},{viewport:{width:568,height:320}})
