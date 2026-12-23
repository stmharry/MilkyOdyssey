// Opt-in browser diagnostics. Keep wrappers out of normal cadence measurements.
// Use timestamps from the same performance timeline for inputs, GL calls and
// browser callbacks. Never query GPU state or force the command queue to drain.
export function observeFrames(){
  const events=[]
  const log=(type,details='',at=performance.now(),ms=0)=>events.push({type,details,t:Math.round(at*10)/10,ms:Math.round(ms*10)/10})
  const sources=new WeakMap(),programs=new WeakMap(),seen=new WeakSet()
  let id=0
  const rig=WebGL2RenderingContext.prototype
  for(const fn of ['shaderSource','attachShader','linkProgram','getUniformLocation','useProgram','texStorage2D','generateMipmap','bufferData','getProgramParameter','getActiveUniform',
    'getProgramInfoLog','getShaderInfoLog','checkFramebufferStatus','drawElementsInstanced','drawElements','drawArrays','texSubImage2D']){
    const original=rig[fn]
    rig[fn]=function(...args){
      const [target,arg]=args
      let detail=''
      if(fn==='shaderSource'){
        const kind=arg.includes('sampler2D brushes')?'brush':arg.includes('float printTime')?'tracks':arg.match(/#define SHADER_TYPE (\S+)/)?.[1]||'shader'
        sources.set(target,kind+':'+arg.length)
      }else if(fn==='attachShader'){
        programs.set(target,(programs.get(target)||String(++id))+' '+sources.get(arg))
      }else if(fn==='useProgram'&&target&&!seen.has(target)){
        seen.add(target);detail=programs.get(target)
      }else if(fn==='linkProgram')detail=programs.get(target)
      else if(fn==='texStorage2D')detail=args[3]+'×'+args[4]
      else if(fn==='bufferData'&&(arg?.byteLength||arg)>100000)detail=''+(arg.byteLength||arg)
      const t=performance.now()
      const result=Reflect.apply(original,this,args)
      const dt=performance.now()-t
      if(detail||dt>2)log(fn,detail||programs.get(target),t,dt)
      return result
    }
  }
  for(const key of ['keydown','keyup','pointerdown','pointerup'])addEventListener(key,e=>log(key,e.code||e.pointerType),true)
  const record=({name,startTime,duration})=>log('task',name,startTime,duration)
  if(PerformanceObserver.supportedEntryTypes.includes('longtask'))
    new PerformanceObserver(list=>list.getEntries().forEach(record)).observe({type:'longtask',buffered:true})
  const raf=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>raf(t=>{
    const start=performance.now()
    fn(t)
    const dt=performance.now()-start
    if(dt>11)log('animation callback',fn.name,start,dt)
  })
  window.frameEvents=events
}

export function collectFrames(){
  const ts=window.intervals.t
  const origin=ts[0]
  const frames=ts.slice(1).map((t,i)=>({at:Math.round(ts[i]-origin),ms:Math.round((t-ts[i])*10)/10}))
  return {
    origin,frames,
    events:window.frameEvents.map(e=>({...e,t:Math.round((e.t-origin)*10)/10})).sort((a,b)=>a.t-b.t),
  }
}

// A short opt-in Chrome trace across processes. Keep only slow spans' names
// and timing for diagnosis. Never persist browser arguments or a raw trace.
export async function pipelineCapture(browser){
  const cdp=await browser.newBrowserCDPSession()
  const events=[],names=new Map()
  let origin
  cdp.on('Tracing.dataCollected',({value})=>{
    for(const e of value){
      const thread=e.pid+'-'+e.tid
      if(e.name==='thread_name')names.set(thread,e.args.name)
      else if(e.name==='odyssey-begin')origin=e.ts
      else if(e.ph==='X'&&e.dur>1800)events.push({thread,at:e.ts,us:e.dur,label:e.name})
    }
  })
  await cdp.send('Tracing.start',{categories:'toplevel,gpu,cc,blink.user_timing,devtools.timeline,v8,disabled-by-default-gpu.service'})
  return async()=>{
    const finished=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve))
    await cdp.send('Tracing.end')
    await finished
    await cdp.detach()
    if(!origin)throw Error('No start mark in Chromium trace')
    return events.filter(e=>e.at>origin-300000).map(({thread,at,us,label})=>({
      thread:names.get(thread)||thread,t:Math.round((at-origin)/100)/10,ms:Math.round(us/100)/10,label,
    })).sort((a,b)=>a.t-b.t)
  }
}
