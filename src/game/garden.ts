import type * as T from 'three'
import {spoonTrail,spring,teacup,waterDrops} from '../art/bowls.ts'
import {distance,smooth} from '../engine/math.ts'
import type {Adventure} from './adventure.ts'
import {prose,type Line} from './director.ts'
import {water} from './economy.ts'
import type {PointOfInterest} from './locality.ts'
import {regions} from './roster.ts'
import {drops,flowerCount,inBloom,letter,nursery,ripe,seeds} from './seeds.ts'

const tune=[0,2,4,3,1,5,6]
type Place=(id:string,label:string,root:T.Object3D,x:number,z:number,use:()=>void,height:number,radius:number)=>PointOfInterest
export function bed(i:number){
  const a=(i-3)*.454
  return {x:nursery.x-4.56*Math.cos(a),z:nursery.z-4.56*Math.sin(a),yaw:Math.PI*.5-a}
}

export class Garden {
  private bowls=seeds.map((_,i)=>teacup(i))
  private points:PointOfInterest[]=[]
  private well=spring()
  private path:T.Mesh
  private spout:PointOfInterest
  private water=waterDrops()
  private open:boolean[]=[]
  private dew:number[]=[]
  private pour=-1
  private start=0
  private sound=false
  private last=0
  private chorus=-1
  private thanks?:Line
  private eighth=false
  private note=0
  private bouquet=0

  constructor(private g:Adventure,place:Place){
    this.path=spoonTrail((x,z)=>g.world.land.floor(x,z))
    const add=(point:PointOfInterest,r:number,h:number)=>{
      const {x,y,z}=point.root.position
      const wall={x,y:y+.5*h,z,round:true,width:2*r,depth:2*r,height:h}
      g.world.walls.push(wall)
      g.physics.add(wall)
      g.camera.lookPast(point.root,point.height,r+.12)
    }
    for(const [i,bowl] of this.bowls.entries()){
      const {x,z,yaw}=bed(i)
      const site=place('garden/'+i,'',bowl.root,x,z,()=>this.inspect(i),1.54,2.24)
      site.root.rotation.y=yaw
      add(site,.567,.962)
      this.points.push(site)
    }
    const {x,z}=nursery
    this.spout=place('spring','',this.well.root,x,z,()=>this.listen(),1.76,2.45)
    this.well.root.rotation.y=1.18
    add(this.spout,.86,1.43)
    this.spout.root.parent!.add(this.path)
    this.spout.root.add(this.water.root)
    g.physics.world.step()
  }
  get next(){
    if(this.bouquet===7&&!this.eighth)return this.spout
    return this.points.find((_,i)=>!this.open[i]&&this.dew[i]===8)
  }
  refresh(){
    const s=this.g.saveData
    this.bouquet=flowerCount(s)
    this.eighth=s.found.includes('garden/eighth')
    this.spout.label=this.bouquet===7?'聽七碗花唱歌':'讀奶蛋的澆水簿'
    for(const [i,site] of this.points.entries()){
      this.open[i]=inBloom(s,i)
      this.dew[i]=this.open[i]?8:drops(s,i)
      const label=seeds[i].name
      site.label=this.open[i]?label+'的便條':this.dew[i]===8?'澆灌'+label:label+'　'+this.dew[i]+'/8'
    }
  }
  private finish(){
    if(this.pour!==-1){
      const g=this.g
      const ending=flowerCount(g.saveData)===7
      if(!this.sound)g.audio.ring(this.pour)
      this.pour=-1
      this.water.root.visible=false
      g.ui.toast(ending?'七碗花都開了　·　去聽竹筒的聲音':'花開了　·　村莊每五分鐘多一枚蛙幣',3600)
    }
    if(this.chorus!==-1)this.g.book.find('garden/eighth')
    this.chorus=-1
    this.thanks=undefined
    this.g.village.refresh()
  }
  private inspect(i:number){
    const g=this.g,s=g.saveData,{name}=seeds[i]
    const note=letter(s,i)
    const focus=this.points[i].root
    const tell=(who:string,text:string,angle=0):Line=>{
      const a=bed(i).yaw+angle+(i===3?.417:i===6?-.103:0),r=3.812
      return {...prose(who,text,'prop'),insert:[Math.sin(a)*r,2.816,Math.cos(a)*r,0,1.14,0,41],detail:[2.514,-.34,.68,.57]}
    }
    let message:Line
    if(inBloom(s,i)){
      message=tell(name+'　·　碗底的字',note)
      g.audio.ring(i)
    }else if(!ripe(s,i)){
      const count=this.dew[i]
      const text=s.visits.includes(i)?'在'+regions[i]+'收集八枚晨露。碗邊已經亮起了'+count+'顆。':
        '舊飯碗上刻著「'+regions[i]+'」。要等那裡的八枚晨露，一起醒來。'
      message=tell(name+'　·　'+count+' / 8',text)
    }else{
      message=tell(name+'　·　'+regions[i],'八枚晨露在碗邊打轉。奶蛋的小字寫著「吃飽，就會開花」。')
      message.choices=[
        {label:'把晨露倒進碗裡',onChoose:()=>{
          if(!water(s,i))return
          this.pour=i;this.start=g.elapsed;this.sound=false
          focus.add(this.water.root)
          this.refresh()
          g.party.gain(2)
          g.audio.play('pour')
          // Commit the new rate together with the flower before the
          // following close-up. Reopening the note never pays twice.
          g.save()
        },reply:[tell(name+'　·　碗底的字',note,.113)]},
        {label:'等大家來了再澆',reply:[]},
      ]
    }
    g.director.begin(focus,[message],()=>this.finish())
  }
  private listen(){
    const g=this.g
    const tell=(who:string,text:string):Line=>({...prose(who,text,'prop'),insert:[3.514,2.66,1.19,0,.684,0,38],detail:[1.85,-.53,.358,.66]})
    const pages:Line[]=[]
    if(this.bouquet===7){
      this.chorus=g.elapsed;this.note=0
      pages.push({...prose('第八只碗','竹筒低下頭，七只碗依次應了一聲。水裡多了一只小碗，跟著亮了。'),
        insert:[6.24,5.62,1.61,-1.74,1.11,.24,48],detail:[3.95,.17,.23,.45]})
      this.thanks={...prose('奶蛋的字','「這只給你。花吃飽了，你呢？」','prop'),
        insert:[2.47,1.888,-.402,.284,.455,-.319,29],detail:[.814,.55,.384,.69]}
      pages.push(this.thanks)
    }else{
      pages.push(tell('奶蛋的澆水簿　·　'+this.bouquet+' / 7','一碗土要吃八滴。記得用同一個地方的晨露，不然花會認錯家。'))
      const i=this.points.findIndex((_,j)=>ripe(g.saveData,j))
      pages.push(i<0?tell('算式','七乘八，等於很多。下方有一枚端正的橢圓形印章。'):
        tell('小字','找亮起來的'+seeds[i].name+'。花開以後，食堂會把賣花的蛙幣送到白河重建。'))
    }
    g.director.begin(this.spout.root,pages,()=>this.finish())
  }
  update(t:number){
    const g=this.g,near=distance(g.motor.position,nursery)
    const visible=near<29
    const reduced=g.saveData.settings.reduced
    this.path.visible=visible
    this.well.root.visible=visible
    const at=this.chorus<0?-1:t-this.chorus
    if(visible){
      const reveal=this.thanks&&g.director.current===this.thanks
      const meal=reveal||this.eighth?1:at<0?0:reduced?Number(at>2.959):smooth(2.766,3.562,at)
      const u=this.well.update(reduced?0:t,this.bouquet===7,meal)
      if(this.last<4.146&&this.last>3&&u>=4.146&&near<11&&g.ui.mode==='playing')g.audio.play('bamboo',0,.41*(1-smooth(4,11,near)))
      this.last=u
    }
    const age=t-this.start
    if(this.pour>=0){
      if(!reduced)this.water.update(age)
      if(!this.sound&&(reduced||age>1.01)){
        this.sound=true
        g.audio.ring(this.pour)
        g.display.renderer.shadowMap.needsUpdate=true
      }
    }
    if(at>=0&&this.note<tune.length&&at>=this.note*.454+.242)g.audio.ring(tune[this.note++])
    for(let i=0;i<7;i++){
      const bowl=this.bowls[i]
      bowl.root.visible=visible
      if(!visible)continue
      const sun=this.pour===i&&!reduced?smooth(.996,1.871,age):Number(this.open[i])
      bowl.update(t,this.dew[i],sun,!reduced&&near<18)
      if(this.pour===i){bowl.ready.visible=false}
      else if(at>=0&&at<3.62&&tune[this.note-1]===i){
        bowl.ready.visible=true
        bowl.ready.scale.setScalar(reduced?1.26:2.68)
      }
    }
  }
}
