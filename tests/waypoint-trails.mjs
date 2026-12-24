import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {jpegjs} from 'playwright-core/lib/utilsBundle'
import {withGame} from './harness.mjs'
import {safeArea} from './safe-area.mjs'

// Reproduce the first egg objective above the near bank. A normal WebKit
// page.screenshot() repainted the damaged area and missed the v0.9.10 bug.
// Check actual compositor frames while only the projected HUD is moving.
const save={schema:6,started:true,at:{x:1.81,z:19.52,yaw:.227},flags:[],found:['dew0/0'],coins:8,
  settings:{sound:false,quality:0}}
const standalone=process.env.TAB!=='1',scale=Number(process.env.DPR||2.61364)
const portrait={width:352,height:standalone?765:659},landscape={width:765,height:standalone?352:320}
const dir=process.env.SHOTS
if(dir)mkdirSync(dir,{recursive:true})
assert.notEqual(process.env.LOGIC_ONLY,'1','This test needs real WebGL drawing and compositor frames')
const decode=data=>jpegjs.decode(data,{useTArray:true,formatAsRGBA:false})

function compare(background,frame,viewport,boxes){
  const {width,height,data}=decode(frame)
  assert.equal(width,background.width)
  assert.equal(height,background.height)
  const sx=width/viewport.width,sy=height/viewport.height
  // Measure the path and its surroundings. Ignore independent updates to
  // controls well outside that path (e.g. buttons in the top-right corner).
  const path=boxes.map(b=>[(b.left-10)*sx,(b.top-10)*sy,(b.right+10)*sx,(b.bottom+10)*sy])
  const top=Math.max(0,Math.floor((Math.min(...boxes.map(b=>b.top))-10)*sy))
  const bottom=Math.min(height,Math.ceil((Math.max(...boxes.map(b=>b.bottom))+10)*sy))
  const clean=background.data
  let left=width,right=-1,first=height,last=-1,count=0
  for(let y=top;y<bottom;y++){
    for(let x=0,k=y*width*3;x<width;x++,k+=3){
      // Ignore JPEG ringing and small differences in tone mapping.
      if(Math.max(Math.abs(data[k]-clean[k]),Math.abs(data[k+1]-clean[k+1]),Math.abs(data[k+2]-clean[k+2]))<38)continue
      if(!path.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b))continue
      left=Math.min(left,x);right=Math.max(right,x)
      first=Math.min(first,y);last=y;count++
    }
  }
  if(!count)return {count,clean:true,span:0}
  const x=left/sx,y=first/sy,r=(right+1)/sx,b=(last+1)/sy
  // The recorder may skip or repeat frames. Even then, the changed pixels
  // must fit ONE recorded position, never the union of old and new boxes.
  const fits=boxes.some(box=>x>=box.left-3&&r<=box.right+3&&y>=box.top-3&&b<=box.bottom+3)
  return {count,clean:fits,span:+(r-x).toFixed(2),centre:+((r+x)*.5).toFixed(2),bounds:[left,first,right,last]}
}

await withGame(async(page,_,ctx)=>{
  const cdp=process.env.WEBKIT_BIN?null:await ctx.newCDPSession(page)
  await page.locator('.begin').tap()
  await page.evaluate(async()=>{
    await document.fonts.ready
    frameLogic(12)
    const g=game
    if(g.village.objective.point?.id!=='egg')throw Error('Expected the bridge objective')
    g.camera.reset(.227)
    g.camera.pitch=.518
    g.draw(.11)
  })
  async function run(name,viewport,pad){
    await page.setViewportSize(viewport)
    await safeArea(page,cdp,pad)
    const unit=await page.evaluate(async()=>{
      const g=game
      g.display.resize()
      g.camera.reset(.227)
      g.camera.pitch=.518
      g.saveData.settings.guides=false
      g.draw(1/60)
      await new Promise(requestAnimationFrame)
      return getComputedStyle(document.documentElement).getPropertyValue('--game-height').trim()
    })
    assert.equal(unit,standalone?'100vh':'100dvh')
    // Let the initial scene and opacity transitions finish before recording.
    await page.waitForTimeout(600)
    // Prime the recording surface once, before moving the camera.
    await page.screenshot()
    const frames=[]
    // Request native pixels. Some Chromium hosts limit this stream to CSS pixels.
    const even=n=>Math.ceil(n*scale/2)*2
    const size={width:even(viewport.width),height:even(viewport.height)}
    await page.screencast.start({size,quality:100,fps:60,onFrame:({data})=>{frames.push(data)}})
    let states
    try{
      states=await page.evaluate(async()=>{
        const g=game,c=g.camera,r=g.village,point=r.objective.point
        const w=document.getElementById('waypoint')
        const next=()=>new Promise(requestAnimationFrame)
        // Flush pending frames on damage-only recorders. The top corner is
        // outside the measured path. Keep the scene still during the pan.
        async function flush(){
          const dot=document.body.appendChild(document.createElement('div'))
          dot.style.cssText='position:fixed;top:0;left:0;width:4px;height:4px;z-index:100'
          for(let n=0;n<5;n++){
            dot.style.background=n%2?'white':'black'
            await next()
          }
          dot.remove()
          await next()
        }
        if(!w.hidden)throw Error('Expected a clean background')
        await flush()
        const log=[]
        let time=g.elapsed
        async function move(yaw,kind='pan'){
          await next()
          time+=1/30
          c.orbit(c.yaw-yaw,0)
          c.follow(1/30,g.motor,g.physics,undefined,false)
          r.guide(time)
          const box=w.getBoundingClientRect()
          const {left,top,right,bottom}=box
          log.push({kind,left,top,right,bottom,edge:w.classList.contains('edge'),
            label:w.hidden?'':w.innerText,scent:w.classList.contains('scent')})
        }
        g.saveData.settings.guides=true
        // 5 m throughout. Cross the bridge rapidly in both directions.
        for(let i=0;i<=16;i++)await move(.227+1.16*Math.abs(i/8-1))
        for(let i=0;i<=20;i++)await move(.824+.12*Math.abs(i/10-1),'slow')
        for(const yaw of [-.9,-1.4,2.7,3.1,.827])await move(yaw,'turn')
        r.active=point
        await move(.827,'arrive')
        r.active=undefined
        await move(.827,'return')
        const at=point.root.position.clone()
        for(const [dx,dz] of [[-9,-12],[3,-1],[102,-5],[-101,-3]]){
          at.copy(g.motor.position);at.x+=dx;at.z+=dz
          g.party.trace={id:'trail',position:at}
          time+=.2
          await move(.1,'scent')
        }
        g.party.trace=undefined
        await move(.227,'return')
        g.saveData.settings.guides=false
        await move(.227,'hidden')
        await flush()
        return log
      })
      await page.waitForTimeout(120)
    }finally{await page.screencast.stop()}
    assert.ok(frames.length,'No compositor frames')
    // The first buffer on WebKit can predate start(), including before resize.
    const background=decode(frames.splice(0,3).at(-1))
    const boxes=states.filter(m=>m.label)
    const readings=frames.map(data=>compare(background,data,viewport,boxes))
    const errors=readings.filter(m=>!m.clean)
    const span=Math.max(...readings.map(m=>m.span))
    const report={name,viewport,scale,unit,pad,capture:[background.width,background.height],states,readings}
    console.log(name,report.capture,'frames',readings.length,'extra fragments',errors.length,'widest change',span,'CSS px')
    if(dir){
      writeFileSync(join(dir,name+'.json'),JSON.stringify(report,null,2))
      for(const [i,data] of frames.entries())if(process.env.FRAMES||i===readings.findIndex(m=>m.span===span)){
        writeFileSync(join(dir,name+'-'+i+'.jpg'),data)
      }
    }
    assert.deepEqual(errors.slice(0,2),[],'Leftover pixels outside the moving marker')
    const centres=readings.filter(m=>m.count>80).map(m=>Math.round(m.centre))
    assert.ok(new Set(centres).size>=12,'Too few distinct views of the marker')
    assert.ok(Math.max(...centres)-Math.min(...centres)>viewport.width*.25,'Expected a visible pan')
    assert.equal(readings.at(-1).count,0,'Hidden marker left a trace')
    assert.ok(boxes.every(m=>m.left>=pad.left&&m.right<=viewport.width-pad.right&&m.top>=pad.top&&m.bottom<=viewport.height-pad.bottom))
    assert.ok(boxes.some(m=>m.edge)&&boxes.some(m=>!m.edge&&m.label==='5 m'))
    assert.deepEqual(states.filter(m=>m.kind==='return').map(m=>m.label),['5 m','5 m'])
    assert.deepEqual(states.filter(m=>m.kind==='arrive'||m.kind==='hidden').map(m=>m.label),['',''])
    const trail=boxes.filter(m=>m.scent)
    assert.deepEqual(trail.map(m=>m.label),['15 m','4 m','103 m','102 m'])
    assert.ok(trail[2].edge&&trail[2].right>=viewport.width-pad.right-4)
    assert.ok(trail[3].edge&&trail[3].left<=pad.left+4)
  }
  await run('portrait',portrait,{top:standalone?62:0,right:0,bottom:standalone?34:0,left:0})
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
  await page.setViewportSize(landscape)
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
  await run('landscape',landscape,{top:0,right:62,bottom:21,left:62})
},{save,locale:'zh-CN',scale,viewport:portrait,standalone})
