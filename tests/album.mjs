import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

// Open the same character carousel after the seven-region journey. Capture
// the default selection state, including the actual art under the UI.
const data=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json')))
assert.equal(data.party.length,17)
const roles=process.argv.length>2?process.argv.slice(2):data.party
const folder=process.env.SHOTS
if(folder)mkdirSync(folder,{recursive:true})
data.settings={...data.settings,largeText:!!process.env.LARGE,reduced:true,sound:false,quality:1}
const width=process.env.TINY?568:844,height=process.env.TINY?320:390

await withGame(async(page)=>{
  await page.locator('.begin').tap()
  await page.locator('#hud [data-do=menu]').tap()
  await page.locator('#content [data-do=party]').tap()
  const original=await page.evaluate(()=>game.motor.position.toArray())
  await page.evaluate(async()=>{await document.fonts.ready})
  const clipped=[]
  for(const role of roles){
    await page.locator('.portraits [data-do="party:'+role+'"]').tap()
    const {actual,active,view,scene,x,y,left,right,top,bottom,gear}=await page.evaluate(orbit=>{
      const g=game,s=g.party.album.studio
      s.draw(g.display.renderer,.08,true)
      const actor=s.actor.root, cam=s.camera
      cam.updateMatrixWorld(true)
      let gear=0,left=1,right=-1,top=-1,bottom=1
      const v=actor.position.clone(),p=v.clone()
      const angles=Array.from({length:orbit?12:1},(_,i)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)])
      actor.traverse(o=>{
        if(o.name.startsWith('gear.'))gear++
        if(!o.isSkinnedMesh)return
        const geo=o.geometry
        const {start,count}=geo.drawRange
        for(const i of new Set(geo.index.array.subarray(start,start+count))){
          const {x,y,z}=o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld)
          for(const [c,sn] of angles){
            p.set(c*x+sn*z,y,c*z-sn*x).project(cam)
            left=Math.min(left,p.x);right=Math.max(right,p.x)
            top=Math.max(top,p.y);bottom=Math.min(bottom,p.y)
          }
        }
      })
      return {actual:g.party.album.role,active:document.querySelector('.portraits .current')?.dataset.do,
        view:g.ui.page,scene:g.ui.mode,gear,left,right,top,bottom,x:g.motor.position.x,y:g.motor.position.y}
    },!!process.env.ORBIT)
    assert.equal(actual,role)
    assert.equal(active,'party:'+role)
    assert.equal(view,'party')
    assert.equal(scene,'paused')
    assert.equal(gear,0)
    if(['fish','mouse','cat','rabbit'].includes(role)){
      const kit=page.locator('.fieldKit')
      // The whole target should be available without scrolling down
      // through a biography, even when the player chooses large text.
      const target=await kit.evaluate(node=>{
        const rect=node.getBoundingClientRect(),panel=node.closest('#content').getBoundingClientRect()
        return {fits:rect.top>=panel.top&&rect.bottom<=panel.bottom,hit:rect.height}
      })
      assert.ok(target.fits&&target.hit>=44,role+' field kit '+JSON.stringify(target))
    }
    assert.equal(x,original[0]);assert.equal(y,original[1])
    console.log(role,[left,right,top,bottom].map(n=>n.toFixed(3)).join(' '))
    if(folder)await page.screenshot({path:join(folder,role+'.png'),animations:'disabled'})
    if(!(left>-.99&&right<.025&&top<.98&&bottom>-.99&&top-bottom>.63))clipped.push(role)
  }
  assert.deepEqual(clipped,[],'Clipped or tiny '+clipped.join(', '))
},{save:data,viewport:{width,height}})
