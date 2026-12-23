import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'

const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined})
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true})
  const page=await ctx.newPage()
  // An isolated origin in a fresh profile. The image store is exercised
  // without rendering seven 3D worlds. shutter.mjs uses the full game.
  await page.goto(new URL('manifest.webmanifest',process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/').href)
  const run=await page.evaluate(async()=>{
    const {Prints}=await import('/MilkyOdyssey/src/photo/prints.ts')
    const a=new Prints(),b=new Prints(),fresh=new Prints()
    const print=i=>new Blob([new Uint8Array(61000).fill(i)],{type:'image/jpeg'})
    const see=async(s,i)=>{
      const p=await s.read(i)
      if(!p)return null
      return [p.type,p.size,new Uint8Array(await p.arrayBuffer()).at(-1)]
    }
    const empty=await see(a,0)
    const first=await a.keep(0,print(11))
    const race=await b.keep(0,print(20))
    const before=await see(b,0)
    const overwrite=await a.keep(0,print(33),true)
    const after=await see(fresh,0)
    const both=await Promise.all([a.keep(3,print(21)),b.keep(3,print(14))])
    return {empty,first,race,before,overwrite,after,both:both.sort()}
  })
  console.log(browser.browserType().name(),run)
  assert.deepEqual(run,{empty:null,first:'saved',race:'occupied',before:['image/jpeg',61000,11],
    overwrite:'saved',after:['image/jpeg',61000,33],both:['occupied','saved']})
}finally{await browser.close()}
