import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFileSync,writeFileSync,unlinkSync } from 'node:fs'

// Exercise the real production worker. Simulate an update where one
// precache URL returns the HTML of the preview server's fallback.
const root='http://localhost:4182/MilkyOdyssey/'
const build=JSON.parse(readFileSync('dist/build.json'))
const active='milky-odyssey@'+build.id
const bad=active+'-incomplete'
const probe='__interrupted-'+process.pid+'.js'
const worker=readFileSync('dist/'+build.worker,'utf8')
  .replace(active,bad).replace('"icon-512.png"','"missing-icon-'+process.pid+'.png"')
assert.ok(worker.includes(bad)&&worker.includes('missing-icon-'))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true})
try{
  const context=await browser.newContext(),page=await context.newPage()
  page.setDefaultTimeout(30000)
  await page.goto(root+'licenses/surfaces.txt')
  await page.evaluate(async name=>{
    await navigator.serviceWorker.register('../'+name,{scope:'../'})
    await navigator.serviceWorker.ready
  },build.worker)
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated')
  writeFileSync('dist/'+probe,worker,{flag:'wx'})
  try{
    const result=await page.evaluate(async probe=>{
      const sw=navigator.serviceWorker
      let candidate
      try{
        const r=await sw.register('../'+probe,{scope:'../'})
        candidate=r.installing
      }catch{}
      if(candidate&&candidate.state!=='redundant'&&candidate.state!=='activated'){
        await new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(new Error('Timed out checking interrupted worker')),20000)
          candidate.addEventListener('statechange',()=>{
            if(['redundant','activated'].includes(candidate.state)){
              clearTimeout(timer)
              resolve()
            }
          })
        })
      }
      return {keys:await caches.keys(),controller:sw.controller?.scriptURL,state:candidate?.state}
    },probe)
    assert.equal(result.controller,root+build.worker)
    assert.ok(result.keys.includes(active)&&!result.keys.includes(bad))
    assert.equal(result.state,'redundant')
    await context.setOffline(true)
    // Recover the intact release, including all executable bytes.
    const ok=await page.evaluate(async({assets,root})=>{
      for(const file of assets){
        const response=await fetch(root+file)
        if(!response.ok||!((await response.blob()).size>0))return false
        if(file.endsWith('.js')&&!response.headers.get('content-type').includes('javascript'))return false
      }
      return true
    },{assets:build.assets,root})
    assert.ok(ok)
    console.log('Incomplete update rejected, offline files still served',build.id,build.assets.length)
  }finally{unlinkSync('dist/'+probe)}
}finally{await browser.close()}
