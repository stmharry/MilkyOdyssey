import { strict as assert } from 'node:assert'
import { withGame } from './harness.mjs'

// Exercise the real scrollers and navigation after touch. LOGIC_ONLY skips
// 3D drawing, so all measurements below are of the HTML menu.
const party=['frog','egg','dog','rooster','fish','sigma','trickster','veil','mouse','little',
  'bean','powder','cat','rabbit','soy','tea','bottle']
const save={schema:6,started:true,party,lead:'dog',partner:'egg',coins:1300,houses:[3,3,3],
  flags:['met','chapter0','post','rematch','allLights'],skills:[2,2,2],
  bonds:Object.fromEntries(party.map(id=>[id,id==='mouse'?1:4]))}

for(const [width,height,largeText] of [[568,320,true],[844,390,false]]){
  await withGame(async page=>{
    const tap=id=>page.locator('#content [data-do="'+id+'"]').tap()
    const back=()=>page.locator('#head [data-do=menu]').tap()
    const state=()=>page.evaluate(()=>{
      const {coins,inventory,gear}=game.saveData
      return {coins,inventory,gear}
    })
    const fits=async selector=>{
      const outside=await page.locator(selector).evaluateAll(nodes=>{
        const box=document.querySelector('#content').getBoundingClientRect()
        if(!nodes.length)throw Error('Missing menu content')
        return nodes.filter(el=>{
          const r=el.getBoundingClientRect()
          return !r.height||(el.matches('.trade')&&r.height<44)||r.top<box.top-1||r.bottom>box.bottom+1||r.left<box.left-1||r.right>box.right+1||
            el.scrollWidth>el.clientWidth+1
        }).map(el=>el.innerText)
      })
      assert.deepEqual(outside,[],width+' '+selector)
    }
    await page.locator('.begin').tap()
    await page.locator('#hud [data-do=menu]').tap()
    await tap('gear')
    const {items,souls,names,disciplines}=await page.evaluate(async()=>{
      await document.fonts.ready
      const {items,disciplines}=await import('./src/game/economy.ts')
      const {souls}=await import('./src/game/souls.ts')
      const {names}=await import('./src/game/roster.ts')
      return {items,disciplines,souls,names}
    })
    assert.equal(await page.locator('#ui.largeText').count(),Number(largeText))
    const initial=await state()
    const reactions=[]
    for(const item of items){
      const before=await state()
      await tap('rack:'+item.slot)
      await tap('gear:'+item.id)
      assert.deepEqual(await state(),before)
      const lines=[],trade=page.locator('.trade')
      const actions=[item.price?'購入並裝備':'領取並裝備','卸下','裝備']
      for(const [step,action] of actions.entries()){
        if(step)await trade.tap()
        assert.equal(await trade.getAttribute('data-do'),'wear:'+item.id)
        assert.ok((await trade.innerText()).startsWith(action))
        const line=await page.locator('.flavour').innerText()
        assert.ok(line.startsWith(item.desc)&&line.length>item.desc.length,item.id+' '+line)
        await fits('.wares button,.flavour,.trade')
        lines.push(line.slice(item.desc.length))
        assert.ok((await page.locator('.try').innerText()).startsWith(step===1?'目前裝備':'試穿中'))
        if(step){
          const now=await state()
          assert.equal(now.coins,before.coins-item.price)
          assert.equal(now.gear[item.slot],step===1?item.id:'')
          assert.deepEqual(now.inventory,[...before.inventory,item.id])
        }
      }
      assert.equal(new Set(lines).size,3,item.id)
      if(item.id==='bell')assert.match(lines[1],/哈哈/)
      if(item.id==='reed'||item.id==='bell')reactions.push(lines)
    }
    assert.equal((await state()).coins,initial.coins-items.reduce((n,item)=>n+item.price,0))
    console.log(width,'touch',items.length,'items',reactions)

    // Feed paired Joy-Con buttons through the same input path as the game.
    // The equipment button must keep a visible ring when its action reverses.
    await tap('rack:0')
    const after=await state()
    const focused=await page.evaluate(()=>{
      const pad={id:'Joy-Con (L/R) Extended Gamepad',connected:true,mapping:'standard',
        axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
      const original=Object.getOwnPropertyDescriptor(navigator,'getGamepads')
      const {input,ui}=game
      const frame=()=>{input.frame(1/60);ui.controller(input.labels);ui.navigate(input);input.end()}
      const press=i=>{pad.buttons[i].pressed=true;frame();pad.buttons[i].pressed=false;frame()}
      const steps=[]
      try{
        Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
        frame()
        for(const key of [13,13,13,13,0,13,13,13,0,0]){
          press(key)
          const el=document.activeElement,r=el.getBoundingClientRect()
          const box=document.querySelector('#content').getBoundingClientRect()
          if(!r.height||r.top<box.top-1||r.bottom>box.bottom+1||r.left<box.left-1||r.right>box.right+1||
            !(parseFloat(getComputedStyle(el).outlineWidth)>=2))
            throw Error('Focus outside menu or missing ring: '+el.outerHTML.slice(0,120))
          steps.push(el.classList.contains('trade')?el.innerText:el.dataset.do)
        }
      }finally{
        if(original)Object.defineProperty(navigator,'getGamepads',original)
        else delete navigator.getGamepads
        frame()
      }
      return steps
    })
    assert.deepEqual(focused,['rack:0','rack:1','rack:2','gear:reed','gear:reed','gear:ladle',
      'gear:blade','裝備','卸下','裝備'])
    assert.deepEqual(await state(),after)
    await back()
    await tap('learn')
    for(const [i,tree] of disciplines.entries()){
      await tap('learn:'+i)
      const lines=new Set()
      for(const [j,[name,description]] of tree.talents.entries()){
        const key='path:'+i+':'+(j+1)
        await tap(key)
        const choice=page.locator('[data-do="'+key+'"]')
        assert.equal(await choice.getAttribute('aria-pressed'),'true')
        assert.ok((await choice.textContent()).includes(name+description))
        const hint=page.locator('.try')
        await hint.scrollIntoViewIfNeeded()
        await fits('.try')
        lines.add(await hint.innerText())
      }
      assert.equal(lines.size,2)
    }
    assert.deepEqual(await state(),after)
    await back()
    await tap('party')
    const bios=new Set()
    for(const id of party){
      await page.locator('.portraits [data-do="party:'+id+'"]').tap()
      const {skill,use,about,remark}=souls[id]
      assert.equal(await page.locator('#head h2').innerText(),names[id])
      assert.equal((await page.locator('.entry h3').textContent()).trim(),skill)
      assert.equal(await page.locator('.entry h3 + p').innerText(),use)
      assert.equal(await page.locator('.bio').innerText(),about)
      bios.add(about)
      await page.locator('.entry h3').scrollIntoViewIfNeeded()
      await fits('.entry h3')
      const reply=page.locator('.entry > :last-child')
      const line=await reply.innerText()
      if(id==='mouse')assert.match(line,/羈絆兩顆心/)
      else assert.ok(line.includes('「'+remark+'」'),id+' '+line)
      await reply.scrollIntoViewIfNeeded()
      await fits('.bio,.entry > :last-child')
    }
    assert.equal(bios.size,17)
    assert.deepEqual(await state(),after)
    console.log(width,height,{largeText},'Joy-Con focus, six paths and',bios.size,'bios passed')
  },{viewport:{width,height},save:{...save,settings:{largeText,sound:false,reduced:true,quality:0}}})
}
