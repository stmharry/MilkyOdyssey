import { t } from '../../i18n/desert.ts'
import { live } from '../../i18n/core.ts'
import * as T from 'three'
import { Lariat } from '../../art/lariat.ts'
import { paperwork,till } from '../../art/receipt.ts'
import { distance,heading,mix,smooth,TAU } from '../../engine/math.ts'
import { line,prose,type Line } from '../director.ts'
import type { Expedition,Goal } from '../expedition.ts'

const {sin,cos,PI}=Math

/** Keep the stall and the moving point separate. The player can use the
 * till to stop, and the normal compass can follow the eyelet in flight. */
export function receipt(r:Expedition){
  const g=r.g,m=g.motor,f=g.fight,party=g.party,powers=party.powers
  const land=g.world.land,mouse=r.get('mouse').root
  const desk=r.spot('mouse:till',deskLabel,offer,{root:new T.Group()},()=>r.complete&&!powers.moving&&!party.fusion.active,1.37,2.74)
  const target=r.spot('mouse:slip',()=>t('receipt'),()=>{},{root:new T.Group()},()=>false,.15)
  g.camera.forget(target.root)
  const counter=desk.root.position,at=target.root.position
  counter.x+=1.79;counter.z+=.21;counter.y=land.floor(counter.x,counter.z)
  const stamp=()=>r.has('shared')?t('gift'):r.has('paid')?t('paid'):t('received')
  const start=new T.Vector3(),miss=new T.Vector3()
  const stub=live<Line>(()=>({...line('mouse',t('proof'),'prop'),
    insert:[2.46,2.46,3.38,1.76,1.22,.21,38],detail:[2.52,.05,.65,.59]}))
  let paper:ReturnType<typeof paperwork>|undefined,empty:Lariat|undefined
  let active=false,caught=0,flying=false,open=false,time=0,phase=0
  let whiff=1,misses=0
  let advice:''|'tooFar'|'turnAround'|'caughtWind'|'tryAngle'|'chaseNorth'=''
  let reveal:Line|undefined,look:Line|undefined
  const held=()=>r.has('receipt')?0:r.has('receipt-pair')?2:r.has('receipt-copy')?1:0
  const returning=()=>r.complete&&(active?caught===2:held()===2)
  function deskLabel(){
    return returning()?t('returnPair'):active?t('stopChase'):r.has('receipt')?t('repeatRefund'):held()?t('resumeChase'):t('readReceipt')
  }
  function refresh(){
    desk.root.visible=r.complete
    if(r.complete&&!paper){
      desk.root.add(till())
      const {x,y,z}=counter
      // The removable till shares the lifetime of this visit's physics
      // world. Keep the party out of the spindles and leave the path open.
      g.physics.add({x,y:y+.65,z,width:1.52,height:1.3,depth:.96})
      g.physics.world.step()
      paper=paperwork(stamp)
      r.root.add(paper.root)
    }else paper?.refresh()
  }
  function talk(lines:Line[],done?:()=>void){
    mouse.visible=true
    r.say('mouse',lines,done)
  }
  function stop(){
    if(!active)return
    active=flying=open=false;whiff=1
    if(empty)empty.root.visible=false
    r.refresh();g.status()
  }
  function launch(){
    time=phase=misses=0;open=false;advice=''
    start.copy(at)
    g.audio.play('receipt',0,1.12,caught?1.09:1)
  }
  function offer(){
    if(!r.complete||powers.moving||party.fusion.active)return
    if(active&&caught<2){stop();return}
    if(returning()){settle();return}
    let accept=false
    const again=r.has('receipt')
    const lines:Line[]=held()||again?[]:[
      line('mouse',t('refundWind')),
      line('frog',t('whichWind'),'hero'),
      line('mouse',t('gust')),
      line('frog',t('refundPolicy'),'hero'),
      stub,
    ]
    lines.push({...line('mouse',held()?t('copySaved'):
      again?t('repeatGust'):t('twoCopies')),
      choices:[
        {label:held()?t('chaseShopCopy'):t('acceptRefund'),reply:[line('mouse',t('hookTip'))],onChoose:()=>{accept=true}},
        {label:t('letItBlow'),reply:[]},
      ]})
    talk(lines,()=>{
      if(!accept)return
      active=true;caught=held()
      at.copy(counter);at.y+=1.75
      launch()
      m.facing=heading(m.position,caught?{x:0,z:-23.42}:{x:-3.34,z:-18.63})
      g.camera.reset(m.facing-PI)
      r.refresh();g.status()
    })
  }

  function settle(){
    stop()
    // Insert cameras keep the tiny shopkeeper and the paper clear of
    // the player's active costume, including on a very short screen.
    const close:Line['insert']=[0,1.1,2.81,0,.71,0,36]
    const detail:Line['detail']=[1.32,.11,.35,.38]
    reveal={...prose(t('chopsticks'),t('guestList'),'prop'),insert:close,detail}
    look={...line('mouse',t('smallChair')),insert:close,detail}
    const branch=r.has('receipt')?t('exchangeOnly'):r.has('shared')?t('splitRefund'):
      r.has('paid')?t('paidRefund'):t('plainRefund')
    talk([reveal,look,line('frog',t('canYouRead'),'hero'),
      {...line('mouse',t('canSeeYou')),insert:close,detail},
      {...line('mouse',branch),insert:close,detail},
    ],()=>{
      reveal=look=undefined
      if(!r.has('receipt')){
        r.mark('receipt');r.state.coins+=18
        g.audio.play('coin')
        r.notice(t('refunded'))
      }
      r.update()
    })
  }

  function coda():Goal|undefined{
    if(!active)return
    if(caught===2)return [t('takeToMouse'),desk.id]
    if(!r.travelling('powder'))return [t('inviteForChase'),target.id,'powder']
    if(advice)return [t(advice),target.id]
    if(flying)return [t('pulledAlong'),target.id]
    const key=party.leadId==='powder'?(g.input.labels?.skill??'Q'):(g.input.labels?.partner??'R')
    const button=g.input.touch&&!g.input.gamepad?(party.leadId==='powder'?t('skill'):t('powder')):key
    const copy=t(caught?'secondCopy':'firstCopy')
    return [open?t('readyToHook',{copy,button}):t('approachRing',{copy}),target.id]
  }

  function step(dt:number){
    if(!active)return
    const p=m.position
    if(f.activeFight||f.boss||powers.rolling||p.x>9||p.x< -15||p.z> -9||p.z< -30){stop();return}
    if(caught===2)return
    whiff+=dt
    if(advice&&whiff>1.07){advice='';r.refresh();g.status()}
    if(flying&&powers.swinging)return
    if(flying){flying=false;r.refresh();g.status()}
    time+=dt
    // Each flight banks over the same strip of clear ground. Between
    // gusts the eyelet drops to the height of the real lariat anchor.
    const slow=r.state.settings.reduced||misses>=3
    const span=caught?2.6:1.65
    const u=smooth(0,span,time)
    if(time>=span)phase+=dt*TAU/(slow?7.6:caught?5.9:4.8)
    const a=phase-(1-u)*1.85
    const x=caught?3.08*sin(a): -3.34+1.26*sin(a)
    const z=caught?-23.42+.61*sin(2*a): -18.63+.96*cos(a)
    const dip=cos(a)
    const level=land.floor(x,z)+2.86,low=slow?-.04:.48
    at.set(mix(start.x,x,u),mix(start.y,level+2.19*smooth(low,-.84,dip),u)+sin(PI*u)*2.49,mix(start.z,z,u))
    const ready=time>=span&&dip>=low
    if(ready!==open){
      open=ready
      if(open&&r.travelling('powder'))g.audio.play('bell',0,.7,caught?1.56:1.29)
      r.refresh();g.status()
    }
  }

  function cast(partner:boolean){
    if(!active||caught===2||f.activeFight||f.lock||party.fusion.active||powers.moving)return false
    const p=m.position,d=distance(p,at),yaw=m.facing
    if(partner)party.cooldown=Math.min(party.cooldown,1.22)
    else f.skillTime=Math.min(f.skillTime,1.22)
    const off=d>1.85&&cos(heading(p,at)-yaw)<.49
    if(!open||d>5.65||off){
      if(!empty){empty=new Lariat();r.root.add(empty.root)}
      whiff=0;misses++
      miss.set(p.x+4.64*sin(yaw),p.y+2.4,p.z+4.64*cos(yaw))
      g.audio.play('dash',0,.58,1.59)
      advice=d>5.65?'tooFar':off?'turnAround':'caughtWind'
      r.refresh();g.status()
      return true
    }
    flying=true;advice=''
    r.refresh();g.status()
    const destination=at.clone();destination.y-=2.86
    powers.hook(destination,1,undefined,arrived=>{
      if(!active)return
      flying=false
      if(!arrived){whiff=.38;advice='tryAngle';r.refresh();g.status();return}
      caught++
      if(!r.has('receipt'))r.mark(caught===1?'receipt-copy':'receipt-pair')
      if(caught===1)launch()
      else g.audio.play('page',0,1.28,.63)
      g.camera.reset(heading(m.position,caught===1?{x:0,z:-23.42}:counter)-PI)
      if(caught===2)f.signal(t('bothStuck'),1.33)
      else {whiff=.38;advice='chaseNorth'}
      r.update()
    })
    return true
  }
  function animate(t:number){
    if(!paper)return
    const {pin,glint,show,clear}=paper
    clear()
    const reduced=r.state.settings.reduced
    const wind=reduced?.12:1
    const scene=g.director.current
    if(empty){
      empty.root.visible=false
      if(active&&whiff<.36&&!scene)empty.draw(m.position,miss,Math.min(whiff,.36-whiff),m.facing)
    }
    if(scene&&scene!==stub){
      if(scene===reveal||scene===look){
        const sheet=show(0,t,.11*wind)
        const u=scene===look?1:smooth(.05,.43,g.director.shotTime)
        sheet.position.copy(mouse.position)
        sheet.position.z+=.492
        sheet.position.y+=.87+(reduced?0:(1-u)*.88)
        sheet.rotation.set(0,0,-.058)
        sheet.scale.set(.73,.535,1)
      }
      return
    }
    if(!active){
      if(distance(counter,m.position)>38)return
      const roll=show(0,t,.41*wind)
      roll.position.copy(counter);roll.position.y+=1.69;roll.position.z+=.05
      roll.rotation.set(0,0,.39+.074*wind*sin(t*4));roll.scale.setScalar(.66)
      pin.visible=glint.visible=true
      pin.rotation.y=0
      pin.position.copy(roll.position);pin.position.y+=.49;pin.position.x+=.5
      pin.scale.setScalar(.83)
      return
    }
    const yaw=m.facing
    for(let i=0;i<caught;i++){
      const tail=show(i,t+i,.87*wind)
      const side=i?1:-1
      tail.scale.set(1.08,.68,1)
      tail.rotation.set(.18,yaw+PI/2+side*.63,-.11+.12*wind*sin(t*6+i),'YXZ')
      tail.position.copy(m.position)
      tail.position.x+=side*.68*cos(yaw)-1.03*sin(yaw)
      tail.position.z-=side*.68*sin(yaw)+1.03*cos(yaw)
      tail.position.y+=.86
    }
    if(caught===2)return
    const angle=heading(at,g.display.camera.position)
    pin.visible=true;glint.visible=open
    pin.position.copy(at);pin.rotation.y=angle;pin.scale.setScalar(open?1.32:.78)
    for(let i=1;i>=caught;i--){
      const leaf=show(i,t+i*.4,wind)
      const tilt=-.27+.145*wind*sin(t*3.1)+(i-caught)*.51
      leaf.rotation.set(0,angle,tilt,'YXZ')
      leaf.scale.setScalar(1)
      leaf.position.copy(at)
      const reach=cos(tilt)+.32*sin(tilt)
      leaf.position.x+=reach*cos(angle)-(i-caught)*.16*sin(angle)
      leaf.position.z-=reach*sin(angle)+(i-caught)*.16*cos(angle)
      leaf.position.y+=sin(tilt)-.32*cos(tilt)
    }
  }
  function record(){
    if(!r.complete)return ''
    const text=r.has('receipt')?t('receiptSettled',{stamp:stamp()}):
      held()===2?t('receiptPair'):held()?t('receiptCopy'):
      t('receiptOpen')
    const title=t('receiptTitle',{status:r.has('receipt')?t('receiptClosed'):held()+'/2'})
    return '<div class="record"><h3>'+title+'</h3><p>'+text+'</p></div>'
  }
  return {refresh,coda,step,cast,animate,record,stop,returning,settle}
}
