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
      ...prose('白河橋　｜　'+(lights(s).length+1)+' 盞燈',lit?'水面上有兩個月亮。第二個，奶狗已經追了半條河。':'燈都收好了。奶蛋在橋柱上掛了一張字條。'),
      choices:[
        {label:'先走一步',reply:[]},
        {label:lit?'等到天亮':'再看一晚',reply:[],onChoose:()=>setEvening(s,!lit)},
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
      prose(full?'白河橋　｜　第十七盞燈':'白河橋　｜　入夜以後','奶蛋照著名冊，把紙條一張一張數給白河聽。'),
      line('egg','一共'+count+'張。有一盞燈，裡頭是空的。'),
      line('frog','誰還沒寫？'),
      line('sigma','哥。你每次點名，都忘了叫自己。'),
    ]
    if(choice<0){
      lines.push({...prose('空著的紙條','奶蛙把紙攤在橋欄上。','prop'),choices:slips.map((slip,i)=>({
        label:slip.short,
        onChoose:()=>{choice=i},
        reply:[line('frog',slip.wish),line('sigma',slip.reply)],
      }))})
    }else{
      lines.push(prose('橋上的字跡','紙條上還留著上一次寫的字。','prop'),
        line('frog',slips[choice].wish),line('sigma',slips[choice].reply))
    }
    lines.push(prose('白河','兩隻手輕輕一推，船就離岸了。','release'))
    if(full)lines.push(
      line('egg','十七。這次對了。'),
      line('frog','我剛才，好像聽見有人叫我。'),
      line('sigma','奶蛙。'),
      line('frog','到。'),
      line('frog','奶蛙。'),
      line('sigma','……到。'),
      prose('第十七盞燈','那天晚上，兩聲「到」隔得很近。','far'),
    )
    else lines.push(
      line('dog','汪。'),
      line('egg','我問過了。沒趕上的，明晚也可以上船。'),
      prose('白河','還有心願留在岸上，等著下一趟船。','far'),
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
      g.ui.toast(gift?'收到信物　·　長明燈':'河燈隨水而行　·　'+(count+1)+' / 17')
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
