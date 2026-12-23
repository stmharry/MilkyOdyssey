import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame} from './harness.mjs'

const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-home.json'),'utf8'))
// Stage the unfinished mail errand next to a usable tripod so both
// the D-pad invitation and the interaction prompt are visible.
save.flags=save.flags.filter(k=>k!=='r6/meal'&&k!=='post')
Object.assign(save.settings,{largeText:true,largeActions:true,rightStick:false,sound:false,quality:0,reduced:true})
const viewport={width:568,height:320}

await withGame(async page=>{
  const tap=id=>page.locator('#content [data-do="'+id+'"]').tap()
  const press=i=>page.evaluate(i=>pressKey(i),i)
  const choose=id=>page.evaluate(id=>{
    for(let i=0;i<32&&document.activeElement.dataset.do!==id;i++)pressKey(13)
    if(document.activeElement.dataset.do!==id)throw Error('Unreachable '+id)
    pressKey(0)
  },id)
  const legends=()=>page.evaluate(()=>Object.fromEntries(
    [...document.querySelectorAll('#actions [data-action],#hud .toolbar [data-do]')].map(el=>[el.dataset.action||el.dataset.do,el.title])))
  const capture=async name=>{
    const issues=await page.evaluate(async()=>{
      await document.fonts.ready
      const outside=[]
      // Help scrolls vertically. The title, back button and scroller must
      // stay on screen. Round buttons extend their hit area beyond the icon.
      for(const el of document.querySelectorAll('#head button,#head .pageTitle,#content,.handPreview,#interact button,#objective button')){
        const box=el.getBoundingClientRect()
        if(!box.height)continue
        const clipped=!el.matches('.round')&&el.scrollWidth>el.clientWidth+1
        if(clipped||box.left<-.5||box.right>innerWidth+.5||box.top<-.5||box.bottom>innerHeight+.5)
          outside.push([el.id||el.className,el.scrollWidth,el.clientWidth,box.left,box.right,box.bottom])
      }
      return outside
    })
    if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png'),animations:'disabled'})
    assert.deepEqual(issues,[],name)
  }
  await page.locator('.begin').tap()
  await page.waitForFunction(()=>game.ui.mode==='playing')
  await page.evaluate(()=>{
    const g=game
    const pad=window.pair={id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:true,
      axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad.connected?pad:null]})
    const frame=window.padFrame=()=>{
      g.input.frame(1/60)
      g.ui.controller(g.input.labels)
      if(g.ui.mode==='paused')g.ui.navigate(g.input)
      g.input.end()
    }
    frame()
    window.pressKey=i=>{pad.buttons[i].pressed=true;frame();pad.buttons[i].pressed=false;frame()}
    // joycon.mjs checks all sixteen bindings. Keep the same prompt in
    // range through the language switch and each controller change.
    const stand=g.village.get('tripod').root.position
    g.motor.reset({x:stand.x,z:stand.z+1})
    g.party.place()
    frameLogic(3)
    g.draw(.1)
  })
  const missing=[]
  const prompts=async (code,paired)=>{
    for(const [id,key] of [['interact',paired?'R':'E'],['objective',paired?'→':'T']]){
      const cap=page.locator('#'+id+' .keycap')
      assert.equal(await cap.textContent(),key)
      if(await cap.isVisible()!==paired)missing.push([code,id,key])
    }
  }
  for(const code of ['en','zh-CN']){
    const english=code==='en'
    await page.locator('#hud [data-do=menu]').tap()
    await capture(code+'-journal')
    await tap('settings')
    await choose('language')
    await choose('locale:'+code)
    assert.equal(await page.evaluate(()=>document.documentElement.lang),code)
    assert.equal((await page.locator('#head .padKeys').innerText()).trim(),english?'Joy-Con · A OK　B Back':'Joy-Con · A 确认　B 返回')
    await capture(code+'-settings')
    await choose('controls')
    const pad=page.locator('#padGuide')
    const guide=await pad.innerText()
    for(const label of english?
      ['Joy-Con','left stick to recenter','right to lock on','A Jump','B Dodge','X or ZR Punch','Y Skill','L Assist','ZL Fusion','R Interact','D-pad right','− Map','+ Journal','A Confirm','B Back']:
      ['Joy-Con','按下左摇杆重置视角','按下右摇杆锁定','A 跳跃','B 翻滚','X 或 ZR 出拳','Y 技能','L 同伴支援','ZL 合鸣','R 互动','方向键右','− 地图','+ 旅途手札','A 确认','B 返回'])
      assert.ok(guide.includes(label),label+' in '+guide)
    await capture(code+'-controller')
    await page.evaluate(()=>{pair.axes[3]=1;for(let i=0;i<24;i++)padFrame();pair.axes[3]=0})
    assert.ok(await page.locator('#content').evaluate(n=>n.scrollTop>0))
    await capture(code+'-scroll')
    await page.evaluate(()=>{pair.id='Nintendo Switch Joy-Con (L/R)';padFrame()})
    assert.ok((await pad.innerText()).includes(english?'B Jump. A Dodge. Y or ZR Punch':'B 跳跃，A 翻滚，Y 或 ZR 出拳'))
    await page.evaluate(()=>{pair.id='Joy-Con (L/R) Extended Gamepad';padFrame()})
    assert.equal(await pad.innerText(),guide)
    await press(1)
    await page.evaluate(()=>{pair.connected=false;padFrame()})
    await tap('controls')
    const text=await page.locator('#content').innerText()
    for(const label of english?
      ['Drag on the left to move','on the right to look','Keyboard & mouse','WASD','V locks','C recenters','Space to jump','Shift to roll','J or click','Q Skill','R Assist','G Fusion','T invite','F lock on','E interact','M Map','Esc Journal']:
      ['屏幕左侧滑动','拖动右侧空白处','键盘与鼠标','WASD','V 锁定鼠标','C 重置视角','空格键跳跃','Shift 翻滚','J 或单击','Q 技能','R 同伴支援','G 合鸣','T 邀请','F 锁定','E 互动','M 地图','Esc 旅途手札'])
      assert.ok(text.includes(label),label)
    await capture(code+'-touch')
    for(let i=1;i<=8;i++){
      await page.keyboard.press('PageDown')
      await capture(code+'-page-'+i)
      if(await page.locator('#content').evaluate(n=>n.scrollTop+n.clientHeight>=n.scrollHeight-1))break
    }
    assert.ok(await page.locator('#content').evaluate(n=>n.scrollTop+n.clientHeight>=n.scrollHeight-1))
    await page.keyboard.press('Escape')
    await tap('hands')
    await page.locator('[data-pref=rightStick]').tap()
    await capture(code+'-hands')
    await page.locator('#head button').tap()
    await tap('controls')
    const swapped=await page.locator('#content').innerText()
    assert.ok(swapped.includes(english?'Drag on the right to move':'屏幕右侧滑动'))
    assert.ok(swapped.includes(english?'on the left to look':'拖动左侧空白处'))
    await capture(code+'-swapped')
    await page.locator('#head button').tap()
    await tap('hands')
    await page.locator('[data-pref=rightStick]').tap()
    await page.evaluate(()=>{pair.connected=true;padFrame()})
    for(let i=0;i<3;i++)await press(1)
    assert.equal(await page.evaluate(()=>game.ui.mode),'playing')
    await page.evaluate(()=>{frameLogic(2);game.draw(.1)})
    await capture(code+'-hud')
    const paired=await legends()
    await prompts(code,true)
    assert.ok((await page.locator('#interact button').textContent()).includes(english?'Post Office':'风景邮局'))
    for(const [action,symbol] of [['map','−'],['menu','+']])
      assert.equal(await page.locator('#hud [data-do="'+action+'"]').getAttribute('data-pad-key'),symbol)
    for(const [action,label] of Object.entries({jump:'A',dodge:'B',attack:'X',skill:'Y',partner:'L',fusion:'ZL',
      center:english?'Press left stick':'按下左摇杆',lock:english?'Press right stick':'按下右摇杆',map:'−',menu:'+'}))
      assert.ok(paired[action].endsWith(' · '+label),action+' '+paired[action])
    await page.evaluate(()=>{pair.connected=false;padFrame()})
    await prompts(code,false)
    const keys=await legends()
    for(const [action,label] of Object.entries({jump:'K',dodge:'L',attack:'J',skill:'Q',partner:'R',fusion:'G',center:'C',lock:'F',map:'M',menu:'Esc'}))
      assert.ok(keys[action].endsWith(' · '+label),action+' '+keys[action])
    assert.equal(await page.locator('[data-pad-key]').count(),0)
    await page.evaluate(()=>{pair.connected=true;padFrame()})
    assert.deepEqual(await legends(),paired)
    await prompts(code,true)
    console.log(code,paired)
  }
  assert.deepEqual(missing,[],'Wrong key visibility on touch displays '+JSON.stringify(missing))
},{save,viewport,locale:'en-GB'})
