import * as T from 'three'
import { cascade, outflow } from './cascade.ts'
import { market } from './market.ts'
import { stonework } from './stonework.ts'
import { GroundContacts } from './pigment.ts'
import { MeshBuilder } from '../art/mesh.ts'
import { BankReflection } from './reflection.ts'
import { water, Wake } from './river.ts'
import { earth } from './earth.ts'
import { groundDetails, Meadow } from './meadow.ts'
import { Atmosphere, spring, type Climate } from './sky.ts'
import { Wildlife } from './wildlife.ts'
import { grove } from './woods.ts'
import { lotWalls, village, type Land, type Wall } from './valley.ts'
import { disposeTree } from '../art/mesh.ts'
import { bellSquare } from '../art/bellSquare.ts'
import { structure } from '../art/village.ts'
import type { Region } from './region.ts'
import type { Prop } from '../art/contracts.ts'

export class Landscape {
  root=new T.Group()
  contacts=new GroundContacts()
  walls:Wall[]=[]
  air:Atmosphere
  meadow:Meadow
  wildlife:Wildlife
  mirror:BankReflection
  wake=new Wake()
  water:ReturnType<typeof water>
  private quality=1
  props:Prop[]=[]
  // Each branch represents a shader first reached on a run or a fast turn.
  readonly approach:T.Object3D[]=[]
  constructor(scene:T.Scene,small:boolean,readonly land:Land=village,climate:Climate=spring,readonly region?:Region) {
    const l=land
    scene.add(this.root)
    this.air=new Atmosphere(scene,climate,l.seed,small)
    const reflected=new MeshBuilder()
    const time={value:0}
    this.wildlife=new Wildlife(l,climate)
    this.root.add(this.wildlife.root)
    const detail=()=>this.quality
    const {ground,shade}=earth(l,climate,this.contacts,detail,time,this.air.evening)
    const stones=groundDetails(l,climate,this.walls,this.contacts,detail)
    const trees=grove(l,climate,this.walls,time,reflected,detail,shade)
    this.meadow=new Meadow(l,climate,time,shade)
    this.root.add(ground,this.meadow.root,stones,trees)
    if(l.id===0){
      const square=bellSquare(l,this.walls)
      this.add(square)
      this.approach.push(square.root,this.wildlife.root)
    }
    for(const [i,lot] of l.lots.entries()){
      const prop=structure(lot.type,lot.roof,l.seed+i)
      prop.root.position.set(lot.x,lot.base,lot.z)
      prop.root.rotation.y=lot.yaw
      this.add(prop)
      if(l.id===0&&lot.type==='mill')this.approach.push(prop.root)
      this.walls.push(...lotWalls(lot))
    }
    if(l.id===0)this.root.add(stonework(l,this.contacts),market(l,this.meadow.time),cascade(this.meadow.time,reflected),outflow(this.meadow.time,reflected))
    if(region)this.buildRegion(region)
    this.walls.forEach(w=>this.contacts.wall(w))
    if(l.id===0){
      this.contacts.stamp(52.15,10.61,6.3,13.5,0,2.7,.684)
      this.contacts.stamp(-.31,3.86,4.61,12.77,0,1.45,.678)
      for(const z of [-1.96,7.96])this.contacts.stamp(0,z,4.32,5,0,.76,.52)
    }
    this.contacts.map.needsUpdate=true
    this.mirror=new BankReflection(l,climate,this.props,reflected)
    this.water=water(l,climate,this.mirror,this.contacts,this.wake)
    this.root.add(this.water)
  }
  private buildRegion(r:Region){
    const {land,arena}=r
    for(const piece of r.decorate(land,this.walls))this.add(piece)
    const {x,z}=arena.center
    const dais=r.landmark('altar',land.seed)
    dais.root.position.set(x,land.floor(x,z)+.034,z)
    this.add(dais)
    for(const dir of [-1,1]){
      const [u,v]=dir>0?r.points.next:r.points.back
      const y=land.floor(u,v)
      const portal=r.landmark('portal',land.seed+dir)
      portal.root.position.set(u,y,v)
      portal.root.rotation.y=dir===1?0:Math.PI
      this.add(portal)
      const gap=land.id===5?3.55:3
      for(const side of [-1,1])this.walls.push({x:u+side*gap,z:v,y:y+2.68,width:1.54,height:5.4,depth:1.54,round:true})
      if(land.id!==5)this.walls.push({x:u,z:v,y:y+(land.id===3?4:5.8),width:6.33,height:1.04,depth:1.44})
    }
  }
  add(prop:Prop) {
    this.root.add(prop.root)
    this.props.push(prop)
  }
  update(t:number,player:T.Vector3,camera:T.PerspectiveCamera,quality:number,dt:number,focus=player) {
    this.quality=quality
    this.wildlife.update(t,dt,player,quality)
    this.air.update(t,focus,camera)
    this.air.shafts.visible=quality>0&&this.air.evening.value<.4
    this.meadow.update(t,player,quality,camera.position)
    const u=this.water.material.uniforms
    u.time.value=t
    this.wake.update(player,player.y<=this.land.water+.103,dt)
    for(const p of this.props){
      p.detail?.(p.root.position.distanceTo(camera.position),quality)
      p.update?.(t)
    }
  }
  dispose() {
    this.mirror.dispose()
    this.contacts.map.dispose()
    this.wildlife.dispose()
    this.air.light.shadow.dispose()
    disposeTree(this.root)
    disposeTree(this.air.root)
  }
}
