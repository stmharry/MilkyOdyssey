import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const first=process.env.BASELINE==='1'
const out=process.env.SHOTS
const tiny=!!process.env.TINY
const large=!!process.env.LARGE
const dim=tiny?[568,320]:process.env.TALL?[390,844]:[844,390]
const [width,height]=dim
if(out)mkdirSync(out,{recursive:true})
const shots=[]
const leash=!!process.env.LEASH
const record=process.env.PICK?.split(',')
const settings={quality:1,sound:false,reduced:!process.env.MOTION,largeText:large}
const cast=['egg','dog']
await withGame(async(page,shot,context)=>{
  const cdp=await context.newCDPSession(page)
  if(tiny)await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:47,right:47,top:0,bottom:21}})
  await page.evaluate(async()=>{
    const g=game
    g.command('begin')
    await document.fonts.ready
    const c=g.display.camera,d=g.director
    window.setup=who=>{
      const guest=g.village.get(who)
      if(who==='dog'){
        for(const name of ['well','bellStart','mill','echo','boss0'])g.book.mark(name)
        g.village.refresh()
      }
      const {x,z}=guest.root.position
      g.motor.reset({x,z:z+(who==='egg'?2:2.26)})
      frameLogic(12)
      guest.use()
      if(!d.current||d.focus!==guest.root)throw Error('Wrong meeting')
      g.village.animate(g.elapsed,1)
    }
    // Project the crown, eyes, and the speaking edge of the mouth. The
    // hound’s chin is well forward of the root, even at rest.
    window.measure=()=>{
      const root=d.stage?(d.current.actor==='frog'?d.stage.frog.root:d.stage.partner.root):
        d.current.actor==='frog'&&d.current.shot!=='summit'?g.hero.root:d.focus
      const role=d.current.actor
      const marks={
        egg:[[1.62,0],[1.31,.49],[1.15,.62]],
        frog:[[2.3,.21],[2.115,.38],[1.92,.445]],
        dog:[[2.134,.486],[1.76,.847],[1.233,.932]],
      }
      const point=([y,z])=>{
        const player=role==='frog'&&!d.stage
        const p=root.position.clone().set(0,y,z).applyQuaternion(root.quaternion).add(player?g.motor.position:root.position)
        if(d.stage)root.parent.localToWorld(p)
        p.project(c)
        return [Math.round((p.x+1)*innerWidth*.5),Math.round((1-p.y)*innerHeight*.5)]
      }
      const rect=selector=>d.box.querySelector(selector).getBoundingClientRect()
      const panel=rect('.subtitles')
      const tag=d.box.querySelector('.speaker')
      const lines=tag.offsetHeight/parseFloat(getComputedStyle(tag).fontSize)
      const matte=parseFloat(getComputedStyle(d.box.querySelector('.cinema')).borderTopWidth)
      return {role,shot:d.current.shot,choice:!!d.current.choices,visible:root.visible,
        marks:marks[role]&&d.current.shot!=='summit'?marks[role].map(point):[],
        top:matte,bottom:Math.round(panel.top),rows:+lines.toFixed(2),view:+c.fov.toFixed(1)}
    }
  })
  for(const who of cast){
    await page.evaluate(who=>setup(who),who)
    for(let n=0;n<18;n++){
      const id=who+n
      const result=await page.evaluate(()=>{
        const g=game
        if(g.ui.mode!=='scene')return
        frameLogic(41,()=>g.director.frame(1/60))
        g.director.frame(0)
        return measure()
      })
      if(!result)break
      shots.push({id,...result})
      const capture=record?record.includes(id):['egg0','egg1','egg2','egg4','egg5','egg7','egg8','dog0','dog1','dog2','dog3','dog5','dog6','dog7'].includes(id)
      if(capture)await shot(id,.16)
      if(who==='dog'&&n===6){
        await page.evaluate(()=>{frameLogic(92,()=>game.director.frame(1/60));game.director.frame(0)})
        await shot('after')
      }
      await page.evaluate(idx=>game.director.next(idx),(who==='dog'?leash:!!process.env.STREAM)?1:0)
    }
  }
  const faces=shots.filter(s=>s.marks.length)
  const failed=faces.filter(s=>!s.visible||s.marks[0][1]<s.top+3||s.marks[2][1]>s.bottom-5)
  console.log('Faces',width,height,large,faces.map(s=>s.id+' '+s.marks[0][1]+'–'+s.marks[2][1]+'/'+s.bottom).join(', '))
  console.log('Clips',failed.map(s=>s.id))
  if(out)writeFileSync(resolve(out,'camera.json'),JSON.stringify(shots))
  assert.ok(faces.length>=9)
  if(!first&&width>=390)assert.deepEqual(shots.filter(s=>s.rows>1.8).map(s=>s.id),[],'single speaker line')
  if(!first)assert.deepEqual(failed,[])
  const flags=await page.evaluate(()=>game.saveData.flags)
  assert.equal(flags.includes('faucet'),!!process.env.STREAM)
  assert.ok(flags.includes('met')&&flags.includes('rescued0')&&flags.includes('kneel')===!leash)
},{viewport:{width,height},save:{started:true,settings,schema:6,found:['boss0','monster0/0','monster0/1','monster0/2']}})
