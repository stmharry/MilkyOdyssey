import { t } from '../i18n/battle.ts'
import { locale } from '../i18n/core.ts'
import { ripe } from './seeds.ts'
import * as T from 'three'
import { heroShadow } from '../art/sole.ts'
import { placeShield } from '../art/shield.ts'
import { disposeTree } from '../art/mesh.ts'
import { Wardrobe } from '../art/gear.ts'
import { CompanionPath } from './follow.ts'
import { Powers } from './powers.ts'
import { Fusion } from './fusion.ts'
import { Tracking } from '../art/tracking.ts'
import type { Actor } from '../art/contracts.ts'
import type { Adventure } from './adventure.ts'
import { distance, heading, decay, clamp, turn, mix, smooth } from '../engine/math.ts'
import { befriend, bondLevel, chooseRole, createActor, souls } from './souls.ts'
import { names, type Role } from './roster.ts'
import { el,action } from '../ui/shell.ts'
import { Album } from '../ui/album.ts'
import type { PointOfInterest } from './locality.ts'
import type { Enemy } from './enemy.ts'
import { perch } from './perches.ts'

interface Trace {id:string;position:T.Vector3;name:string}
/** Combat and exploration use the same two travelling actors.
 * The original narrator still appears in story cutaways after switching. */
export class Party {
  base:Actor
  lead:Actor
  buddy?:Actor
  album:Album
  fusion:Fusion
  powers:Powers
  wardrobe?:Wardrobe
  leadId:Role='frog'
  buddyId?:Role
  private shadow=heroShadow(()=>this.buddy)
  private bubble=new T.Mesh(new T.SphereGeometry(1,24,16),new T.ShaderMaterial({
    vertexShader:`varying float rim;void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      rim=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))),2.);
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`varying float rim;void main(){gl_FragColor=vec4(.38,.965,1.,.034+.83*rim);}`,
    transparent:true,depthWrite:false,
  }))
  private tracking=new Tracking()
  private origin=new T.Vector3()
  private aim=new T.Vector3()
  private offset=new T.Vector3()
  private path=new CompanionPath()
  private follow=new T.Vector3()
  private last=new T.Vector3()
  private speed=0
  private leap=0
  private carrying=0
  private perchPoint=new T.Vector3()
  private standing=0
  private revival=0
  private castTime=0
  private asksPlayer=false
  private supportPending=0
  private delay=0
  private nearTime=0
  private language=locale()
  private button:HTMLElement
  private trophy:HTMLElement
  private trailTime=0
  private calm=0
  trace?:Trace
  spent=false
  cooldown=0
  constructor(readonly g:Adventure){
    this.base=this.lead=g.hero
    this.bubble.visible=this.shadow.visible=false
    g.display.scene.add(this.shadow,this.tracking.root,this.bubble)
    el('actions').insertAdjacentHTML('beforeend',action('partner',t('assist'),'R'))
    this.button=el('actions').querySelector('[data-action=partner]')!
    this.button.hidden=true
    el('hud').insertAdjacentHTML('beforeend','<button hidden id="mate" data-do="party"></button>')
    this.trophy=el('mate')
    this.album=new Album(this)
    this.fusion=new Fusion(this)
    this.powers=new Powers(this)
  }
  get lift(){return smooth(.12,.894,this.carrying)}
  get state(){return this.g.saveData}
  has(r:Role){return this.leadId===r||this.buddyId===r}
  costume(){
    const s=this.state
    const tall=this.leadId==='veil'?3.24:this.leadId==='rabbit'?2.95*this.lead.root.scale.y:0
    const hat=s.gear[2]==='chef'&&this.leadId!=='rabbit'?.22:0
    this.g.camera.crown=this.standing=tall?tall+hat:0
    this.lead.kit?.(s.kits.includes(s.lead)&&!s.gear[2])
    this.buddy?.kit?.(s.kits.includes(s.partner))
    this.g.display.renderer.shadowMap.needsUpdate=true
    if(!this.wardrobe&&!s.gear.some(Boolean))return
    this.wardrobe??=new Wardrobe(this.lead,this.leadId)
    this.wardrobe.equip(s.gear[0],s.gear[1],s.gear[2])
  }
  portraitLayers(){
    return [this.lead.root,this.buddy?.root,this.shadow,this.bubble,this.tracking.root]
  }
  story(value:boolean){
    if(this.wardrobe)this.wardrobe.visible=!value
    this.g.hero=value?this.base:this.lead
    this.lead.root.visible=!value
    this.base.root.visible=value||this.lead===this.base
    if(this.buddy)this.buddy.root.visible=!value
    this.shadow.visible=!value&&!!this.buddy
    if(value){this.bubble.visible=false;this.tracking.root.visible=false}
  }
  recruit(role:Role,auto=false) {
    const s=this.state,g=this.g
    if(s.party.includes(role)){
      // A previous journey may have unlocked the echo. Honour the
      // invitation without resetting the bond or replacing a chosen lead.
      if(auto&&!this.has(role))this.select('partner',role)
      return false
    }
    s.party.push(role)
    s.bonds[role]=1
    if(auto||s.party.length===2)s.partner=role
    this.sync()
    g.audio.play('quest');g.effects.burst('quest',g.motor.position,g.motor.facing,1.3)
    g.save()
    return true
  }
  gain(n=1,role=this.buddyId) {
    if(!role)return
    if(befriend(this.state,role,n)){
      this.g.audio.play('chime')
      this.g.ui.toast(t('bond',{name:names[role],level:bondLevel(this.state,role)}))
    }
  }
  select(slot:'lead'|'partner',role:Role) {
    const g=this.g
    if(g.fight.activeFight){g.ui.toast(t('swapLater'));return}
    if(!chooseRole(this.state,slot,role))return
    this.sync();g.save()
    g.effects.burst('quest',g.motor.position,g.motor.facing)
    g.audio.play('chime')
  }
  sync(){
    const s=this.state,g=this.g
    const id=s.party.length>1?s.partner:undefined
    if(g.motor.diving&&s.lead!=='fish'&&id!=='fish')g.motor.surface()
    if(this.leadId!==s.lead){
      this.wardrobe?.dispose();this.wardrobe=undefined
      if(this.lead!==this.base)disposeTree(this.lead.root)
      this.leadId=s.lead
      this.lead=s.lead==='frog'?this.base:createActor(s.lead)
      this.lead.root.position.copy(g.motor.position)
      if(this.lead!==this.base)g.display.scene.add(this.lead.root)
    }
    if(id!==this.buddyId){
      if(this.buddy)disposeTree(this.buddy.root)
      this.buddyId=id
      this.buddy=id?createActor(id):undefined
      if(this.buddy){
        g.display.scene.add(this.buddy.root)
      }
    }
    this.costume()
    this.story(false)
    this.fusion.sync()
    this.place()
    this.button.hidden=this.trophy.hidden=!id
    this.relabel()
    g.village.refresh();g.status()
  }
  private relabel(){
    const id=this.buddyId,g=this.g
    this.language=locale()
    if(id){
      this.button.title=names[id]+' · '+souls[id].skill+' · '+(g.input.labels?.partner??'R')
      this.button.ariaLabel=this.button.title
      this.button.dataset.label=names[id]
      this.trophy.innerHTML=`<b>${g.input.labels?.partner??'R'}</b> ${names[id]}<i></i>`
      // The new cooldown node needs a label even when the count is unchanged.
      delete this.button.dataset.remain
    }else{
      this.button.ariaLabel=t('assist')
      this.button.title=t('assist')+' · '+(g.input.labels?.partner??'R')
    }
    const skill=el('actions').querySelector<HTMLElement>('[data-action=skill]')!
    skill.title=souls[this.leadId].skill+' · '+(g.input.labels?.skill??'Q');skill.ariaLabel=skill.title
  }
  place(){
    this.trace=undefined
    this.trailTime=this.leap=this.carrying=0
    this.g.camera.crown=this.standing
    if(!this.buddy)return
    this.buddy.root.position.copy(this.g.motor.position)
    this.follow.copy(this.g.motor.position)
    this.updateCompanion(.13,true)
  }
  reset(){
    this.spent=false;this.nearTime=this.delay=this.cooldown=this.supportPending=this.castTime=0
    this.calm=this.revival=0;this.fusion.stop();this.place();this.powers.clear()
  }
  rescue(){
    if(!this.has('egg')||this.spent)return false
    this.spent=true
    this.revival=1.8
    const g=this.g,f=g.fight
    f.health=Math.ceil(f.maxHP*(.32+.037*bondLevel(this.state,'egg')))
    f.flinch=f.red=0;f.immune=2.14;f.shield=2.9
    f.slowTime=.82
    g.audio.play('heal');g.audio.voice('egg')
    f.signal(t('rescue'),2.35)
    g.effects.burst('revive',g.motor.position,g.motor.facing,1.5)
    this.gain(2,'egg')
    return true
  }
  private get signalTime(){
    return !this.fusion.active&&this.buddyId==='sigma'?this.castTime/.71:0
  }
  private get raisedHand(){
    const t=this.signalTime
    return smooth(0,.36,t)*(1-smooth(.69,1,t))
  }
  get waitSignal(){
    return this.asksPlayer?this.raisedHand:0
  }
  // Even during the rescue the face is immobile. Wait until the first
  // burst has cleared before giving the body one tiny, late lean.
  get rescueLean(){
    if(!this.revival||this.state.settings.reduced)return 0
    const age=1.8-this.revival
    return smooth(.756,.957,age)-smooth(1.017,1.426,age)
  }
  private findTrace(){
    const g=this.g
    const secrets:PointOfInterest[]=g.village.points.filter(p=>p.id.startsWith('nose')&&p.enabled())
    const options:Trace[]=secrets.map(p=>({id:p.id,position:p.root.position,get name(){return t('buried')}}))
    if(!options.length){
      for(const it of g.dew.items)if(it.icon.visible)options.push({id:it.id,position:it.position,get name(){return t('dew',{place:it.label})}})
      for(const p of g.village.points)if(p.id.startsWith('memory')&&p.enabled())options.push({id:p.id,position:p.root.position,get name(){return t('chest')}})
      // An accompanying dog offers its letter first. A second sniff
      // switches back to treasure. As leader, keep the nearest route.
      const twig=g.village.fetch?.site
      if(twig&&!g.book.has('fetch')&&(this.trace?.id!==twig.id||!options.length)){
        if(this.buddyId==='dog')options.length=0
        options.push({id:twig.id,get name(){return t('twig')},position:twig.root.position})
      }
    }
    if(!options.length&&!g.here){
      // A ripe bowl is the last scent in the village. Preserve the order
      // of letters, drops and keepsakes on existing journeys.
      for(const p of g.village.points){
        if(p.id.startsWith('garden/')&&ripe(this.state,Number(p.id.slice(7)))){
          options.push({id:p.id,position:p.root.position,get name(){return t('flower')}})
        }
      }
    }
    const from=g.motor.position
    this.trace=options.sort((a,b)=>distance(a.position,from)-distance(b.position,from))[0]
    this.trailTime=38
    if(this.trace)g.ui.toast(t('scent',{target:this.trace.name,meters:Math.ceil(distance(this.trace.position,from))}),2500)
    else g.ui.toast(t('tail'))
    g.village.refresh()
  }
  strike(from:T.Vector3,foe:Enemy,power:number,guard:number){
    const g=this.g,f=g.fight
    const n=foe.damage(power*f.damageMultiplier,guard,heading(from,foe.position),7.3)
    if(n){
      this.fusion.earn(13)
      f.hits++;f.comboTimer=2.2
      f.float(foe.position,String(n),'strong',foe.top*.81)
      g.effects.burst('critical',foe.position,foe.yaw,.93)
      g.audio.play('hit')
    }
  }
  cast(role:Role,partner:boolean){
    const mimic=role==='little'
    const voice=role
    // Little borrows the travelling partner's action but spends its own cooldown.
    if(mimic)role=partner?this.leadId:this.buddyId??'frog'
    const g=this.g,f=g.fight,m=g.motor,p=m.position
    const foe=f.target(role==='powder'?16:role==='dog'?13:role==='cat'?10.51:7.69)
    const target=foe?.position??p
    const strength=(1+(bondLevel(this.state,voice)-1)*.095)*(mimic?.91:1)
    const yaw=foe?heading(p,target):m.facing
    const area=(origin:T.Vector3,r:number,damage:number,guard:number)=>{
      for(const e of f.foes)if(e.alive&&distance(e.position,origin)<r+e.radius*.54)this.strike(p,e,damage*strength,guard)
    }
    if(partner){
      this.asksPlayer=role==='sigma'&&!foe&&m.speed<1
      this.castTime=.71;this.cooldown=(role==='egg'?10:7.8)*f.supportScale/strength
      g.audio.voice(voice)
      this.origin.copy(this.buddy?.root.position??p)
      this.aim.copy(target)
      this.leap=foe&&role!=='egg'?.61:0
    }
    if(mimic)g.effects.burst('shock',p,yaw,.82,0xd0ef7f)
    if(g.village.tap(role,partner))return
    switch(role){
      case 'egg':
        f.shield=(partner?4.3:3.55)*strength
        g.effects.burst('shield',p,yaw,1.33)
        g.audio.play('guard')
        area(p,4.6,partner?9:21,33)
        break
      case 'dog':
        if(!foe){
          this.findTrace();this.cooldown=partner?2.5*f.supportScale:this.cooldown
          if(!partner)f.skillTime=2.5*f.cooldownScale
          g.effects.burst('bell',p,yaw,.88,0x79ffe3)
          return
        }
        if(!partner)m.push(yaw,Math.min(57,distance(target,p)*8.7))
        area(target,2.65,partner?31:39,51)
        g.effects.burst('uppercut',target,yaw,1.13,0x9cfedf)
        break
      case 'frog':
        area(target,5.12,32,32)
        g.effects.burst('slam',target,yaw,1.37)
        break
      case 'rooster':
        area(p,6.8,partner?24:35,51)
        for(const e of f.foes)if(e.alive&&distance(e.position,p)<7)e.slow=Math.max(e.slow,1.26)
        g.effects.burst('petals',p,yaw,1.4,0xffffba)
        g.effects.burst('uppercut',p,yaw,1.54,0xffffba)
        if(!partner&&!m.grounded)m.velocity.y=Math.max(m.velocity.y,6.5)
        break
      case 'powder':{
        const mark=foe?target:this.aim.set(p.x+Math.sin(yaw)*6.62,p.y,p.z+Math.cos(yaw)*6.62)
        this.powers.hook(mark,strength,foe)
        break
      }
      case 'sigma':
        this.leap=0
        this.powers.still((partner?1.84:2.04)*strength)
        area(p,5.14,partner?15:19,27)
        break
      case 'soy':
        this.powers.brew(p,4.94*strength)
        area(p,4.94,partner?14:21,33)
        break
      case 'tea':
        this.leap=0
        this.powers.decoy(p,3.94*strength)
        if(foe)m.push(yaw+Math.PI,22.73)
        f.immune=Math.max(f.immune,.49)
        break
      case 'cat':
      case 'rabbit':
        this.leap=0
        this.powers.dash(yaw,strength,role==='cat',foe)
        break
      case 'fish':
        for(const e of f.foes)if(e.alive&&distance(e.position,p)<7.7)e.slow=Math.max(3.2*strength,e.slow)
        area(p,7.7,partner?26:34,36)
        g.effects.burst('frost',p,yaw,1.77,0x69eaff)
        g.audio.play('splash',0,1,.84)
        break
      case 'veil':
        f.shield=Math.max(f.shield,5.36*strength)
        this.powers.wall(yaw)
        area(p,4.93,partner?19:27,58)
        g.effects.burst('shield',p,yaw,1.22,0xffcb93)
        g.audio.play('guard')
        break
      case 'bottle':{
        const hp=f.health
        f.health=Math.min(f.maxHP,hp+Math.round(f.maxHP*.42*strength))
        f.immune=Math.max(f.immune,1.25)
        f.signal(t('warmth',{amount:Math.round(f.health-hp)}),1.1)
        g.effects.burst('heal',p,yaw,1.38,0x9affe2)
        g.audio.play('heal')
        area(p,3.44,14,16)
        return
      }
      case 'mouse':
        area(target,4.81,partner?19:24,88)
        g.effects.burst('coin',target,yaw,1.42,0xffdb61)
        g.audio.play('coin',0,.96,.83)
        break
      case 'bean':
        this.powers.roll(yaw,strength)
        f.immune=Math.max(f.immune,.93)
        break
      case 'trickster':
        this.powers.mine(strength)
        break
    }
    if(partner||mimic)f.signal(t('partnerSkill',{name:names[voice],skill:souls[role].skill}),1.06)
  }
  step(dt:number){
    const g=this.g
    for(const k of ['cooldown','supportPending','castTime','trailTime','leap','revival'] as const)this[k]=Math.max(0,this[k]-dt)
    if(this.trace&&(this.trailTime<=0||this.state.found.includes(this.trace.id))){
      this.trace=undefined;g.village.refresh()
    }
    this.powers.step(dt)
    if(!this.buddyId)return
    this.fusion.step(dt)
    if(this.powers.moving)return
    if(g.input.pressed('partner'))this.supportPending=.26
    if(this.supportPending&&this.cooldown<=0&&!this.fusion.active){
      this.supportPending=0
      this.cast(this.buddyId,true)
    }
    if(this.spent){
      this.calm=g.fight.activeFight?0:this.calm+dt
      if(this.calm>12){this.spent=false;this.calm=0}
    }
    this.nearTime+=dt
    if(this.nearTime>1&&g.motor.speed>1.6){
      this.nearTime=0
      this.delay++
      if(this.delay>=48){this.delay=0;this.gain();this.gain(1,this.leadId)}
    }
  }
  private updateCompanion(dt:number,snap=false){
    const g=this.g,m=g.motor,c=this.buddy!
    const position=c.root.position,p=m.position
    const land=g.world.land
    const fetch=g.village.fetch
    if(!snap&&this.buddyId==='dog'&&fetch?.active){
      fetch.buddy(c,dt)
      this.shadow.position.set(position.x,land.floor(position.x,position.z)+.043,position.z)
      this.shadow.scale.setScalar(c.root.scale.x*.91)
      return
    }
    // Give both actors room as the camera swings around a finisher.
    // Movement input and the lead's heading keep their original axes.
    const a=g.camera.companionYaw
    // Give the timekeeper's elbows and the lead's ladle room. Close
    // ranks when the player zooms in or a wall brings the camera forward.
    const room=this.buddyId==='sigma'?.51*smooth(5.3,7,Math.min(g.camera.zoom,g.camera.distance)):0
    const side=m.diving?1.89:g.fight.activeFight?2.06+1.68*g.camera.companionStep:1.65+room
    const tail=m.diving?-.24:g.fight.activeFight?.83-1.29*g.camera.companionStep:.74
    const tracking=this.buddyId==='dog'&&!g.fight.activeFight&&this.trace
    if(tracking){
      const sight=this.last.copy(p);sight.y+=.88
      const goal=this.tracking.waypoint??tracking.position
      const y=heading(p,goal)
      this.offset.set(Math.sin(y),0,Math.cos(y))
      const clear=g.physics.clearLength(sight,this.offset,Math.min(1.92,distance(p,goal)))
      this.follow.copy(p).addScaledVector(this.offset,clear)
    }else{
      // On resume the render camera still points at the title. Choose the
      // first shoulder from the saved view before either actor is drawn.
      let lens=g.display.camera.position
      if(snap){
        const {pitch,zoom}=g.camera
        const depth=zoom*Math.cos(pitch)
        lens=this.offset.set(Math.sin(a)*depth,1.99+zoom*Math.sin(pitch),Math.cos(a)*depth).add(p)
      }
      const travel=m.diving||g.fight.activeFight?undefined:{
        lens,velocity:m.velocity,height:c.root.scale.y*.8,dt,
        // On the button side of a small phone, walk half a step ahead.
        // This keeps the egg's eyes and the timekeeper's raised hand clear.
        farSide:g.input.touch&&innerWidth<=690?(g.input.rightStick?-1:1):0,
        largeActions:this.state.settings.largeActions,
      }
      this.path.target(this.follow,p,a,side,tail,g.physics,m.diving,snap,travel)
    }
    this.follow.y=land.floor(this.follow.x,this.follow.z)
    const d=distance(position,this.follow)
    const speed=snap||d>8.5?1:Math.min(1,dt*(d>.41?clamp(4+d*2,4,12)/d:6))
    this.last.copy(position)
    // Take off beside the leader while jump is held. Rise above the
    // ears before moving in, then reverse the arc on release or landing.
    const glide=this.buddyId==='rooster'&&!this.fusion.active&&!this.powers.climb&&!this.powers.swinging&&!m.diving
    const soaring=glide&&!m.grounded&&(m.gliding||(m.airTime>.147&&g.input.held('jump')&&m.velocity.y>-.45))
    this.carrying=glide?clamp(this.carrying+dt*(soaring?3.82:-4.28),0,1):0
    const flying=this.carrying>0
    const rise=smooth(0,.646,this.carrying)
    const close=smooth(.43,1,this.carrying)
    // Start framing the pair before the bird rises on the near shoulder.
    // Keep room for the falling feet while the camera settles after release.
    const launch=glide&&!m.grounded&&m.airTime>.033&&g.input.held('jump')
    if(flying||launch){
      const scale=c.root.scale.y
      perch(this.perchPoint,this.lead.root,this.leadId,this.state.gear[2],m.facing,scale)
      const crown=this.perchPoint.y-p.y+2.49*scale
      const room=launch?mix(Math.max(3.62,crown+.86),crown,close):Math.max(3.62,crown)
      g.camera.crown=mix(g.camera.crown,room,decay(22,dt))
    }else if(!glide||(!m.grounded&&m.airTime<=.147))g.camera.crown=this.standing
    else if(m.grounded&&g.camera.crown>this.standing){
      const next=Math.max(this.standing,g.camera.crown-dt*6)
      g.camera.crown=next<2.4?this.standing:next
    }
    const releasing=glide&&!launch&&g.camera.crown>this.standing
    if(flying||releasing&&!m.grounded){
      // Stay level with the lead until touchdown, clear of the lens.
      const behind=Math.max(0,(this.follow.x-p.x)*Math.sin(a)+(this.follow.z-p.z)*Math.cos(a))
      this.follow.x-=Math.sin(a)*behind
      this.follow.z-=Math.cos(a)*behind
    }
    // Cap the chase camera's vertical lag on release. Leave room below
    // the focus for the falling feet, even with a toque above the tailor.
    if(releasing){
      const center=Math.max(1.32,g.camera.crown*.512,g.camera.zoom*.3)
      g.camera.focus.y=Math.min(g.camera.focus.y,p.y+center)
    }
    if(this.fusion.active){
      this.fusion.guide(position)
    }else if(this.powers.climb){
      this.follow.copy(p)
      this.follow.x-=1.31
      this.follow.y+=.51
      position.lerp(this.follow,snap?1:decay(15,dt))
    }else if(m.diving){
      this.follow.y=p.y+.21+.21*Math.sin(g.elapsed*2.76)
      position.lerp(this.follow,Math.max(speed,decay(9.8,dt)))
      position.y=Math.max(position.y,land.ground(position.x,position.z)+.32)
    }else if(this.powers.swinging){
      this.follow.copy(p)
      this.follow.x+=Math.cos(m.facing)*1.39
      this.follow.z-=Math.sin(m.facing)*1.39
      this.follow.y+=.61
      position.lerp(this.follow,d>4?1:decay(17,dt))
    }else if(flying){
      this.follow.lerp(this.perchPoint,close)
      position.lerp(this.follow,snap||d>5?1:mix(decay(17,dt),1,close))
      position.y=mix(land.floor(position.x,position.z)+Math.max(0,p.y-land.floor(p.x,p.z))*.53,
        this.perchPoint.y,rise)+.23*Math.sin(Math.PI*close)
    }else if(this.leap>0){
      const t=1-this.leap/.61,amount=Math.sin(t*Math.PI)
      position.lerpVectors(this.origin,this.aim,amount)
      position.y+=1.04*amount
    }else{
      if(snap||d>8.5||tracking)position.lerp(this.follow,speed)
      else this.path.advance(position,p,this.follow,a,dt)
      g.physics.guideCompanion(snap||d>8.5?p:this.last,position,p)
      position.y=land.floor(position.x,position.z)+Math.max(0,m.position.y-land.floor(p.x,p.z))*.53
    }
    // After letting go, descend beside the lead. The usual half-height
    // jump would drop the rooster out of shot before the lead lands.
    if(releasing&&!m.grounded&&!this.leap){
      const float=.24*smooth(0,.85,p.y-land.floor(p.x,p.z))
      position.y=Math.max(position.y,p.y+float)
    }
    this.speed=mix(this.speed,snap?0:distance(this.last,position)/Math.max(.001,dt),decay(11,dt))
    const hold=this.buddyId==='egg'&&this.revival>0&&this.speed<.92&&!this.fusion.active
    const holdTime=this.signalTime
    let yaw=hold?heading(position,g.display.camera.position):this.fusion.active||flying||this.powers.swinging||this.powers.climb?m.facing:d>.4?heading(this.last,position):g.fight.lock?heading(position,g.fight.lock.position):m.speed>1?m.facing:heading(position,p)
    // When called at rest, ask the player for a second. Facing straight
    // into the pair would hide the raised hand behind his own head.
    if(holdTime&&this.asksPlayer){
      const glance=heading(position,g.display.camera.position)-.45
      yaw=turn(yaw,glance,smooth(.04,.35,holdTime))
    }
    c.root.rotation.y=turn(c.root.rotation.y,yaw,snap?1:mix(decay(9.4,dt),1,close))
    this.shadow.position.set(position.x,Math.max(land.floor(position.x,position.z),land.water)+.032,position.z)
    if(this.powers.climb)this.shadow.visible=false
    this.shadow.scale.setScalar(c.root.scale.x*.91)
    const halt=this.raisedHand
    const cast=this.fusion.active?1:holdTime?0:Math.sin((this.castTime/.71)*Math.PI)
    c.detail?.(!this.fusion.active&&position.distanceToSquared(g.display.camera.position)>(8+g.display.quality*3.8)**2)
    c.animate(dt,hold?{glance:this.rescueLean}:{halt,carry:this.lift,climb:this.powers.climb?.phase,speed:this.leap||this.fusion.active?0:this.speed,air:this.leap||!m.grounded||this.fusion.active?1:0,punch:cast,stance:flying?'glide':cast>.4?'proud':'walk',mouth:cast*.46})
    c.conform?.(dt,g.physics,m.diving)
  }
  animate(dt:number){
    const g=this.g,playing=g.ui.mode==='playing'
    if(this.language!==locale()){this.relabel();this.fusion.relabel()}
    this.powers.animate(dt,playing)
    this.bubble.visible=playing&&g.fight.shield>0
    if(this.bubble.visible){
      placeShield(this.bubble,this.leadId,g.motor.position,g.motor.facing,g.elapsed,this.state.gear[2])
    }
    if(this.buddy)this.buddy.root.visible=playing
    this.shadow.visible=playing&&!!this.buddy&&!g.motor.diving
    this.tracking.update(dt,g.motor.position,playing?this.trace?.position:undefined,g.world.land,g.world.walls)
    if(!this.buddy||!playing)return
    this.fusion.render()
    this.updateCompanion(dt)
    const label=this.cooldown?String(Math.ceil(this.cooldown)):''
    if(this.button.dataset.remain!==label){
      this.button.dataset.remain=label
      this.trophy.querySelector('i')!.textContent=label?t('seconds',{n:label}):''
    }
    this.button.classList.toggle('charged',this.castTime>.04)
  }
}
