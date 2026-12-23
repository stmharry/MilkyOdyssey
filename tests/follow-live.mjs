import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import 'tsx/esm'
const {companionArt}=await import('../src/art/companions.ts')

// Exercise the public bundle without the debug API. Observe the egg's indexed
// draw in the main camera, excluding the shadow map and reflected view.
const eggGeometry=new Set()
const egg=companionArt('egg')
for(const distant of [true,false]){
  egg.detail?.(distant)
  egg.root.traverseVisible(node=>{if(node.isSkinnedMesh)eggGeometry.add(Math.min(node.geometry.drawRange.count,node.geometry.index.count))})
}
assert.ok(eggGeometry.size)
const build=JSON.parse(readFileSync('dist/build.json'))
const url=process.argv[2]||'http://localhost:4182/MilkyOdyssey/'
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
const browser=process.env.WEBKIT_BIN?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN}):
  await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({viewport:{width:568,height:320},locale:'zh-TW'})
  page.setDefaultTimeout(100000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.addInitScript(({counts,capture})=>{
    const pad=window.pair={index:1,connected:true,id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({value:0,pressed:false,touched:false}))}
    let frame
    window.log=[]
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{
      frame=undefined
      if(window.part){
        frame={part:window.part,draws:0,egg:[]}
        window.log.push(frame)
      }
      return [null,pad]
    }})
    const gl=WebGL2RenderingContext.prototype,draw=gl.drawElements
    gl.drawElements=function(...args){
      if(frame&&this.canvas.id==='game'){
        frame.draws++
        if(counts.includes(args[1])&&!this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)){
          const program=this.getParameter(this.CURRENT_PROGRAM)
          const read=name=>this.getUniform(program,this.getUniformLocation(program,name))
          const m=read('modelViewMatrix'),pr=read('projectionMatrix')
          if(m&&pr&&pr[11]===-1){
            const depth=-m[14]-.8*m[6]
            const probe={x:pr[0]*(m[12]+.8*m[4])/depth,y:pr[5]*(m[13]+.8*m[5])/depth,depth}
            // Preserve the strict probe and save enough to reconstruct the rest mesh offline.
            if(capture)Object.assign(probe,{count:args[1],offsetBytes:args[3],indexType:args[2],
              modelView:Array.from(m),projection:Array.from(pr),viewport:Array.from(this.getParameter(this.VIEWPORT))})
            frame.egg.push(probe)
          }
        }
      }
      return draw.apply(this,args)
    }
    localStorage.setItem('milky-odyssey:journey',JSON.stringify({schema:6,started:true,coins:207,
      at:{x:-2.8,z:25.67,yaw:0},found:['boss0','monster0/0','monster0/1','monster0/2'],
      flags:['met','well','bellStart','mill','echo','boss0'],settings:{sound:false,quality:0,reduced:true}}))
  },{counts:[...eggGeometry],capture:!!shots})
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'detached'})
  assert.ok((await page.locator('.version').innerText()).includes(build.version))
  assert.equal(await page.evaluate(()=>!!window.game?.simulate),false)
  await page.waitForFunction(()=>document.querySelector('#startKey')?.textContent.includes('A'))
  await page.evaluate(()=>Object.assign(pair.buttons[0],{pressed:true,value:1}))
  await page.waitForSelector('#hud:visible')
  await page.evaluate(()=>Object.assign(pair.buttons[0],{pressed:false,value:0}))
  // Left from this save runs directly into a tree beside the village trail.
  for(const [name,duration,x=0,z=0,turn=0,dodge=false] of [
    ['start',.3],['tree',.96,-1],['sidestep',.47,0,-1],
    ['roll',.3,1,0,0,true],['strafe',.58,1],['reverse',.58,-1],['dodge',.37,-1,0,0,true],
    ['swing',.72,0,0,1],['turn',1.25,0,0,1],['back',.7,0,0,-1],['stand',.24],
  ]){
    await page.evaluate(([name,seconds,x,z,axis,dodge])=>new Promise(done=>{
      Object.assign(pair.buttons[1],{pressed:dodge,value:+dodge})
      pair.axes=[x,z,axis,0]
      window.part=name
      let last,elapsed=0
      function next(t){
        if(last!==undefined)elapsed+=Math.min(.12,(t-last)/1000)
        last=t
        if(elapsed<seconds||!window.log.some(r=>r.part===name&&r.draws))return requestAnimationFrame(next)
        Object.assign(pair.buttons[1],{pressed:false,value:0})
        pair.axes=[0,0,0,0]
        window.part=undefined
        done()
      }
      requestAnimationFrame(next)
    }),[name,duration,x,z,turn,dodge])
    if(shots)await page.screenshot({path:resolve(shots,name+'.png'),animations:'disabled'})
  }
  const rows=await page.evaluate(()=>window.log.filter(f=>f.draws))
  if(shots)writeFileSync(resolve(shots,'frames.json'),JSON.stringify(rows))
  const missed=rows.filter(f=>!f.egg.length)
  const outside=rows.filter(f=>f.egg.some(e=>!Number.isFinite(e.x+e.y+e.depth)||e.depth<=0||Math.max(Math.abs(e.x),Math.abs(e.y))>1))
  console.log(url,build.id,'frames',rows.length,'no draw',missed.length,'offscreen',outside.length)
  console.log('Horizontal extent',Math.min(...rows.flatMap(r=>r.egg.map(e=>e.x))),Math.max(...rows.flatMap(r=>r.egg.map(e=>e.x))))
  assert.deepEqual(errors,[])
  assert.ok(rows.length>=50)
  assert.equal(missed.length,0)
  assert.equal(outside.length,0)
  assert.ok(rows.some(f=>f.egg.some(e=>e.x<-.08)))
  assert.ok(rows.some(f=>f.egg.some(e=>e.x>.08)),'walk did not yield a shoulder change')
}finally{await browser.close()}
