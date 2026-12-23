import { t } from '../../i18n/snow.ts'
import * as T from 'three'
import { postYak, reach, stamps, type Delivery } from '../../art/post-yak.ts'
import { clamp, distance } from '../../engine/math.ts'
import { prose, type Line } from '../director.ts'
import type { Expedition, Goal } from '../expedition.ts'

const id='back:mail',x=-1.91,z=16.35,wait=[2.15,1.54,2.35]
const close:Line['insert']=[1.36,2.83,6.92,0,2.03,1.4,37]
const face:Line['detail']=[3.73,1.32,.748,2.59]
function cut(who:string,say:string):Line{
  return {...prose(who,say,'prop'),insert:close,detail:face}
}

export function returnMail(r:Expedition){
  const g=r.g,m=g.motor,land=g.world.land
  const root=new T.Group()
  let yak:ReturnType<typeof postYak>|undefined
  let run:Delivery|undefined,assist=false,reveal:Line|undefined,sound=false,snores=false
  const table=()=>r.has('table')
  const poi=r.spot(id,()=>r.has('delivered')?t('resend'):t('getCard'),offer,{root},()=>r.complete&&!run&&!g.fight.activeFight,2.23,4.94)
  root.position.set(x,land.floor(x,z),z)
  g.camera.forget(root)
  g.camera.lookPast(root,3.67,1.54,false,true)
  const pad={x,z:z+reach}
  function refresh(){
    root.visible=r.complete
  }
  function goal(){r.refresh();g.status()}
  function coda():Goal|undefined{
    if(!run)return
    const prompt=run.caught?t('stuck'):run.lick>=0?t('retryStamp'):run.ring?t('ringNow'):run.load?t('waitForBell'):t('goldStamp')
    return [t('stampProgress',{prompt,n:run.index+Number(run.caught)})]
  }
  function next(index:number){
    pad.x=x+stamps[index]
    run={index,load:0,ring:false,lick:-1,caught:false}
    goal()
  }
  function offer(){
    if(!poi.enabled()||g.party.powers.moving)return
    let play=false
    const lines:Line[]=r.has('delivered')?[]:[
      cut(t('pinewindStation'),t('inItsMouth')),
      cut(t('frogName'),t('paidAlready')),
      cut(t('pinewindStation'),t('overpaid')),
    ]
    r.say(id,[...lines,{
      ...cut(t('changeTitle'),t('stampRules')),
      choices:[
        {label:t('timeIt'),reply:[],onChoose:()=>{play=true;assist=false}},
        {label:t('waitForMe'),reply:[],onChoose:()=>{play=true;assist=true}},
        {label:t('declineChange'),reply:[]},
      ],
    }],()=>{
      if(!play)return
      m.reset({x,z:pad.z},Math.PI)
      g.camera.reset(0);g.camera.pitch=.438
      next(0);r.near(m.position)
    })
  }
  function finish(){
    run=undefined
    const tableForTwo=table()
    snores=sound=false
    reveal=cut(t('frogName'),tableForTwo?t('myTable'):r.has('awake')?t('wroteAwake'):t('myClock'))
    // Cut down to the bridge of the nose once the parcel has landed.
    const tiny=(who:string,say:string):Line=>({...cut(who,say),
      insert:[1.24,3.36,4.66,0,2.64,2.238,32],detail:[3.32,2.36,1.94,2.58]})
    const answer=tableForTwo?[
      tiny(t('pinewindStation'),t('toScale')),
      tiny(t('pinewindStation'),t('riceReservation')),
      cut(t('frogName'),t('whereIsDoor')),
      cut(t('pinewindStation'),t('bringingOne')),
    ]:[
      tiny(t('pinewindStation'),t('returnClock')),
      cut(t('frogName'),t('turnedOff')),
      cut(t('yakName'),t('snooze')),
    ]
    r.update()
    g.audio.play('page',0,.89,.67)
    r.say(id,[reveal,...answer],()=>{reveal=undefined})
  }
  function step(dt:number){
    const d=run
    if(!d)return
    if(r.range(id)>9.2||m.position.z<z+1.22||g.fight.activeFight||g.party.powers.moving){
      run=undefined;goal()
      if(!g.fight.activeFight)r.notice(t('stampsAway'))
      return
    }
    const near=distance(m.position,pad)<(d.load?1.46:1.19)
    if(!d.ring&&d.lick<0){
      if(!near){
        if(d.load){d.load=0;goal()}
        return
      }
      if(!d.load){
        if(!m.grounded)return
        g.audio.play('page',0,.728,1.16)
        d.load=dt/wait[d.index];goal()
      }else d.load=clamp(d.load+dt/wait[d.index])
      if(d.load===1){
        d.ring=true;d.lick=-.549
        g.input.haptics.pulse('ready')
        g.audio.play('bell',0,1.23,1+d.index*.127)
        goal()
      }
      return
    }
    if(assist&&d.ring&&near&&d.lick<-.28){
      if(m.grounded||m.velocity.y<=0)return
      d.lick=-.28
    }
    d.lick+=dt
    if(d.ring&&d.lick>=0){
      d.ring=false
      d.caught=near&&!m.grounded&&g.fight.altitude>.218
      if(d.caught){
        // Commit at the third stamp. The licking animation may be interrupted.
        if(d.index===2&&!r.has('delivered')){r.mark('delivered');g.save()}
        g.audio.play('snap',0,1.21,1+d.index*.15)
        g.effects.burst('bell',m.position,0,.77,0xffcf48)
      }else{
        g.audio.play('splash',0,1.31,.79)
        g.effects.burst('splash',m.position,0,.82)
        g.fight.signal(near?t('soaked'):t('stayPut'),1.5)
      }
      goal()
    }
    if(d.caught&&d.lick>=.718&&d.lick-dt<.718)g.audio.play('clasp',0,.76,1.07)
    if(d.lick<1.46)return
    if(d.caught&&d.index===2){
      if(m.grounded&&!m.roll)finish()
    }else next(d.index+Number(d.caught))
  }
  function animate(t:number){
    if(!root.visible)return
    const looking=g.director.focus===root
    const range=looking||run?0:g.display.camera.position.distanceToSquared(root.position)
    if(range>32*32){if(yak)yak.root.visible=false;return}
    if(!yak){
      yak=postYak(table());root.add(yak.root)
    }
    yak.root.visible=true
    const show=reveal?(g.director.current===reveal?g.director.shotTime:2):-1
    if(show>.41&&!sound){
      sound=true
      g.audio.play(table()?'boards':'bell',0,.83,table()?1.26:1.64)
    }
    if(!snores&&!table()&&g.director.current===reveal&&show>.918){
      snores=true
      g.audio.play('yakSnore')
    }
    const look=looking?0:clamp((m.position.x-x)*.082,-.47,.47)
    yak.pose(t,run,show,look,r.state.settings.reduced,range>16*16)
  }
  function record(){
    if(!r.complete)return ''
    const note=r.has('delivered')?
      table()?t('tinyTableRecord'):t('clockRecord'):
      t('findYak')
    return '<div class="record"><h3>'+t('changeRecord')+'</h3><p>'+note+'</p></div>'
  }
  return {coda,refresh,step,animate,record}
}
