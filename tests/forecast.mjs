import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'

// Fixed, reproducible encounters to inspect the same warnings under a
// moving camera. Run with BASELINE=1 to capture an earlier version.
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
const desktop=!!process.env.DESKTOP
const tiny=!!process.env.TINY
const baseline=process.env.BASELINE==='1'
const flags=['met','bellStart','well','mill','echo','boss0','rescued0','chapter0']
const found=['monster0/0','monster0/1','monster0/2','boss0']
const settings={sound:false,quality:1,reduced:true,rightStick:!!process.env.RIGHT_STICK,largeActions:!!process.env.LARGE}
const scenarios=[
  ['sweep','hook',3.5,.49],
  ['dodge','hook',3.5,.146],
  ['charge','charge',7.4,.31],
  ['outside','charge',6.7,.184,2.1],
  ['distant','seal',6.6,.137],
  ['quake','quake',4.1,.15],
  ['ring','nova',5.3,.61],
  ['safe','nova',2.45,.168],
  ['behind','circle',3.81,.155,0,true],
]
await withGame(async(page,shot,context)=>{
  await page.evaluate(()=>{
    const g=game
    g.command('begin')
    g.motor.reset({x:-17,z:-24.6})
    g.fight.invite(true)
    g.director.skip()
    if(!g.fight.boss||g.ui.mode!=='playing')throw Error('Missing encounter')
    const snd=g.audio.play.bind(g.audio)
    window.sounds=[]
    g.audio.play=(cue,...args)=>{sounds.push(cue);snd(cue,...args)}
    window.readWind=()=>{
      const f=g.fight,i=f.incoming
      const key=document.querySelector(g.input.touch?'[data-action=dodge]':'#rollKey')
      const badge=document.getElementById('call')
      const box=badge?.getBoundingClientRect()
      const inside=!!i?.zone,ready=i?.ready
      const lit=key?.classList.contains('evade')
      const b=document.getElementById('offscreen')
      return {impact:f.boss.delay,sounds:sounds.slice(),frame:badge?.innerText??document.getElementById('signal').innerText,
        inside,ready,lit,alert:b&&!b.hidden,bottom:box?.bottom,top:box?.top,key:key?.textContent}
    }
    window.stand=([,pattern,d,wait,dx=0,behind=false])=>{
      const f=g.fight,b=f.boss,m=g.motor
      const {x,z}=b.home
      f.lock=behind?undefined:b
      f.stopped=f.timeLock=f.slowTime=f.immune=f.flinch=0
      m.reset({x,z:z+d})
      b.position.copy(b.home)
      b.yaw=0
      b.refrain?.clear()
      g.camera.reset(behind?Math.PI:0)
      g.party.reset()
      sounds.length=0
      b.windup(pattern,m.position)
      if(dx)m.reset({x:x+dx,z:z+d})
      frameLogic(Math.round((b.duration-wait)*60))
      if(b.state!=='wind')throw Error('Unexpected attack timing')
      g.draw(.24)
      return readWind()
    }
  })
  for(const scene of scenarios){
    const result=await page.evaluate(args=>stand(args),scene)
    console.log(scene[0],Math.round(result.impact*1000),result.sounds.join(' '),result.frame)
    await shot(scene[0],.03)
    if(baseline)continue
    const inRange=!['safe','outside'].includes(scene[0])
    const ready=inRange&&result.impact<.218
    assert.deepEqual([result.inside,result.ready,result.lit],[inRange,ready,ready],scene[0])
    const expected=['hook','circle'].includes(scene[1])?'windArc':scene[1]==='charge'?'windLine':'windWell'
    assert.deepEqual(result.sounds.filter(s=>s.startsWith('wind')||s==='evade'),ready?[expected,'evade']:[expected])
    if(inRange&&desktop)assert.equal(result.key,'Shift')
    if(scene[0]==='behind')assert.equal(result.alert,true)
    assert.ok(result.frame)
    assert.ok(result.bottom<=(tiny?320:390)&&result.top>197,'callout clear of boss')
  }
  if(baseline)return
  if(desktop)await page.keyboard.press('Shift')
  else await page.locator('[data-action=dodge]').tap()
  const roll=await page.evaluate(()=>{
    frameLogic(2)
    const f=game.fight
    return {perfect:f.slowTime>0,counter:f.counter>0,hits:sounds.filter(s=>s==='perfect').length}
  })
  assert.deepEqual(roll,{perfect:true,counter:true,hits:1})
  await shot('perfect')
  if(desktop){
    const response=await page.evaluate(()=>{
      const pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
      const g=game
      g.input.frame(1/60)
      const prompt=stand(['','hook',3.3,.132])
      pad.buttons[1].pressed=true
      g.input.frame(1/60);frameLogic(1)
      pad.buttons[1].pressed=false
      g.input.frame(1/60);frameLogic(1)
      delete navigator.getGamepads
      return [prompt.key,g.fight.slowTime>0,sounds.includes('perfect')]
    })
    assert.deepEqual(response,['B',true,true])
  }
  const cases=await page.evaluate(()=>{
    const g=game,m=g.motor,f=g.fight,b=f.boss
    const count=s=>sounds.filter(v=>v===s).length
    const {x,z}=b.home
    const lane=dx=>stand(['','charge',4,.171,dx])
    const check=(ok,why)=>{if(!ok)throw Error(why+' '+JSON.stringify(readWind()))}
    const shift=dx=>{m.reset({x:x+dx,z:z+4});frameLogic(1)}
    // Finish the previous dodge before staging another fresh cast.
    frameLogic(95)
    f.health=f.maxHP
    stand(['','crush',2.21,.4])
    check(Math.abs(m.position.z-z-2.76)<.01,'guardian contact')
    check(b.position.distanceTo(b.home)<.001,'guardian was pushed out of its warning')
    g.input.z=-1;frameLogic(5);g.input.z=0
    check(Math.abs(m.position.z-z-2.76)<.01,'capsule standing on guardian')
    lane(2.1)
    frameLogic(43)
    check(f.health===f.maxHP,'outside lane suffered damage')
    lane(1.83)
    frameLogic(43)
    check(f.health<f.maxHP,'charge did not connect')
    f.health=f.maxHP
    lane(1.91)
    check(f.incoming.ready,'expected perfect at launch')
    shift(2.3);check(!f.incoming.zone,'stale indication outside')
    shift(1.91);check(f.incoming.ready&&count('evade')===1,'reenter retrigger')
    g.input.x=1;g.input.tap('dodge');frameLogic(1);g.input.x=0
    check(m.position.x>x+1.92&&f.slowTime>0&&count('perfect')===1,'judged end instead of takeoff')
    check(!f.incoming.zone&&!b.warning.mesh.visible,'should consume the warning')
    frameLogic(101)
    check(f.health===f.maxHP,'same strike did damage after a perfect')
    lane(2.01)
    g.input.x=-1;g.input.tap('dodge');frameLogic(1);g.input.x=0
    check(!f.slowTime&&!count('perfect'),'rolling into danger awarded perfect')
    lane(2.05)
    m.reset({x,z:z+4})
    f.timeLock=.07;frameLogic(3)
    check(!f.incoming.zone&&!count('evade'),'wind stayed live through freeze')
    frameLogic(2)
    check(f.incoming.ready&&count('evade')===1,'thaw')
    b.interrupt(.5);frameLogic(1)
    check(!f.incoming.zone,'interrupt should clear')
    lane(2.16)
    f.lure=m.position.clone().setX(x)
    shift(0)
    check(!f.incoming.zone&&!count('evade'),'decoy')
    f.lure=undefined
    stand(['','quake',4,.46])
    g.input.tap('jump');frameLogic(18)
    check(f.altitude>.78&&!f.incoming.zone&&!count('evade'),'airborne wave')
    lane(2.16)
    m.reset({x,z:z+4});m.dodgeCooldown=.08
    frameLogic(2);check(!f.incoming.ready&&!count('evade'),'recovering')
    frameLogic(4);check(f.incoming.ready&&count('evade')===1,'cue missing after recovery')
    f.clear();check(!f.incoming.zone,'arena exit')
    return 'Confirmed charge edges, takeoff, re-entry, freeze, interrupt, cooldown, decoy and jump.'
  })
  console.log(cases)
},{touch:!desktop,viewport:tiny?{width:568,height:320}:{width:844,height:390},save:{schema:6,started:true,flags,found,coins:200,settings,party:['frog','egg','dog'],partner:'egg'}})
