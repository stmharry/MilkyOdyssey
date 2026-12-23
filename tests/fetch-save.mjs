import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'

const first={schema:6,started:true,at:{x:-13.46,z:33.56,yaw:0},
  lead:'dog',partner:'egg',party:['frog','egg','dog'],bonds:{dog:48},
  flags:['met','well','bellStart','mill','echo','boss0','rescued0','chapter0','post'],
  found:['nose0/0','nose0/1','nose0/2'],coins:6,settings:{sound:false}}
await withGame(async page=>{
  const enter=async(reload=false)=>{
    if(reload){
      await page.reload()
      await page.waitForFunction(()=>window.game?.display)
      await page.evaluate(()=>game.display.sample=()=>false)
      await page.waitForSelector('#load',{state:'detached'})
    }
    await page.locator('.begin').tap()
    await page.evaluate(()=>{
      const g=game
      window.tick=(frames,until)=>{
        for(let i=0;i<frames&&g.ui.mode==='playing';i++){
          g.simulate(1/60);g.input.end()
          if(g.village.fetch.phase===until)break
        }
        return g.village.fetch.phase
      }
      window.visit=()=>{
        tick(2)
        if(g.village.active?.id!=='twig')throw Error('missing site')
        g.village.interact()
      }
      window.finish=index=>{
        for(let i=0;i<12&&g.director.current;i++)
          g.director.next(g.director.current.choices?index:-1)
      }
      window.read=()=>JSON.parse(localStorage.getItem('milky-odyssey:journey'))
    })
  }
  await enter()
  const refused=await page.evaluate(()=>{
    visit();finish(1)
    return [game.party.leadId,game.party.buddyId,tick(1)]
  })
  assert.deepEqual(refused,['dog','egg','rest'])
  const tracking=await page.evaluate(()=>{
    const g=game
    g.party.select('lead','frog');g.party.select('partner','dog')
    g.party.cast('dog',true)
    const first=g.party.trace?.id
    g.party.cast('dog',true)
    const second=g.party.trace?.id
    g.party.select('lead','dog');g.party.select('partner','egg')
    return [first,second]
  })
  assert.equal(tracking[0],'twig')
  assert.match(tracking[1],/^(dew|memory)/)
  const returned=await page.evaluate(()=>{
    const g=game
    visit();finish(0)
    const phase=tick(174)
    g.motor.reset({x:-13.68,z:26.92})
    const back=tick(2)
    g.motor.reset({x:-13.46,z:33.56})
    tick(2)
    g.input.tap('attack')
    const flight=tick(27)
    dispatchEvent(new PageTransitionEvent('pagehide'))
    return {phase,back,flight,save:read()}
  })
  assert.equal(returned.phase,'out')
  assert.equal(returned.back,'carry')
  assert.equal(returned.flight,'chase')
  assert.equal(returned.save.lead,'frog')
  assert.equal(returned.save.partner,'dog')
  assert.ok(returned.save.flags.includes('twigBack')&&!returned.save.flags.includes('fetch'))
  assert.equal(returned.save.coins,6)
  await enter(true)
  const paused=await page.evaluate(()=>{
    const g=game
    visit()
    const ready=tick(4)
    g.party.select('partner','egg')
    const lost=tick(2)
    g.party.select('partner','dog')
    visit();tick(2)
    g.input.tap('attack');tick(260)
    if(g.ui.mode!=='scene')throw Error('No reply')
    dispatchEvent(new PageTransitionEvent('pagehide'))
    return [ready,lost,read().coins]
  })
  assert.deepEqual(paused,['ready','rest',6])
  await enter(true)
  const reward=await page.evaluate(()=>{
    const g=game
    visit();tick(2)
    g.camera.yaw+=.467
    g.input.tap('attack');tick(255)
    finish(1)
    const missed=read()
    visit();tick(1)
    g.input.tap('attack');tick(220)
    const hit=read()
    tick(1)
    g.input.tap('attack');tick(220)
    const twice=read()
    tick(1)
    g.command('title')
    g.start()
    const resumed=tick(2)
    return [missed,hit,twice,resumed]
  })
  const [missed,hit,twice,resumed]=reward
  assert.ok(missed.flags.includes('fetch'))
  assert.deepEqual(missed.found,[...first.found,'award/home-scent','award/home-stick'])
  assert.equal(missed.coins,42)
  assert.equal(missed.bonds.dog,52)
  assert.equal(hit.coins,51)
  assert.equal(twice.coins,51)
  assert.deepEqual(twice.found,[...missed.found,'petal/0'])
  assert.equal(resumed,'rest')
  console.log('Opt out, party swap, in-flight and cutscene reloads, off-target story, once-only credit and title return passed')
},{save:first})
