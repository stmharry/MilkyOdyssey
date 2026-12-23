import * as T from 'three'
import type { Adventure } from '../game/adventure.ts'
import { restoration } from './restoration.ts'
import { disposeTree } from './mesh.ts'
import type { Prop } from './contracts.ts'

// Independent camera for the three restoration sites. The player's actual
// orbit, saved position and physics capsule never leave the path.
const views=[
  [[3.77,7.2,-14.03],[12.24,7.11,-11.32],51],
  [[-.52,3.93,-6.17],[4.72,3.36,-7],45],
  [[9.1,6.62,-25.93],[11,7.68,-36],48],
] as const

export class Sites {
  pieces:(Prop|undefined)[]=[]
  private camera=new T.PerspectiveCamera(46,1,.1,440)
  private look=new T.Vector3()
  private age=0
  private elapsed=0
  private selected=-1
  constructor(readonly g:Adventure){
    for(let i=0;i<3;i++)this.build(i)
  }
  build(i:number){
    const rank=this.g.saveData.houses[i]
    const world=this.g.world
    const old=this.pieces[i]
    if(old){
      const index=world.props.indexOf(old)
      if(index>=0)world.props.splice(index,1)
      disposeTree(old.root)
      this.pieces[i]=undefined
    }
    if(!rank)return
    const prop=restoration(world.land,i,rank)
    this.pieces[i]=prop
    world.add(prop)
    this.g.display.renderer.shadowMap.needsUpdate=true
  }
  draw(i:number,dt:number){
    const g=this.g,d=g.display,w=g.world
    const reduced=g.saveData.settings.reduced
    this.elapsed+=dt
    if(!d.dirty&&dt>0&&this.selected===i&&(reduced||this.elapsed<1/24))return
    if(this.selected!==i||dt===0)d.renderer.shadowMap.needsUpdate=true
    this.selected=i
    this.age+=this.elapsed
    this.elapsed=0
    const cam=this.camera
    const [eye,target,fov]=views[i]
    cam.position.fromArray(eye)
    if(!reduced)cam.position.x+=.117*Math.sin(.58*this.age)
    this.look.fromArray(target)
    cam.lookAt(this.look)
    const {width,height}=d.canvas,wide=width>height
    const fit=wide?Math.min(.49*width,height):Math.min(.48*height,width)
    cam.fov=2*Math.atan(Math.tan(fov*Math.PI/360)*height/fit)*180/Math.PI
    cam.setViewOffset(width,height,wide?width*.25:0,wide?0:-height*.245,width,height)
    const time=g.elapsed+(reduced?0:this.age)
    // Keep overworld simulation paused. Animate only the landscape and the
    // warm lights, steam and vanes belonging to the restored buildings.
    w.air.update(time,this.look,cam)
    w.meadow.update(time,this.look,d.quality,cam.position)
    for(const p of w.props){
      p.detail?.(cam.position.distanceTo(p.root.position),d.quality)
      p.update?.(time)
    }
    const skip=[g.dew.root,g.fight.root,g.effects.root,g.village.root,g.hero.root,g.party.buddy?.root,g.shadow]
    const hidden=skip.filter(o=>o?.visible) as T.Object3D[]
    for(const o of hidden)o.visible=false
    try{
      d.renderer.render(d.scene,cam)
      d.dirty=false
    }finally{
      for(const o of hidden)o.visible=true
    }
  }
}
