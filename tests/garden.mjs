import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'

const file=name=>join(process.env.CHECKPOINTS,name+'.json')
const save=JSON.parse(readFileSync(file('garden-home'),'utf8'))
const key='milky-odyssey:journey'
assert.equal(save.found.filter(id=>/^dew[0-6]\/\d$/.test(id)).length,56)
const small=!!process.env.SMALL
save.settings.quality=Number(process.env.QUALITY??1)
save.settings.largeText=small
save.settings.reduced=!!process.env.REDUCED
const width=small?568:844,height=small?320:390
const visual=!!process.env.SHOTS
await withGame(async(page,shot)=>{
  await page.evaluate(controls)
  const tap=id=>page.locator('[data-do="'+id+'"]:visible').first().tap()
  const line=choice=>page.locator('[data-line="'+choice+'"]:visible').first().tap()
  const tick=n=>page.evaluate(n=>v.tick(n),n)
  const store=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  const mode=()=>page.evaluate(()=>game.ui.mode)
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.ui.mode==='playing')
  await page.evaluate(()=>{
    const g=game,{tick,path}=v
    window.rings=[]
    const ring=g.audio.ring.bind(g.audio)
    g.audio.ring=i=>{rings.push(i);ring(i)}
    tick(30)
    path([12,26],[16.22,25.94])
    g.camera.reset(-2.583)
  })
  await shot('breakfast')
  await page.evaluate(()=>{
    v.path([17.74,28.07],[20.23,29.49])
    game.camera.reset(-1.439)
  })
  await shot('spoons')
  await page.evaluate(()=>{
    const g=game
    v.path([23.32,29.43],[26.38,28.73],[29.54,27.47],[30.79,25.25])
    g.camera.reset(1.1)
  })
  await shot('entrance')
  const inspect=async id=>{
    const label=await page.evaluate(id=>{
      const {tick,walk,check}=v,g=game
      if(id==='spring')walk(id,1.71)
      else{
        const p=g.village.get(id).root,a=p.rotation.y
        walk([p.position.x+1.48*Math.sin(a),p.position.z+1.48*Math.cos(a)],.29)
        g.camera.reset(a)
      }
      tick(19)
      check(g.village.active?.id===id,'Unable to reach '+id)
      return g.village.active.label
    },id)
    if(id==='garden/0'||id==='garden/4'||id==='spring')await shot('at-'+id.split('/').pop())
    await tap('interact')
    await tick(21)
    assert.equal(await mode(),'scene')
    return label
  }
  for(let i=0;i<7;i++){
    const id='garden/'+i
    assert.match(await inspect(id),/澆灌/)
    if(!i){
      await shot('choice')
      await line(1)
      assert.equal(await mode(),'playing')
      assert.deepEqual((await store()).found,save.found)
      await tick(20)
      assert.match(await inspect(id),/澆灌/)
    }else if(i===2||i===6)await shot('bud-'+i)
    await line(0)
    const s=await store()
    assert.ok(s.found.includes(id))
    assert.equal(s.found.length,save.found.length+i+1)
    if(visual)for(const frame of [23,48,79,125]){
      await tick(frame===23?23:frame===48?25:frame===79?31:46)
      if(i===0||i===5||frame===125)await shot('pot-'+i+'-'+frame,.045)
      else await page.evaluate(()=>renderFrame(.045))
    }else{
      await tick(124)
      await page.evaluate(()=>renderFrame(.08))
    }
    await line(-1)
    assert.equal(await mode(),'playing')
    if(i===0){
      await tick(15)
      const previous=await store()
      assert.match(await inspect(id),/便條/)
      await line(-1)
      const now=await store()
      assert.deepEqual(now.found,previous.found)
      assert.deepEqual(now.bonds,previous.bonds)
      assert.equal(now.lastIncome,previous.lastIncome)
    }
    console.log('Flower',i,'watered',s.found.length)
  }
  assert.match(await inspect('spring'),/唱歌/)
  await page.evaluate(()=>{rings.length=0})
  for(let k=0;k<7;k++){
    await tick(k?28:2)
    if(visual&&[0,3,6].includes(k))await shot('round-'+k)
    else await page.evaluate(()=>renderFrame(.05))
  }
  assert.deepEqual(await page.evaluate(()=>rings),[0,2,4,3,1,5,6])
  await line(-1)
  await tick(42)
  await shot('eighth')
  await page.evaluate(()=>renderFrame(.02))
  assert.ok(await page.evaluate(()=>game.village.garden.well.bowl.visible))
  await line(-1)
  await tick(18)
  await tap('menu')
  await tap('journal')
  const note=page.locator('.record').filter({hasText:'七碗春天'}).first()
  assert.match(await note.textContent(),/7\/7/)
  await note.scrollIntoViewIfNeeded()
  await shot('record')
  await page.evaluate(()=>game.command('map'))
  await shot('map')
  assert.ok(await page.locator('.atlasDial').getByText('花圃').count())
  await page.evaluate(()=>game.command('town:0'))
  await shot('income')
  assert.match(await page.locator('.receipts').textContent(),/含花圃 7/)
  const finished=await store()
  assert.ok(finished.found.includes('garden/eighth'))
  assert.deepEqual(finished.kits,save.kits??[])
  assert.deepEqual(finished.gear,save.gear)
  assert.deepEqual(finished.party,save.party)
  assert.equal(finished.coins,save.coins)
  writeFileSync(file('in-bloom'),JSON.stringify(finished))
  console.log('Seven blooms, repeated note, interrupted choice, final song, journal, map and income passed.')
},{save,viewport:{width,height}})
