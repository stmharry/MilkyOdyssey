import { t } from '../../i18n/blight.ts'
import { live, locale } from '../../i18n/core.ts'
import { sneeze } from './sneeze.ts'
import { upstream } from '../../art/keepsakes/upstream.ts'
import { bedside } from '../../art/keepsakes/bedside.ts'
import { basin, heart, ingredient, kettle, rot, trapCircle } from '../../art/apothecary.ts'
import { glow } from '../dew.ts'
import { clamp, distance } from '../../engine/math.ts'
import { line, prose } from '../director.ts'
import type { Chapter, Expedition, Story } from '../expedition.ts'

const herbs=['root','sprig','dewfall']
const ingredients=live(()=>[t('mulberryRoot'),t('sunLeaf'),t('morningDew')])
const slots=['copper','green','gold']
const mirrors=['real','fake']
const count=(r:Expedition,keys:string[])=>keys.filter(k=>r.has(k)).length

function orchard(r:Expedition):Story{
  const g=r.g,m=g.motor,f=g.fight,powers=g.party.powers
  const current=upstream()
  current.river.position.copy(r.get('next').root.position)
  r.root.add(current.river)
  const ready=()=>count(r,herbs)===3
  const poured=()=>count(r,slots)
  const healed=()=>r.has('purified')
  const remembered=r.state.flags.includes('r4/table')
  const finished=()=>r.has('gold')
  r.friend('soy',()=>{
    if(r.joined('soy'))return r.say('soy',[line('soy',t('potMist'))])
    if(finished())return r.say('soy',[
      line('soy',t('holdLevel')),
      line('frog',t('notMilk'),'hero'),
      line('soy',t('boiledMorning')),
      line('soy',t('anotherBowl')),
    ],()=>r.recruit('soy'))
    if(ready())return r.say('soy',[line('soy',t('recipe')),line('soy',t('hiccups'))])
    r.say('soy',[
      line('soy',t('riversOnly')),
      line('frog',t('cameAlone'),'hero'),
      line('soy',t('diagnosis')),
      line('soy',t('recipe')),
    ],()=>{r.mark('doctor');r.update()})
  })
  const plants=herbs.map((id,i)=>{
    const plant=ingredient(i)
    r.spot(id,()=>t('gather',{herb:ingredients[i]}),()=>{
      g.audio.play('chime',0,1,.8+i*.24)
      r.award(id,15,t('bagged',{herb:ingredients[i]}))
    },plant,()=>r.has('doctor')&&!r.has(id),1.58)
    return plant
  })
  const cauldron=kettle()
  r.spot('vat',()=>t('brew'),()=>{
    if(finished()){
      powers.brew(r.get('vat').root.position,5.22,5.18)
      r.notice(t('saveSip'))
      return
    }
    const i=poured()
    let chosen=-1
    const choices=[1,2,0].filter(j=>j>=i).map(j=>({
      label:ingredients[j],
      onChoose:()=>{chosen=j},
      reply:[prose(t('pot'),j===i?[t('potSinks'),t('leafTurns'),t('dewDrops')][i]:
        t('wrongOrder'),'prop')],
    }))
    r.say('vat',[{...prose(t('ingredientStep',{n:i+1}),t('recipe'),'prop'),choices,insert:[1.84,2.39,3.01,0,1.18,0,43]}],()=>{
      if(chosen!==i){g.audio.play('back');return}
      g.effects.burst('heal',r.get('vat').root.position,0,1.02,0xddff93)
      r.award(slots[i],8,t('added',{herb:ingredients[i]}))
    })
  },cauldron,()=>ready(),1.23,2.49)

  r.friend('tea',()=>{
    if(r.joined('tea'))return r.say('tea',[line('tea',t('decoyAdvice'))])
    if(!r.joined('soy'))return r.say('tea',[line('tea',t('unpaidTea'))])
    if(count(r,mirrors)<2)return r.say('tea',[
      line('tea',t('twoReflections')),
      line('frog',t('teaOnLip'),'hero'),
      line('tea',t('eyesDown')),
      line('tea',t('handleRule')),
    ],()=>{r.mark('twins');r.update()})
    let correct=false
    const mark=[
      prose(t('twinPools'),t('realReflection'),'speaker'),
      line('tea',t('chargePool')),
      line('tea',t('leaveDouble')),
      line('tea',t('borrowPollen')),
    ]
    r.say('tea',[{...mark[0],choices:[
      {label:t('illusionPool'),reply:[line('tea',t('reversedHandle'))]},
      {label:t('moonPool'),onChoose:()=>{correct=true},reply:mark.slice(1)},
    ]}],()=>{if(correct)r.recruit('tea')})
  })
  mirrors.forEach((id,i)=>{
    const pool=basin(i===1)
    const poolName=()=>i?t('illusionPool'):t('moonPool')
    r.spot(id,()=>t('inspectPool',{pool:poolName()}),()=>{
      r.say(id,[{...prose(poolName(),i?t('fakeClue'):t('realClue'),'prop'),insert:[.014,1.749,3.73,0,1.233,.035,44]}],
        ()=>r.award(id,12,t('handlesSeen',{pool:poolName()})))
    },pool,()=>r.has('twins')&&!r.joined('tea'),1.44,3.34)
  })
  const circle=trapCircle()
  const pad=r.spot('lure',()=>t('inspectPollen'),()=>r.notice(t('ringHint')),circle,()=>r.joined('tea')&&!r.has('pollen'),.74,2.78)
  const target=pad.root.position
  g.camera.forget(pad.root)
  const motes=Array.from({length:7},()=>{
    const mote=glow(0xff8e3a,.91)
    r.root.add(mote)
    return mote
  })
  let pollen=0,waiting=false
  const flower=heart(remembered)
  const seed=r.spot('heart',()=>t('inspectThornheart'),()=>r.notice(t('mistHint')),
    flower,()=>r.has('pollen')&&!healed(),1.87,3.21)
  const laundry=sneeze(r)
  let healing=0
  const scars=Array.from({length:3},()=>{
    const mark=rot()
    r.root.add(mark.root)
    return mark
  })
  let blight=0
  const phase=(i:number)=>blight-2.76-.48*i
  const centered=()=>!!f.lure&&distance(f.lure,target)<2.83
  const fragrance=()=>!!powers.elixir&&distance(powers.elixir,seed.root.position)<4.6
  return {
    objective(){
      if(!r.has('doctor'))return [t('findDoctor'),'soy']
      if(!ready())return [t('gatherMedicine',{n:count(r,herbs)}),['sprig','root','dewfall'].find(k=>!r.has(k))]
      if(!finished())return [t('followRecipe',{n:poured()}),'vat']
      if(!r.joined('soy'))return [t('showBrew'),'soy']
      if(!r.has('twins'))return [t('findTea'),'tea']
      const pond=mirrors.find(id=>!r.has(id))
      if(pond)return [t('checkHandles',{n:count(r,mirrors)}),pond]
      if(!r.joined('tea'))return [t('tellTea'),'tea']
      if(!r.has('pollen')){
        if(!r.travelling('tea'))return [t('bringTea'),'lure','tea']
        if(centered())return [t('waitOutside'),'lure']
        return [t('useTrick'),'lure']
      }
      if(!healed()){
        if(fragrance())return [t('soak'),'heart']
        return [!r.travelling('soy')?t('bringSoy'):t('usePot'),'heart','soy']
      }
    },
    coda:laundry.coda,
    event(action){if(action==='jump')laundry.jump()},
    step(dt){
      laundry.step(dt)
      if(r.joined('tea')&&!r.has('pollen')){
        const inside=centered()
        if(inside!==waiting){waiting=inside;r.refresh();g.status()}
        pollen=inside&&r.range('lure')>3.62?pollen+dt:0
        if(pollen>=1.46){
          g.effects.burst('petals',target,0,1.71,0xffac48)
          r.award('pollen',33,t('gotPollen'))
        }
      }
      if(r.has('pollen')&&!healed()){
        const old=healing>0
        healing=fragrance()?healing+dt:0
        if(old!==(healing>0)){r.refresh();g.status()}
        if(healing>=1.96){
          g.effects.burst('petals',seed.root.position,0,2.4,0xffb84a)
          flower.set(true)
          r.say('heart',[
            {...prose(t('thornheart'),t('wetCard'),'prop'),insert:[.85,3.471,3.328,0,2.19,.07,46]},
            {...prose(t('replyTitle'),remembered?t('tableReply'):t('awakeReply'),'prop'),insert:[.32,3.415,2.287,0,2.597,.4,39]},
            line('frog',t('sitUp'),'hero'),
          ],()=>r.award('purified',44,t('flowerOpens')))
        }
      }
      const boss=f.boss
      if(boss?.alive&&boss.phase===2&&boss.state!=='rage'){
        blight+=dt
        if(blight-dt<2.76&&blight>=2.76){
          f.signal(t('toxicWarning'),1.78)
          g.audio.play('charge')
          const a=Math.atan2(m.position.x-boss.position.x,m.position.z-boss.position.z)
          const c=r.region.arena.center
          for(const [i,v] of scars.entries()){
            const k=(i===0?0:i===1?-1:1)*4.62
            v.root.position.set(clamp(m.position.x+Math.cos(a)*k,c.x-8,c.x+8),
              g.world.land.floor(c.x,c.z)+.17,clamp(m.position.z-Math.sin(a)*k,c.z-8,c.z+8))
          }
        }
        for(const [i,scar] of scars.entries()){
          const mark=phase(i)
          if(mark<1.41||mark-dt>=1.41)continue
          const at=scar.root.position
          g.effects.burst('fire',at,0,1.39,0xff467a)
          if(distance(at,m.position)<3.31&&(!powers.elixir||distance(m.position,powers.elixir)>4.94))f.hurt(boss,13)
        }
        if(blight>=6.37)blight=0
      }else blight=0
    },
    refresh(){
      laundry.refresh()
      current.river.visible=r.defeated||r.complete
      plants.forEach((p,i)=>p.root.visible=!r.has(herbs[i]))
      cauldron.set(poured())
      circle.root.visible=r.joined('tea')&&!r.has('pollen')
      flower.set(healed())
    },
    animate(t){
      laundry.animate(t)
      if(current.river.visible)current.update(g.saveData.settings.reduced?2.682:t)
      for(const [i,s] of scars.entries()){
        const u=phase(i)/1.41
        s.root.visible=u>=0&&u<=1
        if(s.root.visible)s.update(t,u)
      }
      circle.ring.set(pollen/1.46)
      motes.forEach((v,i)=>{
        v.visible=circle.root.visible
        if(!v.visible)return
        const a=t*1.83+.898*i,d=waiting?1.12:2.56
        v.position.set(target.x+Math.sin(a)*d,target.y+1.13+.49*Math.sin(a*2.61),target.z+Math.cos(a)*d)
      })
    },
    record(){
      const list=ingredients.map((h,i)=>(r.has(herbs[i])?'● ':'○ ')+h).join('　')
      const fact=r.has('doctor')?'<div class="record"><h3>'+t('prescription')+'</h3><p>'+t('recipe')+'</p><p>'+list+'</p></div>':''
      const notes=[t('compareHandles')]
      if(r.has('real'))notes.push(t('moonNote'))
      if(r.has('fake'))notes.push(t('mirageNote'))
      return fact+(r.has('twins')?'<div class="record"><h3>'+t('cupHandle')+'</h3><p>'+
        notes.join(locale()==='en'?' ':'')+'</p></div>':'')+laundry.record()
    },
  }
}

export const chapter=live<Chapter>(()=>({
  id:5,keepsake:bedside,title:t('title'),start:'soy',
  intro:[
    {...prose(t('chapterHeading'),t('dusk'),'far'),view:[1.7,7.7,31,-4,4.2,-12,54]},
    line('soy',t('whoseRiver')),
  ],
  boss:[
    prose(t('seal'),t('splitBud'),'boss'),
    prose(t('boss'),t('rageHint'),'boss'),
  ],
  outro:[
    prose(t('charredSign'),t('riverSource'),'prop'),
    line('frog',t('myTurn'),'hero'),
    prose(t('signBack'),t('waitForBrother'),'prop'),
    line('frog',t('tomorrow'),'hero'),
    {...prose(t('pass'),t('skyward'),'far'),view:[-20.4,7.818,-19.54,-24.824,9.081,-33.7,64],detail:[19.115,-21.56,-4.72,1.92]},
  ],
  memories:[
    t('prescriptionMemory'),
    t('takeawayMemory'),
    t('seedMemory'),
  ],
  play:orchard,
}))
