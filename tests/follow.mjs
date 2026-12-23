import {withGame} from './harness.mjs'
import assert from 'node:assert/strict'

// Companion motion runs at display cadence, independently of the 60 Hz motor.
await withGame(async(page,shot)=>{
  await page.evaluate(()=>{
    const g=game
    g.command('begin')
    window.route=(fps,kind)=>{
      const {party,motor:m,camera:c,physics}=g
      const root=party.buddy.root,p=m.position,b=root.position
      m.reset({x:1.25,z:26})
      c.reset(0)
      const clear=physics.clearLength
      let time=0
      if(kind==='door'||kind==='alley'){
        // A grazing wall, a blocked shoulder, then open ground.
        physics.clearLength=(_,v,length)=>(v.x<-.5||kind==='alley'&&v.x>.5)&&time>.5&&time<2?
          Math.min(length,time<1?1.04+.04*Math.sin(time*49):.76):length
      }
      party.place()
      const last=b.clone()
      let hidden=0,peak=0,overlap=0,min=Infinity,mid=0
      for(let i=0;i<4*fps;i++){
        time=i/fps
        if(kind==='strafe'){
          g.input.x=time<.65?-1:time<1.6?1:time<2.6?-1:0
          if(i===2*fps)g.input.tap('dodge')
          frameLogic(60/fps)
        }
        if(kind==='orbit')c.yaw=4*Math.sin(time*2)
        if(kind==='reset'&&time>=1)c.yaw=Math.PI
        party.animate(1/fps)
        if(!root.visible)hidden++
        if(i===fps*1.5)mid=b.x-p.x
        peak=Math.max(peak,Math.hypot(last.x-b.x,last.z-b.z)*fps)
        last.copy(b)
        const x=b.x-p.x,z=b.z-p.z
        min=Math.min(min,Math.hypot(x,z))
        if(x*Math.sin(c.yaw)+z*Math.cos(c.yaw)>0&&Math.abs(x*Math.cos(c.yaw)-z*Math.sin(c.yaw))<.94)overlap++
      }
      physics.clearLength=clear
      return {fps,kind,hidden,mid:+mid.toFixed(2),peak:+peak.toFixed(2),overlap,min:+min.toFixed(2)}
    }
  })
  const results=await page.evaluate(()=>[60,30].flatMap(fps=>['strafe','orbit','reset','door','alley'].map(k=>route(fps,k))))
  console.table(results)
  for(const row of results){
    assert.equal(row.hidden,0,row.kind)
    assert.equal(row.overlap,0,row.kind+' blocked the player')
    assert.ok(row.min>=1.4,row.kind+' crossed the player')
    if(row.kind==='door')assert.ok(row.mid>1.4,'did not change shoulders')
    if(row.kind==='alley')assert.ok(Math.abs(row.mid)<.1,'did not move into single file')
    assert.ok(row.peak<18.1,row.kind+' skipped across the screen')
  }
  await page.evaluate(()=>{
    const g=game
    g.motor.reset({x:1.25,z:26})
    g.camera.reset(0)
    g.party.place()
    for(let i=0;i<60;i++)g.party.animate(1/60)
  })
  await shot('beside',1/60)
  await page.evaluate(()=>{
    const g=game
    g.input.x=-1
    for(let i=0;i<32;i++){
      if(i===20)g.input.tap('dodge')
      frameLogic(1)
      g.party.animate(1/60)
    }
    g.input.x=0
  })
  await shot('dodge',1/60)
},{viewport:process.env.TINY?{width:568,height:320}:{width:844,height:390},save:{schema:6,started:true,settings:{quality:1,largeText:!!process.env.TINY},flags:['met','well','bellStart','mill','echo','boss0']}})
