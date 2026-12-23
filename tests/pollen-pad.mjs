import {strict as assert} from 'node:assert'
import {withGame} from './harness.mjs'
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

const locale=process.env.GAME_LOCALE??'zh-TW'
const prompts={
  'zh-TW':{
    flower:'棘心花',directions:['左邊','中間','右邊'],
    jump:'現在跳',caught:'接到了',missed:'沒接到',assist:'慢慢來',up:'毛巾拉好了',
  },
  en:{
    flower:'Thornheart',directions:['Left','Middle','Right'],
    jump:'Jump now',caught:'Caught it',missed:'Missed',assist:'Wait for pollen',up:'Towel up',
  },
  'zh-CN':{
    flower:'棘心花',directions:['左边','中间','右边'],
    jump:'现在跳',caught:'接到了',missed:'没接到',assist:'慢慢来',up:'毛巾拉好了',
  },
}[locale]
assert.ok(prompts,'Unsupported locale '+locale)

// CHECKPOINTS=... DEV_URL=... [SHOTS=...] node tests/pollen-pad.mjs
// Play through both thumb layouts with a simulated standard Joy-Con pair.
for(const rightStick of [false,true]){
  const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS,'after-5.json')))
  save.at={x:-24,z:1,yaw:0}
  Object.assign(save.settings,{sound:false,quality:0,rightStick,largeText:true,largeActions:true,reduced:rightStick})
  const side=rightStick?'right':'left'
  if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
  await withGame(async(page,shot)=>{
    assert.equal(await page.evaluate(()=>document.documentElement.lang),locale)
    await page.evaluate(({right,pollen})=>{
      const g=game,buttons=Array.from({length:17},()=>({pressed:false}))
      const pad={id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:true,axes:[0,0,0,0],buttons}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[null,pad]})
      const raf=requestAnimationFrame,draw=g.draw.bind(g)
      // Drive Adventure.tick at 60 Hz. Leave travel's asynchronous frame callbacks alone.
      window.requestAnimationFrame=cb=>cb===g.tick?0:raf(cb)
      g.draw=dt=>{
        g.elapsed+=dt
        if(g.ui.mode==='playing'){
          g.camera.follow(dt,g.motor,g.physics,g.fight.lock?.position,g.saveData.settings.reduced)
          g.party.animate(dt)
        }
      }
      window.renderFrame=draw
      let time=100
      const tick=(n=1)=>{for(let i=0;i<n;i++){
        g.display.sample=()=>true;g.last=time
        g.tick(time+=1000/60+.0001)
        g.display.sample=()=>false
      }}
      const tap=(i,n=1)=>{buttons[i].pressed=true;tick(n);buttons[i].pressed=false;tick()}
      const peg=()=>g.village.get('heart:sneeze').root
      const label=()=>g.village.objective.label
      const stored=()=>JSON.parse(localStorage.getItem('milky-odyssey:journey'))
      const check=(ok,msg)=>{if(!ok)throw Error(JSON.stringify([msg,g.ui.mode,g.ui.page,label(),g.motor.position,g.director.current?.say,document.activeElement?.dataset]))}
      const wait=(str,n=460)=>{while(!label().includes(str)&&--n)tick();check(n,'Expected '+str)}
      function move(axis,value,test){
        pad.axes[axis]=value
        for(let i=0;i<110&&!test();i++)tick()
        pad.axes[axis]=0;tick(16);check(test(),'walk')
      }
      function lane(index){
        const goal=peg().position.x+2.66*index,p=g.motor.position,dir=Math.sign(goal-p.x)
        move(0,dir,()=>dir*(goal-p.x)<.37)
        check(Math.abs(p.x-goal)<.55&&g.motor.grounded,'clip')
      }
      function begin(confirm=0){
        tick(10)
        check(g.village.active?.id==='heart:sneeze'&&document.querySelector('#interact .keycap').textContent==='R','rack')
        tap(5,12);check(g.director.current?.who===pollen.flower&&!g.director.current.choices,'held R')
        tap(9);tick(8);check(g.director.current.choices,'skip')
        tap(13);tap(confirm,20)
        check(label().includes('0/3')&&g.motor.grounded&&!g.motor.roll&&!g.fight.active&&!g.fight.charge,'confirm leaked')
      }
      function title(){
        const meshes=new Set()
        peg().traverse(o=>{if(o.isMesh)meshes.add(o.geometry)})
        const count=meshes.size
        meshes.forEach(geo=>geo.addEventListener('dispose',()=>meshes.delete(geo)))
        tap(9)
        for(let i=0;i<22&&document.activeElement.dataset.do!=='title';i++)tap(12)
        check(document.activeElement.dataset.do==='title','title button')
        tap(0)
        check(g.ui.mode==='title'&&count&&!meshes.size,'title or geometry')
        tap(0)
        return count
      }
      Object.assign(window,{pollen,tap,tick,lane,move,begin,title,check,wait,stored,label,peg})
      tick()
      check(g.input.labels.name==='Joy-Con'&&g.input.rightStick===right,'handedness')
      tap(0)
    },{right:rightStick,pollen:prompts})
    const resumed=()=>page.waitForFunction(()=>game.here===5&&!game.travel.busy&&game.ui.mode==='playing')
    await resumed()
    console.log(side,await page.evaluate(()=>{
      tick(12);move(1,-1,()=>game.motor.position.z<-4.65)
      const jump=document.querySelector('[data-action=jump]'),stick=document.querySelector('#stick')
      check(jump.title.endsWith(' · A')&&((jump.getBoundingClientRect().x<stick.getBoundingClientRect().x)===game.input.rightStick),'jump layout')
      begin(2)
      tap(8);check(game.ui.page==='map','map');tap(1,12)
      check(!game.motor.roll&&label().includes('0/3'),'B leaked')
      // Interact and punch at the correct clip. Neither should lift it.
      lane(-1);wait(pollen.jump);tap(5);tap(2)
      check(game.fight.active&&game.motor.grounded,'X did not attack')
      wait(pollen.missed);wait(pollen.assist)
      check(!stored().flags.includes('r5/bless'),'false credit')
      return {released:title()}
    }))
    await resumed()
    await page.evaluate(()=>{
      tick(10);check(!game.village.has('bless')&&game.village.objective.point?.id==='next','resume')
      move(0,1,()=>game.motor.position.x>-24.45)
      begin()
      // A real jump under the middle towel, while the left one is lit.
      wait(pollen.jump);tick(9);tap(0)
      wait(pollen.missed);tick(14)
    })
    await shot(side+'-miss')
    for(let i=0;i<3;i++){
      await page.evaluate(i=>{
        wait(i+'/3')
        check(label().includes(pollen.assist),'assist')
        // Follow the HUD instead of anticipating the next clip.
        const cue=document.querySelector('#objective')
        const side=pollen.directions.find(word=>cue.textContent.includes(word))
        check(side&&cue.scrollWidth<=cue.clientWidth+1,'direction')
        lane(pollen.directions.indexOf(side)-1)
        wait(pollen.jump);tick(10)
        check(document.querySelector('#objective').textContent.includes(side),'direction changed')
      },i)
      await shot(side+'-cue'+i)
      await page.evaluate(i=>{
        tap(0);wait(pollen.up);wait(pollen.caught);tick(44)
        check(stored().flags.includes('r5/bless')===(i===2),'save point')
      },i)
      if(i!==1)await shot(side+(i?'-finish':'-catch'))
    }
    console.log(side,await page.evaluate(()=>{
      tick(60)
      check(game.ui.mode==='scene','finish')
      tap(9);tick(12)
      check(game.village.objective.point?.id==='next'&&game.village.has('bless'),'road')
      begin(5);return {replay:title()}
    }))
    await resumed()
    await page.evaluate(()=>{
      tick(10)
      check(game.village.has('bless')&&game.village.objective.point?.id==='next'&&stored().flags.filter(x=>x==='r5/bless').length===1,'completed resume')
    })
  },{save,viewport:{width:568,height:320}})
}
