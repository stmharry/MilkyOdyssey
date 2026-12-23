import {t} from '../i18n/village.ts'
import {live} from '../i18n/core.ts'
import * as T from 'three'
import { Locality,type PointOfInterest } from './locality.ts'
import { Garden } from './garden.ts'
import { gardenNotes } from './seeds.ts'
import { Fetch } from './fetch.ts'
import { stump } from './throw.ts'
import { postbox } from '../art/branch.ts'
import { Festival } from './festival.ts'
import { festivalNotes,readyToLaunch } from './wishes.ts'
import { Morning } from './morning.ts'
import { Reunion } from './reunion.ts'
import { Homecoming } from './homecoming.ts'
import { breakfast, buried } from '../art/picnic.ts'
import { addresses,doorstep,familyNotes,lights,unlit,wishes } from './households.ts'
import { Neighbour } from './neighbours.ts'
import { names } from './roster.ts'
import { createActor,taller } from './souls.ts'
import { ready } from './travel.ts'
import { placard } from '../art/placard.ts'
import { Sites } from '../art/sites.ts'
import { bestTimes, earned } from './trial.ts'
import { sevenChimes } from '../art/windchime.ts'
import { cairn, chest, guardian } from '../art/town.ts'
import { spire, ledge } from '../world/ridge.ts'
import { MeshBuilder } from '../art/mesh.ts'
import { distance, smooth } from '../engine/math.ts'
import type { Adventure } from './adventure.ts'
import { glow } from './dew.ts'
import { line, prose } from './director.ts'
import { travelSlip } from '../ui/travelbook.ts'
import '../ui/quest.css'

export const memories=live(()=>[
  {title:t('chopsticksTitle'),say:t('chopsticksMemory')},
  {title:t('postcardTitle'),say:t('postcardMemory')},
  {title:t('potTitle'),say:t('potMemory')},
])
export const bellSequence=['river','leaf','wind'] as const
export function ringBell(index:number,id:string) {
  return bellSequence[index]===id?index+1:id===bellSequence[0]?1:0
}
const regalia=live(()=>({river:{color:0x378586,name:t('river'),pitch:.76},leaf:{color:0x6f9147,name:t('leaf'),pitch:1},wind:{color:0xf0af38,name:t('wind'),pitch:1.27}}))
const letters=live(()=>[
  [t('yesterdayTitle'),t('yesterdayLetter')],
  [t('todayTitle'),t('todayLetter')],
  [t('tomorrowTitle'),t('tomorrowLetter')],
])
export class Village extends Locality {
  watcher=createActor('sigma')
  private highland:ReturnType<typeof spire>
  egg=createActor('egg')
  private festival:Festival
  private garden?:Garden
  private served=false
  private steam={value:0}
  private tone=0
  private echo=new T.Group()
  private sign=glow(0xffde74,2.6)
  private rack?:ReturnType<typeof sevenChimes>
  private keys:number[]=[]
  private inReach=false
  private homes:Neighbour[]=[]
  private plaques:PointOfInterest[]=[]
  constructor(game:Adventure) {
    super(game)
    this.view=new Sites(game)
    const light=this.point('float',()=>t('launchPoint'),new T.Group(),1.53,3.06,()=>this.festival.choose(),1.21,2.72)
    this.festival=new Festival(game,light)
    this.highland=spire(game.world.meadow.time)
    game.world.root.add(this.highland.root)
    this.root.add(this.watcher.root)
    this.watcher.root.position.copy(this.highland.root.position).add(new T.Vector3(.2,ledge,0))
    this.watcher.root.rotation.y=.19
    this.guest('egg',()=>names.egg,this.egg,-1.44,16.52,()=>this.meetEgg(),taller('egg'))
    this.guest('dog',()=>t('bringDog'),createActor('dog'),-17,-29,()=>this.meetDog(),taller('dog'))
    const table=breakfast(this.steam)
    table.rotation.y=.15
    this.point('table',()=>t('breakfastPoint'),table,16.17,24.12,()=>this.table(),1.24,3.25)
    table.position.y-=.118
    for(const [i,[x,z]] of [[-6.6,12.05],[9.78,-20.52],[-25.96,-17.85]].entries()){
      const id='nose0/'+i
      const urn=this.point(id,()=>t('digUrn'),buried(),x,z,()=>this.letter(id),.54,2.76)
      urn.enabled=()=>this.book.has('rescued0')&&!this.book.data.found.includes(id)
    }
    this.guest('well',()=>t('wellKeeper'),guardian('well'),-2.746,-8.617,()=>this.well())
    this.guest('mill',()=>t('windKeeper'),guardian('mill'),8.58,-9.73,()=>this.mill())
    const bells:[typeof bellSequence[number],number,number][]=[['river',-6.58,-4.8],['wind',-10.78,-3.55],['leaf',-14.79,-5.62]]
    for(const [code,x,z] of bells){
      const prop=cairn(regalia[code].color)
      this.point(code,()=>t('ringBell',{bell:regalia[code].name}),prop.root,x,z,()=>this.ring(code),1.51,2.08)
      prop.root.rotation.y=Math.PI*.07
    }
    const finds:[number,number,number][]=[[-16.12,20.87,.21],[25.3,16.2,-.96],[-24.75,-11.04,2.12]]
    for(const [i,[x,z,angle]]of finds.entries()){
      const id='memory0/'+i
      const prop=chest(this.book.data.found.includes(id))
      prop.root.rotation.y=angle
      const poi=this.point(id,()=>t('openChest'),prop.root,x,z,()=>this.openChest(id,i),1.06,2.55)
      poi.enabled=()=>!this.book.data.found.includes(id)
      this.local.push({point:poi,animate:dt=>prop.animate(dt,!poi.enabled())})
      prop.animate(0,!poi.enabled())
    }
    const plinth=new MeshBuilder()
    plinth.pillar([0,.09,0],1.07,.982,.2,0x716c68,16)
    plinth.pillar([0,.23,0],.756,.721,.121,0xaeb2a2,16)
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+.37
      plinth.oval([Math.sin(a)*.454,.35,Math.cos(a)*.454],[.112,.064,.179],0x654b3b,[0,a,0])
    }
    plinth.pillar([0,.54,0],.173,.148,.53,0xad762a,14)
    plinth.oval([0,.86,.005],[.18,.13,.17],0xffd782)
    this.sign.position.y=.85;this.echo.add(plinth.mesh(new T.MeshStandardMaterial({vertexColors:true})),this.sign)
    this.point('echo',()=>this.book.has('chapter0')?t('echoTrial'):
      this.book.has('echo')&&!this.book.has('boss0')?t('ringVillage'):t('checkPrints'),this.echo,-14.67,-20.67,()=>this.checkEcho(),1.25,2.35)
    const gateway=new T.Group()
    const gateOpen=()=>this.book.has('chapter0')&&ready(1)
    this.point('gate',()=>gateOpen()?t('toMistwood'):t('inspectGate'),gateway,11,-35.7,()=>gateOpen()?void game.travel.go(1):this.talk('gate',[
      prose(t('gateTitle'),t('gateNotice'),'far'),
    ]),2.5,2.92)
    const signs:[string,()=>string,number,number][]=[
      ['gear',()=>t('outfitters'),-5.57,-15.02],['learn',()=>t('dojo'),-28.91,-21.44],
      ['town:0',()=>this.book.data.houses[0]===3?t('income'):t('repairMill'),9.42,-13.06],
      ['town:1',()=>this.book.data.houses[1]===3?t('income'):t('repairCafe'),3.39,-6.99],
      ['town:2',()=>this.book.data.houses[2]===3?t('income'):t('repairStation'),8.18,-34.81],
    ]
    for(const [key,label,x,z] of signs){
      const type=key==='gear'||key==='learn'?key:'town'
      const board=placard(type)
      const p=this.point(key.replace(':',''),label,board,x,z,()=>game.command(key),1.4,2.47)
      p.enabled=()=>this.book.has(type==='town'?'chapter0':'met')
      this.plaques.push(p)
    }
    for(const address of addresses){
      const {x,z,role}=address
      const point=this.point('home/'+role,()=>Neighbour.label(game,role),new T.Group(),x,z,()=>this.visit(home),taller(role),2.67)
      const home=new Neighbour(address,point)
      point.enabled=()=>point.root.visible
      this.homes.push(home)
    }
    this.refresh()
  }
  private visit(home:Neighbour){
    const {role,color}=home.home
    const {x,y,z}=home.lamp!.root.position
    const [a,b,c]=doorstep(this.book.data,role)
    this.talk(home.point.id,[
      line(role,a),line('frog',b,'hero'),line(role,c),
      {...prose(t('lanternTitle',{name:names[role]}),t('lanternSlip',{wish:wishes[role]}),'prop'),
        insert:[x+Math.sign(x)*.49,y+1.69,z+1.69,x,y+1.003,z,38]},
    ],()=>{
      if(!this.book.find('wish/'+role))return
      const g=this.game
      const gain=Math.min(3,100-(this.book.data.bonds[role]??0))
      g.party.gain(gain,role)
      const tip=home.point.root.position.clone().add(new T.Vector3(x,y+1.24,z))
      g.effects.burst('bell',tip,0,.79,color)
      const n=lights(this.book.data).length
      g.audio.play('bell',0,1,.8+n*.045)
      g.ui.toast(gain?t('lanternBond',{n,name:names[role],gain}):t('lanternSaved',{n,name:names[role]}))
    })
  }
  meetEgg() {
    if(this.book.has('met')){
      this.talk('egg',[line('egg',this.book.has('rescued0')?t('eggBreakfast'):this.book.has('echo')?t('eggTail'):
        this.book.has('well')?t('eggMill'):t('eggRight'))])
      return
    }
    this.game.director.stage=new Morning(this.game,this.get('egg').root)
    this.talk('egg',[
      prose(t('introTitle'),t('overslept'),'far'),
      line('egg',t('eggMorning')),
      line('frog',t('frogAskSearch')),
      line('egg',t('eggYes')),
      {...line('egg',t('eggLeft')), choices:[
        {label:t('askWhyHere'),reply:[{...line('egg',t('eggPillow')),beat:'pillow'},line('egg',t('eggExcuse'))]},
        {label:t('stopRiver'),reply:[{...line('egg',t('eggTaps')),beat:'stream'},line('egg',t('eggRiverTap'))],onChoose:()=>this.book.mark('faucet')},
      ]},
      line('frog',t('frogSummit'),'summit'),
      prose(t('shadow'),t('bringChair'),'summit'),
      line('egg',t('eggFindDog')),
    ],()=>{
      this.game.party.recruit('egg')
      this.reward('met',12,t('eggJoins'))
    })
  }
  meetDog(){
    this.game.director.stage=new Reunion(this.game,this.get('dog').root)
    this.talk('dog',[
      {...prose(t('dogReturn'),t('dogClapper'),'far'),beat:'striker'},
      line('dog',t('bark')),
      line('frog',t('frogLaugh')),
      {...prose(t('tagTitle'),t('tagText')),beat:'plate'},
      line('frog',t('frogRescue')),
      {...line('dog',t('quietBark')),choices:[
        {label:t('kneel'),reply:[{...prose(names.dog,t('dogChin')),beat:'kneel'}],onChoose:()=>this.book.mark('kneel')},
        {label:t('stashLeash'),reply:[{...prose(names.dog,t('dogWalk')),beat:'leash'}]},
      ]},
      {...prose(t('tagBack'),t('breakfastDate')),beat:'reverse'},
      line('frog',t('frogSlowDown')),
    ],()=>{
      const g=this.game
      g.party.recruit('dog',true)
      if(this.book.has('kneel'))g.party.gain(2,'dog')
      this.reward('rescued0',42,t('dogJoins'))
    })
  }
  table(){
    if(this.book.has('chapter0')){
      this.game.audio.play('heal')
      this.game.fight.health=this.game.fight.maxHP
      this.game.ui.toast(t('healed'))
      return
    }
    this.get('egg').root.visible=false
    this.game.director.stage=new Homecoming(this.get('table').root,this.ground)
    this.talk('table',[
      prose(t('thirdBowl'),t('dogEating'),'far'),
      line('egg',t('eggWaiting')),
      line('frog',t('frogCameBack')),
      line('egg',t('eggLookForYou')),
      prose(t('shadow'),t('shadowClock'),'summit'),
      prose(t('openEnvelope'),t('feather'),'prop'),
      line('frog',t('frogCallRooster')),
      line('dog',t('quietBark')),
      line('egg',t('eggGetRice')),
      prose(t('chapterEnd'),t('sevenMinutes'),'far'),
    ],()=>{
      this.game.party.gain(3,'dog');this.game.party.gain(3,'egg');this.game.party.gain(3,'frog')
      this.reward('chapter0',50,t('chapterDone'))
      this.game.audio.play('win')
    })
  }
  private get posts(){return letters.filter((_,i)=>this.book.data.found.includes('nose0/'+i)).length}
  letter(id:string){
    const part=this.posts
    if(part>=letters.length||this.book.data.found.includes(id))return
    const [title,text]=letters[part]
    this.talk(id,[prose(t('dogPost',{title}),text,'prop'),line('dog',part===2?t('whine'):t('quietBark'))],()=>{
      // Pagehide can save during the dialogue. Commit the letter, coins and
      // friendship together only when it finishes, including a deliberate skip.
      if(!this.book.find(id,26))return
      this.game.party.gain(3,'dog')
      this.game.party.trace=undefined
      if(part===2){
        this.reward('post',72,t('postDone'))
      }else this.game.ui.toast(t('letterFound',{n:part+1}))
      this.game.audio.play('chest')
    })
  }
  well(){
    if(this.book.has('rescued0')){
      this.talk('well',[prose(t('tao'),this.book.has('r6/meal')?
        t('taoCup'):
        t('taoDog'))]);return
    }
    if(!this.book.has('met')){
      this.talk('well',[prose(t('tao'),t('taoEgg'))]);return
    }
    if(this.book.has('well')){
      this.talk('well',[prose(t('tao'),t('taoMill'))]);return
    }
    this.talk('well',[
      prose(t('tao'),t('taoBucket')),
      line('frog',t('frogWholeBucket')),
      prose(t('tao'),t('taoThree')),
      prose(t('tao'),t('taoOrder')),
    ],()=>this.book.mark('bellStart'))
  }
  ring(code:typeof bellSequence[number]) {
    if(!this.book.has('bellStart')){
      this.game.audio.play('bell',0,.63,regalia[code].pitch)
      this.game.ui.toast(t('taoHears'));return
    }
    this.game.audio.play('bell',0,1,regalia[code].pitch)
    const root=this.get(code).root
    this.game.effects.burst('bell',root.position,0,.72,regalia[code].color)
    if(this.book.has('well'))return
    const next=ringBell(this.tone,code)
    const good=next>this.tone
    this.tone=next
    if(next<3){
      this.game.ui.toast(good?t('bellProgress',{n:next}):t('bellReset'))
      this.refresh();this.game.status()
    }else{
      this.talk(code,[
        prose(t('echoTitle'),t('leashFound'),'prop'),
        line('dog',t('echoBark')),
        line('frog',t('frogShoe')),
        prose(t('taoEcho'),t('taoSpin')),
      ],()=>this.reward('well',28,t('riverSound')))
    }
  }
  mill(){
    if(this.book.has('rescued0')){
      this.talk('mill',[prose(t('spin'),this.book.has('r6/meal')?
        t('spinChair'):
        t('spinLantern'))]);return
    }
    if(!this.book.has('well')){
      this.talk('mill',[prose(t('spin'),t('spinDizzy')),prose(t('spin'),t('spinWell'))]);return
    }
    if(this.book.has('mill')){
      this.talk('mill',[prose(t('spin'),t('spinFollow'))]);return
    }
    this.talk('mill',[
      prose(t('spin'),t('spinChase')),
      line('frog',t('frogRunningBell')),
      prose(t('spin'),t('spinWalk')),
      {...prose(t('spin'),t('spinQuestion')),choices:[
        {label:t('northEast'),reply:[prose(t('spin'),t('spinWrong'))]},
        {label:t('northWest'),reply:[prose(t('spin'),t('spinRight'))],onChoose:()=>this.book.mark('tracks')},
      ]},
    ],()=>{if(this.book.has('tracks'))this.reward('mill',24,t('foundTracks'))})
  }
  checkEcho(){
    if(!this.book.has('mill')){this.game.ui.toast(t('missingBell'));return}
    if(this.book.has('echo')&&!this.book.has('boss0')){this.game.fight.invite();return}
    if(this.book.has('chapter0')){
      const s=this.book.data
      const record=s.fastest?t('trialTime',{time:bestTimes(s,0)}):t('trialFirst')
      let again=false
      this.talk('echo',[{
        ...prose(t('trialTitle'),t('trialChallenge',{record}),'prop'),
        choices:[
          {label:t('rest'),reply:[]},
          {label:t('retry'),reply:[],onChoose:()=>{again=true}},
        ],
      }],()=>{if(again)this.game.fight.invite(true)})
      return
    }
    if(this.book.has('echo')){
      this.talk('echo',[prose(t('frogJournal'),t('leashPlaced'),'prop')]);return
    }
    this.talk('echo',[
      prose(t('bellfield'),t('bellBelow'),'prop'),
      line('dog',t('bark')),
      line('frog',t('frogRecognizes')),
      prose(t('shadow'),t('shadowLate'),'summit'),
      line('frog',t('frogBeenHere')),
    ],()=>this.reward('echo',36,t('questDone')))
  }
  openChest(id:string,i:number) {
    if(!this.book.find(id,32))return
    this.game.effects.burst('coin',this.get(id).root.position.clone().add(new T.Vector3(0,1,0)))
    this.game.audio.play('chest')
    this.talk(id,[prose(t('memoryTitle',{title:memories[i].title}),memories[i].say,'prop')],
      ()=>this.game.ui.toast(t('memorySaved')))
  }
  refresh(){
    const b=this.book
    const player=this.game.motor.position
    if(!this.fetch&&b.has('chapter0')&&b.has('post')&&b.data.party.includes('dog')){
      const box=postbox()
      const site=this.point('twig','',box.root,stump.x,stump.z,()=>this.fetch!.offer(),.816,2.815)
      const where=this.point('twigTarget','',new T.Group(),stump.x,stump.z,()=>{},.29)
      this.game.camera.forget(site.root);this.game.camera.forget(where.root)
      this.fetch=new Fetch(this.game,this,box,site,where)
      const {x,y,z}=site.root.position
      const wall={x,y:y+.315,z,round:true,width:1.08,depth:1.08,height:.676}
      this.game.world.walls.push(wall)
      this.game.physics.add(wall)
      this.game.physics.world.step()
    }
    this.fetch?.refresh()
    if(b.has('chapter0')){
      this.garden??=new Garden(this.game,this.point.bind(this))
      this.garden.refresh()
    }
    const waiting=unlit(b.data).sort((a,b)=>distance(player,a)-distance(player,b))
    const goal=(label:string,id?:string)=>{this.objective={label,point:id?this.get(id):undefined}}
    if(!b.has('met'))goal(t('goalEgg'),'egg')
    else if(!b.has('bellStart'))goal(t('goalWell'),'well')
    else if(!b.has('well'))goal(t('goalBells',{n:this.tone}),bellSequence[this.tone])
    else if(!b.has('mill'))goal(t('goalMill'),'mill')
    else if(!b.has('echo'))goal(t('goalPrints'),'echo')
    else if(!b.has('boss0')){
      const waiting=this.game.fight&&!this.game.fight.canBegin()
      goal(waiting?t('goalGuards'):t('goalWake'),'echo')
    }else if(!b.has('rescued0'))goal(t('goalDog'),'dog')
    else if(!b.has('chapter0'))goal(t('goalBreakfast'),'table')
    else if(!b.has('chapter1')&&ready(1))goal(t('goalMistwood'),'gate')
    else if(readyToLaunch(b.data))goal(waiting.length?t('goalLaunch'):t('goalAllLights'),'float')
    else if(b.has('r6/meal')&&waiting.length){
      const next=waiting[0]
      goal(t('goalVisit',{place:next.place,name:names[next.role],n:lights(b.data).length}),'home/'+next.role)
    }else if(!b.has('post')){
      goal(t('goalPost',{n:this.posts}))
      if(!this.game.party?.has('dog'))this.objective.invite='dog'
    }else if(waiting.length)goal(t('goalFamily',{n:lights(b.data).length}),'home/'+waiting[0].role)
    else if(this.fetch&&!b.has('fetch'))goal(t('goalFetch'),'twig')
    else if(this.garden?.next)goal(t('goalGarden',{action:this.garden.next.label}),this.garden.next.id)
    else goal(t('goalExplore'))
    this.objective=this.fetch?.objective??this.objective
    this.keys=earned(b.data)
    if(this.keys.length&&!this.rack){
      const g=this.game
      this.rack=sevenChimes()
      const {root}=this.rack
      this.point('chimes',()=>t('chimes'),root,-6.3,23.55,()=>g.command('chimes'),2.64,2.61)
      const {x,y,z}=root.position
      root.rotation.y=1.04
      this.rack.update(g.elapsed,this.keys)
      const wall={x,y:y+1.43,z,width:2.58,depth:.49,height:2.92,yaw:root.rotation.y}
      g.world.walls.push(wall)
      g.physics.add(wall)
      g.physics.world.step()
    }
    this.get('egg').root.visible=!b.has('chapter0')&&(!b.has('met')||!this.game.party?.has('egg'))&&!this.game.director.stage
    this.watcher.root.visible=!b.has('r6/join-sigma')&&!b.has('r6/meal')
    this.game.world.water.material.uniforms.clearRiver.value=b.has('r6/meal')?1:0
    this.festival.refresh()
    for(const resident of this.homes)resident.refresh(this.game)
    this.get('dog').root.visible=b.has('boss0')&&!b.has('rescued0')&&!this.game.director.stage
    const table=this.get('table').root
    table.visible=b.has('rescued0')
    if(table.visible&&!this.served){
      this.served=true
      const {x,y,z}=table.position
      const physics=this.game.physics
      const shape={x,y:y+.49,z,width:3.18,depth:1.37,height:.98,yaw:table.rotation.y}
      this.game.world.walls.push(shape)
      physics.add(shape)
      physics.world.step()
      this.game.camera.lookPast(table,1.31,1.51)
    }
    for(const p of this.points)if(p.id.startsWith('nose'))p.root.visible=p.enabled()&&p.id===this.game.party?.trace?.id
    for(const p of this.plaques)p.root.visible=p.enabled()
    this.echo.visible=true
    this.sign.visible=b.has('chapter0')||(b.has('mill')&&!b.has('boss0'))
    this.lastActive='@refresh'
  }
  step(dt:number){this.fetch?.step(dt)}
  tap(role:import('./roster.ts').Role){
    if(role!=='dog'||!this.fetch?.active)return false
    this.fetch.hint()
    return true
  }
  journal(){
    return `<div id="questNotes">
      <div class="record"><h3>${t('chapterJournal')}</h3><p>${this.objective.label}</p>${this.book.has('bellStart')?`<p class="dim">${t('bellsTip')}</p>`:''}</div>
      ${travelSlip(this.book.data)}
      ${this.book.has('rescued0')?`<div class="record"><h3>${t('postJournal',{n:this.posts})}</h3><p>${t('postTip')}</p></div>
      ${this.fetch?.journal()??''}
      ${letters.slice(0,this.posts).map(([a,b])=>`<div class="record"><h3>${a}</h3><p>${b}</p></div>`).join('')}`:''}
      ${this.book.has('chapter0')?`<div class="record"><h3>${t('trialJournal')}</h3><p>${t('trialTip')}${this.book.data.trials?t('trialWins',{n:this.book.data.trials,record:bestTimes(this.book.data,0)}):''}</p></div>`:''}
      ${gardenNotes(this.book.data)}
      ${festivalNotes(this.book.data)}
      ${familyNotes(this.book.data)}
      ${memories.map((s,i)=>this.book.data.found.includes('memory0/'+i)?
        `<div class="record"><h3>${s.title}</h3><p>${s.say}</p></div>`:
        `<div class="record"><h3>${t('sealedChest')}</h3><p class="dim">${[t('chestWindow'),t('chestShrine'),t('chestTree')][i]}</p></div>`).join('')}
    </div>`
  }
  animate(t:number,dt:number) {
    const g=this.game,player=g.motor.position
    this.highland.detailed.visible=g.display.camera.position.distanceToSquared(this.watcher.root.position)<24*24
    this.root.visible=g.ui.mode!=='title'
    if(!this.root.visible){this.festival.cover();return}
    this.garden?.update(t)
    this.festival.update(t,dt)
    this.fetch?.update(t)
    if(this.rack){
      const d=distance(this.rack.root.position,player)
      this.rack.root.visible=d<33
      if(d>8)this.inReach=false
      if(d<4.8&&!this.inReach&&g.ui.mode==='playing'){
        this.inReach=true
        g.chimes.sound(this.keys[this.keys.length-1])
      }
      if(this.rack.root.visible)this.rack.update(t,this.keys,g.chimes.ringing)
    }
    this.steam.value=t
    for(const p of this.plaques){
      const {root}=p
      const d=distance(root.position,player)
      root.visible=p.enabled()&&g.ui.mode==='playing'&&d<13
      if(!root.visible)continue
      root.children[0].position.y=1.78+.062*Math.sin(t*2.53+root.position.x)
      const scale=1-smooth(8,13,d)
      root.scale.setScalar(.04+.96*scale)
      root.quaternion.copy(g.display.camera.quaternion)
    }
    if(this.watcher.root.visible){
      this.watcher.detail?.(!this.highland.detailed.visible)
      const line=g.director.current
      const meeting=line?.shot==='summit'&&!line.actor
      const glance=meeting?(g.saveData.settings.reduced?1:smooth(.124,.984,g.director.shotTime)):0
      this.watcher.animate(dt,{stance:'proud',look:.22,glance})
    }
    let build=true
    for(const resident of this.homes)if(resident.animate(g,t,dt,build))build=false
    this.people(t,dt)
  }
}
