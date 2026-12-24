import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'

// Exercise the live combat overlay without relying on a timing threshold.
await withGame(async page=>{
  await page.locator('.begin').tap()
  const report=await page.evaluate(async()=>{
    const {setLocale}=await import(new URL('src/i18n/core.ts',location.href).href)
    const f=game.fight,update=()=>f.hud.update(1/60)
    const vitals=document.querySelector('#vitals'),hp=vitals.querySelector('span')
    f.danger=1
    f.health=90.1
    update()
    const initial=hp.textContent
    const observer=new MutationObserver(()=>{})
    observer.observe(document.querySelector('#fight'),{subtree:true,attributes:true,attributeFilter:['hidden'],childList:true,characterData:true})
    for(let i=0;i<12;i++)update()
    const writes=observer.takeRecords().map(m=>m.type)
    observer.disconnect()
    const labels=[]
    f.health=78.25
    f.shield=2
    for(const language of ['en','zh-CN','zh-TW']){
      setLocale(language,false)
      update()
      labels.push(hp.textContent)
    }
    f.shield=0
    update()
    const unshielded=hp.textContent
    f.danger=0
    f.health=f.maxHP
    update()
    const hidden=vitals.hidden
    f.danger=2
    update()
    return {writes:writes.length,initial,labels,unshielded,hidden,back:!vitals.hidden&&hp.textContent}
  })
  assert.deepEqual(report,{writes:0,initial:'91 / 100',
    labels:['Shield · 79 / 100','护盾　79 / 100','護盾　79 / 100'],unshielded:'79 / 100',hidden:true,back:'100 / 100'})
  // The partner's full name extends inward from the action buttons. The
  // charge gauge should always sit on the opposite side of the player.
  await page.setViewportSize({width:568,height:320})
  for(const right of [false,true]){
    const meter=await page.evaluate(right=>{
      const g=game,f=g.fight
      const {settings}=g.saveData
      Object.assign(settings,{largeActions:true,rightStick:right})
      g.ui.layout(settings)
      g.display.resize()
      g.camera.reset(0)
      f.charge=right?1.1:.6
      renderFrame(.08)
      f.hud.update(1/60)
      const gauge=document.querySelector('#windup')
      const path=gauge.querySelector('.progress').getBoundingClientRect()
      const centre=parseFloat(gauge.style.left)*innerWidth/100
      const partner=document.querySelector('[data-action=partner]').getBoundingClientRect()
      return {visible:path.height>0,stickSide:right?path.left>centre:path.right<centre,
        partnerSide:right?partner.right<centre:partner.left>centre}
    },right)
    assert.deepEqual(meter,{visible:true,stickSide:true,partnerSide:true})
    // A moving CSS drop-shadow can leave stale, clipped copies on WebKit.
    // Check both the positioned parent and the SVG, including full charge.
    const filtered=await page.evaluate(()=>Array.from(
      document.querySelectorAll(':is(#windup,#focus,#offscreen),:is(#windup,#focus,#offscreen) svg')
    ).filter(e=>getComputedStyle(e).filter!=='none').map(e=>e.closest('[id]').id))
    assert.deepEqual(filtered,[])
  }
},{locale:'en',save:{schema:6,region:0,started:true,flags:['met','well','bellStart'],party:['frog','egg'],
  at:{x:-14.3,z:-19.9,yaw:.23},settings:{sound:false,quality:-1}}})
