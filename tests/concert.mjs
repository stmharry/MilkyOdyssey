import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

// Start at the end of voyage.mjs. Use the travel menu and walk from each
// route entrance. No warps, attacks with injected damage or unlock flags.
const files=process.env.CHECKPOINTS,out=process.env.SHOTS
const reprise=!!process.env.REPRISE
const save=JSON.parse(readFileSync(join(files,reprise?'after-concert.json':'after-home.json'),'utf8'))
const first=Number(process.env.FIRST??0),last=Number(process.env.LAST??6)
const width=Number(process.env.WIDTH??812),height=Number(process.env.HEIGHT??375)
const routes=[
  [[0,8],[0,-4],[-3,-12]],
  [[0,24],[-7,21],[-10,16],[-9,11],[-6,6],[-6,-3],[-5,-7],[-9,-13]],
  [[-1,24],[10,22],[17,18],[17,11],[24,7],[22,0],[13,-4],[5,-5],[2,-10]],
  [[0,28],[7,25],[16,25],[24,19],[27,10],[29,4],[29,-5],[25,-10]],
  [[-2,27],[7,24],[13,23],[18,19],[20,12],[18,6],[20,0],[17,-5],[15,-13]],
  [[-1,22],[4,15],[4,7],[1,0],[-5,-6]],
  [[2,25],[0,18],[7,14],[10,9],[8,-2],[5,-10],[-4,-12],[-7,-7]],
]
assert.ok(save.flags.includes('r6/meal')&&save.visits.length===7)
if(out)mkdirSync(out,{recursive:true})
save.settings.quality=Number(process.env.QUALITY??1)
await withGame(async(page,shot,ctx)=>{
  const click=id=>page.locator('[data-do="'+id+'"]:visible').first().tap()
  const screen=async name=>{
    if(!out)return
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(document.querySelector('#overlay').getAnimations().map(a=>a.finished))})
    await page.screenshot({path:join(out,name+'.png'),animations:'disabled'})
  }
  const ride=async i=>{
    await page.evaluate(()=>v.tick(14))
    await click('menu');await click('routes')
    await click('ride:'+i)
    await page.waitForFunction(i=>game.ui.mode==='playing'&&game.here===i,i)
  }
  const fit=async()=>await page.evaluate(()=>{
    const pane=document.querySelector('#content'),b=pane.getBoundingClientRect()
    return [pane.scrollWidth-pane.clientWidth,pane.scrollHeight-pane.clientHeight,
      Math.round(Math.min(...[...pane.querySelectorAll('button')].map(x=>x.offsetWidth))),b.left,b.right]
  })
  await page.evaluate(controls)
  await page.locator('.begin').tap()
  await page.evaluate(()=>{
    v.tick(24)
    const g=game,play=g.audio.ring.bind(g.audio)
    const tone=g.audio.play.bind(g.audio)
    window.calls=[]
    g.audio.play=(id,...args)=>{if(id.startsWith('wind')||id==='evade')calls.push(id);tone(id,...args)}
    window.heard=[]
    window.loot=0
    const find=g.book.find.bind(g.book)
    g.book.find=(id,reward)=>{
      const taken=find(id,reward)
      if(taken&&/^(dew|crate|monster)/.test(id))loot+=reward
      return taken
    }
    g.audio.ring=k=>{heard.push(k);play(k)}
  })
  if(!reprise){
    await click('menu')
    await click('chimes')
    await click('note:4')
    assert.deepEqual(await page.evaluate(()=>heard),[])
    assert.equal(await page.locator('#concert').count(),0)
    await screen('unplayed')
    await page.keyboard.press('Escape')
    await click('close')
    for(let i=first;i<=last;i++){
      if(i)await ride(i)
      await page.evaluate(route=>{
        const g=game,where=g.here?'seal':'echo'
        v.tick(38);g.village.animate(g.elapsed,.1)
        v.path(...route);v.walk(where)
        if(!g.village.active&&g.fight.activeFight){v.skirmish();v.walk(where)}
        v.check(g.village.get(where).enabled(),'No challenge available')
        v.check(g.village.active?.id===where,'Seal not selected')
        v.use(where,0)
        v.check(!g.fight.boss&&!g.fight.trial,'Unexpected trial')
        calls.length=0
        v.tick(3)
        v.use(where,null)
        const choices=g.director.current?.choices
        v.check(choices?.length===(g.here?3:2),'Missing seal choices')
        if(g.here)v.check(choices[1].label==='挑戰回聲'&&choices[2].label==='重看信物','Seal order')
      },routes[i])
      if(i===1)await shot('offer')
      const initial=await page.evaluate(()=>{
        const g=game,f=g.fight,s=g.saveData
        g.director.next(1);v.talk()
        v.check(!!f.trial&&!!f.boss&&f.trial.region===g.here,'Not a rematch')
        const boss=f.boss
        v.check(!!boss.refrain===!!g.here,'Wrong warning type')
        let steps=0
        while(steps++<400&&!(boss.state==='wind'&&boss.delay<.49))v.tick(1)
        v.check(steps<401,'No first tell')
        v.check(calls.some(id=>/^wind(Arc|Well|Line)$/.test(id)),'Missing first attack cue')
        calls.length=0
        loot=0
        return {coins:s.coins,flags:s.flags,found:s.found.filter(k=>k.startsWith('boss')),hp:boss.max}
      })
      if(i===1||i===6)await shot('first'+i)
      const attack=await page.evaluate(()=>{
        const b=game.fight.boss
        if(!b.refrain)return b.attack
        const r=b.refrain
        v.tick(55)
        v.check(r.pending&&r.sign.mesh.visible,'No second tell')
        v.check(!b.warning.mesh.visible,'Tells overlap')
        v.check(calls.filter(id=>id==='windEcho').length===1,'Missing second attack cue')
        v.check(r.remaining>0&&r.remaining<r.span,'Wrong response clock')
        if(game.fight.incoming.zone)v.check(game.fight.incoming.zone===r.zone,'Stale primary cue')
        return r.work.strike.name
      })
      await shot('ring'+i,.27)
      const result=await page.evaluate(()=>{
        const g=game,f=g.fight,s=g.saveData,trial=f.trial,i=g.here
        const boss=f.boss
        const phase=v.skirmish(true)
        v.check(phase===2&&!boss.alive&&!boss.refrain?.pending,'Rematch victory')
        v.tick(195)
        v.check(!f.boss&&!f.trial&&!f.foes.includes(boss),'No teardown')
        v.check(g.ui.mode==='playing','Story changed')
        g.village.animate(g.elapsed,.05)
        v.check(g.village.get(i?'seal':'echo').root.visible,'Second rematch locked')
        return {coins:s.coins-loot,hurt:trial.hurt,result:trial.result,time:trial.ms,record:i?s.times['echo'+i]:s.fastest,
          flags:s.flags.filter(k=>k!=='rematch'),found:s.found.filter(k=>k.startsWith('boss'))}
      })
      assert.deepEqual(result.found,initial.found)
      assert.deepEqual(result.flags,initial.flags.filter(k=>k!=='rematch'))
      assert.equal(result.time,result.record)
      assert.equal(result.coins-initial.coins,60+i*8+(result.hurt?0:30)+(i===6&&!first?120:0))
      console.log('On foot',i,initial.hp,attack,result.result)
      if(i===2||i===6){
        await click('menu');await click('chimes')
        await screen('chimes'+i)
        assert.equal(await page.locator('.struck').count(),i+1-first)
        await page.keyboard.press('Escape');await click('close')
      }
    }
    if(first||last!==6)return
    await ride(0)
  }
  await page.evaluate(()=>{
    const g=game
    v.tick(32)
    const p=g.motor.position,a=v.point('chimes')
    g.camera.reset(Math.atan2(p.x-a.x,p.z-a.z))
    v.walk('chimes',2.2)
    v.check(g.village.active?.id==='chimes','Village wind chimes')
  })
  await page.evaluate(()=>{game.camera.reset(.46);v.tick(151)})
  await shot('stand',.52)
  await click('interact')
  if(!reprise)writeFileSync(join(files,'after-concert.json'),JSON.stringify(await page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))))
  assert.equal(await page.locator('#concert').count(),1)
  const [dx,dy,size,left,right]=await fit()
  console.log('Seven keys at',width,height,{dx,dy,size,left,right})
  assert.ok(dx<2&&dy<2&&size>=42&&left>=0&&right<=width)
  await screen('full')
  await page.evaluate(()=>{
    const pad={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    const tap=i=>{
      for(const down of [true,false]){
        const h=game.input
        pad.buttons[i].pressed=down
        h.frame(1/60);game.ui.navigate(h);h.end()
      }
    }
    heard.length=0
    tap(15);tap(15);tap(0)
    v.check(heard.length===1&&heard[0]===1,'D-pad and accept')
  })
  await page.evaluate(()=>{heard.length=0})
  await click('note:0')
  await page.keyboard.press('Digit7')
  await page.keyboard.press('Numpad5')
  assert.deepEqual(await page.evaluate(()=>heard),[0,6,4])
  await page.evaluate(()=>{heard.length=0})
  const pointer=await ctx.newCDPSession(page)
  const coords=await page.locator('[data-note]').evaluateAll(items=>items.map(k=>{
    const b=k.getBoundingClientRect()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id:1}
  }))
  for(const [i,pt] of coords.entries())await pointer.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[pt]})
  await pointer.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  assert.deepEqual(await page.evaluate(()=>heard),[0,1,2,3,4,5,6])
  await page.evaluate(()=>{heard.length=0})
  const concert=async()=>{
    await click('concert')
    await page.waitForFunction(()=>game.chimes.cursor>=0,undefined,{timeout:5000})
  }
  await concert()
  const music=await page.evaluate(()=>{
    const ch=game.chimes
    for(let i=0;i<180;i++)ch.frame(.09)
    return [ch.cursor,heard.slice()]
  })
  assert.equal(music[0],-1)
  assert.equal(music[1].length,18)
  assert.equal(new Set(music[1]).size,7)
  await concert()
  await click('concert')
  assert.equal(await page.evaluate(()=>game.chimes.cursor),-1)
  await concert()
  await click('note:2')
  assert.equal(await page.evaluate(()=>game.chimes.cursor),-1)
  await concert()
  await page.keyboard.press('Escape')
  assert.deepEqual(await page.evaluate(()=>[game.ui.mode,game.chimes.cursor,game.audio.playingChimes]),['playing',-1,false])
  const end=await page.evaluate(()=>JSON.parse(localStorage.getItem('milky-odyssey:journey')))
  assert.equal(end.trials,1)
  await page.reload()
  await page.waitForFunction(()=>window.game?.display)
  assert.deepEqual(await page.evaluate(()=>game.saveData.times),end.times)
  console.log('On-foot concert, region times, touch glide, melody, key activation, interruption, reloaded')
},{save,viewport:{width,height}})
