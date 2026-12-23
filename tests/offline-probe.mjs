import {strict as assert} from 'node:assert'

// The worker only handles GET. A unique HEAD bypasses it and the HTTP
// cache, even if Chromium reports navigator.onLine after an offline reload.
export async function checkNetwork(page,expected){
  const probe=await page.evaluate(async()=>{
    const path='build.json?probe='+Date.now()
    const reachable=await fetch(path,{method:'HEAD',cache:'no-store'}).then(()=>true,()=>false)
    return {reachable,online:navigator.onLine,controlled:!!navigator.serviceWorker.controller}
  })
  console.log('Network probe',probe)
  assert.equal(probe.reachable,expected)
  assert.equal(probe.controlled,true)
}
