import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'

// The finished journey supplies a party, chimes and visited regions.
// Start at specific trailheads, then use the real inputs and motor.
const prior=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-concert.json')))
const save={...prior,found:prior.found.filter(id=>!id.startsWith('award/')),region:0,
  at:{x:1.25,z:26,yaw:0},lead:'frog',partner:'egg',inventory:['reed'],gear:['reed','','']}
await withGame(async page=>{
  await page.evaluate(controls)
  await page.locator('.begin').tap()
  const got=await page.evaluate(async()=>{
    const g=game,m=g.motor,h=g.input
    const {tick,press,hold,check}=v
    const note=()=>g.saveData.found.filter(key=>key.startsWith('award/'))
    const seen=note()
    const won=[]
    const expect=id=>{
      const key='award/'+id
      check(!seen.includes(key)&&note().includes(key),'Expected '+id+' after '+note()+' at '+m.position.toArray())
      won.push(id)
    }
    const absent=id=>check(!note().includes('award/'+id),'Too soon '+id)
    const close=()=>g.command('close')
    const map=()=>{g.pause('map');close()}
    const run=(x,z,t)=>{h.x=x;h.z=z;tick(t);v.stop()}
    const at=(x,z)=>{
      g.command('return')
      m.reset({x,z})
      g.camera.reset(0)
      g.party.place();tick(2)
    }
    check(!g.awards.pending.length&&seen.includes('award/home-flute'),'Prior stamps without notices')
    map();map()
    absent('play-map')
    run(1,0,8);run(-1,0,8);tick(20)
    map();map();absent('play-map');map();expect('play-map')
    const n=note().length
    map();map();map()
    check(note().length===n,'Duplicate stamp')
    g.ui.toast('先讓我講',3000)
    g.awards.present(1)
    check(document.getElementById('toast').textContent==='先讓我講','Interrupted a prompt')
    g.pause();g.command('gear:reed');g.command('wear:reed')
    absent('play-repeat')
    g.command('wear:reed')
    expect('play-repeat')
    g.command('menu')
    g.command('chimes')
    for(const k of [4,4,2,4,4])g.command('note:'+k)
    absent('play-dinner');g.command('note:4');expect('play-dinner')
    for(let i=6;i>=0;i--)g.command('note:'+i)
    expect('play-reverse')
    close()
    g.awards.present(.6)
    const text=document.getElementById('toast').textContent
    check(text.includes('我再確認一下')&&text.includes('＋3'),'Batching '+text)
    press('jump',4);g.pause();close();absent('play-gravity')
    tick(21);g.pause();close();expect('play-gravity')
    at(0,3)
    for(let i=0;i<32;i++){g.camera.orbit(.137,0);tick(1)}
    absent('field-turn')
    for(let i=0;i<18;i++){g.camera.orbit(.137,0);tick(1)}
    expect('field-turn')
    // Crossing the deck and entering the river halfway do not qualify.
    at(0,11);run(0,-1,155)
    absent('field-bridge')
    at(4.32,5);run(0,-1,80)
    absent('field-bridge')
    at(4.32,11.5)
    run(0,-1,153);expect('field-bridge')
    at(7,6)
    check(m.wet,'Entered river')
    press('jump',52);absent('field-rinse')
    press('jump',52);expect('field-rinse')
    at(1.25,26)
    g.party.select('lead','rabbit')
    const launch=m.position.clone()
    hold('jump');run(0,-1,29)
    hold('jump',false);tick(1)
    check(!m.grounded&&m.velocity.y<0&&launch.distanceTo(m.position)>2,'Turn over hillside')
    hold('jump')
    for(let i=0;i<59&&!m.grounded;i++){
      const gap=launch.z-m.position.z
      h.z=Math.max(-1,Math.min(1,(gap-.1*m.velocity.z)*3))
      tick(1)
    }
    hold('jump',false);v.stop();tick(8)
    expect('field-return')
    at(2,43);run(0,1,75);expect('field-edge')
    await g.travel.go(3)
    check(g.here===3,'Loaded city')
    g.party.select('lead','fish')
    g.motor.reset(v.point('deep1'));tick(2)
    press('skill',51)
    check(g.motor.diving,'Underwater')
    map();expect('play-float')
    await Promise.resolve()
    const stored=JSON.parse(localStorage.getItem(g.book.key))
    return {seen,won,stamps:note(),saved:stored.found.filter(k=>k.startsWith('award/')),text}
  })
  assert.equal(got.won.length,11)
  assert.deepEqual(got.saved,got.stamps)
  assert.equal(new Set(got.saved).size,got.saved.length)
  console.log('Award routes, carried and saved',got)
},{save})
