import * as T from 'three'
import { lampStand } from '../art/river-light.ts'
import { skyLanterns } from '../art/past-dusk.ts'
import { paperBoats } from '../world/flotilla.ts'
import { Twilight } from '../world/twilight.ts'
import { decay,mix } from '../engine/math.ts'
import { BridgeNight } from './bridge-night.ts'
import { line,prose,type Line } from './director.ts'
import { lights } from './households.ts'
import { canGather,evening,flotilla,launch,readyToLaunch,setEvening,slips,wishIndex } from './wishes.ts'
import type { Adventure } from './adventure.ts'
import type { PointOfInterest } from './locality.ts'

/** A local celebration. Its hour, the note and the family count all belong
 * to the open journey. A new region recreates its own normal lighting. */
export class Festival {
  private dusk=0
  private target=0
  private lamp?:ReturnType<typeof lampStand>
  private sky?:ReturnType<typeof skyLanterns>
  private boats?:ReturnType<typeof paperBoats>
  private night?:Twilight
  constructor(private g:Adventure,private point:PointOfInterest){
    point.enabled=()=>point.root.visible
    g.camera.forget(point.root)
    this.dusk=evening(g.saveData)?1:0
  }
  refresh(){
    const {point,g}=this
    point.root.visible=canGather(g.saveData)
    if(!point.root.visible)return
    const s=g.saveData
    point.label=readyToLaunch(s)?'放河燈':'橋上賞燈'
    if(!this.lamp){
      this.lamp=lampStand(0xff9823)
      this.lamp.light(true)
      point.root.add(this.lamp.root)
    }
    this.target=evening(s)?1:0
    // Give a resumed festival its two local lights before the loading cover
    // warms the village materials. Intensities stay at zero on the title.
    if(this.target)this.night??=new Twilight(g.display.scene,g.world)
    this.boats?.load(flotilla(s))
  }
  choose(){
    const {g,point}=this,s=g.saveData
    if(!canGather(s))return
    if(readyToLaunch(s)){this.ceremony();return}
    const lit=evening(s)
    let replay=false
    g.director.begin(point.root,[{
      ...prose('白河橋　｜　'+(lights(s).length+1)+' 盞燈',lit?'水裡有兩個月亮。奶狗追著第二個跑了半條河，沒咬到。':'燈收好了。奶蛋在橋柱上貼了張紙。「月亮不用撿。」'),
      choices:[
        {label:'先離開',reply:[]},
        {label:lit?'等到天亮':'再等到晚上',reply:[],onChoose:()=>setEvening(s,!lit)},
        {label:'重溫放河燈',reply:[],onChoose:()=>{replay=true}},
      ],
    }],()=>{
      g.village.refresh()
      if(replay)this.ceremony()
    })
  }
  private ceremony(){
    const {g,point}=this,s=g.saveData
    const count=lights(s).length
    const full=count===16
    let choice=wishIndex(s)
    const lines:Line[]=[
      prose(full?'白河橋　｜　第十七盞燈':'白河橋　｜　入夜以後','奶蛋盯著名冊。過了好久，才聽見牠數「一」。'),
      line('egg','一共'+count+'張。有一盞空的。我數到它都會停。'),
      line('frog','誰啊？我點過名了耶。'),
      line('sigma','哥，你有叫你嗎？'),
    ]
    if(choice<0){
      lines.push({...prose('空白那張','奶蛙把紙攤在橋欄上，先看了一下背面。','prop'),choices:slips.map((slip,i)=>({
        label:slip.short,
        onChoose:()=>{choice=i},
        reply:[line('frog',slip.wish),line('sigma',slip.reply)],
      }))})
    }else{
      lines.push(prose('上次那張','奶蛙翻到有字的那面。上次寫過了。','prop'),
        line('frog',slips[choice].wish),line('sigma',slips[choice].reply))
    }
    lines.push(prose('白河','一人推一邊。船轉了半圈才漂走。','release'))
    if(full)lines.push(
      line('egg','十七盞。人再點一次。'),
      line('frog','那我叫自己的時候，誰喊到？'),
      line('sigma','奶蛙。'),
      line('frog','到。'),
      line('frog','奶蛙。'),
      line('sigma','到。'),
      prose('第十七盞燈','兩聲「到」幾乎連在一起。奶蛋又從頭數。','far'),
    )
    else lines.push(
      line('dog','汪哈哈哈哈！'),
      line('egg','沒趕上的明晚也能上船。奶狗，你先量體重。'),
      prose('白河','剩下的燈在岸上排隊。最後一個在搖尾巴。','far'),
    )
    g.director.stage=new BridgeNight(g,()=>slips[choice]?.short??'')
    this.target=1
    this.lamp!.root.visible=false
    g.director.begin(point.root,lines,()=>{
      const gift=launch(s,choice)
      this.lamp!.root.visible=true
      this.dusk=1
      g.village.refresh()
      g.audio.play(gift?'win':'bell')
      g.ui.toast(gift?'收到信物　·　長明燈':'已放河燈　·　'+(count+1)+' / 17')
    })
  }
  cover(){
    if(!this.night||!this.g.world.air.evening.value)return
    this.night.set(0)
    this.night.update(this.g.motor.position,0,0,false)
    this.boats!.root.visible=this.sky!.root.visible=false
  }
  update(t:number,dt:number){
    if(!this.lamp)return
    const {g}=this
    const stage=g.director.stage
    const show=stage instanceof BridgeNight
    this.lamp.flutter(t)
    if(this.target===0&&this.dusk===0&&!g.world.air.evening.value)return
    this.night??=new Twilight(g.display.scene,g.world)
    if(!this.boats){
      this.boats=paperBoats()
      this.boats.load(flotilla(g.saveData))
      this.sky=skyLanterns()
      g.world.root.add(this.sky.root,this.boats.root)
    }
    const reduced=g.saveData.settings.reduced
    if(show&&stage.time<.3)this.dusk=Math.max(.331,this.dusk)
    this.dusk=reduced||Math.abs(this.dusk-this.target)<.002?this.target:mix(this.dusk,this.target,decay(2.26,dt))
    this.night.set(this.dusk)
    this.night.update(g.motor.position,g.motor.facing,t,show)
    this.boats!.update(t,this.dusk,show&&wishIndex(g.saveData)!==-1)
    this.sky!.update(t,this.dusk,g.display.quality)
  }
}
