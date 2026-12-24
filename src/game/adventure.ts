import { applyPage,pageText } from '../i18n/page.ts'
import * as T from 'three'
import type { Actor } from '../art/contracts.ts'
import { Photo } from '../photo/photo.ts'
import { Party } from './party.ts'
import { journeys,chooseJourney } from './journeys.ts'
import { Hero, type Pose } from '../art/hero.ts'
import { heroShadow } from '../art/sole.ts'
import { StrikeTrail } from '../art/effects/trail.ts'
import { Footprints } from '../world/footprints.ts'
import { footing } from '../world/footing.ts'
import { Effects } from '../art/effects.ts'
import type { Display } from '../engine/display.ts'
import { Soundscape } from '../engine/audio.ts'
import { Input } from '../engine/input.ts'
import { Chase } from '../engine/camera.ts'
import { meetStrike } from './finisher.ts'
import { Collision, Motor, type FootContact, type MotionEvent } from '../engine/physics.ts'
import { clamp, smooth } from '../engine/math.ts'
import { Landscape } from '../world/world.ts'
import { Breeze } from '../world/life.ts'
import { t as tr } from '../i18n/adventure.ts'
import { t as menu } from '../i18n/menu.ts'
import { setLocale } from '../i18n/core.ts'
import { languages } from '../i18n/language.ts'
import { Shell, el, option, shell, localizeShell } from '../ui/shell.ts'
import { icon } from '../ui/icons.ts'
import { chart } from '../ui/map.ts'
import { approveTravel,hasSlip,travelbook } from '../ui/travelbook.ts'
import { ripe,seeds } from './seeds.ts'
import { Dew } from './dew.ts'
import { Director } from './director.ts'
import { Village } from './village.ts'
import { Combat,meadowArena } from './combat.ts'
import { regions,names } from './roster.ts'
import { Travel,stopName,type Passage } from './travel.ts'
import { Expedition } from './expedition.ts'
import type { Locality } from './locality.ts'
import { disposeTree } from '../art/mesh.ts'
import { Chimes } from '../ui/chimes.ts'
import { Workshop } from '../ui/workshop.ts'
import { reward,unclaimed } from './economy.ts'
import { Journal } from './save.ts'
import { shortName } from './parcel.ts'
import { selectionKey } from './library.ts'
import { TitleActing } from './title-acting.ts'
import { Achievements } from './awards.ts'
import { AwardAlbum } from '../ui/awards.ts'
import { ViewRecovery } from './view-recovery.ts'
import { Backups } from '../ui/backups.ts'

const DT=1/60
export class Adventure {
  display:Display
  private recovery:ViewRecovery
  world:Landscape
  physics:Collision
  camera:Chase
  hero:Actor=new Hero()
  party:Party
  shadow=heroShadow(()=>this.hero)
  effects=new Effects()
  trail=new StrikeTrail()
  tracks=new Footprints()
  private side=1
  private cover=new TitleActing()
  private shuffle=0
  audio=new Soundscape()
  life:Breeze
  motor:Motor
  input:Input
  ui:Shell
  book=new Journal()
  awards=new Achievements(this)
  stamps=new AwardAlbum(this)
  chimes=new Chimes(this)
  workshop=new Workshop(this)
  photo=new Photo(this)
  backups=new Backups(this)
  village:Locality
  travel=new Travel(this)
  director:Director
  fight:Combat
  dew:Dew
  elapsed=0
  played=0
  last=0
  accumulator=0
  nextSave=7
  guided=false
  private look=new T.Vector3()
  private normal=new T.Vector3()
  constructor(display:Display,world:Landscape) {
    this.display=display
    const {scene,camera}=display
    this.camera=new Chase(camera)
    const settings=this.book.data.settings
    if(settings.quality!==-1)this.display.select(settings.quality)
    this.world=world
    this.sightlines()
    this.physics=new Collision(this.world.land,this.world.walls)
    this.motor=new Motor(this.physics,(e,foot)=>this.motion(e,foot))
    this.life=new Breeze(this.world.land.seed)
    this.dew=new Dew(this.book,this.world.land)
    this.hero.root.position.copy(this.motor.position)
    this.hero.root.rotation.y=-.977
    this.hero.animate(1,{stance:'ponder'})
    scene.add(this.hero.root,this.shadow,this.effects.root,this.trail.root,this.tracks.root,this.life.root,this.dew.root)
    shell(this.book.data.started,this.book.profile?shortName(this.book.profile):'')
    this.ui=new Shell(el('ui'),id=>this.command(id))
    this.input=new Input(el('ui'),()=>this.audio.unlock())
    this.director=new Director(this)
    this.village=new Village(this)
    this.village.placeCamera()
    scene.add(this.village.root)
    this.fight=new Combat(this)
    this.party=new Party(this)
    el('ui').addEventListener('input',e=>{
      const node=e.target as HTMLInputElement
      const key=node.dataset.pref
      if(key&&Object.hasOwn(settings,key)){
        Object.assign(settings,{[key]:node.type==='checkbox'?node.checked:Number(node.value)})
        if(key==='quality')this.display.select(settings.quality)
        this.configure();this.save()
        if(key==='haptics'&&settings.haptics)this.input.haptics.pulse('guard')
      }
    })
    this.configure()
    this.ui.alert(this.book.error)
    this.ui.screen('title',this.input)
    this.recovery=new ViewRecovery(this)
    const checkSave=()=>{
      if(!this.book.checkForChanges())return
      if(this.ui.mode==='playing'&&!this.travel.busy)this.pause('menu',false)
      this.storageWarning()
    }
    addEventListener('storage',event=>{
      if(event.key===this.book.key||event.key===selectionKey||event.key===null)checkSave()
    })
    const foreground=()=>{
      checkSave()
      this.last=0
      this.audio.pause(this.recovery.active||document.hidden)
    }
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)foreground()
      else if(!this.recovery.active)this.suspend()
    })
    // Leaving an idle title must not claim an active journey from another tab.
    addEventListener('pagehide',()=>{if(this.ui.mode!=='title')this.save();this.audio.pause(true)})
    addEventListener('pageshow',foreground)
    if(!document.fullscreenEnabled&&!document.documentElement.requestFullscreen)
      document.querySelector<HTMLElement>('[data-do="fullscreen"]')!.hidden=true
    if(!this.recovery.active){
      this.prepareApproach()
      this.draw(0)
    }
  }
  revealTitle(){
    // Sample held pad buttons and the stick before allowing any actions.
    // A button already down needs a new press and the stick must centre.
    this.input.frame(0)
    this.input.clear()
    this.ui.controller(this.input.labels)
    this.ui.dom.inert=this.recovery.active
    requestAnimationFrame(this.tick)
  }
  private prepareApproach(){
    if(this.here!==0)return
    const roots=[...this.world.approach,this.effects.root,this.trail.root]
    if(this.book.has('rescued0'))roots.push(this.village.get('table').root)
    if(this.book.has('met'))roots.push(this.village.get('tripod').root)
    this.display.prepare(roots)
  }
  private sightlines(){
    // Exclude roof overhangs from foot collision. The orbit still has to see them.
    for(const {root} of this.world.props){
      if(root.name==='well')this.camera.lookPast(root,3.82,1.46)
      if(root.name==='stall')this.camera.lookPast(root,3.66,1.62)
    }
  }
  install(pack?:Passage){
    const {display:d,fight:f}=this
    const next=pack?.region
    if(this.world.land.id===(next?.land.id??0))return
    this.awards.reset()
    f.clear(true)
    this.clearEffects()
    this.party.reset()
    this.physics.dispose()
    disposeTree(this.village.root)
    disposeTree(this.dew.root)
    disposeTree(this.life.root)
    this.world.dispose()
    this.world=new Landscape(d.scene,d.small,next?.land,next?.climate,next)
    this.camera=new Chase(d.camera)
    this.sightlines()
    const land=this.world.land
    this.physics=new Collision(land,this.world.walls)
    this.motor=new Motor(this.physics,(e,foot)=>this.motion(e,foot))
    this.life=new Breeze(land.seed)
    this.dew=new Dew(this.book,land,next?.dew)
    d.scene.add(this.dew.root,this.life.root)
    f.arena=next?.arena??meadowArena
    f.load()
    this.village=pack?new Expedition(this,pack):new Village(this)
    this.village.placeCamera()
    d.scene.add(this.village.root)
    this.prepareApproach()
    this.ui.arrive(0)
    this.accumulator=0;this.last=0
    d.pace.clear()
    d.renderer.shadowMap.needsUpdate=true
    d.dirty=true
  }
  get saveData(){return this.book.data}
  get here(){return this.world.land.id}
  get place(){return regions[this.here]}
  configure() {
    const cfg=this.saveData.settings
    this.input.rightStick=cfg.rightStick
    this.ui.layout(cfg)
    this.input.haptics.enabled=cfg.haptics
    this.audio.setVolume(cfg.sound?.87:0,cfg.music,cfg.effects)
    this.ui.syncVolume(cfg.sound)
  }
  start(){
    this.cover.reset()
    this.shuffle=0
    this.input.clear()
    this.hero.root.rotation.y=-.977
    this.hero.root.position.copy(this.motor.position)
    const {at,started,region}=this.saveData
    if(region!==this.here){
      void this.travel.go(region,true)
      return
    }
    this.awards.reset()
    if(started)this.motor.reset(this.physics.resume(at))
    this.camera.reset(at.yaw)
    if(!started&&!this.saveData.settings.reduced&&!matchMedia('(prefers-reduced-motion: reduce)').matches)this.camera.enter()
    this.ui.arrive(this.camera.opening)
    this.display.pace.clear()
    this.saveData.started=true
    this.played=0;this.elapsedSinceSave=0;this.guided=false
    this.ui.screen('playing',this.input)
    this.party.sync()
    this.party.reset()
    this.audio.scene(this.here,this.fight.music)
    this.audio.play('chime')
    this.village.refresh();this.save();this.status()
    this.dew.root.visible=true
  }
  save(){
    if(this.ui.mode!=='title'&&!this.travel.busy&&this.here===this.saveData.region){
      const {x,z}=this.party.powers.climb?.base??this.motor.position
      this.saveData.at={x,z,yaw:this.camera.yaw}
    }
    this.saveData.seconds+=Math.floor(this.played)-Math.floor(this.played-this.elapsedSinceSave)
    this.elapsedSinceSave=0
    this.nextSave=this.played+7
    if(this.ui.mode!=='title')this.awards.reconcile()
    const warning=this.book.error
    if(!this.book.write())this.storageWarning()
    else if(warning&&!this.book.error&&el('alert').textContent===warning)this.ui.alert('')
  }
  private storageWarning(){
    this.ui.alert(this.book.error)
    if(!this.book.stale)return
    const reload=document.createElement('button')
    reload.dataset.do='reconnect'
    reload.textContent=tr('newer')
    el('alert').appendChild(reload)
  }
  private elapsedSinceSave=0
  status(){
    const {label,invite}=this.village.objective
    const task=invite?
      `<button data-do="invite" aria-label="${tr('invite',{name:names[invite]})}"><b class="keycap">${this.input.gamepad?'→':'T'}</b>${icon('partner')}${label}${icon('arrow')}</button>`:
      icon('star')+label
    el('status').innerHTML=`<div class="place">${icon('hill')} ${this.place} <small aria-label="${tr('dew')}">${icon('dew')} ${this.dew.count} / ${this.dew.items.length}</small></div><div id="objective">${task}</div>`
  }
  get suspended(){return document.hidden||this.recovery.active}
  suspend(){
    this.audio.pause(true)
    this.display.pace.pause()
    this.input.clear()
    if(this.ui.mode==='playing')this.pause('menu',false)
    else if(this.ui.mode!=='title'&&!this.travel.busy)this.save()
  }
  pause(page='menu',manual=true) {
    this.display.pace.pause()
    if(manual&&(page==='map'||this.ui.mode==='playing'))this.awards.pause(page==='map')
    this.ui.screen('paused',this.input)
    this.save()
    if(page==='map') {
      this.ui.panel('map',this.place,tr('north'),chart(this.world.land,this.motor.position,this.camera.yaw,this.dew,this.book.has('met'),this.world.region,this.village.objective,this.book.has('chapter0')))
      return
    }
    const state=this.saveData
    const waiting=this.motor.diving?tr('breath'):!this.motor.grounded?tr('air'):
      this.party.leadId==='egg'?tr('egg'):this.party.leadId==='dog'?tr('dog'):
      this.party.leadId==='frog'?tr('frog'):tr('everyone')
    this.ui.panel('menu',menu('journal'),tr('resources',{place:this.place,dew:this.dew.count,coins:state.coins}),[
      this.book.stale?option('reconnect',tr('newer'),'book'):'',
      option('close',this.book.stale?tr('noSave'):menu('resume'),'play',this.book.stale?'':waiting),option('map',tr('areaMap'),'map'),
      option('party',tr('album'),'heart',state.party.length+' / 17'),
      option('journal',tr('quests'),'scroll',hasSlip(state)?tr('odd'):''),this.stamps.menu(),this.photo.menu(),this.chimes.menu(),
      this.book.has('chapter0')?option('routes',tr('routes'),'hill'):'',
      option('gear',tr('gear'),'attack',state.inventory.length+' / 9'),
      option('learn',tr('dojo'),'skill'),option('town',tr('rebuild'),'home',unclaimed(state)?tr('collect',{n:unclaimed(state)}):state.houses.reduce((a,b)=>a+b,0)+' / 9'),
      journeys(this),option('controls',menu('guide'),'compass'),option('settings',menu('gameSettings'),'settings'),
      option('return',tr('returnTo',{place:stopName[this.here]}),'home'),option('title',tr('title'),'back'),
    ].join(''))
  }
  private chooseLanguage(id:string){
    const next=languages.find(code=>id==='locale:'+code)
    if(!next||this.ui.page!=='language')return
    const back=el('head').querySelector('button')!.dataset.do!
    const stored=setLocale(next)
    applyPage(pageText(next))
    localizeShell(this.saveData.started,this.book.profile?shortName(this.book.profile):'')
    this.ui.controller(this.input.labels,true)
    this.village.refresh()
    this.status()
    if(this.book.error)this.storageWarning()
    if(back==='settings'){
      this.ui.settings(this.saveData.settings,this.display.snapshot(),this.travel.offline.markup())
      void this.travel.offline.refresh()
    }else this.ui.screen('title',this.input)
    if(!stored)this.ui.toast(menu('cantSave'))
  }
  command(id:string) {
    if(this.recovery.active)return
    if(id==='menu'||id==='close'||id==='title')this.awards.close()
    if(this.ui.mode==='title'&&(id==='settings'||id==='changes'||id==='language')){
      this.cover.reset();this.shuffle=0
    }
    if(this.chimes.command(id))return
    if(id==='approveTravel'){
      if(this.ui.page==='travelbook')approveTravel(()=>{
        this.audio.play('ink')
        this.input.haptics.pulse('hit')
      })
      return
    }
    if(id!=='snap')this.audio.play('ui',0,.7)
    if(id==='language')return this.ui.language()
    if(id.startsWith('locale:'))return this.chooseLanguage(id)
    if(this.stamps.command(id)||this.backups.command(id)||this.photo.command(id)||chooseJourney(this,id)||this.travel.command(id)||this.party.album.command(id)||this.workshop.command(id))return
    if(this.ui.page==='party'||this.ui.page==='gear'||this.ui.page==='town'){
      this.display.renderer.shadowMap.needsUpdate=true
      this.draw(0)
    }
    switch(id){
      case 'begin':
        if(this.book.stale)location.reload()
        else this.start()
        break
      case 'sound':this.saveData.settings.sound=!this.saveData.settings.sound;this.configure();this.save();break
      case 'fullscreen':
        if(document.fullscreenElement)void document.exitFullscreen()
        else void document.documentElement.requestFullscreen?.().catch(()=>this.ui.toast(tr('fullscreen')))
        break
      case 'travelbook':this.ui.panel('travelbook',tr('odd'),tr('tip'),travelbook(this.saveData),'journal');break
      case 'journal':this.ui.panel('journal',tr('quests'),tr('forgot'),this.village.journal(),'menu');break
      case 'interact':if(this.ui.mode==='playing'&&!this.fight.boss)this.village.interact();break
      case 'invite':{
        const role=this.village.objective.invite
        if(role&&this.ui.mode==='playing'&&!this.travel.busy&&!this.party.has(role)){
          this.party.select('partner',role)
          if(this.party.buddyId===role)this.ui.toast(tr('partner',{name:names[role],quest:this.village.objective.label}),2100)
        }
        break
      }
      case 'lock':this.fight.toggle();break
      case 'settings':
        this.ui.settings(this.saveData.settings,this.display.snapshot(),this.travel.offline.markup())
        void this.travel.offline.refresh()
        break
      case 'hands':this.ui.hands(this.saveData.settings);break
      case 'controls':this.ui.controls(this.saveData.settings);break
      case 'changes':this.ui.changes();break
      case 'menu':case 'map':this.pause(id);break
      case 'center':if(!this.village.fetch?.center())this.camera.reset(this.motor.facing-Math.PI);break
      case 'return':
        this.awards.reset()
        this.village.fetch?.reset()
        this.fight.clear()
        this.motor.reset(this.world.land.spawn);this.camera.reset();this.clearEffects()
        this.party.reset()
        this.ui.screen('playing',this.input);this.save();break
      case 'close':
        this.ui.screen(this.ui.mode==='title'?'title':'playing',this.input)
        break
      case 'title':
        this.village.fetch?.reset()
        this.save()
        if(this.here!==0)this.install()
        this.motor.reset(this.world.land.spawn)
        this.party.story(true)
        this.hero.root.rotation.y=-.977
        this.clearEffects()
        this.fight.clear()
        this.audio.scene(0,'title')
        this.ui.screen('title',this.input)
        document.querySelector('.begin span')!.textContent=menu('resume')
        break
    }
  }
  private clearEffects(){
    this.effects.clear()
    this.trail.clear()
    this.tracks.clear()
    this.side=1
  }
  motion(e:MotionEvent,contact?:FootContact) {
    const p=this.motor.position
    this.village.event(e)
    this.awards.motion(e,contact==='land')
    if(e==='boundary'){this.ui.toast(tr('edge'));return}
    const m=this.motor
    if(contact||e==='step'||e==='land'){
      const land=this.world.land
      const surface=footing(land,p.x,p.z,m.wet)
      const landing=contact==='land'||e==='land'
      this.side=-this.side
      const lead=this.party.leadId
      const side=lead==='egg'?0:this.side
      this.audio.footfall(surface,m.speed,landing,side)
      this.tracks.step(land,p,m.facing,side,surface,lead,landing)
      if(landing&&side)this.tracks.step(land,p,m.facing,-side,surface,lead,true)
      if(m.wet)this.effects.burst('splash',p,m.facing,landing?.94:.63)
      else{
        const tint=surface==='snow'?0xcfecff:surface==='sand'?0xfac378:surface==='grass'?0xcddd8d:undefined
        if(landing){
          this.effects.burst('landing',p,m.facing,.82,tint)
          this.camera.shake=.026
        }else if(m.speed>4.6&&surface!=='wood'&&surface!=='stone')this.effects.burst('dust',p,m.facing,.52,tint)
      }
      return
    }
    this.audio.play(e==='roll'?'dash':e)
    this.effects.burst(e==='roll'?'dodge':e,p,m.facing,e==='splash'?.68:.82)
  }
  hints() {
    const input=this.input
    let hint=''
    if(this.saveData.settings.guides){
      if(this.played<7)hint=input.labels?tr('padGuide',input.labels):
        input.touch?(input.rightStick?tr('rightGuide'):tr('leftGuide')):tr('keyGuide')
      else if(this.played<12&&!this.dew.count)hint=tr('dewGuide')
      if(this.village.active||this.book.has('met')||this.fight.activeFight)hint=''
    }
    if(el('guide').textContent!==hint)el('guide').textContent=hint
  }
  simulate(dt:number) {
    const m=this.motor,h=this.input,c=this.camera
    if(this.fight.boss||this.fight.foes.some(e=>e.aggro&&e.position.distanceToSquared(m.position)<20)){
      this.village.active=undefined
      el('interact').hidden=true
    }
    else this.village.near(m.position)
    if(!el('interact').hidden&&!this.fight.boss&&h.pressed('interact')&&this.village.active){this.village.interact();return}
    this.played+=dt
    this.elapsedSinceSave+=dt
    const dx=h.x*Math.cos(c.yaw)+h.z*Math.sin(c.yaw)
    const dz=h.z*Math.cos(c.yaw)-h.x*Math.sin(c.yaw)
    this.fight.step(dt,dx,dz)
    if(this.ui.mode==='playing'&&!this.travel.busy&&!(this.fight.boss&&this.fight.timeLock>0))this.village.step(dt)
    if(this.ui.mode!=='playing')return
    this.dew.update(this.elapsed,m.position,true,(pos,label)=>{
      this.party.gain()
      this.audio.play('coin')
      this.effects.burst('coin',pos,0,.492)
      if(!this.here&&this.book.has('chapter0'))this.village.refresh()
      this.status()
      if(this.dew.count===this.dew.items.length){
        this.audio.play('win')
        const ready=this.book.has('chapter0')&&ripe(this.saveData,this.here)
        this.ui.toast(ready?tr('water',{seed:seeds[this.here].name}):tr('finishDew',{place:this.place}),3900)
      }else this.ui.toast(tr('foundDew',{place:label,n:reward(this.saveData,8)}),1850,true)
      this.save()
    })
    this.awards.tick(dt)
    if(this.played>=this.nextSave)this.save()
  }
  tick=(now:number)=>{
    requestAnimationFrame(this.tick)
    if(this.suspended||this.travel.busy)return
    const still=this.ui.mode==='paused'||this.ui.mode==='title'&&!!this.ui.page
    if(still)this.display.pace.pause()
    else if(!this.display.sample(now))return
    const dt=this.last?clamp((now-this.last)*.001,0,.12):DT
    this.last=now
    const h=this.input
    h.frame(dt)
    this.ui.controller(h.labels)
    this.awards.present(dt)
    if(this.ui.page==='finder'){
      this.photo.frame(dt);h.end();return
    }
    if(this.ui.mode==='scene'){
      this.director.tick(dt);h.end();this.draw(dt);return
    }
    if(this.ui.mode!=='playing'){
      // The cover consumes its own gestures. D-pad, Back, and confirm
      // retain ordinary menu semantics whenever a panel owns focus.
      if(this.ui.mode==='title'&&!this.ui.page){
        const hit=h.pressed('attack'),roll=h.pressed('dodge'),flap=h.pressed('skill')
        this.ui.navigate(h)
        if(this.ui.mode==='title'&&!this.ui.page){
          const hint=el('playHint')
          const keys=h.titleDevice==='pad'&&h.labels
          const tip=keys?tr('pad',keys):
            h.titleDevice==='touch'?tr('touch'):tr('keys')
          if(tip!==hint.textContent)hint.textContent=tip
          if(Math.hypot(h.x,h.z)>.34)this.shuffle+=dt
          if(this.shuffle>.17&&(hit||roll||flap))this.awards.earn('play-before')
          this.draw(dt,hit,roll,flap)
        }
        h.end()
        return
      }
      this.ui.navigate(h)
      h.end()
      if(this.ui.page==='chimes')this.chimes.frame(dt)
      else if(this.ui.page==='party'||this.ui.page==='gear')this.party.album.draw(dt)
      else if(this.ui.page==='town')this.workshop.frame(dt)
      else if(this.ui.mode==='title'&&(!this.ui.page||this.display.dirty))this.draw(dt)
      else if(this.ui.mode==='paused'&&this.display.dirty)this.display.draw()
      return
    }
    const wantsMap=h.pressed('map')
    if(h.pressed('menu')||wantsMap){
      this.pause(wantsMap?'map':'menu')
      return
    }
    if(h.pressed('center'))this.command('center')
    if(this.village.objective.invite&&(h.pressed('invite')||h.pressed('right')))this.command('invite')
    const settings=this.saveData.settings
    const sensitivity=settings.sensitivity*2.7/Math.max(380,Math.min(innerWidth,innerHeight))
    this.camera.orbit(h.dx*sensitivity,h.dy*sensitivity*(settings.invert?-.73:.73))
    this.camera.zoom=clamp(this.camera.zoom+h.wheel,3.28,10)
    h.dx=h.dy=h.wheel=0
    this.accumulator+=dt
    while(this.accumulator>=DT&&this.ui.mode==='playing'){
      this.simulate(DT);this.accumulator-=DT;h.end()
    }
    if(this.ui.mode!=='playing')this.accumulator=0
    this.hints()
    this.draw(dt)
  }
  draw(dt:number,attack=false,dodge=false,skill=false) {
    this.elapsed+=dt
    const d=this.display,m=this.motor,p=m.position,t=this.elapsed
    const cover=this.ui.mode==='title'
    const pose:Pose={speed:m.speed,roll:m.roll,air:m.grounded?0:1}
    this.hero.root.position.copy(p)
    if(m.grounded&&!m.roll)this.hero.root.position.y+=.012
    this.hero.root.rotation.order='YXZ'
    this.hero.root.rotation.x=m.diving?.51+.08*Math.sin(t*3.3):0
    if(m.diving)this.hero.root.position.y+=.22
    this.dew.root.visible=!cover&&this.ui.mode!=='scene'
    if(cover){
      this.camera.cover(p,t)
      pose.stance='ponder';pose.look=.12
      if(!this.ui.page)this.cover.apply(this,pose,dt,this.input.x,this.input.z,attack,dodge,skill)
      else this.hero.root.rotation.y=-.977
    }else if(this.ui.mode==='scene'){
      this.director.frame(dt)
      pose.stance='ponder';pose.speed=0
      pose.mouth=this.director.current?.actor==='frog'?this.director.mouth:0
      if(this.village.egg&&this.director.focus===this.village.egg.root)pose.glance=this.director.current?.shot==='summit'?-.82:1
    }else{
      const arc=this.party.powers.arc
      this.camera.yaw+=arc
      const f=this.fight,target=f.finishTarget
      this.camera.follow(dt,m,this.physics,f.lock?.position,this.saveData.settings.reduced,!!f.lock?.boss,
        target?{actor:target.position,height:target.top,weight:f.finishWeight}:undefined)
      this.camera.yaw-=arc
      this.ui.arrive(smooth(.1,.75,this.camera.opening))
      this.hero.root.rotation.y=m.facing
      Object.assign(pose,this.fight.pose)
      if(pose.contact)this.hero.root.rotation.y=meetStrike(this.party.leadId,this.hero.root.position,m.facing,pose.contact,pose.punch??0)
      if(this.party.leadId==='egg')pose.glance=this.party.rescueLean
      if(m.gliding||m.diving)pose.stance='glide'
      pose.carry=this.party.lift
      pose.lower=this.party.waitSignal
      if(this.party.powers.climb){
        pose.climb=this.party.powers.climb.phase;pose.air=1;pose.speed=0
      }
      if(this.party.powers.darting){pose.punch=.79;pose.speed=7}
      if(this.party.powers.swinging){pose.punch=.96;pose.air=1;pose.speed=0;pose.stance='proud'}
      if(this.party.powers.rolling){pose.roll=this.party.powers.rotation;pose.speed=0}
    }
    this.hero.root.visible=!this.director.stage&&!this.director.current?.insert&&(this.ui.mode!=='scene'||this.director.current?.actor==='frog'||this.director.focus===undefined||m.position.distanceTo(this.director.focus.position)>1.55)
    this.shadow.visible=this.hero.root.visible&&!m.diving&&!this.party.powers.climb
    this.hero.detail?.(!cover&&this.ui.mode!=='scene'&&d.quality<2&&d.camera.position.distanceToSquared(p)>26)
    this.hero.animate(dt,pose)
    this.hero.conform?.(dt,this.physics,m.diving)
    if(!cover&&this.ui.mode!=='scene')this.party.wardrobe?.update(dt,pose)
    const land=this.world.land
    const shadowAt=cover||pose.contact?this.hero.root.position:p
    const floor=Math.max(land.water,land.floor(shadowAt.x,shadowAt.z))
    this.shadow.position.set(shadowAt.x,floor+.059,shadowAt.z)
    const {x,z}=shadowAt
    const hx=(land.floor(x+.1,z)-land.floor(x-.1,z))*5
    const hz=(land.floor(x,z+.1)-land.floor(x,z-.1))*5
    if(m.grounded&&m.roll===0&&p.y>=land.water&&this.hero instanceof Hero)this.hero.incline(hx,hz)
    this.shadow.quaternion.setFromUnitVectors(this.look.set(0,0,1),this.normal.set(-hx,1,-hz).normalize())
    this.shadow.scale.setScalar(this.hero.root.scale.x*(1-.46*smooth(.02,2.5,shadowAt.y-floor)))
    this.world.update(t,p,d.camera,d.quality,dt,this.director.current?.shot==='summit'?this.village.watcher?.root.position??p:p)
    this.life.update(t)
    this.village.animate(t,dt)
    this.fight.animate(dt)
    this.party.animate(dt)
    const fx=this.fight.stopped>0?0:this.fight.slowTime>0?dt*.56:dt
    if(this.ui.mode==='playing'){
      this.tracks.update(fx)
      if(!this.saveData.settings.reduced)this.trail.update(fx,this.hero,pose,this.fight.active,this.saveData.gear[0],d.camera)
      else this.trail.clear()
    }else this.trail.clear()
    this.effects.update(fx,d.camera)
    this.audio.ambience(1-smooth(.7,12,land.bank(p.x,p.z)),m.diving?.04:m.gliding?.92:.38,this.here===1?.7:this.world.air.evening.value,m.diving)
    if(!m.diving)this.world.mirror.render(d.renderer,d.camera,d.quality,t)
    if(this.ui.mode==='scene')d.draw(this.director.distance,this.director.aperture)
    else d.draw()
  }
}
