// Opt-in browser diagnostics. Keep wrappers out of normal cadence measurements.
// Use timestamps from the same performance timeline for inputs, GL calls and
// browser callbacks. Never query GPU state or force the command queue to drain.
export function observeFrames(){
  const events=[]
  const log=(type,details='',at=performance.now(),ms=0)=>events.push({type,details,t:Math.round(at*10)/10,ms:Math.round(ms*10)/10})
  const sources=new WeakMap(),programs=new WeakMap(),seen=new WeakSet()
  let id=0
  const rig=WebGL2RenderingContext.prototype
  for(const fn of ['shaderSource','attachShader','linkProgram','getUniformLocation','useProgram','texStorage2D','generateMipmap','bufferData','getProgramParameter','getActiveUniform']){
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
