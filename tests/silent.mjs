import {route} from './route.mjs'
import {strict as assert} from 'node:assert'

// Bring the bells back out of order. A quiet bird should stay quiet,
// and a skip has to reach the question even without rendering a frame.
await route(1,async(page,shot)=>{
  const ink=await page.evaluate(()=>{
    const g=game,d=g.director,r=g.village
    const sounds=[],say=[]
    const play=g.audio.play.bind(g.audio),voice=g.audio.voice.bind(g.audio)
    g.audio.play=(cue,...args)=>{sounds.push(cue);play(cue,...args)}
    g.audio.voice=(role,...args)=>{say.push(role);voice(role,...args)}
    use('rooster',-2,-1)
    const original=r.get('rooster').root
    confirm(!original.visible&&d.current.silent&&d.mouth===0,'no second bird')
    const stand=()=>r.root.children.filter(o=>o.name==='林間 · rooster')
    confirm(stand().length===1)
    frameLogic(72);d.frame(.016)
    confirm(!say.length,'the call is missing')
    d.next();d.next()
    for(let i=0;i<121;i++){
      frameLogic(1)
      if(i%3===0)d.frame(.05)
    }
    confirm(sounds.filter(s=>s==='boards').length===3,'three taps without duplicate frame audio')
    d.next();frameLogic(59);d.frame(.81)
    finish()
    confirm(original.visible&&stand().length===0,'free the temporary stage')
    place('crown',0,2);slam()
    place('brook',1.37,1,.73);frameLogic(126)
    confirm(r.has('brook')&&r.has('crown')&&!r.has('hollow'))
    use('rooster',1,2);frameLogic(100);d.frame(.44)
    return {say,sounds:sounds.filter(s=>s==='boards')}
  })
  assert.deepEqual(ink.say,['frog'])
  await shot('two')
  const answer=await page.evaluate(()=>{
    finish()
    place('hollow',.6,2,-.27)
    hold('attack');frameLogic(45);hold('attack',false);frameLogic(49)
    use('rooster');frameLogic(12)
    game.input.tap('menu');frameLogic(1)
    confirm(game.director.current.choices?.length===2,'skip stops at choice')
    game.director.next(1);finish()
    confirm(game.village.has('forhim')&&!game.village.has('forhome'),'the mountain')
    confirm(!game.director.stage,'dispose from skip')
    const {party,coins}=game.saveData
    return {party,coins}
  })
  assert.deepEqual(answer.party,['frog','egg','dog','rooster'])
  console.log('No phantom calls, out-of-order bells, stage cleanup, three contacts, one decision',answer)
},{save:{settings:{sound:false,quality:0}}})
