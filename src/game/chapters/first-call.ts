import { t } from '../../i18n/forest.ts'
import { live } from '../../i18n/core.ts'
import { bark } from '../../art/bark.ts'
import { scribe,taps } from '../../art/peck.ts'
import { smooth } from '../../engine/math.ts'
import { Clearing,type Lens } from '../clearing.ts'
import { line,prose,type Line } from '../director.ts'
import type { Expedition } from '../expedition.ts'

type Part='mist'|'silence'|'wait'|'peck'|'ink'|'one'|'two'|'ask'|'him'|'home'|'wind'
type Beat=Line & {part?:Part}
const bird=(say:string,part:Part):Beat=>({...line('rooster',say),part})

export const forestEntry=live<Beat[]>(()=>[
  {...prose(t('chapterCard'),t('wakeUp'),'far'),part:'mist'},
  {...prose(t('silentHill'),t('longBreath'),'speaker'),part:'silence'},
])

export const stops=['hollow','brook','crown']
function found(r:Expedition){return stops.reduce((mask,id,i)=>mask|(+r.has(id)<<i),0)}

/** This scene starts in complete deadpan. The first call after the
 * player comes back is a single sound, separated from the other two. */
export class FirstCall extends Clearing {
  private desk=bark()
  private write=scribe(this.resident)
  private mask=found(this.r)

  constructor(r:Expedition){
    super(r,'rooster',.24,-1.725,2.232,1.218,-.463)
    this.desk.root.scale.copy(this.resident.root.scale)
    this.floor.add(this.desk.root)
    this.desk.shadow.position.y+=.075
  }

  protected pose(l:Beat,dt:number,t:number,still:boolean):Lens{
    const {part}=l
    const draw=part==='peck',far=part==='mist',hush=part==='wait'||part==='silence'
    const call=part==='one'
    const drift=still?0:Math.exp(-.84*t)
    const close=!!l.choices
    const frog=this.frog,bird=this.resident
    const count=draw?taps.filter(at=>t>=at).length:part==='ink'||this.mask===7?3:0
    this.desk.set(count,this.mask)
    if(draw){
      this.write(t,dt)
      for(const [i,at] of taps.entries())this.sound(at,'boards',1.49+i*.239,.83,(i-1)*.27)
    }else{
      const open=call?smooth(.23,.33,t)-smooth(.47,.68,t):
        hush?(still?.87:.94*smooth(.196,.47,t)):l.actor==='rooster'?this.r.g.director.mouth:0
      bird.animate(dt,{mouth:open})
      const head=bird.root.getObjectByName('head')!
      if(hush){
        head.rotation.x-=.166*open
        head.rotation.y+=.196*smooth(.9,1.28,t)
      }
      if(call){
        this.sound(.31,'morning',1,.92)
        head.rotation.x-=open*.315
        head.rotation.z+=.148*smooth(.8,1.11,t)
      }
      if(part==='wind')head.rotation.y+=.568*smooth(.47,.798,t)
      if(part==='him')head.rotation.x-=.174*smooth(.43,1.11,t)
    }
    frog.root.visible=l.actor==='frog'||draw||part==='wind'
    frog.animate(dt,{stance:l.actor==='frog'?'ponder':'talk',glance:draw?.92:.22,look:.031,
      mouth:l.actor==='frog'?this.r.g.director.mouth:0})

    if(far)return {from:[.03,3.231,7.01+drift*.346],to:[.731,1.054,-2.556],fov:42,hold:[1.812,2.372,-.498,2.414],blur:.098}
    if(part==='silence')return {solo:true,from:[2.382,1.18,3.664+drift*.24],to:[.13,1.472,.137],fov:36,hold:[1.17,0,-.84,.37]}
    if(part==='wait')return {solo:true,from:[1.053,1.664,3.214+drift*.241],to:[0,1.709,.093],fov:34,hold:[.874,.15,-.369,.618],blur:.831}
    if(l.actor==='frog'){
      const y=frog.root.position.y
      return {from:[1.724,1.69,.384],to:[-1.667,1.664+y,2.16],fov:34,hold:[.797,.1,-.648,.55]}
    }
    if(draw)return {from:[2.021,1.024,2.435],to:[-.329,.769,.228],fov:44,hold:[.762,.514,-.612,.721],blur:.286}
    if(part==='ink')return {solo:true,from:[.012,2.127,1.227],to:[0,.562,1.096],fov:31,hold:[.088,-.272,-.114,.199],blur:.27}
    if(part==='wind')return {from:[3.204,1.496,3.222],to:[-.405,1.107,.767],fov:47,hold:[1.38,.039,-.947,.334],blur:.316}
    if(call||part==='two')return {solo:true,from:[call?.268:1.286,1.604,3.31+drift*.143],to:[0,1.68,.126],fov:35,
      hold:[.964,.08,-.356,.66]}
    return {solo:true,from:[part==='him'?-.891:1.927,1.698,3.922+drift*.146],to:[-.041,1.62,.032],fov:close?33:31,hold:[.966,.17,-.427,.611]}
  }
}

export function sunrise(r:Expedition){
  const say=(lines:Beat[],done?:()=>void)=>{
    r.g.director.stage=new FirstCall(r)
    r.say('rooster',lines,done)
  }
  if(r.joined('rooster'))return say([bird(t('hideEight'),'wind')])
  if(found(r)===7)return say([
    {...bird(t('oneCluck'),'one'),silent:true},
    bird(t('twoClucks'),'two'),
    {...bird(t('whoToWake'),'ask'),choices:[
      {label:t('family'),reply:[bird(t('oneFamily'),'home')],onChoose:()=>r.mark('forhome')},
      {label:t('otherMe'),reply:[bird(t('triedYesterday'),'him')],onChoose:()=>r.mark('forhim')},
    ]},
    bird(t('takeMyFeet'),'wind'),
  ],()=>r.recruit('rooster'))
  if(r.has('heard'))return say([{...prose(t('barkNote'),t('barkReminder'),'prop'),part:'ink'}])
  say([
    {...bird(t('pause'),'wait'),silent:true},
    line('frog',t('breatheOut'),'hero'),
    {...prose(t('silentHill'),t('peck'),'prop'),part:'peck'},
    {...prose(t('barkFinePrint'),t('barkRequest'),'prop'),part:'ink'},
  ],()=>{r.mark('heard');r.update()})
}
