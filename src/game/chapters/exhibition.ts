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
  if(r.joined('trickster'))return say([{...line('trickster','回去走左邊。右邊那坨我還沒取名字。'),hang:'secret'}])
  if(!r.has('soar'))return say([{...line('trickster','有人說奶雞會帶人飛過圈。我坐這邊看。免費的。'),hang:'frame'}])
  if(r.has('sprung'))return say([
    {...line('trickster',r.has('critic')?'第一個觀眾踩過了。要聞聞看嗎？':'你剛剛踩的那塊，還新鮮嗎？'),hang:'print'},
    {...line('frog','我站這裡就聞得到了。','hero'),hang:'visitor'},
    {...line('trickster','北邊的小奶蛙在跟回音吵架。還沒吵贏。'),hang:'frame'},
  ],()=>r.recruit('trickster'))
  say([
    {...line('trickster','這是我的個展。你先出去一下，我要開幕。'),hang:'frame'},
    {...line('trickster','去東北邊帶一隻巡邏獸進綠圈。我要一個觀眾。'),hang:'card'},
    {...line('trickster','找不到就自己進去。跳起來出拳，落地算入場。'),hang:'smile'},
  ],()=>{r.mark('exhibit');r.update()})
}
