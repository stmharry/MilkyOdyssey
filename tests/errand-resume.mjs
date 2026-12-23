import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import test from 'node:test'
import {withGame} from './harness.mjs'
import {controls} from './overland.mjs'

// CHECKPOINTS from voyage.mjs. Run with LOGIC_ONLY=1 on the dev server.
function checkpoint(region){
  const save=JSON.parse(readFileSync(resolve(process.env.CHECKPOINTS,'after-'+region+'.json')))
  Object.assign(save.settings,{quality:0,sound:false})
  return save
}
async function begin(page,region){
  await page.evaluate(()=>game.command('begin'))
  await page.waitForFunction(id=>game.here===id&&!game.travel.busy&&game.ui.mode==='playing',region)
  assert.equal(await page.evaluate(()=>document.documentElement.lang),process.env.GAME_LOCALE??'zh-TW')
}

const choices=[
  {region:2,point:'mouse',x:-9,z:-14,chosen:'r2/shared',other:'r2/paid',done:'r2/join-mouse',payment:30,reward:38},
  {region:4,point:'letter',x:-22,z:-19,chosen:'r4/awake',other:'r4/table',done:'r4/post',payment:0,reward:39},
]
for(const choice of choices)test(choice.point+' keeps the first decision across a reload during the reply',async()=>{
  const {region,point,x,z,chosen,other,done,payment,reward}=choice
  const save=checkpoint(region)
  save.at={x,z,yaw:0}
  const remove=[chosen,other,done,'boss'+region,'chapter'+region]
  if(region===2){
    remove.push('r2/race','r2/swift','r2/join-bean')
    save.party=save.party.filter(id=>id!=='mouse'&&id!=='bean')
    save.partner='powder'
  }
  save.flags=save.flags.filter(k=>!remove.includes(k))
  save.found=save.found.filter(k=>k!=='boss'+region&&(region!==4||k!=='award/field-mail'))

  await withGame(async page=>{
    const check=(state,finished)=>{
      assert.deepEqual(state.flags.filter(k=>k===chosen||k===other),[chosen])
      assert.equal(state.flags.filter(k=>k===done).length,Number(finished))
      assert.equal(state.coins,save.coins+payment+(finished?reward:0))
      if(region===2)assert.equal(state.party.includes('mouse'),finished)
    }
    const interact=async resume=>page.evaluate(({point,resume})=>{
      const r=game.village,d=game.director
      r.near(game.motor.position)
      if(r.active?.id!==point)throw Error('Not in range of '+point)
      game.command('interact')
      if(!d.current)throw Error('No dialogue at '+point)
      const first=d.current.say
      let decisions=0
      for(let i=0;i<30&&d.current;i++){
        if(d.current.choices){
          decisions++
          // Try the opposite reply if the game erroneously offers it again.
          d.next(resume?1:0)
          if(!resume)break
        }else d.next()
      }
      return {decisions,mode:game.ui.mode,state:game.saveData,first,reply:d.current?.say}
    },{point,resume})
    await begin(page,region)
    const expected=await page.evaluate(async region=>{
      if(region===2){
        const {t}=await import('./src/i18n/desert.ts')
        return {reply:t('giftTaxId'),resumed:t('mouseSplitSaved')}
      }
      const {t}=await import('./src/i18n/snow.ts')
      return {reply:t('awakeReply'),resumed:t('yakWithCard')}
    },region)
    const reply=await interact(false)
    assert.equal(reply.decisions,1)
    assert.equal(reply.mode,'scene')
    assert.equal(reply.reply,expected.reply)
    check(reply.state,false)

    // Let pagehide write the half-finished conversation. No manual save.
    await page.reload({waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.game?.display)
    await page.evaluate(()=>{game.display.sample=()=>false})
    check(await page.evaluate(()=>game.saveData),false)
    await begin(page,region)
    const resumed=await interact(true)
    assert.equal(resumed.first,expected.resumed)
    check(resumed.state,true)
    assert.equal(resumed.decisions,0)
    assert.equal(resumed.mode,'playing')
    check(await page.evaluate(()=>JSON.parse(localStorage.getItem(game.book.key))),true)
  },{save})
})

test('the third stamp survives leaving before the yak finishes its reaction',async()=>{
  const save=checkpoint(4)
  save.at={x:0,z:32,yaw:0}
  assert.ok(save.flags.includes('chapter4')&&!save.flags.includes('r4/delivered'))
  await withGame(async page=>{
    await begin(page,4)
    await page.evaluate(controls)
    const caught=await page.evaluate(async()=>{
      const {t}=await import('./src/i18n/snow.ts')
      const g=game,r=g.village
      const until=(key,n)=>{
        const text=t('stampProgress',{prompt:t(key),n})
        for(let i=0;i<300&&r.objective.label!==text;i++)v.tick(1)
        v.check(r.objective.label===text,'Expected '+text)
      }
      v.walk([-1.91,20.2],.38)
      v.use('back:mail')
      for(const [i,x] of [-5.01,-1.91,1.19].entries()){
        v.walk([x,21.35],.38)
        until('ringNow',i)
        v.check(!r.has('delivered'),'Early delivery')
        v.tick(12)
        v.press('jump')
        until('stuck',i+1)
      }
      v.check(g.ui.mode==='playing'&&r.story.coda(),'Missed the third catch')
      const saved=JSON.parse(localStorage.getItem(g.book.key))
      const result={live:r.has('delivered'),written:saved.flags.includes('r4/delivered')}
      g.command('menu')
      g.command('title')
      v.check(g.here===0,'Did not leave the mountain')
      return result
    })
    await begin(page,4)
    const resumed=await page.evaluate(()=>{
      const r=game.village
      return {delivered:r.has('delivered'),active:!!r.story.coda(),exit:r.objective.point?.id,
        replay:r.get('back:mail').enabled()&&r.get('seal').enabled(),coins:game.saveData.coins}
    })
    assert.deepEqual(caught,{live:true,written:true})
    assert.deepEqual(resumed,{delivered:true,active:false,exit:'next',replay:true,coins:save.coins})
  },{save,viewport:{width:568,height:320}})
})
