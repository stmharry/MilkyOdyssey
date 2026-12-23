import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame} from './harness.mjs'

// Use voyage.mjs's fifth-region checkpoint. Keep a real battle, input
// and renderer, but stage the opener and a one-hit guard for repeatability.
const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-5.json'),'utf8'))
Object.assign(save.settings,{quality:0,sound:false,rightStick:process.env.RIGHT_STICK==='1'})
const labels={
  en:['Dojo','Dream-Eater Orchid','Lock on','Skyfall Fist','Milky Rooster','Falling Seal','Finisher'],
  'zh-CN':['道场','噬梦魔兰','锁定','天坠拳','奶鸡','落印','终结'],
  'zh-TW':['道場','噬夢魔蘭','鎖定','天墜拳','奶雞','落印','終結'],
}
const locales=process.env.GAME_LOCALE?[process.env.GAME_LOCALE]:Object.keys(labels)
await withGame(async(page,shot)=>{
  const tap=selector=>page.locator(selector).tap()
  const menu=()=>tap('#hud [data-do=menu]')
  const back=()=>tap('#head button')
  const paint=async name=>{
    if(process.env.SHOTS)await shot(name,.18)
    else await page.evaluate(()=>renderFrame(.18))
    await page.evaluate(()=>document.fonts.ready.then(()=>{}))
  }
  await tap('.begin')
  await page.waitForFunction(()=>game.here===5&&game.ui.mode==='playing')
  await page.evaluate(()=>{
    frameLogic(24)
    game.party.select('partner','rooster')
    renderFrame(.16)
  })

  for(const locale of locales){
    const [dojo,boss,lock,skill,partner,cast,finish]=labels[locale]
    await menu()
    if(locale!==locales[0]){
      await tap('#content [data-do=settings]')
      await tap('#content [data-do=language]')
      await tap('#content [data-do="locale:'+locale+'"]')
      await back()
    }
    assert.equal(await page.locator('html').getAttribute('lang'),locale)
    await tap('#content [data-do=learn]')
    assert.ok((await page.locator('#head h2').innerText()).includes(dojo))
    await page.evaluate(()=>document.fonts.ready.then(()=>{}))
    await shot(locale+'-dojo')
    const school=await page.evaluate(()=>{
      const body=document.querySelector('#content')
      body.scrollTop=body.scrollHeight
      const note=body.querySelector('.try').getBoundingClientRect()
      return {overflow:body.scrollWidth-body.clientWidth,scroll:body.scrollTop,
        reached:note.bottom<=body.getBoundingClientRect().bottom+1}
    })
    assert.ok(school.reached&&school.overflow<=1,JSON.stringify(school))
    await shot(locale+'-techniques')
    await back()
    await back()

    await page.evaluate(()=>{
      const g=game,f=g.fight,{x,z}=f.arena.center
      g.motor.reset({x,z:z+3.12})
      g.motor.facing=Math.PI
      f.invite()
      g.director.skip()
      frameLogic(8)
      f.boss.windup('seal',g.motor.position)
      frameLogic(8)
    })
    await paint(locale+'-cast')
    assert.ok((await page.locator('#boss strong').innerText()).includes(boss))
    assert.ok((await page.locator('#call.threat:visible').innerText()).includes(cast))
    const key='#hud [data-do=lock]'
    assert.ok((await page.locator(key).getAttribute('aria-label')).includes(lock))
    assert.ok((await page.locator('[data-action=skill]').getAttribute('aria-label')).includes(skill))
    assert.equal(await page.locator('[data-action=partner]').getAttribute('data-label'),partner)
    await tap(key)
    assert.equal(await page.evaluate(()=>!!game.fight.lock),false)
    await tap(key)
    assert.equal(await page.evaluate(()=>game.fight.lock===game.fight.boss),true)

    await page.evaluate(()=>{game.fight.boss.guard=1})
    await tap('[data-action=skill]')
    const ready=await page.evaluate(()=>{
      const f=game.fight
      for(let i=0;i<90&&(f.active||!f.canFinish);i++)frameLogic(1)
      game.party.fusion.charge=100
      return f.canFinish&&f.skillTime>0&&!f.active
    })
    assert.ok(ready,'Skill should expose the guardian and start its cooldown')
    await paint(locale+'-finisher')
    const attack='[data-action=attack]'
    assert.equal(await page.locator(attack).getAttribute('data-remain'),finish)
    assert.ok((await page.locator('#signal:visible').innerText()).includes(finish))
    const hud=await page.evaluate(()=>{
      const get=id=>document.querySelector(id)
      const fist=get('[data-action=attack]'),title=get('#boss strong')
      const controls=[...document.querySelectorAll('#hud .toolbar button,#actions .action')]
        .filter(b=>b.offsetWidth)
      const boxes=controls.map(b=>b.getBoundingClientRect())
      const warning=get('#signal').getBoundingClientRect()
      return {
        overflow:fist.scrollWidth-fist.clientWidth,
        lines:Math.round(title.offsetHeight/parseFloat(getComputedStyle(title).lineHeight)),
        fit:boxes.every(b=>b.width>=38&&b.height>=38&&b.left>=0&&b.top>=0&&b.bottom<=innerHeight&&b.right<=innerWidth&&
          (b.bottom<=warning.top||b.left>=warning.right||b.right<=warning.left)),
        labels:controls.map(b=>b.getAttribute('aria-label')).join(' '),
      }
    })
    console.log(locale,school,hud)
    assert.ok(hud.overflow<=1&&hud.lines===1&&hud.fit)
    if(locale==='en')assert.doesNotMatch(hud.labels,/\p{Script=Han}/u)
    await tap(attack)
    assert.equal(await page.evaluate(()=>{frameLogic(2);return game.fight.active}),'finish')
    await page.evaluate(()=>{game.fight.clear();game.party.reset()})
  }
},{save,locale:locales[0],viewport:{width:568,height:320}})
