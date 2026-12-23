import { t } from '../../i18n/blight.ts'
import { live } from '../../i18n/core.ts'
import * as T from 'three'
import { laundry, spacing } from '../../art/sneeze.ts'
import { distance, smooth } from '../../engine/math.ts'
import { line, prose, type Line } from '../director.ts'
import type { Expedition, Goal } from '../expedition.ts'

// The orchard's old encounter stays live. Set the line on the lower path,
// south of the thorns, outside the northern sentry's patrol.
const lanes=[0,2,1]
const delays=[3.58,2.93,4.24]
const directions=live(()=>[t('left'),t('middle'),t('right')])
export function sneeze(r:Expedition){
  const g=r.g,m=g.motor,f=g.fight,cam=g.camera
  const heart=r.get('heart').root.position
  const marker=new T.Group()
  const id='heart:sneeze'
  r.spot(id,()=>t('listen'),offer,{root:marker},()=>r.complete&&!playing,1.5,3.4)
  const origin=marker.position
  origin.z+=4.48
  origin.y=r.region.land.floor(origin.x,origin.z)
  cam.forget(marker)
  const start=origin.clone()
  start.z+=2.1
  const pharmacist=r.get('soy')
  const soy=pharmacist.root,home=soy.position.clone()
  const stand=origin.clone()
  stand.x+=1.56;stand.z+=1.25
  stand.y=r.region.land.floor(stand.x,stand.z)
  const hand=soy.getObjectByName('hand.1')!
  type Shot=Pick<Line,'insert'|'detail'>
  const bowl:Shot={insert:[.57,1.51,2.96,.36,1.09,.32,39],detail:[1.76,0,.44,.83]}
  // These lines also cue animation by identity, so keep their references stable.
  const pause=live<Line>(()=>({...line('soy',t('pause')),...bowl,silent:true}))
  const last=live<Line>(()=>({...line('soy',t('dishesOrFlowers')),...bowl}))
  let sneezeIndex=0,flowerSound=false
  let art:ReturnType<typeof laundry>|undefined
  let playing=false,visiting=false,encore:Line|undefined
  let turn=0,age=0,hit=-1,assisted=false,success=false
  let zoom=0,pitch=0,first=false
  const lift=[0,0,0],grown=[-1,-1,-1]
  const liftAt=[-10,-10,-10]
  const delay=()=>delays[turn]+(assisted?1:0)
  const travel=()=>assisted?1.19:.78
  const update=()=>{r.refresh();g.status()}
  const done=()=>r.has('bless')

  // Borrow the actual pharmacist only during the cutaway. Director hides
  // the travelling pair then, even if Soy is the current leader.
  function visit(lines:Line[],end:()=>void){
    visiting=true
    const yaw=soy.rotation.y
    soy.position.copy(stand)
    soy.visible=true
    r.say('soy',lines,()=>{
      visiting=false
      soy.position.copy(home)
      soy.rotation.y=yaw
      end()
    })
  }
  const look:Shot={insert:[.29,1.63,2.62,0,1.23,0,38],detail:[1.74,0,.71,.35]}
  const garden:Shot={insert:[-1.77,5.67,-.94,-1.56,5.85,-5.73,39],detail:[7.25,-5.74,4.6,-5.73]}
  const card=live<Line>(()=>({...prose(t('thornheart'),t('justDried'),'prop'),
    insert:[heart.x-stand.x+.32,heart.y-stand.y+3.42,heart.z-stand.z+2.29,
      heart.x-stand.x,heart.y-stand.y+2.56,heart.z-stand.z+.4,39]}))
  const sniff=live<Line>(()=>({...prose(t('thornheart'),t('sniff'),'prop'),...garden}))
  const wide:Shot={insert:[-1.87,1.77,6.93,-1.56,2.11,-1.26,47],detail:[4.48,-1.25,.39,-1.16]}
  function offer(){
    if(playing||visiting||!r.complete)return
    if(f.activeFight||f.active||m.roll||!m.grounded||g.party.fusion.active||g.party.powers.moving)
      return r.notice(t('busy'))
    let take=false
    const intro=done()?[{...prose(t('thornheart'),t('again'),'prop'),...garden}]:[
      sniff,
      {...line('soy',t('allergic')),...look},
      {...prose(t('thornheart'),t('myOwn'),'prop'),...garden},
      {...line('soy',t('cured')),...look},
      card,
      {...line('soy',t('bloomWarning')),...look},
    ]
    g.audio.play('sift',0,.76,.64)
    visit([...intro,{...line('soy',t('towelLesson')),...wide,choices:[
      {label:t('accept'),reply:[],onChoose:()=>{take=true}},
      {label:t('tissues'),reply:[{...prose(t('thornheart'),t('threeTissues'),'prop'),...garden}]},
    ]}],()=>{if(take)begin()})
  }
  function begin(){
    playing=true
    first=!done()
    turn=0
    assisted=false
    grown.fill(-1)
    zoom=cam.zoom;pitch=cam.pitch
    cam.reset(0);cam.zoom=9;cam.pitch=.052
    f.stow()
    m.reset(start)
    g.party.place()
    next()
  }
  function next(){
    age=0;hit=-1;success=false
    liftAt.fill(-10);lift.fill(0)
    g.audio.play('clasp',(lanes[turn]-1)*.63,.85,1+turn*.15)
    update()
  }
  function close(){
    playing=false
    cam.zoom=zoom;cam.pitch=pitch
    lift.fill(0)
    grown.fill(done()?4:-1)
    update()
  }
  function finish(){
    close()
    g.audio.play('quest')
    sneezeIndex=0;flowerSound=false
    encore={...prose(t('towels'),t('sneezes'),'prop'),...wide}
    visit([
      ...(first?[{...line('soy',t('anyOnYou')),...look}]:[]),
      encore,
      {...line('soy',first?t('cardSafe'):t('bowlAway')),...bowl},
      pause,last,
    ],()=>{encore=undefined})
  }
  function jump(){
    if(!playing||hit>=0)return
    const x=(m.position.x-origin.x)/spacing
    const lane=lanes[turn]
    // The brass catches hold the linen open longer than a short tap.
    // On retry the lit clip reaches past the gap to its neighbour.
    const request=x+1
    const index=assisted&&Math.abs(request-lane)<.83?lane:Math.round(request)
    if(index<0||index>2)return
    liftAt[index]=age
    g.audio.play('bamboo',.5*(index-1),.83,1.34)
  }
  function step(dt:number){
    if(!playing)return
    if(f.activeFight||g.party.fusion.active||g.party.powers.moving||distance(m.position,start)>5.22||
      Math.abs(m.position.z-start.z)>3.22){
      close()
      return
    }
    age+=dt
    const lane=lanes[turn],pan=(lane-1)*.56
    const elapsed=age-delay(),travelTime=travel()
    const held=lift[lane]>.48
    for(let i=0;i<3;i++){
      const up=age-liftAt[i]
      const hold=assisted?2.18:1.04
      lift[i]=smooth(0,.115,up)*(1-smooth(hold,hold+.27,up))
      if(grown[i]>=0)grown[i]+=dt
    }
    if(hit>=0){
      hit+=dt
      if(hit>=1.58){
        if(success&&turn===2)return finish()
        if(success)turn++
        else assisted=true
        next()
      }
      return
    }
    if(elapsed-dt<-1.72&&elapsed>=-1.72)g.audio.play('sift',pan,.94,.75)
    if(elapsed-dt<-.84&&elapsed>=-.84)g.audio.play('sift',pan,.94,1.18)
    if(elapsed-dt<0&&elapsed>=0){
      g.audio.play('sneeze',pan)
      update()
    }else if(elapsed>0&&held!==(lift[lane]>.48))update()
    if(elapsed<travelTime)return
    hit=0
    success=lift[lane]>.48
    if(success){
      grown[lane]=0
      // The catch is final. Walking away during the reaction or reloading
      // before the dialogue must not cost the player a completed round.
      if(turn===2&&first){r.mark('bless');g.save()}
      g.audio.play('clapper',pan,.96,.88)
      g.audio.play('bell',pan,.85,[1,1.25,1.5][turn])
    }else{
      g.audio.play('splash',pan,.7,.71)
      g.audio.play('chuckle',pan,.63,.94)
    }
    update()
  }
  return {
    jump,step,
    refresh(){
      marker.visible=r.complete
      if(!r.complete||art)return
      art=laundry(heart.y-origin.y)
      marker.add(art.root)
      if(done())grown.fill(4)
    },
    coda():Goal|undefined{
      if(!playing)return
      if(hit>=0)return [success?t('caught'):t('missed')]
      const lane=lanes[turn]
      const prompt=age>=delay()?(lift[lane]>.48?t('towelUp'):t('jumpNow')):
        assisted?t('slower'):t('cue')
      return [t('laneCue',{side:directions[lane],cue:prompt,n:turn})]
    },
    record(){
      if(!r.complete)return ''
      return '<div class="record"><h3>'+t('allergyTitle')+'</h3><p>'+
        (done()?t('allBloomed'):t('findRack'))+
        '</p><p>'+t('towelLesson')+' '+t('walkAway')+'</p></div>'
    },
    animate(t:number){
      if(!art)return
      const {current,shotTime}=g.director
      const still=r.state.settings.reduced
      if(visiting){
        soy.visible=current?.actor==='soy'&&!current.choices
        soy.rotation.y=.024
        if(current===last||current===pause){
          // Eyes move first. The wrist stays level even as she leans in.
          const glance=current===last||still?1:smooth(.88,1.22,shotTime)
          pharmacist.actor?.animate(0,{charge:glance*.74,mouth:g.director.mouth})
          if(!flowerSound&&shotTime>.61){
            flowerSound=true
            g.audio.play('pour',.28,.79,1.38)
          }
        }
      }
      const blooming=current===last||(current===pause&&still)
      art.bloom(hand,blooming?4:current===pause?shotTime:-1)
      const range=distance(origin,m.position)
      art.root.visible=!f.boss&&(visiting||range<34)
      if(!art.root.visible)return
      const when=playing?age-delay():current===sniff&&!still?Math.min(-.18,shotTime-1.8):-5
      const breath=(smooth(-1.72,-1.45,when)-smooth(-1.45,-1.03,when))*.65+
        smooth(-.84,-.18,when)*(1-smooth(0,.12,when))
      const reply=encore&&current===encore?shotTime:-1
      if(sneezeIndex<3&&reply>=.17+sneezeIndex*.28){
        g.audio.play('sneeze',(sneezeIndex-1)*.56,.64,1.36-.24*sneezeIndex)
        sneezeIndex++
      }
      const clock=range>12?Math.floor(t*8)/8:t
      art.draw(clock,playing?lanes[turn]:-1,breath,when/travel(),playing?hit:-1,lift,grown,still,reply)
    },
  }
}
