import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'

const ingredients=['doctor','root','sprig','dewfall','copper','green','gold','join-soy','twins','real','fake','join-tea','pollen']
const save={schema:6,started:true,region:5,visits:[0,1,2,3,4,5],party:['frog','egg','dog','soy','tea'],
  flags:['met','rescued0','chapter0','chapter1','chapter2','chapter3','chapter4',...ingredients.map(i=>'r5/'+i)],
  at:{x:-7,z:23,yaw:1.12},lead:'frog',partner:'tea',settings:{sound:false,reduced:true,quality:1}}
await withGame(async(page,shot)=>{
  const action=page.locator('#objective button[data-do=invite]')
  const state=()=>page.evaluate(()=>[game.saveData.lead,game.party.buddyId,game.village.objective.invite??'',game.ui.mode])
  const pending=['frog','tea','soy','playing'],done=['frog','soy','','playing']
  await page.evaluate(()=>game.command('begin'))
  await page.waitForFunction(()=>game.here===5&&!game.travel.busy)
  await page.evaluate(()=>frameLogic(12))
  assert.deepEqual(await state(),pending)
  const rect=await action.boundingBox()
  assert.ok(rect&&rect.height>=42&&rect.x>=0&&rect.x+rect.width<300)
  await shot('ask')
  await action.tap()
  assert.deepEqual(await state(),done)
  assert.equal(await action.count(),0)
  assert.ok((await page.locator('#objective').innerText()).includes('百味釜'))
  await shot('answer')
  await page.evaluate(()=>game.party.select('partner','tea'))
  assert.deepEqual(await state(),pending)
  await page.evaluate(()=>{
    const g=game,d=g.display
    const render=d.draw,reflect=g.world.mirror.render,sample=d.sample,raf=requestAnimationFrame
    d.draw=g.world.mirror.render=()=>{};d.sample=()=>true
    window.requestAnimationFrame=()=>0
    const act=()=>{
      const time=performance.now()
      g.last=time-17;g.tick(time)
    }
    try{
      g.fight.danger=1
      g.command('invite')
      if(g.party.buddyId!=='tea')throw Error('Invited in combat')
      g.fight.danger=0
      dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}))
      act()
      dispatchEvent(new KeyboardEvent('keyup',{code:'KeyT'}))
      if(g.party.buddyId!=='soy')throw Error('Keyboard')
      g.party.select('partner','tea')
      const pad={axes:[0,0,0,0],connected:true,buttons:Array.from({length:17},(_,i)=>({pressed:i===15}))}
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
      act()
      if(g.party.buddyId!=='soy')throw Error('D-pad')
    }finally{
      window.requestAnimationFrame=raf
      d.draw=render;d.sample=sample;g.world.mirror.render=reflect
      delete navigator.getGamepads
    }
  })
  assert.deepEqual(await state(),done)
  console.log('Invitation kept the lead, respected combat and accepted touch, keyboard and gamepad.',rect)
},{save,viewport:{width:812,height:375}})
