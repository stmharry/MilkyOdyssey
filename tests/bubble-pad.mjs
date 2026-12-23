import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {withGame} from './harness.mjs'

// CHECKPOINTS=... DEV_URL=... [SHOTS=...] node tests/bubble-pad.mjs
const locale=process.env.GAME_LOCALE??'zh-TW'
const words={
  'zh-TW':{peaks:'雪山',again:'再答一次',call:'十八',arch:'金拱門',spikes:'紅刺',rise:'上浮',bell:'撞鐘',answer:'有',leg:'雞腿'},
  en:{peaks:'Curd Peaks',again:'Answer again',call:'eighteen',arch:'gold arch',spikes:'red spikes',rise:'surface',bell:'ring the bell',answer:'Heeere!',leg:'drumstick'},
  'zh-CN':{peaks:'雪山',again:'再答一次',call:'十八',arch:'金拱门',spikes:'红刺',rise:'上浮',bell:'撞钟',answer:'有',leg:'鸡腿'},
}[locale]
let save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-6.json')))
assert.ok(save.flags.includes('chapter3')&&!save.flags.includes('r3/answered'))
Object.assign(save,{region:3,partner:'fish',at:{x:-1.81,z:13,yaw:0}})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
for(const repeat of [false,true]){
  Object.assign(save.settings,{sound:false,quality:0,rightStick:repeat,largeActions:true,largeText:true,reduced:repeat})
  await withGame(async(page,shot)=>{
    assert.equal(await page.evaluate(()=>document.documentElement.lang),locale)
    await page.evaluate(()=>{
      const g=game,raf=requestAnimationFrame
      const pad={id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:true,
        buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0,0,0]}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[null,pad]})
      // Let travel schedule its own callbacks. Drive input, game and camera at 60 Hz.
      window.requestAnimationFrame=fn=>fn===g.tick?0:raf(fn)
      let now=100
      window.play=(n,x=0,z=0,button=-1,pan=0)=>{
        pad.axes=[x,z,pan,0]
        pad.buttons.forEach((b,i)=>b.pressed=i===button)
        g.display.sample=()=>true
        for(let i=0;i<n;i++){g.last=now;g.tick(now+=1000/60+.0001);window.track?.()}
        g.display.sample=()=>false
      }
      play(1,0,0,0)
    })
    await page.waitForFunction(()=>game.here===3&&!game.travel.busy&&game.ui.mode==='playing')
    await page.evaluate(async({repeat,words})=>{
      const g=game,r=g.village,m=g.motor,d=g.display,mirror=g.world.mirror
      const {channel}=await import(new URL('src/art/bubble.ts',location.href).href)
      // Skip only the final GPU passes between samples.
      const draw=d.draw.bind(d),reflect=mirror.render.bind(mirror)
      d.draw=mirror.render=()=>{}
      window.renderFrame=()=>{
        if(!m.diving)reflect(d.renderer,d.camera,d.quality,g.elapsed)
        draw()
      }
      const bubble=()=>r.root.getObjectByName('有')
      const goal=()=>document.querySelector('#objective').textContent
      const check=(ok,msg)=>{if(!ok)throw Error(JSON.stringify([msg,g.ui.mode,goal(),m.position,bubble()?.position,r.active?.label,g.director.current?.say]))}
      const press=(key,n=1)=>play(n,0,0,{A:0,X:2,R:5,plus:9}[key])
      const screen=point=>point.clone().project(d.camera)
      function inView(point){
        const p=screen(point)
        check(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1,'off screen')
        return p
      }
      function view(above=false){
        const b=bubble().position
        const word=inView(b),body=inView(m.position.clone().setY(m.position.y+1))
        if(above){
          const bell=inView(b.clone().set(channel.mouth,5,channel.arch))
          check(bell.y>word.y&&word.y>body.y,'bell framing')
          const marker=document.querySelector('#waypoint')
          check(!marker.hidden&&r.objective.point?.id==='deep1:answer','waypoint')
          return
        }
        const red=inView(b.clone().set(channel.thornX,-3.72,channel.thornZ))
        const arch=inView(b.clone().set(channel.mouth,-3.5,channel.lip))
        check(red.x<arch.x&&d.camera.position.y<0,'arch direction')
        return word.x
      }
      // A projected point can stay on screen but fall under a touch control.
      // Report the longest uninterrupted overlap separately from playability.
      const stats={frames:0,overlap:{},max:0,outside:0},controls=Array.from(document.querySelectorAll('#actions [data-action],#stick'))
      let run=0
      function track(){
        const b=bubble()
        if(!m.diving||m.position.y>-3.23||!b?.parent.visible||!b.visible){run=0;return}
        const p=screen(b.position)
        stats.frames++
        const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
        const blocked=controls.find(el=>{
          const r=el.getBoundingClientRect()
          return Math.hypot(x-r.x-r.width/2,y-r.y-r.height/2)<r.width/2
        })
        if(x<0||x>innerWidth||y<0||y>innerHeight||p.z>1)stats.outside++
        if(blocked){
          const key=blocked.dataset.action||blocked.id
          stats.overlap[key]=(stats.overlap[key]||0)+1
          stats.max=Math.max(stats.max,++run)
        }else run=0
      }
      Object.assign(window,{words,bubble,goal,check,press,view,track,stats})
      play(6)
      const jump=document.querySelector('[data-action=jump]'),stick=document.querySelector('#stick')
      check(g.input.labels.name==='Joy-Con'&&jump.title.endsWith(' · A'),'pad')
      check((jump.getBoundingClientRect().x<stick.getBoundingClientRect().x)===repeat,'handedness')
      check(r.has('answered')===repeat&&goal().includes(words.peaks),'resume')
      if(repeat){
        play(52,-1);play(147,0,1);play(30)
        check(r.active?.label===words.again,'return')
        press('R');play(40);press('X');play(30)
        check(m.diving&&bubble().visible,'replay dive')
        press('A',75);play(14);press('R');play(3)
        check(goal().includes(words.peaks),'cancel')
      }
      check(document.querySelector('#interact .keycap').textContent==='R','interaction')
      press('R',24)
      if(!repeat){
        check(g.director.current.say.includes(words.call),'R leaked')
        press('A',23);check(g.director.current.actor==='fish','advance')
        press('plus')
      }
      play(100)
      check(m.diving&&goal().includes(words.arch)&&goal().includes(words.spikes),'dive')
    },{repeat,words})
    await page.evaluate(repeat=>{
      const g=game,m=g.motor
      const yaw=g.camera.yaw,initial=view()
      play(8,0,0,-1,.58);check(g.camera.yaw<yaw-.08&&view()<initial,'orbit')
      play(8,0,0,-1,-.58);check(Math.abs(g.camera.yaw-yaw)<.001,'return')
      play(65,0,-1);play(12,0,1)
      check(!bubble().visible&&g.village.has('answered')===repeat,'burst')
      play(52,0,1);play(46)
      check(bubble().visible&&m.diving,'replacement')
      play(45,-1);play(48,0,-1);play(14)
      check(view()>0,'swim around the left')
      play(48,1)
      check(bubble().position.x>-1,'side push')
      play(28)
      check(view()>0,'push to the right')
    },repeat)
    if(!repeat&&process.env.SHOTS){
      // The burst toast uses wall time. Let it clear before inspecting the net.
      await page.locator('#toast').waitFor({state:'hidden'})
      await shot('net')
    }
    const coverage=await page.evaluate(()=>{
      play(22,1,1);play(18,0,1)
      view()
      check(bubble().position.x>1,'align')
      play(74,0,-1);play(24)
      view()
      check(goal().includes(words.rise),'escape')
      press('A',63);play(21)
      check(!game.motor.diving&&bubble().position.y>0&&goal().includes(words.bell),'surface')
      view(true)
      return stats
    })
    assert.ok(coverage.frames>0&&coverage.outside===0)
    if(!repeat)await shot('bell')
    const persisted=await page.evaluate(repeat=>{
      const g=game,r=g.village
      press('A');play(58)
      check(goal().includes(words.bell)&&r.has('answered')===repeat,'jump beside')
      play(34,0,-1);play(16);press('A');play(30)
      check(g.motor.velocity.y>10,'bounce')
      play(56)
      check(r.has('answered')&&g.ui.mode==='scene','bell')
      press('A',22);check(g.director.current.say.includes(words.answer),'answer')
      press('plus');play(6)
      check(goal().includes(words.peaks)&&r.journal().includes(words.leg),'exit')
      return JSON.parse(localStorage.getItem(g.book.key))
    },repeat)
    assert.equal(persisted.flags.filter(k=>k==='r3/answered').length,1)
    assert.equal(persisted.bonds.fish,save.bonds.fish+(repeat?0:2))
    assert.equal(persisted.coins,save.coins)
    console.log({repeat,coverage,from:save.bonds.fish,to:persisted.bonds.fish,coins:persisted.coins})
    save=persisted
  },{save,viewport:{width:568,height:320}})
}
