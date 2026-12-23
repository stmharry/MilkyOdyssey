import { measureDraws } from './measure.mjs'
import { withGame } from './harness.mjs'
import { strict as assert } from 'node:assert'
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const dir = resolve(process.env.SHOTS || 'test-results/views')
mkdirSync(dir,{recursive:true})
const viewport = {width:Number(process.env.WIDTH)||844,height:Number(process.env.HEIGHT)||390}
const quality = Number(process.env.QUALITY??1)
const scale = Number(process.env.SCALE??1)
const save=process.env.SHOT_SAVE ? JSON.parse(readFileSync(process.env.SHOT_SAVE,'utf8')) : undefined
const requested = new Set(process.argv.slice(2))
const stats = []
// Positions in world metres. The first walks start at the saved spawn and
// use an actual controller. Fixed logic steps keep framing repeatable on a
// renderer that takes longer than a phone to draw each frame.
const shots=[
  ['title',null],
  ['overlook',{frames:0}],
  ['slope',{frames:96}],
  ['bank',{x:-3.6,z:10.26,yaw:-.86,pitch:.157}],
  ['bridge',{x:-.32,z:3.45,yaw:-.14}],
  ['mill',{x:5.14,z:-11.57,yaw:-1.334,pitch:-.135}],
  ['return',{x:-1.42,z:-7.14,yaw:Math.PI,pitch:.18}],
  ['lane',{x:-11.94,z:-12.47,yaw:-1.37,pitch:.084}],
  ['stream',{x:13.1,z:11.76,yaw:1.13,pitch:.22}],
  ['outlook',{x:14.1,z:18,yaw:.81,pitch:.16}],
  ['cliff',{x:-29.5,z:-19.2,yaw:-2.06,pitch:.17}],
  ['watcher',{x:6,z:13,yaw:.163,pitch:-.027}],
]
const details=[
  ['cottage',{x:-6.93,z:-5.58,yaw:.86,pitch:.096}],
  ['rear',{x:-13.15,z:-12.68,yaw:-2.622,pitch:.052}],
  ['market',{x:-4.92,z:-12.75,yaw:.18,pitch:.034}],
  ['courtyard',{x:1.52,z:-11.35,yaw:-.39,pitch:.055}],
  ['crossing',{x:.95,z:6.51,yaw:-.37,pitch:.19}],
  ['terrace',{x:8.11,z:-5.94,yaw:-.65,pitch:-.04}],
  ['gate',{x:10.55,z:-30.04,yaw:-.035,pitch:-.099}],
  ['shrine',{x:15.27,z:23.09,yaw:-1.124,pitch:.084}],
  ['falls',{x:-37.1,z:-2.836,yaw:1.335,pitch:-.061}],
  ['gorge',{x:-25.84,z:6.21,yaw:1.198,pitch:.083}],
  ['shore',{x:-14.26,z:-3.42,yaw:1.464,pitch:.085}],
  ['rapids',{x:-42.36,z:-4.987,yaw:1.44,pitch:-.27}],
  ['east',{x:32,z:2.52,yaw:-2.061,pitch:.059}],
  ['blossom',{x:-9.7,z:-3.22,yaw:-2.225,pitch:.128}],
  ['streambed',{x:8.8,z:6.07,yaw:1.26,pitch:.11}],
]
for(const shot of details)if(requested.has(shot[0]))shots.push(shot)
await withGame(async(page)=>{
  await page.evaluate(async quality=>{
    await document.fonts.ready
    game.display.select(quality)
    game.saveData.settings.reduced=true
  },quality)
  if(process.env.MEASURE)await page.evaluate(measureDraws)
  for(const [id,view] of shots){
    if(requested.size&&!requested.has(id))continue
    const report=await page.evaluate(async({id,view})=>{
      const g=game,d=g.display,gl=d.renderer.getContext(),cam=g.camera
      if(view){
        if(g.ui.mode==='title')g.command('begin')
        if('frames' in view){
          g.motor.reset(g.world.land.spawn)
          cam.reset()
          g.played=0;g.input.z=-1
          frameLogic(view.frames)
          g.input.z=0
        }else{
          const at=g.motor.physics.resume(view)
          if(at!==view)throw new Error('Blocked camera mark '+id+' at '+JSON.stringify(view)+' nearest '+JSON.stringify(at))
          g.motor.reset(view,view.yaw+Math.PI)
          g.played=23;cam.reset(view.yaw)
          if('pitch' in view)cam.pitch=view.pitch
        }
        g.village.frameAt=0 // restart the guide refresh when rewinding scene time
        g.village.near(g.motor.position)
        g.hints()
      }
      g.ui.alert('')
      document.querySelector('#toast').hidden=true
      if(!view){
        // Allow a few tenths of a second for the cover pose to settle.
        g.draw(.12);g.draw(.12)
      }
      const start=performance.now()
      const passes=[]
      window.measureFrame?.()
      for(let j=0;j<2;j++){
        g.elapsed=3.4+j*.07
        d.renderer.shadowMap.needsUpdate=true
        g.draw(.07)
        if(window.measureFrame)passes.push(measureFrame())
        await new Promise(requestAnimationFrame)
      }
      const end=performance.now(),data=d.renderer.info
      const ext=gl.getExtension('WEBGL_debug_renderer_info')
      const r=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
      const round=v=>v.toArray().map(x=>Math.round(100*x)/100)
      return {id,passes,player:round(g.motor.position),camera:round(d.camera.position),pitch:cam.pitch,yaw:cam.yaw,
        gl:r,canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],...data.render,...data.memory,
        programs:data.programs.length,submissionIntervalMs:Math.round((end-start)*.5)}
    },{id,view})
    assert.ok(report.player.every(Number.isFinite))
    assert.ok(report.triangles>2000)
    console.log(id,report.player.join(','),report.calls+' calls',report.triangles+' tris',report.submissionIntervalMs+' ms')
    stats.push(report)
    await page.screenshot({path:resolve(dir,id+'.png'),animations:'disabled'})
    if(id==='title')await page.evaluate(()=>{game.command('begin')})
  }
},{viewport,scale,save})
writeFileSync(resolve(dir,'metrics.json'),JSON.stringify({quality,viewport,scale,stats},null,2))
