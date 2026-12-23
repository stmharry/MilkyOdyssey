import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'
import {villageClear} from './route.mjs'

const save={schema:6,started:true,coins:633,region:1,at:{x:11.89,z:-29.063,yaw:1.57},visits:[0,1],
  flags:[...villageClear,'r1/heard','r1/hollow','r1/brook','r1/crown','r1/join-rooster','r1/forhim',
    'r1/soar','r1/exhibit','r1/sprung','r1/join-trickster','r1/class','r1/lesson'],
  party:['frog','egg','dog','rooster','trickster'],lead:'egg',partner:'trickster',bonds:{egg:1,dog:4},
  settings:{quality:1,sound:false,reduced:false}}
await withGame(async(page,shot)=>{
  await page.evaluate(()=>{game.command('begin')})
  await page.waitForFunction(()=>game.here===1&&!game.travel.busy)
  const resume=async()=>page.evaluate(()=>{
    const g=game
    frameLogic(4)
    if(g.village.active?.id!=='little')throw Error('Wrong point '+g.village.active?.id)
    g.command('interact')
    if(!g.director.stage||g.village.get('little').root.visible)throw Error('Scene double')
    for(let i=0;i<36;i++){frameLogic(1);g.director.frame(1/60)}
    return [g.director.current.say,g.saveData.coins,g.saveData.lead]
  })
  assert.deepEqual(await resume(),['我學得像不像？',633,'egg'])
  await shot('lesson')
  await page.evaluate(()=>{game.save()})
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game?.display)
  await page.waitForSelector('#load',{state:'detached'})
  await page.evaluate(()=>{
    game.display.sample=()=>false
    window.renderFrame=d=>game.draw(d)
    window.frameLogic=n=>{
      for(let i=0;i<n;i++){
        if(game.ui.mode==='playing')game.simulate(1/60)
        else if(game.ui.mode==='scene')game.director.tick(1/60)
        game.input.end()
      }
    }
    game.command('begin')
  })
  await page.waitForFunction(()=>game.here===1&&!game.travel.busy)
  assert.deepEqual(await resume(),['我學得像不像？',633,'egg'])
  await page.evaluate(()=>{
    const g=game
    for(let i=0;i<3;i++){g.director.next();frameLogic(90);g.director.frame(.2)}
    frameLogic(60)
  })
  await shot('shadow')
  const result=await page.evaluate(()=>{
    const g=game
    g.director.next()
    frameLogic(4)
    return [g.village.joined('little'),g.saveData.coins,g.saveData.lead,g.saveData.partner,
      g.village.root.children.some(n=>n.name==='林間 · little'),!!g.director.stage]
  })
  assert.deepEqual(result,[true,671,'egg','little',false,false])
  console.log('Resumed after the class, interrupted once, shadow reply and single recruitment passed',result)
},{save,viewport:{width:780,height:360}})
