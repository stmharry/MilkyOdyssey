import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {withGame} from './harness.mjs'

// CHECKPOINTS contains voyage.mjs saves immediately after each chapter.
const {CHECKPOINTS}=process.env
assert.ok(CHECKPOINTS,'Set CHECKPOINTS to the voyage checkpoint directory')
const languages=[
  ['zh-TW','回聲試煉','委託與回憶'],
  ['en','Echo Trial','Quests & Memories'],
  ['zh-CN','回声试炼','委托与回忆'],
]
const saves=Array.from({length:7},(_,id)=>{
  const save=JSON.parse(readFileSync(resolve(CHECKPOINTS,'after-'+id+'.json'),'utf8'))
  assert.equal(save.region,id)
  assert.ok(save.flags.includes('chapter'+id))
  Object.assign(save.settings,{sound:false,reduced:true,quality:0})
  return save
})

const failures=[]
await withGame(async page=>{
  await page.evaluate(()=>game.command('begin'))
  for(const [id,save] of saves.entries()){
    // Reuse one browser. Resume each successive checkpoint through Travel,
    // then keep that exact world and point mounted for all three readings.
    if(id)await page.evaluate(async save=>{
      const {migrate}=await import('./src/game/save.ts')
      Object.assign(game.saveData,migrate(save))
      await game.travel.go(save.region,true)
    },save)
    assert.deepEqual(await page.evaluate(()=>[game.here,game.ui.mode]),[id,'playing'])
    const before=await page.evaluateHandle(()=>{
      const {world,village}=game,point=village.get(game.here?'seal':'echo')
      const {x,z}=point.root.position
      game.motor.reset({x,z:z+1.3})
      frameLogic(4)
      return {world,village,point}
    })
    const tap=(root,id)=>page.locator('#'+root+' [data-do="'+id+'"]').tap()
    let previous
    // The preceding chapter ends in the next chapter's starting language.
    for(const [lang,trial,quests] of id%2?[...languages].reverse():languages){
      if(previous){
        await tap('hud','menu')
        await tap('content','settings')
        await tap('content','language')
        await tap('content','locale:'+lang)
        // Proximity is checked by simulation, party labels by animation.
        await page.evaluate(()=>{game.command('close');frameLogic(3);renderFrame(1/60)})
      }
      const state=await page.evaluate(async({world,village,point})=>{
        const {places}=await import('./src/ui/atlas/layout.ts')
        const $=selector=>document.querySelector(selector)
        const labels={}
        function scan(name,selector='#head, #content'){
          labels[name]=[...document.querySelectorAll(selector)].flatMap(root=>[
            root.textContent,...[...root.querySelectorAll('[aria-label],[title],[data-label]')]
              .flatMap(el=>[el.getAttribute('aria-label'),el.getAttribute('title'),el.dataset.label])
          ]).join(' ')
        }
        scan('HUD','#hud')
        const prompt=$('#interact').hidden?'':$('#interact button')?.textContent.trim()
        const goal=village.objective.label,hud=$('#objective').textContent
        labels.points=Object.fromEntries(village.points.map(p=>[p.id,p.label]))
        labels.dew=game.dew.items.map(item=>item.label)
        if(world.region)labels.region=[world.region.points,world.region.secrets]
        game.command('menu')
        scan('menu')
        game.command('journal')
        scan('journal')
        const title=$('#head h2').textContent,entry=$('#questNotes .record p').textContent
        game.command('close')
        game.command('map')
        scan('map')
        const mapLang=$('.cartography').lang,mapGoal=$('.atlasNotes h3').textContent.trim()
        const sites=[...document.querySelectorAll('.atlasDial g[font-size] > text')]
          .map(el=>el.getAttribute('aria-label')??el.textContent).sort()
        const expected=places(world.region,true,true).map(([,,name])=>name).sort()
        game.command('close')
        if(!game.here){
          const {items,slots,projects,disciplines}=await import('./src/game/economy.ts')
          labels.shop={items,slots,projects,disciplines}
          for(const command of ['gear:blade','gear:wick','learn:1','town:2']){
            game.command(command)
            scan(command)
            game.command('close')
          }
        }
        const leaks=document.documentElement.lang!=='en'?[]:Object.entries(labels).flatMap(([name,value])=>{
          const match=JSON.stringify(value).match(/.{0,34}\p{Script=Han}.{0,34}/u)
          return match?[name+' '+match[0]]:[]
        })
        return {same:game.world===world&&game.village===village&&village.active===point,
          lang:document.documentElement.lang,prompt,label:point.label,goal,hud,title,entry,mapLang,mapGoal,sites,expected,leaks}
      },before)
      const check=(ok,msg)=>{if(!ok)failures.push(id+' '+lang+' '+msg)}
      check(state.same,'world or active interaction changed')
      check(state.lang===lang&&state.mapLang===lang,'document or map language')
      check(state.label===trial&&state.prompt?.endsWith(trial),'interaction '+state.prompt)
      check(state.goal&&state.hud.includes(state.goal),'HUD '+state.hud)
      check(state.title===quests&&state.entry.includes(state.goal),'journal '+state.entry)
      check(state.mapGoal===state.goal,'map objective '+state.mapGoal)
      check(state.sites.length&&JSON.stringify(state.sites)===JSON.stringify(state.expected),'map sites '+state.sites)
      if(previous){
        check(previous.goal!==state.goal,'unchanged goal '+state.goal)
        check(!state.sites.some(site=>previous.sites.includes(site)),'unchanged site '+state.sites)
      }
      for(const leak of state.leaks)check(false,leak)
      if(lang!=='en')check([state.goal,...state.sites].every(label=>/\p{Script=Han}/u.test(label)),'expected Chinese labels')
      previous=state
      console.log(id,lang,state.prompt,state.goal,state.sites.length,'sites')
    }
    await before.dispose()
  }
},{save:saves[0],locale:'zh-TW'})
assert.deepEqual(failures,[])
