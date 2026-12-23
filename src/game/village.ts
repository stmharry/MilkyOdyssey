import * as T from 'three'
import type { Actor } from '../art/contracts.ts'
import { Homecoming } from './homecoming.ts'
import { breakfast, buried } from '../art/picnic.ts'
import { dogArt } from '../art/companions/travelers.ts'
import { eggArt } from '../art/companions/egg.ts'
import { placard } from '../art/placard.ts'
import { Sites } from '../art/sites.ts'
import { seconds } from './trial.ts'
import { sigmaArt } from '../art/companions/echoes.ts'
import { cairn, chest, guardian } from '../art/town.ts'
import { spire, ledge } from '../world/ridge.ts'
import { dropShadow, MeshBuilder } from '../art/mesh.ts'
import { distance, heading, turn, decay, smooth, type XZ } from '../engine/math.ts'
import { el } from '../ui/shell.ts'
import { icon } from '../ui/icons.ts'
import type { Adventure } from './adventure.ts'
import { glow } from './dew.ts'
import { line, prose, type Line } from './director.ts'
import '../ui/quest.css'

export type PointOfInterest={
  id:string
  label:string
  root:T.Object3D
  actor?:Actor
  height:number
  radius:number
  use:()=>void
  enabled:()=>boolean
}
export interface Objective { label:string; point?:PointOfInterest }
export const memories=[
  {title:'第十八雙筷子',say:'長桌只有十七張椅子。抽屜最裡面，有一雙筷子刻著你的名字。手上這雙也是。'},
  {title:'沒有寄出的明信片',say:'「奶粉，妳說沙子很燙。我把冬天裝進信封。信到的時候，請趕快拆。」郵戳比今天晚了七年。'},
  {title:'很久以後的飯',say:'紙條夾在鍋蓋下。「如果我沒回來，就先吃。」下面有十六種不同的筆跡，都寫著「等你」。'},
]
export const bellSequence=['river','leaf','wind'] as const
export function ringBell(index:number,id:string) {
  return bellSequence[index]===id?index+1:id===bellSequence[0]?1:0
}
const regalia={river:{color:0x378586,name:'河',pitch:.76},leaf:{color:0x6f9147,name:'葉',pitch:1},wind:{color:0xf0af38,name:'風',pitch:1.27}}
const letters=[
  ['寄給昨天的信','「明天要下雨。門口的傘不用拿進來，有人會來借。」信封上有一個濕濕的爪印。'],
  ['寄給今天的信','「叫大家起床的事就交給你。」信紙背面畫了個戴圍巾的圓圈。'],
  ['寄給明天的信','「我們一起坐在草坡上。你扔出一根樹枝。這一次我沒有去撿，因為我怕回來的時候，你又不在了。」'],
]
export class Village {
  root=new T.Group()
  watcher=sigmaArt()
  private highland:ReturnType<typeof spire>
  egg=eggArt()
  points:PointOfInterest[]=[]
  active?:PointOfInterest
  objective:Objective={label:''}
  private book
  private lastActive=''
  private frameAt=-1
  private marker=new T.Vector3()
  private local:{point:PointOfInterest;animate?:(dt:number)=>void}[]=[]
  private served=false
  private steam={value:0}
  private tone=0
  private ground:Adventure['world']['land']
  private echo=new T.Group()
  private sign=glow(0xffde74,2.6)
  private plaques:PointOfInterest[]=[]
  view:Sites
  constructor(private game:Adventure) {
    this.view=new Sites(game)
    this.book=game.book;this.ground=game.world.land
    this.highland=spire(game.world.meadow.time)
    game.world.root.add(this.highland.root)
    this.root.add(this.watcher.root)
    this.watcher.root.position.copy(this.highland.root.position).add(new T.Vector3(.2,ledge,0))
    this.watcher.root.rotation.y=.19
    this.watcher.root.scale.setScalar(1.28)
    this.guest('egg','奶蛋',this.egg,-1.44,16.52,()=>this.meetEgg(),1.08)
    this.guest('dog','解開奶狗的項圈',dogArt(),-17,-29,()=>this.meetDog(),1.5)
    const table=breakfast(this.steam)
    table.rotation.y=.15
    this.point('table','查看早餐',table,16.17,24.12,()=>this.table(),1.24,3.25)
    table.position.y-=.118
    for(const [i,[x,z]] of [[-6.6,12.05],[9.78,-20.52],[-25.96,-17.85]].entries()){
      const id='nose0/'+i
      const urn=this.point(id,'挖出封好的陶罐',buried(),x,z,()=>this.letter(id),.54,2.76)
      urn.enabled=()=>this.book.has('rescued0')&&!this.book.data.found.includes(id)
    }
    this.guest('well','守井人陶伯',guardian('well'),-2.746,-8.617,()=>this.well())
    this.guest('mill','守風人阿轉',guardian('mill'),8.58,-9.73,()=>this.mill())
    const bells:[typeof bellSequence[number],number,number][]=[['river',-6.58,-4.8],['wind',-10.78,-3.55],['leaf',-14.79,-5.62]]
    for(const [code,x,z] of bells){
      const prop=cairn(regalia[code].color)
      this.point(code,'敲響「'+regalia[code].name+'」鈴',prop.root,x,z,()=>this.ring(code),1.51,2.08)
      prop.root.rotation.y=Math.PI*.07
    }
    const finds:[number,number,number][]=[[-16.12,20.87,.21],[25.3,16.2,-.96],[-24.75,-11.04,2.12]]
    for(const [i,[x,z,angle]]of finds.entries()){
      const id='memory0/'+i
      const prop=chest(this.book.data.found.includes(id))
      prop.root.rotation.y=angle
      const poi=this.point(id,'打開木匣',prop.root,x,z,()=>this.openChest(id,i),1.06,2.55)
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
    this.point('echo','查看爪印',this.echo,-14.67,-20.67,()=>this.checkEcho(),1.25,2.35)
    const gateway=new T.Group()
    this.point('gate','查看山門',gateway,11,-35.7,()=>this.talk('gate',[
      prose('山門告示','通往迷霧森林的山路已封。告示下方的小字寫著「請勿自行深入昨天」。','far'),
    ]),2.5,2.92)
    const signs:[string,string,number,number][]=[
      ['gear','旅裝舖',-5.57,-15.02],['learn','山風道場',-28.91,-21.44],
      ['town:0','整修白河磨坊',9.42,-13.06],['town:1','整修橋頭食堂',3.39,-6.99],['town:2','整修山風驛站',8.18,-34.81],
    ]
    for(const [key,label,x,z] of signs){
      const type=key==='gear'||key==='learn'?key:'town'
      const board=placard(type)
      const p=this.point(key.replace(':',''),label,board,x,z,()=>game.command(key),1.4,2.47)
      p.enabled=()=>this.book.has(type==='town'?'chapter0':'met')
      this.plaques.push(p)
    }
    this.setupMarker()
    this.refresh()
  }
  private point(id:string,label:string,root:T.Object3D,x:number,z:number,use:()=>void,height=1.48,radius=2.73) {
    const point:PointOfInterest={id,label,root,use,height,radius,enabled:()=>true}
    root.position.set(x,this.ground.floor(x,z),z)
    this.root.add(root);this.points.push(point)
    if(id!=='gate'&&!id.startsWith('town')&&id!=='gear'&&id!=='learn')this.game.camera.lookPast(root,height,.59)
    return point
  }
  private guest(id:string,label:string,actor:Actor,x:number,z:number,use:()=>void,height=1.3) {
    const point=this.point(id,label,actor.root,x,z,use,height,3.16)
    point.actor=actor
    const shadow=dropShadow()
    shadow.position.y=.025
    shadow.scale.setScalar(.81)
    actor.root.add(shadow)
    this.local.push({point})
    return point
  }
  get(id:string) {return this.points.find(p=>p.id===id)!}
  private talk(id:string,lines:Line[],done?:()=>void){
    const point=this.get(id)
    this.game.director.begin(point.root,lines,()=>{
      done?.()
      this.refresh()
    },point.height)
  }
  private reward(id:string,coins:number,text:string){
    if(this.book.has(id))return
    this.book.mark(id);this.book.data.coins+=coins
    const g=this.game
    g.effects.burst('quest',g.motor.position.clone().add(new T.Vector3(0,1.25,0)))
    g.audio.play('quest');g.ui.toast(`${text}　＋${coins} 蛙幣`)
    this.refresh();g.status();g.save()
  }
  meetEgg() {
    if(this.book.has('met')){
      this.talk('egg',[line('egg',this.book.has('rescued0')?'我跟奶狗約好了。牠叫第一聲，我就準備早飯。今天吃了八次。':this.book.has('echo')?'我聽見了。奶狗在鐘裡面。牠還在搖尾巴。':
        this.book.has('well')?'風車旁的阿轉什麼都看得到。他得原地看，不能追上去。':'陶伯住在橋那頭的井邊。請別告訴他井水變白了，他有點愛面子。')])
      return
    }
    this.talk('egg',[
      prose('第一章　｜　白河','你醒得比平常晚。白色的河水往山上流，家裡的十七張椅子，只剩一張是暖的。','far'),
      line('egg','早安。我替你請了假。'),
      line('frog','跟誰？'),
      line('egg','本來想跟大家請。大家都不見了。'),
      {...line('egg','所以我把假單放在你枕頭底下。'), choices:[
        {label:'那你怎麼還在？',reply:[line('egg','你睡覺的時候抓著我的圍巾。'),line('egg','我沒敢叫醒你。')]},
        {label:'先把河關小一點。',reply:[line('egg','我試過。關了家裡所有的水龍頭。'),line('egg','現在只剩河還沒關。')],onChoose:()=>this.book.mark('faucet')},
      ]},
      line('frog','……山上那個，為什麼跟我一樣？','summit'),
      prose('山巔上的影子','你慢了一聲。','summit'),
      line('egg','奶狗的叫聲從村鐘裡傳出來。先過橋找陶伯，他能聽見水裡的聲音。'),
    ],()=>{
      this.game.party.recruit('egg')
      this.reward('met',12,'奶蛋加入　·　召喚朝陽盾')
    })
  }
  meetDog(){
    this.talk('dog',[
      prose('鐘野　｜　歸來','奶狗緊緊咬著鐘擺。剛才聽見的抓撓聲，是牠把鐘往回撥。','far'),
      line('dog','汪！'),
      line('frog','別怕。我來接你了。'),
      prose('被咬花的銅牌','項圈上刻了兩行字。「如果撿到奶狗，請送回日照祠。」「如果撿到奶蛙，請把我放開。」'),
      line('frog','原來你也在找我。'),
      {...line('dog','汪。'),choices:[
        {label:'蹲下，讓牠聞一聞',reply:[prose('奶狗','牠聞了三次才放心，把整顆頭靠在你的膝蓋上。')],onChoose:()=>this.book.mark('kneel')},
        {label:'把狗繩收起來',reply:[prose('奶狗','牠把繩子叼回來，纏住你的手腕。這回輪到牠牽你了。')]},
      ]},
      prose('銅牌背面','有個人用你的筆跡，刻下早飯的時間。七年後的今天。'),
      line('frog','走吧。先回日照祠，把飯端上桌。'),
    ],()=>{
      const g=this.game
      g.party.recruit('dog',true)
      if(this.book.has('kneel'))g.party.gain(2,'dog')
      this.reward('rescued0',42,'奶狗同行　·　支援鍵可嗅跡尋寶')
    })
  }
  table(){
    if(this.book.has('chapter0')){
      this.game.audio.play('heal')
      this.game.fight.health=this.game.fight.maxHP
      this.game.ui.toast('熱騰騰的早飯　·　生命已回復')
      return
    }
    this.get('egg').root.visible=false
    this.game.director.stage=new Homecoming(this.get('table').root,this.ground)
    this.talk('table',[
      prose('日照祠　｜　第三碗','河水沸騰的聲音小了。桌上三碗飯還冒著熱氣。每一雙筷子都朝著山門。','far'),
      line('egg','那天夜裡，全家人一起在這裡等你。'),
      line('frog','我去了哪裡？'),
      line('egg','我不知道。進門的是你，說要去找你的也是你。'),
      prose('山巔上的影子','你只把鐘停了一下。這次，能不能把它留給我？','summit'),
      prose('打開信封','一根沾著霧水的羽毛飄出來。紙上寫著「森林裡的鳥，忘記了怎麼叫醒太陽。」','prop'),
      line('frog','我先去把奶雞叫醒。'),
      line('dog','汪。'),
      line('egg','吃完再去。'),
      prose('第一章　｜　少了一聲','你們很安靜地吃完早飯。吃了整整七分鐘。這一次，鐘走了七分鐘。','far'),
    ],()=>{
      this.game.party.gain(3,'dog');this.game.party.gain(3,'egg');this.game.party.gain(3,'frog')
      this.reward('chapter0',50,'第一章完成　·　少了一聲')
      this.game.audio.play('win')
    })
  }
  private get posts(){return this.book.data.found.filter(x=>x.startsWith('nose0/')).length}
  letter(id:string){
    const part=this.posts
    if(part>=letters.length||!this.book.find(id,26))return
    const [title,text]=letters[part]
    this.talk(id,[prose('奶狗的郵局　·　'+title,text,'prop'),line('dog',part===2?'嗚。':'汪。')],()=>{
      this.game.party.gain(3,'dog')
      this.game.party.trace=undefined
      if(part===2){
        this.reward('post',72,'奶狗的郵局　·　三封信都送到了')
      }else this.game.ui.toast('找到信件　'+(part+1)+' / 3　＋26 蛙幣')
      this.game.audio.play('chest')
    })
  }
  well(){
    if(!this.book.has('met')){
      this.talk('well',[prose('陶伯','我聽見一顆蛋在坡下叫你。沒有耳朵的好處，是不必假裝沒聽見。')]);return
    }
    if(this.book.has('well')){
      this.talk('well',[prose('陶伯','水底的狗叫停了。風車往北吹，你可以問問阿轉。')]);return
    }
    this.talk('well',[
      prose('陶伯','白河失去了自己的聲音。水把昨晚的事忘光了，只記得一隻狗。'),
      line('frog','能請水想一想嗎？'),
      prose('陶伯','沿岸有三座風鈴。先聽河，再看葉，最後才有風。'),
      prose('陶伯','照順序敲。敲錯也沒關係，水的記性很差。'),
    ],()=>this.book.mark('bellStart'))
  }
  ring(code:typeof bellSequence[number]) {
    if(!this.book.has('bellStart')){
      this.game.audio.play('bell',0,.63,regalia[code].pitch)
      this.game.ui.toast('鈴聲傳到井邊。陶伯抬起頭。');return
    }
    this.game.audio.play('bell',0,1,regalia[code].pitch)
    const root=this.get(code).root
    this.game.effects.burst('bell',root.position,0,.72,regalia[code].color)
    if(this.book.has('well'))return
    const next=ringBell(this.tone,code)
    const good=next>this.tone
    this.tone=next
    if(next<3){
      this.game.ui.toast(good?`水聲回來了　${next} / 3`:'河水忘了曲子。從「河」鈴開始。')
      this.refresh();this.game.status()
    }else{
      this.talk(code,[
        prose('回聲','水裡浮出一截磨舊的狗繩。末端被什麼東西咬斷了。','prop'),
        line('dog','汪！汪……'),
        line('frog','牠把繩子咬斷了。牠在追什麼？'),
        prose('陶伯的回音','那一夜，風車倒著轉。去找風車下的阿轉。'),
      ],()=>this.reward('well',28,'找回白河的聲音'))
    }
  }
  mill(){
    if(!this.book.has('well')){
      this.talk('mill',[prose('阿轉','我轉不動了。這是個比喻。我其實還在轉。'),prose('阿轉','井邊的陶伯正找人幫忙。')]);return
    }
    if(this.book.has('mill')){
      this.talk('mill',[prose('阿轉','風把腳印帶到西北方的鐘野。奶狗追得很急。')]);return
    }
    this.talk('mill',[
      prose('阿轉','昨晚，奶狗追著一口長了腿的鐘，從這裡跑過去。'),
      line('frog','那不是村鐘嗎？'),
      prose('阿轉','我也覺得眼熟。但村鐘平常不太走路。'),
      {...prose('阿轉','我記得牠背著日出跑向北方。鐘野應該在哪一邊？'),choices:[
        {label:'東北方的山門',reply:[prose('阿轉','那是太陽升起的地方。牠背對日出啊。')]},
        {label:'西北方的草地',reply:[prose('阿轉','對！牠在石臺上留下了爪印。帶上這截狗繩，別讓牠以為沒人在找牠。')],onChoose:()=>this.book.mark('tracks')},
      ]},
    ],()=>{if(this.book.has('tracks'))this.reward('mill',24,'發現奶狗的蹤跡')})
  }
  checkEcho(){
    if(!this.book.has('mill')){this.game.ui.toast('村鐘不在。基座上有幾枚小爪印。');return}
    if(this.book.has('echo')&&!this.book.has('boss0')){this.game.fight.invite();return}
    if(this.book.has('chapter0')){
      const s=this.book.data
      const record=s.fastest?'最快 '+seconds(s.fastest)+'。':'第一名是你。第二名仍在睡覺。'
      let again=false
      this.talk('echo',[{
        ...prose('鐘野　｜　回聲試煉',record+'　挑戰更強的鐘獸，獲得 60 蛙幣。無傷再得 30。','prop'),
        choices:[
          {label:'先歇一會兒',reply:[]},
          {label:'再次敲鐘',reply:[],onChoose:()=>{again=true}},
        ],
      }],()=>{if(again)this.game.fight.invite(true)})
      return
    }
    if(this.book.has('echo')){
      this.talk('echo',[prose('奶蛙的手札','我把繩子留在石臺上。這樣牠回來時，就知道我來過了。','prop')]);return
    }
    this.talk('echo',[
      prose('鐘野','你把狗繩放進爪印裡。鐘聲從地下傳來，遲了整整一拍。','prop'),
      line('dog','汪！'),
      line('frog','是牠。'),
      prose('山巔上的影子','上一回，你到這裡的時候，牠已經不叫了。','summit'),
      line('frog','……上一回？'),
    ],()=>this.reward('echo',36,'委託完成　·　少了一聲'))
  }
  openChest(id:string,i:number) {
    if(!this.book.find(id,32))return
    this.game.effects.burst('coin',this.get(id).root.position.clone().add(new T.Vector3(0,1,0)))
    this.game.audio.play('chest')
    this.talk(id,[prose('餐桌回憶　·　'+memories[i].title,memories[i].say,'prop')],
      ()=>this.game.ui.toast('回憶收進手札　＋32 蛙幣'))
  }
  refresh(){
    const b=this.book
    const goal=(label:string,id?:string)=>{this.objective={label,point:id?this.get(id):undefined}}
    if(!b.has('met'))goal('到坡下找奶蛋','egg')
    else if(!b.has('bellStart'))goal('過橋拜訪守井人陶伯','well')
    else if(!b.has('well'))goal(`敲響河、葉、風三鈴　${this.tone}/3`,bellSequence[this.tone])
    else if(!b.has('mill'))goal('在風車下詢問阿轉','mill')
    else if(!b.has('echo'))goal('查看鐘野的爪印','echo')
    else if(!b.has('boss0')){
      const waiting=this.game.fight&&!this.game.fight.canBegin()
      goal(waiting?'擊退鐘野的守衛':'在爪印石臺喚醒村鐘','echo')
    }else if(!b.has('rescued0'))goal('去鐘野中央接奶狗回家','dog')
    else if(!b.has('chapter0'))goal('回日照祠吃早飯','table')
    else if(!b.has('post'))goal('和奶狗嗅跡找出三封信　'+this.posts+'/3')
    else goal('探索白河流域，收集晨露與木匣')
    this.get('egg').root.visible=(!b.has('met')||!this.game.party?.has('egg'))&&!this.game.director.stage
    this.get('dog').root.visible=b.has('boss0')&&!b.has('rescued0')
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
    this.get('echo').label=b.has('chapter0')?'回聲試煉':b.has('echo')&&!b.has('boss0')?'敲響村鐘':'查看爪印'
    for(let i=0;i<3;i++)if(b.data.houses[i]===3)this.get('town'+i).label='查看村莊收益'
    for(const p of this.plaques)p.root.visible=p.enabled()
    this.echo.visible=true
    this.sign.visible=b.has('chapter0')||(b.has('mill')&&!b.has('boss0'))
    this.lastActive='@refresh'
  }
  journal(){
    return `<div id="questNotes">
      <div class="record"><h3>第一章　少了一聲</h3><p>${this.objective.label}</p>${this.book.has('bellStart')?'<p class="dim">陶伯說，先聽河，再看葉，最後才有風。</p>':''}</div>
      ${this.book.has('rescued0')?`<div class="record"><h3>支線　奶狗的郵局　${this.posts}/3</h3><p>以奶狗領隊施放技能，或讓牠同行並召喚支援。附近沒有敵人時，跟著發光的爪印走。</p></div>
      ${letters.slice(0,this.posts).map(([a,b])=>`<div class="record"><h3>${a}</h3><p>${b}</p></div>`).join('')}`:''}
      ${this.book.has('chapter0')?`<div class="record"><h3>回聲試煉　·　鐘野</h3><p>在西北方的石臺再次敲鐘。初勝可購買碎星刃。${this.book.data.trials?'　通過 '+this.book.data.trials+' 次　最快 '+seconds(this.book.data.fastest):''}</p></div>`:''}
      ${memories.map((s,i)=>this.book.data.found.includes('memory0/'+i)?
        `<div class="record"><h3>${s.title}</h3><p>${s.say}</p></div>`:
        `<div class="record"><h3>未拆的木匣</h3><p class="dim">${['竹窗後院的草叢','日照祠後方，朝向河岸','西邊河岸，一棵紅樹以西'][i]}</p></div>`).join('')}
    </div>`
  }
  near(pos:XZ) {
    let range=Infinity
    this.active=undefined
    for(const p of this.points){
      if(!p.enabled()||!p.root.visible)continue
      const d=distance(pos,p.root.position)
      if(d<p.radius&&d<range){range=d;this.active=p}
    }
    const key=this.active?.id??''
    if(this.lastActive!==key||key&&el('interact').hidden){
      this.lastActive=key
      const elmt=el('interact')
      elmt.hidden=!key
      elmt.innerHTML=this.active?`<button type="button" data-do="interact"><b class="keycap">E</b>${icon('interact')} ${this.active.label}</button>`:''
    }
  }
  private setupMarker() {
    el('markers').innerHTML='<div id="waypoint" hidden></div>'
  }
  guide(t:number){
    const p=this.objective.point,marker=el('waypoint'),scent=this.game.party.trace
    const at=scent?.position??p?.root.position
    if(!at||(!scent&&!this.book.data.settings.guides)||(scent?scent.id===this.active?.id:p===this.active)){
      marker.hidden=true;return
    }
    marker.hidden=false
    const {camera}=this.game.display
    const d=distance(at,this.game.motor.position)
    this.marker.copy(at);this.marker.y+=(scent?.94:p!.height)+1.17+Math.sin(t*2.8)*.069
    camera.updateMatrixWorld()
    this.marker.project(camera)
    const off=Math.abs(this.marker.x)>.855||Math.abs(this.marker.y)>.78||this.marker.z>1||
      (Math.abs(this.marker.x)<.196/camera.aspect&&this.marker.y<.048)
    let x=50+this.marker.x*50,y=50-this.marker.y*50,theta=0
    if(off){
      const a=heading(this.game.motor.position,at)-this.game.camera.yaw
      theta=Math.atan2(Math.sin(a),-Math.cos(a))
      const right=Math.sin(theta)>.001
      x=right?90.5:9.5
      y=45-Math.cos(theta)*10
    }
    marker.style.left=x+'%';marker.style.top=y+'%'
    if(this.frameAt<t||marker.classList.contains('edge')!==off||marker.classList.contains('scent')!==!!scent){
      marker.classList.toggle('scent',!!scent)
      this.frameAt=t+.128
      marker.classList.toggle('edge',off)
      marker.innerHTML=`<span class="mark">${Math.ceil(d)} m</span>${icon(off?'arrow':'diamond')}`
    }
    if(off)marker.querySelector('svg')!.style.transform=`rotate(${theta-Math.PI/2}rad)`
  }
  animate(t:number,dt:number) {
    const g=this.game,player=g.motor.position
    const scene=g.director?.current
    this.highland.detailed.visible=g.display.camera.position.distanceToSquared(this.watcher.root.position)<24*24
    this.root.visible=g.ui.mode!=='title'
    if(!this.root.visible)return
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
    this.watcher.animate(dt,{stance:'proud',look:.22})
    for(const {point,animate}of this.local){
      animate?.(dt)
      if(point.actor&&point.root.visible){
        const d=distance(point.root.position,player)
        if(d<8)point.root.rotation.y=turn(point.root.rotation.y,heading(point.root.position,player),decay(5,dt))
        point.actor.animate(dt,{mouth:g.director.focus===point.root&&scene?.actor!=='frog'?g.director.mouth:0})
      }
    }
    this.guide(t)
  }
}
