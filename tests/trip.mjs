import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'

// Real production assets, service worker and public input. Each test
// runs in its own browser profile with one resumable journey.
const base=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const version=JSON.parse(readFileSync('dist/build.json')).version
const key='milky-odyssey:journey'
export async function offlineTrip(first,play){
  const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
    await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
  try{
    const ctx=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,locale:'zh-TW'})
    const page=await ctx.newPage()
    const errors=[]
    // The host can add a same-origin Cloudflare page-view beacon. It tries to
    // report a navigation when the connection goes away. Keep it visible in
    // the log and check every game request independently of console logging.
    let offline=false
    const report=url=>offline&&new URL(base).hostname==='www.stmharry.io'&&
      /^https:\/\/www\.stmharry\.io\/cdn-cgi\/rum\??$/.test(url)
    page.on('requestfailed',r=>{
      if(report(r.url())&&r.method()==='POST'){
        console.log('Offline hosting beacon',r.url(),r.failure()?.errorText)
        return
      }
      errors.push([r.url(),r.failure()?.errorText])
    })
    page.on('console',m=>{
      if(m.type()!=='error')return
      if(report(m.location().url)&&m.text().startsWith('Failed to load resource:'))return
      console.warn('Browser error',m.location(),m.text().slice(0,260))
      errors.push(m.text().slice(0,260))
    })
    page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
    page.on('response',res=>{if(res.status()>=400)errors.push(res.url())})
    page.setDefaultTimeout(100000)
    await page.addInitScript(({key,first})=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(first))
    },{key,first})
    const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
    const tap=selector=>page.locator(selector).tap()
    const shot=async name=>{
      if(process.env.SHOTS)await page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),animations:'disabled'})
    }
    const enter=async()=>{
      await page.waitForSelector('#load',{state:'detached'})
      assert.ok((await page.locator('.version').innerText()).includes(version))
      assert.equal(await page.evaluate(()=>!!window.game?.simulate),false)
      await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
      await tap('.begin')
      await page.waitForSelector('#interact button')
      return page.locator('#interact button').innerText()
    }

    const step=async(selector)=>{
      // The scene dialogue has a short input guard after each cut.
      await page.evaluate(()=>new Promise(done=>{
        const start=performance.now()
        function frame(t){if(t-start>=195)done(true);else requestAnimationFrame(frame)}
        requestAnimationFrame(frame)
      }))
      await tap(selector)
    }
    await page.goto(base,{waitUntil:'domcontentloaded'})
    const prompt=await enter()
    offline=true
    await ctx.setOffline(true)
    await play({page,prompt,save,tap,step,enter,shot,version,base})
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
