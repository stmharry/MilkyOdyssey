import {chromium,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

const url=process.env.DEV_URL||'http://localhost:5182/MilkyOdyssey/'
const folder=process.env.AUDIO_DIR
const browser=process.env.WEBKIT_BIN?
  await webkit.launch({executablePath:process.env.WEBKIT_BIN,headless:true}):
  await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true})
const errors=[]

function wav(name,bytes,rate){
  const data=Buffer.from(bytes,'base64'),header=Buffer.alloc(44)
  header.write('RIFF',0);header.writeUInt32LE(data.length+36,4)
  header.write('WAVEfmt ',8);header.writeUInt32LE(16,16)
  header.writeUInt16LE(1,20);header.writeUInt16LE(2,22)
  header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*4,28)
  header.writeUInt16LE(4,32);header.writeUInt16LE(16,34)
  header.write('data',36);header.writeUInt32LE(data.length,40)
  mkdirSync(folder,{recursive:true})
  writeFileSync(join(folder,name+'.wav'),Buffer.concat([header,data]))
}
try{
  const page=await browser.newPage({hasTouch:true})
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(14000)
  await page.route('**/__sound__',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><button>Play</button>'}))
  await page.goto(url+'__sound__')
  await page.evaluate(async()=>{
    const {graph,Soundscape}=await import('./src/engine/audio.ts')
    const {effect,greeting}=await import('./src/engine/sound/cues.ts')
    const {ring,song}=await import('./src/engine/sound/chimes.ts')
    const {score}=await import('./src/engine/sound/score.ts')
    const {patch}=await import('./src/engine/sound/synth.ts')
    const {footfall}=await import('./src/engine/sound/footfalls.ts')
    const s=window.soundscape=new Soundscape()
    s.scene(0,'title')
    s.play('chime')
    s.setVolume(.87,.68,.85)
    document.querySelector('button').onclick=()=>s.unlock()

    // Use the same compressor, reflections, instrument pools and output gains
    // as play. Advance the offline context in small blocks so the scheduler
    // frees completed notes in time for the next passage.
    window.perform=async({region,mood,duration,include,effects=false,mute=false})=>{
      const hz=44100
      const ctx=new OfflineAudioContext(2,Math.round(hz*duration),hz)
      const mix=graph(ctx),{synth}=mix
      mix.master.gain.setValueAtTime(mute?0:.87,0)
      if(!mute)mix.master.gain.setTargetAtTime(0,duration-.52,.09)
      synth.music.gain.value=.68
      synth.effects.gain.value=.85
      const surfaces=['grass','earth','stone','wood','water','sand','snow']
      const steps=mood==='footsteps'
      const bells=mood==='bells'
      const warnings=mood==='warnings',finish=mood==='starfall'
      // Five isolated signals, then a sweep, impact, echo and clean dodge
      // at their real offsets using the same compressor as gameplay.
      // Two isolated articulation checks, then a break and an actual
      // finishing strike. A hit lands 26 simulation frames after input.
      const woodland=mood==='woodland'
      const relics=mood==='keepsakes'
      const sequence=woodland?[
        [.41,'boards',-.27,.83,1.49],[.89,'boards',0,.83,1.729],[1.41,'boards',.27,.83,1.968],
        [2.51,'morning',0,.92],
      ]:relics?[
        [0,'sift',0,.68],[.91,'ferry',0,.68],[3.31,'seal',0,.57],
        [3.89,'boards',0,.79],[4.13,'boards',0,.61],[5.01,'boards',0,.79],[5.25,'boards',0,.61],
        [5.83,'clasp',0,.36],[6.29,'clasp',0,.46],[6.87,'midnight',0,.84],
      ]:finish?[
        [0,'drawStar',0,1],[.88,'starfall',.22,.94],
        [2.26,'break',-.17,.93],[2.71,'drawStar',0,1],[2.71+26/60,'starfall',-.11,.94],
      ]:[
        [0,'windArc',-.64,.97],[.7,'windLine',.65,.88],[1.4,'windWell',0,.97],
        [2.1,'windEcho',-.2,.97],[2.8,'evade',0,.93],
        [3.63,'windArc',.35,.97],[4.276,'evade',0,.93],[4.49,'heavy',.35,1],
        [4.49,'windEcho',.35,.97],[5.48,'evade',0,.93],[5.56,'perfect',0,1],
      ]
      const part=steps||bells||warnings||finish||relics||woodland?{eighth:.277}:score(region,mood)
      let step=0,cue=.025
      function schedule(through){
        if(warnings||finish||relics||woodland){
          while(step<sequence.length&&sequence[step][0]+.025<through){
            const [t,name,pan,gain,pitch]=sequence[step++]
            effect(name,patch(synth,'effects',t+.025,pan,gain,pitch))
          }
          return
        }
        if(bells){
          while(step<song.length&&cue<through){
            const [key,span]=song[step++]
            ring(patch(synth,'effects',cue),key)
            cue+=span
          }
          return
        }
        for(let t=.025+step*part.eighth;t<through;t=.025+step*part.eighth){
          if(steps){
            const surface=surfaces[Math.floor(step/5)]
            if(surface&&step%5<4)footfall(surface,6.3,step%5===3,step%2?1:-1,patch(synth,'effects',t))
          }else part.play(step,patch(synth,'music',t))
          if(effects){
            const note=patch(synth,'effects',t,0,.91)
            if(step===1)greeting('sigma',note)
            if(step%4===2)effect('heavy',note)
            if(step%4===3)effect('hit',note)
            if(step%8===4)effect('break',note)
            if(step%8===5)effect('perfect',note)
          }
          step++
        }
      }
      const quantum=8192/hz
      const blocks=[]
      for(let i=1;i*quantum<duration-.012;i++)blocks.push(ctx.suspend(i*quantum))
      schedule(quantum+.027)
      const promise=ctx.startRendering()
      for(const stop of blocks){
        await stop
        schedule(ctx.currentTime+quantum+.027)
        await ctx.resume()
      }
      const audio=await promise
      const l=audio.getChannelData(0),r=audio.getChannelData(1)
      let peak=0,sum=0,diff=0,clipped=0,tails=0
      const data=include?new Int16Array(l.length*2):null
      for(let i=0;i<l.length;i++){
        const a=l[i],b=r[i]
        const level=Math.max(Math.abs(a),Math.abs(b))
        if(!Number.isFinite(level))throw Error('Non-finite audio')
        if(i>l.length-200)tails=Math.max(tails,level)
        if(level>=1)clipped++
        peak=Math.max(peak,level)
        sum+=a*a+b*b
        diff+=(a-b)**2
        if(data){data[i*2]=Math.round(a*32767);data[i*2+1]=Math.round(b*32767)}
      }
      let wav
      if(data){
        let bin=''
        const view=new Uint8Array(data.buffer)
        for(let i=0;i<view.length;i+=8192)bin+=String.fromCharCode(...view.subarray(i,i+8192))
        wav=btoa(bin)
      }
      if(warnings||finish||relics||woodland)for(const [t,name,pan] of sequence.slice(0,relics?sequence.length:5)){
        let left=0,right=0
        for(let k=Math.floor(hz*t);k<hz*(t+.43);k++){left+=l[k]**2;right+=r[k]**2}
        if(Math.sqrt((left+right)/(.86*hz))<.001)throw Error('Silent '+name)
        if(Math.abs(pan)>.6&&(right-left)*pan<=0)throw Error('Reversed pan '+name)
      }
      if(steps)for(let i=0;i<surfaces.length;i++){
        const k=Math.round(.277*i*5*hz),end=k+Math.round(.277*4*hz)
        let power=0
        for(let j=k;j<end;j++)power+=l[j]**2+r[j]**2
        if(!(Math.sqrt(power/(end-k)/2)>.0005))throw new Error('Silent '+surfaces[i])
      }
      return {peak,rms:Math.sqrt(sum/(2*l.length)),side:Math.sqrt(diff/l.length),clipped,tails,hz,wav}
    }
  })
  await page.locator('button').tap()
  const state=mode=>page.waitForFunction(m=>soundscape.audio?.ctx.state===m,mode)
  await state('running')
  await page.evaluate(()=>{
    const s=soundscape
    s.ambience(.6,.5,.3,true)
    s.scene(4,'boss');s.play('slam');s.scene(4,'fury')
    s.play('hit');s.voice('frog')
    s.setVolume(.87,.68,.85)
    s.instrument(true);s.ring(3);s.instrument(false)
    s.pause(true)
  })
  await state('suspended')
  await page.evaluate(()=>{soundscape.pause(false);soundscape.pause(true);soundscape.pause(false)})
  await state('running')
  await page.evaluate(()=>soundscape.dispose())
  console.log('Touch unlock, chamber change, suspension, rapid pause/resume and disposal passed')
  const clips=[
    ...Array.from({length:7},(_,i)=>[i,'explore']),
    [0,'title'],[2,'story'],[3,'battle'],[6,'boss'],[6,'fury'],[6,'ending'],[0,'home'],[0,'night'],
    [6,'fury',true],[0,'title',false,true],
  ]
  const reel=process.env.WOODLAND_ONLY?[[1,'woodland']]:process.env.RELICS_ONLY?[[0,'keepsakes']]:process.env.FINISH_ONLY?[[0,'starfall']]:process.env.WARNINGS_ONLY?[[0,'warnings']]:process.env.BELLS_ONLY?[[0,'bells']]:process.env.STEPS_ONLY?[[0,'footsteps']]:[...clips,[0,'footsteps'],[0,'bells'],[0,'warnings'],[0,'starfall'],[0,'keepsakes'],[1,'woodland']]
  for(const [region,mood,effects=false,mute=false] of reel){
    const include=!!folder&&!mute&&!effects&&mood!=='story'&&mood!=='battle'
    const name=region+'-'+mood+(effects?'-hits':mute?'-mute':'')
    const duration=mood==='woodland'?4.31:mood==='keepsakes'?10.54:mood==='starfall'?4.6:mood==='warnings'?6.76:mood==='bells'?13.4:mood==='footsteps'?10.15:include?Number(process.env.LENGTH||12):mute?1.5:5.4
    const {wav:audio,...stats}=await page.evaluate(o=>perform(o),{region,mood,duration,effects,mute,include})
    const {peak,rms,side,clipped,hz}=stats
    console.log(name,'peak',peak.toFixed(4),'rms',rms.toFixed(4),'side',side.toFixed(4),'clipped',clipped)
    assert.equal(clipped,0,name)
    assert.ok(mute?peak===0:rms>.001&&side>.0001,name+' '+JSON.stringify(stats))
    if(include)wav(name,audio,hz)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
