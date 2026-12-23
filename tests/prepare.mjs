import { withGame } from './harness.mjs'
import { strict as assert } from 'node:assert'

// Verify actual initial WebGL program handles. Avoid a mock renderer for this
// check. Distant visitors should still be lazy, their materials independent.
const save={
  schema:6,region:0,started:true,at:{x:.02,z:3.08,yaw:-1.12},
  lead:'frog',partner:'egg',party:['frog','egg','dog','rooster'],found:['wish/egg','wish/dog','wish/rooster'],
  flags:['met','well','bellStart','mill','echo','rescued0','chapter0','boss0','chapter1','r6/meal','nightfall','festival','wish1'],
}
await withGame(async page=>{
  const result=await page.evaluate(()=>{
    const g=game,d=g.display,r=d.renderer
    const compiled=o=>!!r.properties.get(o.material).currentProgram
    const table=g.village.get('table').root
    const steam=table.children.find(c=>c.material?.uniforms?.time)
    const mill=g.world.props.find(p=>p.root.name==='mill').root
    const swallow=g.world.wildlife.root.getObjectByName('swallow')
    const ready=[steam,mill.children[0],swallow,g.effects.root.children[0],g.trail.root]
    const lights=[]
    d.scene.traverseVisible(o=>{if(o.isPointLight)lights.push(o)})
    window.lamps=lights
    const facades=[mill.children[0],g.world.approach[0].children[0]]
    window.programs=facades.map(m=>[m.material,r.properties.get(m.material).currentProgram])
    return {
      ready:ready.map(compiled),lamps:lights.map(o=>o.intensity),
      untouched:!g.village.root.visible&&ready.every(o=>o.parent)&&!g.trail.root.visible&&
        !g.effects.root.children[0].visible&&!g.village.homes.some(h=>h.actor),
      linked:r.info.programs.length,
    }
  })
  assert.deepEqual(result.ready,[true,true,true,true,true])
  assert.deepEqual(result.lamps,[0,0])
  assert.equal(result.untouched,true)
  console.log('Prepared hidden table, windmill, swallow, brush and trail on the cover',result.linked)
  assert.equal(await page.evaluate(()=>{
    const {display:d,world,effects,trail}=game,r=d.renderer
    const roots=[...world.approach,effects.root,trail.root]
    const mask=()=>{
      const state=[r.getScissorTest(),r.shadowMap.needsUpdate,d.camera.layers.mask]
      d.scene.traverse(o=>state.push([o.visible,o.frustumCulled,o.layers.mask,
        o.geometry?.drawRange.start,String(o.geometry?.drawRange.count)]))
      return JSON.stringify(state)
    }
    const before=mask()
    const render=r.render,stop=new Error('interrupted'),tested=[]
    try{
      r.render=()=>{
        tested.push(r.getScissorTest()&&!r.shadowMap.needsUpdate)
        tested.push(roots.every(o=>o.visible)&&trail.root.geometry.drawRange.count===3)
        throw stop
      }
      d.prepare(roots)
    }catch(e){if(e!==stop)throw e}
    finally{r.render=render}
    return tested.length===2&&tested.every(Boolean)&&mask()===before
  }),true,'temporary masks, ranges and visibility must always be restored')
  await page.locator('.begin').tap()
  await page.evaluate(()=>{
    for(let i=0;i<4;i++){
      game.camera.reset(i*Math.PI/2)
      renderFrame(.03)
    }
  })
  assert.ok(await page.evaluate(()=>lamps.every(l=>l.intensity>0)&&
    programs.every(([m,id])=>id&&game.display.renderer.properties.get(m).currentProgram===id)),
  'the cover and restored festival must share a light count and program')
  assert.equal(await page.evaluate(()=>game.display.renderer.getContext().getError()),0)
},{save,viewport:{width:844,height:390}})
