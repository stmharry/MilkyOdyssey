import { t } from '../../i18n/forest.ts'
import { twoShadows } from '../../art/two-shadows.ts'
import { smooth } from '../../engine/math.ts'
import { Clearing,type Lens } from '../clearing.ts'
import { EchoBeats,late } from '../echo-beats.ts'
import { line,type Line } from '../director.ts'
import type { Expedition } from '../expedition.ts'

type Answer=Line&{echo?:'copy'|'hope'|'reply'|'shadows'}

class SecondStep extends Clearing{
  private patch?:ReturnType<typeof twoShadows>
  constructor(r:Expedition,private steps:EchoBeats){
    // The rehearsal moves the pair onto the level part of the circle.
    super(r,'little',0,2.24,.087,2.30,0)
    this.grounded=true
    this.frog.root.rotation.y=-.314
    this.resident.root.rotation.y=.236
  }
  protected pose(l:Answer,dt:number,t:number,still:boolean):Lens{
    const {resident,frog,steps}=this
    const voice=this.r.g.director.mouth
    const duet=l.echo==='copy',answer=l.echo==='reply',hope=l.echo==='hope'
    const shadow=l.echo==='shadows'
    const played=duet?(still?.193:t):8
    const drift=still?0:Math.exp(-.977*t)
    const hero=steps.at(played,false),echo=steps.at(played+(still?late:0),true)
    if(duet&&!still){
      for(const [i,at] of [.184,steps.roll,steps.land].entries()){
        const sound=(['punch','dash','land'] as const)[i]
        this.sound(at,sound,.923,.455,.36)
        this.sound(at+late,sound,1.398,.295,-.36)
      }
      this.sound(steps.land+late+.29,'punch',1.59,.282,-.419)
    }
    const stumble=hope?smooth(.18,.41,t)-smooth(.538,.91,t):0
    const lift=answer?smooth(.203,.48,t)-smooth(.494,.887,t):0
    frog.root.position.y=.006+hero.lift
    resident.root.position.y=echo.lift+.155*lift
    frog.animate(dt,{...hero.pose,crouch:stumble,stance:hope?'ponder':'walk',
      look:shadow?.484:duet?-.227*hero.glance:-.1,mouth:hope?voice:0})
    resident.animate(dt,{...echo.pose,look:shadow?-.318:.184,glance:echo.glance,
      mouth:hope?0:voice,air:Math.max(lift,echo.pose.air)})
    frog.head.rotation.z+=.232*stumble
    const head=resident.root.getObjectByName('head')!
    head.rotation.z+=.213*lift
    if(duet)return {from:[1.158,1.759,5.239+drift*.322],to:[1.12,1.294,.096],fov:43,
      hold:[1.626,.296,-1.137,.491],blur:.39}
    if(hope)return {from:[.994,1.576,3.379],to:[2.187,1.673,.117],fov:32,
      hold:[.764,.19,-.635,.462],blur:.632}
    if(answer)return {solo:true,from:[1.171,1.495,3.149+drift*.202],to:[.167,1.123,.09],fov:32,
      hold:[.779,.239,-.427,.398],blur:.68}
    if(shadow){
      this.patch??=twoShadows(this.floor,resident,frog)
      this.patch.material.opacity=smooth(.089,.59,t)
      this.sound(.21,'windEcho',.74,.279)
    }
    return {from:[1.089,8.993,3.345+drift*.691],to:[1.114,.119,-1.149],fov:39,
      hold:[.201,-2.45,-.149,1.985],blur:.04}
  }
}

export function teach(r:Expedition,steps:EchoBeats,mark:()=>void){
  if(r.joined('little'))return r.say('little',[line('little',t('quietNow'))])
  if(!r.joined('trickster'))return r.say('little',[line('little',t('waitForArtist'))])
  if(r.has('lesson')){
    r.g.director.stage=new SecondStep(r,steps)
    const lines:Answer[]=[
      {...line('little',t('goodCopy')),echo:'copy'},
      {...line('frog',t('extraPunch'),'hero'),echo:'hope'},
      {...line('little',t('punchForEcho')),echo:'reply'},
      {...line('little',t('wrongShadow')),echo:'shadows'},
    ]
    return r.say('little',lines,()=>r.recruit('little'))
  }
  r.say('little',[
    line('little',t('teachMe')),
    line('little',t('showSlowly')),
  ],()=>{r.mark('class');mark();r.update()})
}
