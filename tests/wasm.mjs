import { chromium,webkit } from 'playwright'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

// Count requests at the server. Some browser protocols also report
// responses retrieved from a preload or local memory as network events.
const build=JSON.parse(readFileSync('dist/build.json'))
const physics=build.assets.find(f=>f.includes('/physics-'))
const wasm=build.assets.find(f=>f.endsWith('.wasm'))
const base='/MilkyOdyssey/'
const link=readFileSync('dist/index.html','utf8').match(/<link [^>]+\.wasm"[^>]*>/)?.[0]||''
assert.equal(link,'')
const module=readFileSync('dist/'+physics)
const binary=readFileSync('dist/'+wasm)
let transfers=0,control=''
const app=createServer((req,res)=>{
  if(req.url===base+wasm){
    transfers++
    res.writeHead(200,{'Content-Type':'application/wasm','Cache-Control':control,'Content-Length':binary.length})
    res.write(binary.subarray(0,2048))
    setTimeout(()=>res.end(binary.subarray(2048)),90)
  }else if(req.url===base+physics){
    res.writeHead(200,{'Content-Type':'text/javascript'})
    res.end(module)
  }else if(req.url===base){
    res.writeHead(200,{'Content-Type':'text/html'})
    res.end(`<!doctype html><head>${link}</head>
      <body><script type=module>
        import * as pkg from './${physics}'
        const api=Object.values(pkg).find(entry=>typeof entry.init==='function')
        await api.init()
        const world=new api.World({x:0,y:-24,z:0})
        world.step()
        world.free()
        window.physics=api.version()
      </script></body>`)
  }else{res.writeHead(404);res.end()}
})
app.listen(0,'127.0.0.1')
await once(app,'listening')
const address='http://127.0.0.1:'+app.address().port+base
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined})
try{
  for(const mode of ['no-cache','public, max-age=600']){
    control=mode
    transfers=0
    const ctx=await browser.newContext()
    const page=await ctx.newPage(),replies=[]
    page.on('pageerror',e=>console.error(e))
    page.on('response',r=>{if(r.url().endsWith('.wasm'))replies.push(r.status())})
    await page.goto(address)
    await page.waitForFunction(()=>window.physics,null,{timeout:8000})
    const version=await page.evaluate(()=>window.physics)
    const events=await page.evaluate(()=>performance.getEntriesByType('resource')
      .filter(r=>r.name.endsWith('.wasm')).map(r=>[r.initiatorType,r.transferSize,r.encodedBodySize]))
    await ctx.close()
    console.log(browser.browserType().name(),version,mode,{transfers,replies,events})
    assert.equal(transfers,1)
  }
}finally{
  await browser.close()
  app.close()
  app.closeAllConnections()
}
