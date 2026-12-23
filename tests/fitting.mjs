import { withGame } from './harness.mjs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const party=['frog','egg','dog','powder']
const flags=['met','mill','well','echo','boss0','rescued0','post','chapter0','rematch']
const inventory=['reed','blade','ladle','shell','star','bell','scarf','straw','chef']
await withGame(async(page)=>{
  await page.evaluate(()=>{
    const g=game
    g.command('begin')
    g.pause()
    // Use the same stationary frame for all three renovation stages.
    g.elapsed=3.36
    g.ui.alert('')
    const original=g.tick
    g.tick=()=>{}
    window.resumeFitting=()=>{g.tick=original;requestAnimationFrame(original)}
  })
  const shot=async name=>{
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r(true))))
    await page.screenshot({path:resolve(process.env.SHOTS||'test-results/fitting',name+'.png'),animations:'disabled'})
  }
  const known=await page.evaluate(()=>game.motor.position.toArray())
  if(!process.env.GEAR_ONLY)for(const i of [0,1,2]){
    for(const rank of [0,3]){
      await page.evaluate(([i,k])=>{
        const g=game
        g.saveData.houses[i]=k;g.village.view.build(i);g.command('town:'+i)
      },[i,rank])
      await shot('site-'+i+'-'+rank)
    }
  }
  if(!process.env.SITES_ONLY)for(const [role,item] of [['frog','reed'],['frog','bell'],['frog','scarf'],['frog','blade'],['egg','chef'],['dog','straw'],['powder','ladle'],['powder','star']]){
    await page.evaluate(([role,item])=>{
      const g=game
      g.saveData.lead=role
      g.saveData.gear=role==='frog'?['reed','bell','scarf']:['ladle','shell','straw']
      g.command('gear:'+item)
    },[role,item])
    await shot(role+'-'+item)
  }
  assert.deepEqual(await page.evaluate(()=>game.motor.position.toArray()),known)
  console.log('Site and wardrobe preview left player at',known)
},{touch:true,viewport:{width:+process.env.WIDTH||844,height:+process.env.HEIGHT||390},save:{schema:4,started:true,flags,party,coins:632,inventory,
  settings:{quality:+process.env.QUALITY||0,reduced:true}}})
