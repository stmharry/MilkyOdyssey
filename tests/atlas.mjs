import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {resolve} from 'node:path'

const all=['met','bellStart','well','mill','echo','rescued0','post',...Array.from({length:7},(_,i)=>['boss'+i,'chapter'+i]).flat(),'r6/meal']
const regions=process.env.ZONES?.split(',').map(Number)??[0,1,2,3,4,5,6]
const poses=[
  [0,8,-1.18,.18,2.06],[-2,25,1.14,.12,1.6],[0,12,.64,-.045,2.1],
  [2,17,.31,.12,2.5],[0,20,-.15,.115,2],[-13,25,0,.13,2],[32,-3,.68,.19,3.1],
]
const viewport={width:Number(process.env.WIDTH)||844,height:Number(process.env.HEIGHT)||390}
const picture=async(page,name)=>{
  if(process.env.SHOTS)await page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),animations:'disabled'})
}
await withGame(async(page,shot)=>{
  await page.evaluate(async()=>{game.command('begin');await document.fonts.ready})
  for(const id of regions){
    const info=await page.evaluate(async([id,[x,z,yaw,pitch,t],render])=>{
      const g=game
      if(g.here!==id)await g.travel.go(id)
      if(g.here!==id||g.ui.mode!=='playing')throw Error('Travel failed '+id)
      g.motor.reset({x,z},yaw+Math.PI)
      g.camera.reset(yaw)
      g.camera.pitch=pitch
      g.party.place()
      g.elapsed=t-.016
      frameLogic(1)
      document.querySelector('#toast').hidden=true
      if(render)renderFrame(.016)
      const drawn=[]
      g.world.wildlife.root.traverseVisible(n=>{if(n.name)drawn.push(n.name)})
      const gl=g.display.renderer.getContext()
      return {places:drawn,gl:gl.getError(),shader:g.display.renderer.info.programs.filter(p=>p.diagnostics?.runnable===false).length}
    },[id,poses[id],!!process.env.SHOTS])
    assert.equal(info.gl,0);assert.equal(info.shader,0)
    await picture(page,'field-'+id)
    await page.evaluate(()=>game.command('map'))
    const map=await page.evaluate(()=>{
      const bounds=selector=>{
        const a=document.querySelector(selector).getBoundingClientRect()
        return [a.left,a.top,a.width,a.height].map(n=>+n.toFixed(1))
      }
      const content=document.querySelector('#content')
      return {dial:bounds('.atlasDial'),legend:bounds('.atlasNotes'),button:bounds('.atlasOpen'),
        label:document.querySelector('.atlasDial').getAttribute('aria-label'),overflow:content.scrollWidth-content.clientWidth,
        vertical:content.scrollHeight-content.clientHeight,body:[document.body.scrollWidth,document.body.scrollHeight]}
    })
    console.log('Map',id,info.places,JSON.stringify(map))
    await picture(page,'map-'+id)
    assert.ok(Math.abs(map.dial[2]-map.dial[3])<1)
    assert.ok(map.dial[2]>=175)
    assert.ok(map.overflow<=1)
    assert.deepEqual(map.body,[viewport.width,viewport.height])
    if(viewport.width>viewport.height){
      assert.ok(map.dial[0]+map.dial[2]<=map.legend[0])
      assert.ok(map.dial[1]>0&&map.dial[1]+map.dial[3]<=viewport.height)
    }
    await page.evaluate(()=>game.command('close'))
  }
},{viewport,save:{schema:6,started:true,visits:[0,1,2,3,4,5,6],party:['frog','dog','egg'],flags:all,lead:'frog',partner:'dog',settings:{sound:false,reduced:true,quality:1}}})
