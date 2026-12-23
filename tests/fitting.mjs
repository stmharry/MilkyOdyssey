import { withGame } from './harness.mjs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const party=['frog','egg','dog','powder','rooster','fish','mouse','cat','rabbit','veil','bean','little','trickster','soy','tea','bottle','sigma']
const roles=process.argv.slice(2)
assert.ok(roles.every(k=>party.includes(k)))
const flags=['met','mill','well','echo','boss0','rescued0','post','chapter0','rematch']
const inventory=['reed','blade','ladle','shell','star','bell','wick','scarf','straw','chef']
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
  if(roles.length){
    const checks=[]
    for(const role of roles)for(const item of (process.env.PIECES||'scarf straw chef star').split(' ')){
      const info=await page.evaluate(([role,item,compact])=>{
        const g=game
        if(g.party.leadId!==role)g.command('pick:lead:'+role)
        // Compare a scarf alone with a full loadout. Previewing an item
        // must leave the field actor untouched until we actually wear it.
        g.saveData.gear=item==='scarf'?['','','']:['reed','star','chef'].map(id=>id===item?'':id)
        g.party.costume()
        g.command('gear:'+item)
        const s=g.party.album.studio, a=s.actor.root, view=s.camera
        if(g.party.leadId!==role||s.role!==role||g.workshop.selected!==item)throw Error(role+' '+item+' selection')
        s.actor.detail?.(compact)
        s.draw(g.display.renderer,.1,true)
        if(!a.getObjectByName('gear.'+item)||g.party.lead.root.getObjectByName('gear.'+item))
          throw Error(role+' '+item+' preview')
        a.updateMatrixWorld(true)
        view.updateMatrixWorld(true)
        const p=a.position.clone()
        let l=1,r=-1,t=-1,b=1
        a.traverseVisible(o=>{
          if(!o.isMesh)return
          const {drawRange,index}=o.geometry
          const ids=new Set(index.array.subarray(drawRange.start,drawRange.start+drawRange.count))
          for(const i of ids){
            o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld).project(view)
            l=Math.min(l,p.x);r=Math.max(r,p.x)
            t=Math.max(t,p.y);b=Math.min(b,p.y)
          }
        })
        return [l,r,t,b].map(v=>+v.toFixed(3))
      },[role,item,!!process.env.COMPACT])
      const [l,r,t,b]=info
      if(!(l>-.99&&r<.025&&t<.98&&b>-.99&&t-b>.63))checks.push({role,item,info})
      await shot(role+'-'+item)
      const fitted=await page.evaluate(item=>{
        const g=game,preview=g.party.album.studio.actor.root
        g.command('wear:'+item)
        g.command('close')
        g.draw(1/60)
        const lead=g.party.lead.root
        if(g.ui.mode!=='playing'||!lead.visible||!lead.scale.equals(preview.scale))return false
        const [weapon]=g.saveData.gear
        if(weapon)for(const root of [preview,lead]){
          const grip=['palm.-1','hand.-1','wing.-1','paddle.-1'].map(n=>root.getObjectByName(n)).find(Boolean)
          const point=root.getObjectByName('gear.'+weapon).getWorldPosition(root.position.clone())
          if(grip.worldToLocal(point).length()>(['wing.-1','paddle.-1'].includes(grip.name)?.56:.22))return false
        }
        return g.saveData.gear.includes(item)&&g.saveData.gear.filter(Boolean).every(id=>{
          const field=lead.getObjectByName('gear.'+id),model=preview.getObjectByName('gear.'+id)
          return field?.visible&&model?.visible&&field.parent.name===model.parent.name
        })
      },item)
      assert.ok(fitted,role+' '+item+' field attachment')
    }
    assert.deepEqual(checks,[])
  }else if(!process.env.GEAR_ONLY)for(const i of [0,1,2]){
    for(const rank of [0,3]){
      await page.evaluate(([i,k])=>{
        const g=game
        g.saveData.houses[i]=k;g.village.view.build(i);g.command('town:'+i)
      },[i,rank])
      await shot('site-'+i+'-'+rank)
    }
  }
  if(!roles.length&&!process.env.SITES_ONLY)for(const [role,item] of [['frog','reed'],['frog','bell'],['frog','scarf'],['frog','blade'],['egg','chef'],['dog','straw'],['powder','ladle'],['powder','star']]){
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
  settings:{quality:+process.env.QUALITY||0,reduced:true,largeText:!!process.env.LARGE}}})
