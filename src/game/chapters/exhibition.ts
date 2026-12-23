import { t } from '../../i18n/forest.ts'
import { Group } from 'three'
import { landingScore } from '../../art/landing-score.ts'
import { salon } from '../../art/salon.ts'
import { smooth } from '../../engine/math.ts'
import { Clearing,type Lens } from '../clearing.ts'
import { line,type Line } from '../director.ts'
import type { Expedition } from '../expedition.ts'

interface Visit extends Line{hang?:'frame'|'card'|'smile'|'print'|'visitor'|'secret'}

class Exhibition extends Clearing {
  private show=salon(this.r.has('sprung'),this.r.has('critic'))
  private guest=this.r.has('sprung')
  constructor(r:Expedition){
    super(r,'trickster',.843,0,0)
    this.show.root.position.z=.868
    this.floor.add(this.show.root)
    if(this.guest)this.frog.root.rotation.y=.096
  }
  protected pose(l:Visit,dt:number,t:number,still:boolean):Lens{
    const {hang}=l
    const {root}=this.resident
    const guest=this.guest
    const label=hang==='card'||hang==='print'
    const admire=hang==='smile'
    const drift=still?0:Math.exp(-1.5*t)
    this.frog.root.visible=guest
    this.frog.animate(dt,{stance:hang==='visitor'?'ponder':'walk',
      glance:.327,look:-.021,mouth:l.actor==='frog'?this.r.g.director.mouth:0})
    // The hall is still the same, but the artist has taken one step
    // outside the frame. Leave the face still. Only the curl gives way.
    const move=guest?1:smooth(.49,.901,t)*Number(admire)
    const hush=guest?-1.76:.33*move
    const base=guest?.76:0
    const y=guest?.772:this.show.pedestal
    root.position.set(hush,y,base)
    root.rotation.y=guest?.258:.184*move
    this.resident.animate(dt,{mouth:l.actor==='trickster'?this.r.g.director.mouth:0,glance:guest?-1:move})
    const tip=root.getObjectByName('swirl')!
    const after=Math.max(0,t-.847)
    if(admire&&!still){
      tip.rotation.z+=.197*Math.sin(21*after)*Math.exp(-4*after)
      this.sound(.84,'twig',.7,.32)
    }
    this.show.swing(label?t:8,still)
    if(label){
      if(guest)this.sound(.068,'seal',.83,.685)
      return {from:[1.63,1.568,2.401+drift*.063],to:[1.645,1.683,.95],fov:39,
        hold:[.349,.031,-.326,.05],blur:.67}
    }
    if(hang==='visitor')return {from:[-.614,1.654,3.827+drift*.164],to:[0,1.651,.138],fov:34,
      hold:[.793,.174,-.517,.46]}
    if(admire)return {solo:true,from:[-.379,1.446,3.727+drift*.224],to:[0,1.083,.123],fov:35,
      hold:[.767,.267,-.437,.56]}
    if(hang==='secret')return {solo:true,from:[1.19,1.7,3.667+drift*.16],to:[.049,1.229,.078],fov:32,
      hold:[.817,.051,-.466,.553]}
    return {from:[-.273,1.821,6.633+drift*.622],to:[guest?-.144:.565,1.356,.572],fov:45,
      hold:[1.652,.581,-1.041,.72],blur:.247}
  }
}

export function exhibition(r:Expedition){
  const say=(lines:Visit[],done?:()=>void)=>{
    r.g.director.stage=new Exhibition(r)
    r.say('trickster',lines,done)
  }
  if(r.joined('trickster'))return say([{...line('trickster',t('untitled')),hang:'secret'}])
  if(!r.has('soar'))return say([{...line('trickster',t('freeSeat')),hang:'frame'}])
  if(r.has('sprung'))return say([
    {...line('trickster',r.has('critic')?t('smellPrint'):t('stillFresh')),hang:'print'},
    {...line('frog',t('canSmell'),'hero'),hang:'visitor'},
    {...line('trickster',t('argument')),hang:'frame'},
  ],()=>r.recruit('trickster'))
  say([
    {...line('trickster',t('opening')),hang:'frame'},
    {...line('trickster',t('needVisitor')),hang:'card'},
    {...line('trickster',t('admission')),hang:'smile'},
  ],()=>{r.mark('exhibit');r.update()})
}

type Board=ReturnType<typeof landingScore>

// Stage the verdict in the same circle, with the very same paddle that
// the player saw beside the landing. No change to the active party.
class Jury extends Clearing{
  constructor(r:Expedition,private board:Board,private level:0|1|2|3){
    const from=r.get('trickster').root.position,to=r.get('snare').root.position
    super(r,'trickster',0,-.87,.03,to.x-from.x,to.z-from.z)
    this.resident.root.position.set(1.35,.888,-1.82)
    this.resident.root.rotation.y=-.29
    this.frog.root.rotation.y=.88
  }
  protected pose(l:Line,dt:number,t:number,still:boolean):Lens{
    const {r,resident,frog,level}=this
    const higher=level>1,raising=higher&&l.shot==='far'
    const time=(raising||level===1)?t:8
    this.board.set(level,time)
    const look=higher?smooth(.417,.898,time):0
    const after=Math.max(0,time-(higher?.74:.347))
    frog.root.visible=higher
    if(higher){
      frog.animate(dt,{stance:l.actor==='frog'?'ponder':'walk',look:.28,mouth:l.actor==='frog'?r.g.director.mouth:0})
      frog.head.rotation.x-=(level===3?.681:.54)*look
    }
    resident.animate(dt,{glance:look,mouth:l.actor==='trickster'?r.g.director.mouth:0})
    if(!still&&level){
      resident.root.getObjectByName('swirl')!.rotation.z+=.348*Math.sin(18*after)*Math.exp(-4.8*after)
      if(raising){
        this.sound(.204,'boards',.91,.52)
        this.sound(.417,'boards',1.18,.52)
        if(level===3)this.sound(.583,'boards',1.49,.52)
      }
      if(raising||level===1)this.sound(raising?.743:.336,'clasp',.98,.79)
    }
    if(raising){
      const high=level===3
      return {from:[.32,2.21,high?9.82:7.75],to:[.96,high?3:2.14,-.96],fov:42,
        hold:[high?3.25:2.32,-.71,high?-3.03:-2.15,1.24],blur:.13}
    }
    if(l.actor==='frog')return {from:[1.46,1.849,2.97],to:[-.77,1.68,.044],fov:34,hold:[.716,.1,-.58,.48]}
    if(l.shot==='speaker')return {solo:true,from:[-1.633,1.59,3.541],to:[0,1.12,.059],fov:33,hold:[.91,.14,-.47,.54]}
    return {from:[1.738,1.622,1.958],to:[2.029,1.426,-1.81],fov:38,
      hold:[1.09,.14,-.638,.364],blur:.38}
  }
}

export function repeatExhibition(r:Expedition){
  const g=r.g,m=g.motor,f=g.fight
  let board:Board|undefined
  let turn:0|1|2=0
  let jumped=false,wait=0,heavy=false
  const blocked=()=>f.activeFight||r.fetch?.active||g.party.fusion.active||g.party.powers.moving
  const point=r.spot('snare:score',()=>turn?t('quitShow'):t('beExhibit'),offer,{root:new Group()},
    ()=>r.has('sprung')&&!!board&&m.grounded&&!m.roll&&!f.active&&!blocked(),.41,2.14)
  g.camera.forget(point.root)
  function reset(){
    turn=0;wait=0;jumped=false
    board?.set(0,0)
  }
  function ready(n:1|2){
    turn=n;wait=0;jumped=false
    board!.set(n===1?0:1,8)
    g.camera.reset(0)
    r.notice(n===1?t('landingHint'):t('higherHint'))
  }
  function offer(){
    if(turn){reset();r.refresh();r.notice(t('exhibitLeft'));return}
    let enter=false
    g.director.stage=new Jury(r,board!,0)
    r.say(point.id,[
      line('trickster',r.has('critic')?t('visitorRequest'):t('yourTurn'),'speaker'),
      {...line('trickster',t('judging')),choices:[
        {label:t('volunteer'),reply:[],onChoose:()=>{enter=true}},
        {label:t('justLooking'),reply:[]},
      ]},
    ],()=>{if(enter)ready(1)})
  }
  function judge(){
    const first=turn===1
    let more=false
    g.director.stage=new Jury(r,board!,first?1:heavy?3:2)
    r.say(point.id,first?[{
      ...line('trickster',heavy?t('heavyScore'):t('normalScore')),choices:[
        {label:t('raiseScore'),reply:[],onChoose:()=>{more=true}},
        {label:t('acceptScore'),reply:[]},
      ],
    }]:[
      line('trickster',t('highEnough'),'far'),
      line('frog',t('stillSix'),'hero'),
      line('trickster',heavy?t('hangInTree'):t('chinHeight'),'speaker'),
    ],()=>{if(more)ready(2);else reset()})
  }
  return {
    jump(){if(turn&&!wait)jumped=true},
    step(dt:number){
      if(!r.has('sprung'))return
      const d=r.range(point.id)
      if(!board&&d<20){
        board=landingScore()
        point.root.add(board.root)
      }
      if(!board)return
      board.root.visible=d<24&&!blocked()
      if(!turn)return
      if(d>5||blocked()){reset();return}
      // A miss leaves the invitation open. Let the actual landing and
      // any downward strike finish before cutting to the judges' stand.
      if(jumped&&m.grounded){
        jumped=false
        if(d>2.37){r.notice(t('missedCircle'));return}
        heavy=f.active==='air'
        g.audio.play('seal',0,.78,heavy?.81:1.13)
        g.input.haptics.pulse(heavy?'break':'hit')
        wait=.21
      }
      if(wait&&m.grounded&&!m.roll){
        if(wait>dt)wait-=dt
        else if(!f.active){wait=0;judge()}
      }
    },
  }
}
