import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

// CHECKPOINTS continues from the last door along the actual seven-chapter
// route. The smaller fixture checks the invitation with just three guests.
const folder=process.env.CHECKPOINTS
const roles='frog egg dog rooster trickster little powder mouse bean fish bottle veil rabbit cat soy tea sigma'.split(' ')
const n=Number(process.env.LIGHTS??16)
const first=folder?JSON.parse(readFileSync(join(folder,'after-lamps.json'),'utf8')):{
  schema:6,region:0,started:true,party:roles,partner:'dog',lead:'frog',
  flags:['met','well','bellStart','mill','echo','rescued0','r6/meal','post',...Array.from({length:7},(_,i)=>['chapter'+i,'boss'+i]).flat()],
  found:['boss0',...roles.slice(1,n+1).map(r=>'wish/'+r)],at:{x:0,z:10,yaw:0},
}
const key='milky-odyssey:journey'
const save={...first,settings:{...first.settings,reduced:process.env.STILL==='1',quality:1,sound:false}}
await withGame(async(page,shot)=>{
  await page.evaluate(controls)
  await page.locator('.begin').tap()
  await page.evaluate(walkHome=>{
    const g=game,r=g.village
    v.tick(42)
    v.check(r.objective.point?.id==='float','No invitation')
    if(walkHome)v.path([-29.3,-25.32],[-28.2,-22],[-27.22,-17],[-27.3,-12],[-26,-11],[-22,-11],[-16,-8],[-15,-12],[-11,-12],[-6.5,-10],[0,-4])
    v.walk([0,3.1],.25)
    v.check(r.active?.id==='float','Bridge invitation')
    window.lastCharm=g.saveData.gear[1]
    g.camera.reset(-1.1)
  },!!folder)
  await shot('bank')
  await page.evaluate(()=>{
    v.use('float',null)
    v.check(game.audio.mood==='night','No music on bridge')
    v.tick(65)
  })
  const cut=async(name,frames=80)=>{
    await page.evaluate(frames=>{game.director.next();v.tick(frames)},frames)
    if(name)await shot(name,.273)
  }
  await shot('nightfall',.36)
  await cut('count')
  await cut()
  await cut('brothers')
  await cut('paper')
  const choice=Number(process.env.CHOICE??1)
  await page.locator('.replies button').nth(choice).tap()
  await page.evaluate(()=>v.tick(50))
  await shot('reply')
  await cut()
  await cut('launch',37)
  await page.evaluate(()=>v.tick(88))
  await shot('drifting')
  if(n===16){
    await cut()
    await cut()
    await cut()
    await cut()
    await cut()
    await cut('there')
  }
  await cut('moon')
  const record=await page.evaluate(({key,n,choice})=>{
    const g=game,s=g.saveData
    v.talk()
    v.tick(20)
    v.check(g.audio.mood==='night','No night music after scene')
    v.check(!g.director.stage&&g.ui.mode==='playing','Cast on bridge')
    v.check(s.gear[1]===lastCharm,'Gift replaced the selected charm')
    v.check(s.flags.includes('wish'+choice)&&s.flags.includes('nightfall'),'Wish not recorded')
    v.check(s.inventory.includes('wick')===(n===16),'Wrong threshold')
    v.check(g.village.journal().includes('奶蛙的心願'),'Missing wish in journal')
    g.camera.reset(-1.18);g.camera.pitch=.16
    return JSON.parse(localStorage.getItem(key))
  },{key,n,choice})
  assert.ok(record.flags.includes('nightfall'))
  await shot('river')
  await page.evaluate(()=>{game.camera.reset(.63);game.camera.pitch=-.13;v.tick(96)})
  await shot('lights')
  if(n===16){
    await page.evaluate(()=>{
      const g=game
      g.command('menu');g.command('gear:wick')
      const row=document.querySelector('.wares')
      v.check(row.children.length===4&&row.scrollWidth<=row.clientWidth+1,'Wares overflow')
      v.check(!document.querySelector('[data-do="wear:wick"]').disabled,'Locked reward')
    })
    await shot('gift')
    await page.evaluate(()=>{
      const g=game
      g.command('wear:wick');g.command('close')
      v.check(g.saveData.gear[1]==='wick','Could not wear')
      v.check(!!g.hero.root.getObjectByName('gear.wick'),'No wearable')
      g.party.cooldown=4.25
      g.fight.perfect()
      v.check(g.party.cooldown===1.25,'Support did not return')
      g.fight.perfect()
      v.check(g.party.cooldown===1.25,'Reward duplicated within a dodge')
      v.tick(153)
      g.camera.reset(-.36);g.camera.pitch=.236
    })
    await shot('worn')
  }
  const result=await page.evaluate(({key,n,choice})=>{
    const g=game
    v.use('float',null);g.director.next(2)
    v.check(!!g.director.stage,'Did not replay')
    v.talk()
    v.tick(25)
    const s=g.saveData
    v.check(s.inventory.filter(i=>i==='wick').length===(n===16?1:0),'Duplicate reward')
    v.check(s.flags.filter(i=>/^wish[012]$/.test(i)).join()==='wish'+choice,'Overwrote wish')
    return JSON.parse(localStorage.getItem(key))
  },{key,n,choice})
  if(folder)writeFileSync(join(folder,'after-night.json'),JSON.stringify(result))
  await page.evaluate(()=>{
    const g=game
    v.use('float',1)
    v.check(!g.book.has('nightfall')&&g.audio.mood==='home','Still dark')
    v.tick(82)
    g.camera.reset(-1.18);g.camera.pitch=.16
    for(let i=0;i<14;i++)g.village.animate(g.elapsed,.25)
    v.check(g.world.air.evening.value<.01,'No sunlight')
  })
  await shot('morning')
  await page.evaluate(async()=>{
    const g=game
    v.use('float',1);v.tick(30)
    v.check(g.book.has('nightfall')&&g.audio.mood==='night','No evening')
    const former=g.world
    await g.travel.go(1)
    v.check(g.here===1&&g.world!==former&&g.world.air.evening.value===0,'Wrong forest lighting')
    await g.travel.go(0)
    v.tick(30)
    g.village.animate(g.elapsed,.16)
    v.check(g.world.air.evening.value===1&&g.audio.mood==='night','No night on return')
    const message=document.querySelector('#toast').innerText
    v.check(message.includes('銀河'),'Wrong night subtitle '+message)
  })
  await shot('return')
  await page.evaluate(()=>{
    const g=game
    g.command('title')
    g.village.animate(g.elapsed,.16)
    v.check(g.world.air.evening.value===0,'Evening leaked into the title')
    v.check(g.saveData.flags.includes('nightfall'),'Daylight persisted from title')
    g.command('begin')
    g.village.animate(g.elapsed,.16)
    v.check(g.world.air.evening.value===1,'Lost night on title resume')
  })
  console.log(n,'wishes, choice',choice,'kept after replay, daylight, second night and a trip to the forest.',result.gear)
},{save,viewport:{width:Number(process.env.WIDTH)||844,height:Number(process.env.HEIGHT)||390}})
