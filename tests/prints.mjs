import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'

// Simulate a privacy setting or temporary quota failure on the separate
// photo database. A stamp must never depend on storing image bytes.
const save={schema:6,at:{x:7.96,z:22.54,yaw:-1.08},started:true,coins:14,party:['frog','egg'],
  flags:['met'],settings:{sound:false,quality:1,sensitivity:1,reduced:true}}
await withGame(async page=>{
  const tap=id=>page.locator('[data-do="'+id+'"]:visible').first().tap()
  await page.locator('.begin').tap()
  await page.evaluate(()=>{
    Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('Storage denied','SecurityError')}})
    frameLogic(40);renderFrame(.075);frameLogic(2)
  })
  const before=await page.evaluate(()=>game.saveData.coins)
  await tap('interact')
  await page.mouse.move(340,190);await page.mouse.down()
  await page.mouse.move(467,143);await page.mouse.up()
  await page.waitForSelector('#glass.framed')
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>document.querySelector('#filing')?.textContent.includes('無法儲存'))
  const data=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  assert.ok((await data()).found.includes('photo/0'))
  assert.equal((await data()).coins,before+9)
  assert.equal(JSON.stringify(await data()).includes('base64'),false)
  await tap('leaveLens')
  await tap('menu');await tap('postbox')
  await page.waitForSelector('#proof0 img')
  await page.reload()
  await page.waitForSelector('#load',{state:'detached'})
  await page.locator('.begin').tap()
  await tap('menu');await tap('postbox');await tap('letter:0')
  await page.waitForFunction(()=>document.querySelector('#reprint')?.textContent.includes('重拍'))
  assert.match(await page.locator('.reply blockquote').innerText(),/奶蛋/)
  console.log('Private photo storage unavailable. Kept the mark, letter and coins. Offered a retake after restart.')
},{save,viewport:{width:812,height:375}})
