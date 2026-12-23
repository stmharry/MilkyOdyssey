// Compare identical turns on two development builds via DEV_URL.
// BASELINE=1 preserves measurements and pictures on the known-bad release.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {withGame} from './harness.mjs'

const out=process.env.SHOTS,wide=!!process.env.WIDE
const viewport=wide?{width:844,height:390}:{width:568,height:320}
// Set FAMILY=1 with the end-of-journey CHECKPOINTS to inspect all partners
// in the same shot. Only the roster is needed from that journey.
const family=process.env.FAMILY?JSON.parse(readFileSync(resolve(process.env.CHECKPOINTS,'after-home.json'))).party:undefined
if(family)assert.equal(family.length,17)
const save={schema:6,started:true,at:{x:-8.35,z:22.1,yaw:.7},
  party:family,lead:'frog',partner:'egg',
  found:['boss0','monster0/0','monster0/1','monster0/2'],flags:['met','well','bellStart','mill','echo','boss0'],
  settings:{sound:false,reduced:true,quality:wide?1:0,largeText:true,
    rightStick:!!process.env.RIGHT_STICK,largeActions:!!process.env.BIG_ACTIONS}}
if(out)mkdirSync(out,{recursive:true})
await withGame(async page=>{
  await page.evaluate(()=>{
    const g=game,pad={index:1,id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:true,
      axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[null,pad]})
    g.command('begin')
    const {camera,display,party,motor}=g,view=display.camera
    if(party.buddyId!=='egg'||g.here!==0)throw Error('Missing partner')
    const buttons=Array.from(document.querySelectorAll('#actions .action'),b=>b.getBoundingClientRect())
      .filter(r=>r.width).map(r=>({x:r.x+r.width/2,y:r.y+r.height/2,r:r.width/2}))
    if(buttons.length<4)throw Error('Missing touch controls')
    const draw=display.draw,mirror=g.world.mirror.render
    let paint=false
    display.draw=function(...args){if(paint)draw.apply(this,args)}
    g.world.mirror.render=function(...args){if(paint)mirror.apply(this,args)}
    // Measure the actual animated shell rather than using the root position
    // as its bottom edge. Include only vertices in the current LOD.
    function bounds(shell){
      const v=shell.position.clone()
      shell.updateMatrixWorld(true)
      let lo=1,hi=-1,left=1,right=-1
      shell.traverseVisible(o=>{
        if(!o.isSkinnedMesh)return
        const {index,drawRange:{start,count}}=o.geometry
        for(const i of new Set(index.array.subarray(start,start+count))){
          o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).project(view)
          lo=Math.min(lo,v.y);hi=Math.max(hi,v.y)
          left=Math.min(left,v.x);right=Math.max(right,v.x)
        }
      })
      if(lo>hi)throw Error('No shell in frame')
      return {bottom:(1-lo)*innerHeight/2,top:(1-hi)*innerHeight/2,left:(left+1)*innerWidth/2,right:(right+1)*innerWidth/2}
    }
    window.sampleTurn=(ms,reset,capture)=>{
      if(reset){
        motor.reset({x:-8.35,z:22.1});camera.reset(.7);party.place()
        g.accumulator=0
      }
      pad.axes[2]=reset?0:1
      paint=capture
      const sample=display.sample,raf=window.requestAnimationFrame
      try{
        display.sample=()=>true
        window.requestAnimationFrame=cb=>cb===g.tick?0:raf.call(window,cb)
        g.last=1;g.tick(1+ms)
      }finally{
        window.requestAnimationFrame=raf
        display.sample=sample
      }
      if(g.ui.mode!=='playing'||g.input.labels?.name!=='Joy-Con')throw Error('Unexpected controls')
      const shell=party.buddy.root
      const center=shell.position.clone()
      center.y+=.8*shell.scale.y
      const ndc=center.project(view)
      const base=motor.position.clone().project(view)
      const x=(1+ndc.x)*innerWidth/2,y=(1-ndc.y)*innerHeight/2
      const padGap=Math.min(...buttons.map(b=>Math.hypot(x-b.x,y-b.y)-b.r))
      return {yaw:camera.yaw,pitch:Math.asin(camera.direction.y),lens:camera.distance,
        lead:(1-base.y)*innerHeight/2,partner:y,padGap,...bounds(shell)}
    }
  })
  const data={}
  for(const [id,ms,n,poses] of [['smooth',1000/60,12,[2,4,6,9]],['slow',120,15,[1,12,13,14,15]]]){
    const frames=data[id]=[]
    for(let i=0;i<=n;i++){
      const capture=!!out&&poses.includes(i)
      const f=await page.evaluate(args=>sampleTurn(...args),[i?ms:100,!i,capture])
      frames.push(f)
      if(capture)await page.screenshot({path:resolve(out,id+'-'+i+'.png'),animations:'disabled'})
    }
    const peak=k=>+Math.max(...frames.map(f=>f[k])).toFixed(2)
    console.log(viewport.width,id,'lowest point in CSS pixels',{frog:peak('lead'),egg:peak('partner'),shell:peak('bottom'),
      closestButton:+Math.min(...frames.map(f=>f.padGap)).toFixed(2)})
  }
  for(const role of family??[]){
    const bounds=await page.evaluate(id=>{
      const g=game
      g.party.select('lead',id==='frog'?'egg':'frog')
      g.party.select('partner',id)
      if(g.party.buddyId!==id)throw Error('Expected '+id)
      g.clearEffects()
      sampleTurn(100,true,false)
      for(let i=0;i<3;i++)sampleTurn(1000/60,false,false)
      return sampleTurn(1000/60,false,true)
    },role)
    data[role]=[bounds]
    if(out)await page.screenshot({path:resolve(out,role+'.png'),animations:'disabled'})
  }
  if(out)writeFileSync(resolve(out,'projection.json'),JSON.stringify(data,null,2))
  if(!process.env.BASELINE)for(const [id,frames] of Object.entries(data))for(const [i,f] of frames.entries()){
    assert.ok(f.partner<viewport.height&&f.lead<viewport.height&&f.top>=0&&f.bottom<viewport.height&&
      f.left>=0&&f.right<viewport.width&&f.padGap>0,id+' '+i+' '+JSON.stringify(f))
  }
},{viewport,save})
