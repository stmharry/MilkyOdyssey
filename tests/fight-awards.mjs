import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'

// Stage attacks and starting vitals, then let the normal input, motor,
// hit detection, guard, rescue and reward paths decide the outcomes.
await withGame(async page=>{
  const report=await page.evaluate(async()=>{
    const {fightAwards}=await import('/MilkyOdyssey/src/game/awards/fight.ts')
    const g=game,f=g.fight,m=g.motor,h=g.input
    g.command('begin')
    const earned=[],pops=[]
    const earn=g.awards.earn.bind(g.awards),pop=f.float.bind(f)
    g.awards.earn=id=>{if(id.startsWith('fight-'))earned.push(id);return earn(id)}
    f.float=(p,text,...rest)=>{pops.push(text);pop(p,text,...rest)}
    const check=(ok,label)=>{if(!ok)throw Error(label+' '+JSON.stringify({earned,pops,at:m.position,hp:f.health,mode:g.ui.mode}))}
    const until=(fn,n=130)=>{
      for(let i=0;i<n&&!fn();i++)frameLogic(1)
      check(fn(),String(fn))
    }
    const tap=key=>{h.tap(key);frameLogic(1)}
    const scout=f.foes.at(-1)
    function ready(enemy,attack,d){
      h.x=h.z=0
      m.reset({x:enemy.home.x,z:enemy.home.z+d})
      g.camera.reset(0)
      enemy.windup(attack,m.position)
    }
    const bite=(d=1.65)=>{f.clear();g.party.reset();ready(scout,'bite',d)}
    bite()
    until(()=>scout.state==='recover')
    check(scout.guard===scout.maxGuard&&f.health===91&&!pops.includes('咬到舌頭'),'clean bite')
    // A roll before the cue can miss the bite and return without a perfect.
    bite()
    h.x=1;tap('dodge');h.x=-1
    until(()=>!m.roll)
    until(()=>m.position.x<=scout.home.x)
    check(!f.slowTime&&!earned.length,'ordinary roll')
    bite()
    until(()=>f.incoming.ready)
    h.x=1;tap('dodge');h.x=0
    check(f.slowTime>0,'perfect')
    frameLogic(103);h.x=-1
    until(()=>m.position.x<=scout.home.x)
    check(!earned.length,'late return')
    bite()
    until(()=>f.incoming.ready)
    h.x=1;tap('dodge');h.x=-1
    until(()=>!m.roll)
    until(()=>m.position.x<scout.home.x+.8)
    h.x=0;frameLogic(18)
    check(!earned.length,'close but not back on the spot')
    bite()
    until(()=>f.incoming.ready)
    const at=m.position.clone()
    h.x=1;tap('dodge');h.x=-1
    until(()=>!m.roll)
    check(m.position.distanceTo(at)>3&&!earned.length,'left the spot')
    until(()=>m.position.distanceTo(at)<.25)
    h.x=0
    check(earned.join()==='fight-polite','returned')
    until(()=>scout.state==='recover')
    check(scout.guard===1&&scout.duration===1.08&&pops.includes('咬到舌頭'),'missed bite')
    tap('attack');frameLogic(10)
    check(scout.state==='exposed'&&scout.alive,'one jab breaks guard')

    bite(2.2)
    until(()=>scout.delay<.31)
    h.z=-1;tap('dodge');h.z=0
    until(()=>scout.state==='recover')
    check(earned.includes('fight-behind'),'early roll behind')
    bite()
    tap('jump');frameLogic(6);tap('attack');frameLogic(15)
    check(scout.state==='exposed'&&earned.includes('fight-interrupt'),'air break')

    // Take a fatal blow after the rescue is spent, and use the visible action.
    f.clear();g.party.reset()
    f.health=1;ready(scout,'bite',1.65);frameLogic(50)
    check(g.party.spent&&g.ui.mode==='playing'&&!earned.includes('fight-egg'),'rescue alone')
    f.health=1;f.immune=f.shield=0;ready(scout,'bite',1.65)
    until(()=>g.ui.page==='defeat')
    const content=document.querySelector('#content')
    const coins=g.saveData.coins
    check(content.textContent.includes('這次是地板')&&content.textContent.includes('委託進度'),'defeat copy')
    const back=content.querySelector('[data-do=return]')
    check(back.getBoundingClientRect().bottom<=content.getBoundingClientRect().bottom+1,'return visible')
    back.click()
    check(g.ui.mode==='playing'&&f.health===f.maxHP&&g.saveData.coins===coins,'return')

    f.invite();g.director.skip()
    const boss=f.boss
    ready(boss,'quake',3)
    until(()=>boss.delay<.095)
    tap('jump');frameLogic(20)
    check(earned.includes('fight-floor')&&f.health===f.maxHP,'just clear the shock')
    ready(boss,'hook',3)
    f.health=17
    tap('partner');frameLogic(61)
    check(f.health===17&&earned.includes('fight-shield')&&!g.party.spent,'fatal block')
    f.shield=f.immune=0
    ready(boss,'hook',3)
    frameLogic(61)
    check(g.party.spent&&!earned.includes('fight-egg'),'rescue before victory')
    // Charge outside jab range. Walk into heavy range before releasing.
    frameLogic(60)
    boss.phase=2;boss.health=30
    ready(boss,'seal',5.7)
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ'}))
    frameLogic(17);h.z=-1;frameLogic(21);h.z=0
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyJ'}))
    until(()=>!boss.alive)
    check(document.querySelector('#signal').textContent.includes('村鐘不走了'),'victory')
    check(g.saveData.coins===coins+125&&g.book.has('boss0'),'boss reward')
    frameLogic(125)
    check(document.querySelector('#toast').textContent.includes('去鐘野中央接奶狗回家'),'next objective')
    return {earned,ids:fightAwards.map(a=>a.id)}
  })
  assert.equal(report.ids.length,7)
  assert.deepEqual(report.earned.sort(),report.ids.sort())
  console.log(report.earned)
},{viewport:{width:568,height:320},save:{schema:6,started:true,flags:['met','bellStart','well','mill','echo'],
  found:['monster0/0','monster0/1','monster0/2'],party:['frog','egg'],partner:'egg',settings:{sound:false,reduced:true,largeText:true,largeActions:true}}})
