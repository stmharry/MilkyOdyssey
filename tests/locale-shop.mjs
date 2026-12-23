import { strict as assert } from 'node:assert'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { withGame } from './harness.mjs'

// Start with the 17-member voyage save, one locked answer and one unlocked.
// Mouse discounts the blade to 91 and the bell to 51.
const data=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json')))
Object.assign(data,{lead:'rooster',partner:'mouse',inventory:[],gear:['','',''],coins:71,houses:[0,1,1]})
data.flags=data.flags.filter(id=>id!=='allLights').concat('rematch','post')
data.bonds.rooster=1
data.bonds.dog=10
Object.assign(data.settings,{sound:false,reduced:true,largeText:true,quality:0})
const folder=process.env.SHOTS
if(folder)mkdirSync(folder,{recursive:true})

for(const locale of ['en','zh-CN']){
  await withGame(async page=>{
    const act=id=>page.evaluate(id=>game.command(id),id)
    const tap=id=>page.locator('#content [data-do="'+id+'"]').tap()
    const rows=[]
    const check=async (name,scroll='')=>{
      const row=await page.evaluate(async scroll=>{
        const root=document.getElementById('content')
        if(scroll)root.querySelector(scroll).scrollIntoView({block:'center'})
        await document.fonts.ready
        // The default overflow-wrap:anywhere can fracture "Everlight" without
        // producing horizontal scroll. Check the rendered words themselves.
        const split=[]
        for(const label of root.querySelectorAll('.wares b')){
          for(const m of label.textContent.matchAll(/[a-z]+/gi)){
            const r=document.createRange()
            r.setStart(label.firstChild,m.index)
            r.setEnd(label.firstChild,m.index+m[0].length)
            const boxes=[...r.getClientRects()]
            if(boxes.some(b=>b.top>=boxes[0].bottom))split.push(m[0])
          }
        }
        const trade=root.querySelector('.trade')
        const gap=trade?root.getBoundingClientRect().bottom-trade.getBoundingClientRect().bottom:null
        return {lang:document.documentElement.lang,split,scrollX:root.scrollWidth-root.clientWidth,
          title:document.querySelector('#head h2').textContent,coins:game.saveData.coins,
          action:trade?.textContent,disabled:trade?.disabled,gap,bond:root.querySelector('.hearts')?.ariaLabel,
          text:root.innerText}
      },scroll)
      rows.push({name,...row})
      if(folder){
        await page.screenshot({path:join(folder,locale+'-'+name+'.png'),animations:'disabled'})
        writeFileSync(join(folder,locale+'.json'),JSON.stringify(rows,null,2))
      }
      const context=locale+' '+name
      assert.equal(row.lang,locale,context)
      assert.ok(row.scrollX<=1,context)
      assert.deepEqual(row.split,[],context)
      if(row.gap!==null)assert.ok(row.gap>=-1,context+' action below viewport by '+(-row.gap)+'px')
      if(locale==='en')assert.doesNotMatch(row.title+row.text,/\p{Script=Han}/u,context)
      return row
    }
    await act('begin')
    await act('menu')
    await act('party:rooster')
    assert.match((await check('album')).bond,/1/)
    await check('locked-bond','.entry .dim')
    await act('party:dog')
    const dog=await check('skill')
    assert.match(dog.bond,/3/)
    assert.match(dog.text,locale==='en'?/Dew/:/晨露/)
    await check('reply','blockquote')
    await check('portraits','.portraits')
    await act('party:cat')
    await check('kit')
    await act('gear:blade')
    const short=await check('short')
    assert.ok(short.disabled)
    assert.match(short.action,locale==='en'?/20 more Frog Coins/:/20 蛙币/)
    await tap('rack:1')
    await tap('gear:wick')
    assert.ok((await check('locked-item')).disabled)
    await tap('gear:bell')
    const buy=await check('buy')
    assert.ok(!buy.disabled&&buy.coins===71)
    await tap('wear:bell')
    assert.equal((await check('equipped')).coins,20)
    assert.equal(await page.evaluate(()=>game.saveData.gear[1]),'bell')
    await tap('wear:bell')
    assert.equal((await check('stowed')).coins,20)
    assert.equal(await page.evaluate(()=>game.saveData.gear[1]),'')
    await tap('rack:2')
    await check('outfit')
    await act('learn:0')
    await check('dojo')
    await check('talents','.branches')
    await act('town:2')
    await check('repair')
    console.log(locale,rows.length,'shop and album views passed')
  },{locale,viewport:{width:568,height:320},save:data})
}
