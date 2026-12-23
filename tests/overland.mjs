// Executed in the running client at a fixed simulation rate. Move with the
// same two axes and inputs as a controller. Fail on obstructions or death.
export function controls(){
  const g=game,h=g.input,f=g.fight
  const loc=()=>g.motor.position
  const show=p=>[p.x,p.y,p.z].map(k=>k?.toFixed(2))
  const check=(v,why)=>{
    if(v)return
    const m=g.motor,q=m.position,r=g.village
    const walls=g.world.walls.filter(w=>Math.hypot(w.x-q.x,w.z-q.z)<4+Math.max(w.width,w.depth)*.5)
    throw Error(why+' '+JSON.stringify({
      mode:g.ui.mode,point:show(q),region:g.here,task:r.objective.label,near:r.active?.id,
      floor:m.grounded,hp:f.health,attack:f.active,foes:f.foes.filter(c=>c.alive&&c.aggro).map(o=>[o.name,show(o.position),o.health]),
      obstacles:walls.slice(0,4).map(w=>[...show(w),w.width.toFixed(1),w.depth.toFixed(1)]),
    }))
  }
  const point=(id,x=0,z=0)=>{
    if(Array.isArray(id))return {x:id[0]+x,z:id[1]+z}
    const p=typeof id==='string'?g.village.get(id)?.root.position:id
    check(p,'Missing '+id)
    return {x:p.x+x,z:p.z+z}
  }
  const dist=p=>Math.hypot(p.x-loc().x,p.z-loc().z)
  const stop=()=>{h.x=h.z=0}
  const aim=(p,speed=1)=>{
    const a=Math.atan2(p.x-loc().x,p.z-loc().z)-g.camera.yaw
    h.x=Math.sin(a)*speed;h.z=Math.cos(a)*speed
  }
  const tick=frames=>frameLogic(frames)
  const press=(id,n=1)=>{h.tap(id);tick(n)}
  const hold=(id,on=true)=>h.button(id,'touch',on)
  const talk=(choice=0)=>{
    for(let i=0;i<50&&g.ui.mode==='scene';i++)g.director.next(choice)
    check(g.ui.mode==='playing','Did not leave scene')
  }
  const skirmish=(all=false)=>{
    let i=0,phase=0,fury=false
    while(i++<3800&&g.ui.mode==='playing'){
      const o=f.boss||f.target(all?13:7)
      if(!o?.alive)break
      const d=dist(o.position)
      if(d>o.radius+1.24)aim(o.position)
      else stop()
      if(d<o.radius+2.4&&i%15===1)h.tap('attack')
      if(d<4.2&&f.skillTime<=0&&i%22===3)h.tap('skill')
      if(d<4.2&&g.party.cooldown<=0&&i%17===7)h.tap('partner')
      if(d<5&&g.party.fusion.ready)h.tap('fusion')
      if(o.state==='wind'&&o.delay<.172&&o.delay>.108&&!g.motor.dodgeCooldown)h.tap('dodge')
      tick(1)
      if(o.boss&&g.audio.mood==='fury')fury=true
      phase=Math.max(o.phase,phase)
    }
    stop()
    check(i<3800&&g.ui.mode!=='paused','Combat stalled')
    if(phase===2)check(fury,'Second phase score did not start')
    return phase
  }
  const walk=(id,range=1.65,clear=true)=>{
    const p=point(id)
    let n=0,closest=Infinity,stall=0
    while(dist(p)>range&&n++<1350){
      check(g.ui.mode==='playing','While walking to '+JSON.stringify(id))
      if(clear&&f.foes.some(o=>o.alive&&o.aggro&&dist(o.position)<6)){
        skirmish()
        stall=0;closest=Infinity
        continue
      }
      if(dist(p)<closest-.08){closest=dist(p);stall=0}
      if(++stall>80)break
      aim(p,Math.min(1,.4+dist(p)*.37))
      tick(1)
    }
    stop()
    tick(12)
    check(dist(p)<=range+.56,'Blocked towards '+JSON.stringify(id)+' '+show(p))
  }
  const path=(...nodes)=>{for(const n of nodes)walk(n,Array.isArray(n)?.65:1.57)}
  const use=(id,choice=0)=>{
    check(g.village.active?.id===id,'Cannot interact with '+id)
    press('interact')
    if(choice!==null)talk(choice)
  }
  const meet=(id,choice=0)=>{
    walk(id)
    if(!g.village.active&&f.activeFight){skirmish();walk(id)}
    use(id,choice)
  }
  const boss=()=>{
    const id=g.here?'seal':'echo'
    walk(id)
    skirmish(true)
    check(f.canBegin(),'Guards remain')
    meet(id)
    check(f.boss,'No boss summoned')
    check(g.audio.mood==='boss','No first phase music')
    const phase=skirmish()
    tick(180)
    check(phase===2,'Boss skipped second phase')
    talk()
    check(g.book.has('boss'+g.here),'Guardian has not fallen')
    if(g.here)check(g.book.has('chapter'+g.here),'Missing chapter')
  }
  const rest=()=>{tick(360);check(!f.activeFight,'Still in battle')}
  const menu=(...buttons)=>{
    g.command('menu')
    for(const id of buttons){
      const btn=document.querySelector('#content [data-do="'+id+'"]')
      check(btn&&!btn.disabled,'Disabled menu item '+id)
      btn.click()
    }
    if(g.ui.mode==='paused')g.command('close')
    check(g.ui.mode==='playing','Return to field')
  }
  window.v={walk,path,dist,point,aim,stop,skirmish,talk,tick,press,hold,check,use,meet,boss,rest,menu}
}
