import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'

const key='milky-odyssey:journey'
const trial={schema:6,started:true,region:0,run:1,coins:73,settings:{reduced:true,sound:false}}
await withGame(async page=>{
  const tap=doIt=>page.locator('button[data-do="'+doIt+'"]:visible').first().tap()
  const state=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))
  const original=await state()
  const record=await page.evaluate(()=>{
    const image=document.createElement('canvas')
    image.width=image.height=91
    return {
      format:'MilkyOdyssey',version:1,created:Date.now(),current:1,
      journeys:[{...game.saveData,coins:893,found:['photo/2']}],
      prints:[{site:2,jpeg:image.toDataURL('image/jpeg').split(',')[1]}],
    }
  })
  await tap('settings');await tap('backups')
  async function select(content){
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),tap('backup:pick')])
    await chooser.setFiles({name:'journey.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(content))})
  }
  async function rejected(text){
    await page.waitForSelector('.backupNote')
    assert.match(await page.locator('.backupNote').innerText(),text)
    assert.deepEqual(await state(),original)
  }
  await select({...record,version:11})
  await rejected(/更新/)
  await select({...record,prints:[{site:2,jpeg:'not an image'}]})
  await rejected(/無法讀取/)
  await page.evaluate(key=>{
    const set=Storage.prototype.setItem
    window.restoreWrite=()=>{Storage.prototype.setItem=set}
    Storage.prototype.setItem=function(k,v){
      if(k===key+':selected')throw new DOMException('full','QuotaExceededError')
      return set.call(this,k,v)
    }
  },key)
  await select(record)
  await tap('backup:install')
  await rejected(/空間/)
  // A successful photo transaction is rolled back when selecting the copy fails.
  const keys=await page.evaluate(async()=>{
    window.restoreWrite()
    const db=await new Promise((resolve,reject)=>{
      const r=indexedDB.open('milky-odyssey:postcards',1)
      r.onsuccess=()=>resolve(r.result)
      r.onerror=reject
    })
    const tx=db.transaction('prints'),ids=tx.objectStore('prints').getAllKeys()
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=reject})
    db.close()
    Object.defineProperty(window,'indexedDB',{value:undefined,configurable:true})
    return ids.result
  })
  assert.deepEqual(keys,[])
  await select(record);await tap('backup:install')
  await rejected(/空間/)
  await select(record)
  await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),tap('backup:noPhotos')])
  await page.waitForSelector('.activeCopy')
  const current=await state()
  assert.equal(current[key],original[key])
  const active=current[key+':selected'].split(':')[0]
  const save=JSON.parse(current[key+':copy:'+active])
  assert.equal(save.coins,893)
  assert.deepEqual(save.found,['photo/2'])
  console.log('Future files, invalid JPEGs, late quota rollback and blocked photo storage protected the original. Progress-only import retained stamps.')
},{save:trial,viewport:{width:667,height:320}})
