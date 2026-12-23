import {withGame} from './harness.mjs'
import assert from 'node:assert/strict'

await withGame(async page=>{
  const result=await page.evaluate(()=>{
    const g=game
    const pad={id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:true,
      axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,pad]})
    const frame=()=>{g.input.frame(1/60);g.ui.controller(g.input.labels);g.input.end()}
    const text=id=>document.getElementById(id).textContent
    frame()
    const start=text('startKey')
    const bindings=['jump','dodge','attack','skill','partner','interact','fusion','attack',
      'map','menu','center','lock','up','down','left','right']
    for(const [i,key] of bindings.entries()){
      pad.buttons[i].pressed=true
      g.input.frame(1/60)
      if(!g.input.pressed(key)||!g.input.held(key))throw Error('Index '+i+' did not activate '+key)
      g.input.end()
      pad.buttons[i].pressed=false
      frame()
      if(g.input.held(key))throw Error('Stuck '+key)
    }
    g.command('settings')
    const settings=text('head')
    g.command('controls')
    const guide=text('padGuide')
    const scrollWidth=document.getElementById('content').scrollWidth
    const clientWidth=document.getElementById('content').clientWidth
    pad.id='Xbox Controller';frame()
    const generic=text('padGuide')
    pad.id='Joy-Con (L/R) Extended Gamepad';frame()
    const restored=text('padGuide')
    g.command('close')
    g.command('begin')
    const point=g.village.points.find(p=>p.enabled()&&p.root.visible)
    g.motor.position.copy(point.root.position)
    g.village.near(g.motor.position)
    const key=()=>document.querySelector('#interact .keycap')?.textContent
    const interact=key()
    const captions=()=>Object.fromEntries([...document.querySelectorAll('#actions [data-action]')].map(b=>[b.dataset.action,b.title.split(' · ').at(-1)]))
    const connected=captions()
    const menu=document.querySelector('#hud [data-do=menu]').dataset.padKey
    pad.connected=false;frame()
    return {start,settings,connected,keyboard:captions(),guide,scrollWidth,clientWidth,generic,restored,interact,menu,off:key(),
      clear:document.getElementById('startKey').hidden&&!document.querySelector('[data-pad-key]')}
  })
  assert.equal(result.start,'A')
  assert.deepEqual(result.connected,{jump:'A',dodge:'B',attack:'X',skill:'Y',partner:'L',fusion:'ZL'})
  assert.deepEqual(result.keyboard,{jump:'K',dodge:'L',attack:'J',skill:'Q',partner:'R',fusion:'G'})
  assert.match(result.settings,/Joy-Con · A 確認　B 返回/)
  for(const token of ['Joy-Con','A 跳躍','B 翻滾','X 或 ZR','Y 技能','L 同伴','ZL 合鳴','R 互動','− 地圖','+ 旅途'])assert.ok(result.guide.includes(token),token)
  assert.ok(result.scrollWidth<=result.clientWidth)
  assert.match(result.generic,/RB 互動/)
  assert.equal(result.guide,result.restored)
  assert.equal(result.interact,'R')
  assert.equal(result.menu,'+')
  assert.equal(result.off,'E')
  assert.ok(result.clear)
  console.log('Joy-Con labels, controller swap and disconnect passed')
},{touch:false,viewport:{width:568,height:320}})
