import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'

// The movement lesson is only shown before the first conversation.
// Its text needs to clear the hero, the objective and both thumb zones.
await withGame(async(page,shot,ctx)=>{
  const cdp=await ctx.newCDPSession(page)
  await page.evaluate(async()=>{
    await document.fonts.ready
    game.saveData.settings.reduced=true
    game.display.select(0)
    game.command('begin')
    game.camera.reset(0)
  })
  const sizes=[[320,568,0,0],[375,667,0,0],[352,765,62,34],[390,844,47,34],[768,1024,24,20],[390,414,0,18]]
  for(const [width,height,top,bottom] of sizes){
    await page.setViewportSize({width,height})
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:0,right:0,top,bottom}})
    const samples=await page.evaluate(()=>{
      const g=game
      g.display.resize()
      g.camera.reset(0)
      g.draw(0)
      const foot=g.motor.position.clone().project(g.display.camera)
      const head=g.motor.position.clone()
      head.y+=1.7
      head.project(g.display.camera)
      const y=p=>(1-p.y)*innerHeight/2
      const gap=(a,b)=>Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom)
      const samples=[]
      for(const rightStick of [false,true])for(const largeActions of [false,true]){
        Object.assign(g.saveData.settings,{largeActions,rightStick})
        g.configure()
        for(const time of [2,10]){
          g.played=time
          g.hints()
          const guide=document.querySelector('#guide')
          const r=guide.getBoundingClientRect()
          const near=[...document.querySelectorAll('#status,#hud .toolbar button,#stick,#actions button')]
            .map(b=>b.getBoundingClientRect()).filter(b=>b.height).map(box=>gap(r,box))
          samples.push({largeActions,rightStick,tip:guide.textContent,
            visible:r.height>0&&r.x>=0&&r.right<=innerWidth&&guide.scrollWidth<=guide.clientWidth+1,
            controls:Math.min(...near),hero:Math.max(r.top-y(foot),y(head)-r.bottom)})
        }
      }
      return samples
    })
    for(const s of samples)assert.ok(s.visible&&s.controls>=0&&s.hero>=0,width+'×'+height+' '+JSON.stringify(s))
    console.log(width,height,samples.length,'layouts, min gap',Math.min(...samples.map(s=>s.controls)),Math.min(...samples.map(s=>s.hero)))
    await shot('hint-'+width+'-'+height,0)
  }
},{viewport:{width:320,height:568}})
