import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'

// On short portrait screens the progress meter and Set out overlap.
// Hold the real CSS fade midway so even slow renderers see the same tap.
const browser=process.env.WEBKIT_BIN?
  await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const url=process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/'
const frames=page=>page.evaluate(()=>new Promise(resolve=>{
  let n=0
  const next=()=>++n===4?resolve(true):requestAnimationFrame(next)
  requestAnimationFrame(next)
}))
try{
  for(const [reduced,restricted] of [[false,false],[true,false],[true,true]]){
    const page=await browser.newPage({viewport:{width:320,height:568},locale:'en-US',isMobile:true,hasTouch:true,
      reducedMotion:reduced?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(70000)
    await page.addInitScript(({reduced,restricted})=>{
      const pair=window.pair={index:1,id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:true,
        axes:[+reduced,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:reduced&&i===0}))}
      Object.defineProperty(navigator,'getGamepads',{value:()=>{
        if(restricted)throw new DOMException('Gamepad access disabled','SecurityError')
        return [null,pair]
      }})
      window.presses=[]
      addEventListener('click',event=>{
        const button=event.target.closest('button')
        if(button)presses.push(button.dataset.do)
      },true)
      addEventListener('DOMContentLoaded',()=>{
        const loader=document.getElementById('load')
        new MutationObserver((_,observer)=>{
          if(loader.style.opacity!=='0')return
          observer.disconnect()
          const fade=window.fade=loader.getAnimations().find(a=>a.transitionProperty==='opacity')
          if(fade){fade.pause();fade.currentTime=110}
          const meter=document.querySelector('#crossing i').getBoundingClientRect()
          const x=meter.x+meter.width/2,y=meter.y+meter.height/2
          const target=document.elementFromPoint(x,y)
          window.handoff={x,y,alpha:Number(getComputedStyle(loader).opacity),fading:!!fade,
            button:target?.closest('button')?.dataset.do,intercepted:loader.contains(target)}
        }).observe(loader,{attributes:true,attributeFilter:['style']})
      })
    },{reduced,restricted})
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.handoff)
    const hit=await page.evaluate(()=>handoff)
    console.log(browser.browserType().name(),{reduced,restricted,...hit})
    assert.equal(hit.fading,!reduced)
    let cdp
    if(!reduced){
      assert.ok(hit.alpha>.8)
      assert.ok(hit.intercepted,'Meter exposed '+hit.button+' while visible')
      await page.touchscreen.tap(hit.x,hit.y)
      await page.keyboard.down('Enter')
      await page.keyboard.press('Space')
      await page.keyboard.press('KeyJ')
      if(browser.browserType().name()==='chromium'){
        cdp=await page.context().newCDPSession(page)
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:hit.x,y:hit.y}]})
      }else{
        await page.mouse.move(hit.x,hit.y)
        await page.mouse.down()
      }
      await page.evaluate(()=>{pair.buttons[0].pressed=true;pair.axes[0]=1;fade.finish()})
    }
    await page.waitForSelector('#load',{state:'detached'})
    if(!reduced){
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await page.mouse.up()
      await page.keyboard.up('Enter')
    }
    await frames(page)
    const title=await page.evaluate(()=>({
      inert:document.getElementById('ui').inert,mode:document.getElementById('ui').dataset.mode,presses,
      saved:!!localStorage.getItem('milky-odyssey:journey'),drift:window.game?.input?.x??0,
    }))
    assert.deepEqual(title,{inert:false,mode:'title',presses:[],saved:false,drift:0})
    assert.ok(await page.locator('#cover .begin').isVisible())
    await page.evaluate(()=>{pair.buttons[0].pressed=false;pair.axes[0]=0})
    await frames(page)
    // The first intentional activation still works on each input path.
    if(reduced)await page.locator('#cover .begin').tap()
    else await page.evaluate(()=>{pair.buttons[0].pressed=true})
    await page.waitForSelector('#hud:not([hidden])')
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close()}
