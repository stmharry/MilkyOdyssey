import { withGame } from './harness.mjs'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const dir=resolve(process.env.SHOTS||'test-results/layout')
mkdirSync(dir,{recursive:true})
const hands=process.env.HANDS==='1'
const paired=hands||process.env.PAIR==='1'
const options=hands?[[false,false],[true,false],[true,true],[false,true]]:[[false,false]]
const sizes=[
  [320,568,0,0,0],[568,320,0,0,0],[667,375,0,0,0],[844,390,47,21,0],
  [390,844,0,34,47],[932,430,59,21,0],[1024,768,0,20,0],
  ...(hands?[[568,320,47,21,0],[740,360,8,25,0,57],[852,393,60,21,0,9],[360,800,0,24,26],[1366,720,0,0,0]]:[]),
]
function inside(name,r,w,h){
  assert.ok(r.x>=-.51&&r.y>=-.51&&r.right<=w+.51&&r.bottom<=h+.51,name+' '+w+'×'+h+' '+JSON.stringify(r))
}
function clear(area,a,b){
  assert.ok(a.x>=b.right||b.x>=a.right||a.y>=b.bottom||b.y>=a.bottom,area+' '+JSON.stringify([a,b]))
}
await withGame(async(page,_shot,ctx)=>{
  const cdp=await ctx.newCDPSession(page)
  const bounds=async id=>page.evaluate(id=>{
    const el=document.querySelector(id)
    if(!el)throw new Error(id)
    return el.getBoundingClientRect().toJSON()
  },id)
  await page.evaluate(async()=>{
    await document.fonts.ready
    game.display.select(1)
    game.saveData.settings.reduced=true
  })
  for(const [width,height,side,bottom,top,other=side] of sizes){
    await page.setViewportSize({width,height})
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:side,right:other,top,bottom}})
    await page.evaluate(()=>{
      if(game.ui.mode!=='title')game.command('title')
      game.display.resize()
    })
    const viewport=await page.evaluate(()=>[innerWidth,innerHeight,document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,document.querySelector('#game').getBoundingClientRect().toJSON()])
    assert.deepEqual(viewport.slice(0,4),[width,height,width,height])
    assert.equal(viewport[4].x,0);assert.equal(viewport[4].y,0)
    assert.equal(viewport[4].width,width);assert.equal(viewport[4].height,height)
    const title=await bounds('h1'),start=await bounds('.begin'),version=await bounds('.version')
    for(const [name,r] of Object.entries({title,start,version}))inside(name,r,width,height)
    clear('brand/start',title,start);clear('start/version',start,version)
    assert.ok(title.x>=side-1&&start.x>=side-1&&start.right<=width-other+1)
    if(!process.env.LOGIC_ONLY&&[320,568,390,844,932].includes(width)){
      await page.evaluate(()=>game.draw(.1))
      await page.screenshot({path:resolve(dir,'title-'+width+'.png'),animations:'disabled'})
    }
    await page.evaluate(()=>{
      const g=game
      g.command('begin');g.motor.reset({x:-9.7,z:-3.22})
      g.camera.reset(-2.225);g.village.near(g.motor.position);g.hints()
    })
    let normal
    for(const [rightStick,largeActions] of options){
      await page.evaluate(({rightStick,largeActions})=>{
        Object.assign(game.saveData.settings,{rightStick,largeActions})
        game.configure()
      },{rightStick,largeActions})
      const prompt=await bounds('#interact button')
      const status=await bounds('#status'),buttons=await bounds('#hud .toolbar')
      const stick=await bounds('#stick')
      for(const [name,r] of Object.entries({prompt,buttons,status,stick}))inside(name,r,width,height)
      assert.ok(status.x>=side-1&&status.y>=top-1&&buttons.right<=width-other+1)
      clear('status/toolbar',status,buttons)
      clear('thumb/interaction',stick,prompt)
      // Reserve the space even when no foe stands beside this prompt.
      if(paired)await page.evaluate(()=>{document.querySelector('[data-action=fusion]').hidden=false})
      const actions=await page.locator('#actions button:visible').evaluateAll(list=>list.map(el=>el.getBoundingClientRect().toJSON()))
      assert.ok(actions.length>=(paired?6:4))
      if(!largeActions)normal=actions[0].width
      else assert.ok(actions[0].width>normal,'button size did not increase at '+width)
      assert.equal(stick.x>width/2,rightStick)
      assert.ok(stick.x>=side-.51&&stick.right<=width-other+.51&&stick.bottom<=height-bottom+.51)
      assert.ok(prompt.x>=side-.51&&prompt.right<=width-other+.51&&prompt.bottom<=height-bottom+.51)
      if(paired){
        for(let i=0;i<actions.length;i++)for(const b of actions.slice(i+1)){
          const a=actions[i]
          const d=Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)
          assert.ok(d>=(a.width+b.width)*.5,'action circles overlap '+JSON.stringify([width,height,a,b]))
        }
      }
      for(const r of actions){
        inside('action',r,width,height)
        assert.ok(r.width>=44&&r.height>=44&&r.right<=width-other+.51&&r.bottom<=height-bottom+.51,JSON.stringify(r))
        clear('actions/interaction',r,prompt)
        clear('actions/stick',r,stick)
        assert.equal(r.x+r.width*.5<width/2,rightStick,JSON.stringify({width,height,side,other,r,rightStick}))
        assert.equal(await page.evaluate(({x,y,width,height})=>!!document.elementFromPoint(x+width/2,y+height/2)?.closest('[data-action]'),r),true)
      }
      if(!process.env.LOGIC_ONLY&&[320,568,390,844,932].includes(width)&&(!hands||rightStick&&largeActions)){
        await page.evaluate(()=>game.draw(.1))
        await page.screenshot({path:resolve(dir,'prompt-'+width+(hands?'-right-'+side:'')+'.png'),animations:'disabled'})
      }
    }
    console.log('Canvas, safe areas and controls',width,height,side,bottom,top,options.length,'layouts')
  }
},{viewport:{width:844,height:390},save:paired?{schema:2,started:true,flags:['met','well','bellStart']}:undefined})
