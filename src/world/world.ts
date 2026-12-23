import * as T from 'three'
import { earth, water } from './earth.ts'
import { groundDetails, Meadow } from './meadow.ts'
import { Atmosphere, spring, type Climate } from './sky.ts'
import { Wildlife } from './wildlife.ts'
import { grove } from './woods.ts'
import { lotWalls, village, type Land, type Wall } from './valley.ts'
import { disposeTree } from '../art/mesh.ts'
import { bellSquare } from '../art/bellSquare.ts'
import { structure } from '../art/village.ts'
import type { Prop } from '../art/contracts.ts'

export class Landscape {
  root=new T.Group()
  walls:Wall[]=[]
  air:Atmosphere
  meadow:Meadow
  wildlife:Wildlife
  water:ReturnType<typeof water>
  props:Prop[]=[]
  constructor(scene:T.Scene,small:boolean,readonly land:Land=village,climate:Climate=spring) {
    const l=land
    scene.add(this.root)
    this.air=new Atmosphere(scene,climate,l.seed,small)
    this.water=water(l,climate)
    this.meadow=new Meadow(l,climate)
    this.wildlife=new Wildlife(l,climate)
    this.root.add(this.wildlife.root)
    const ground=earth(l,climate)
    this.root.add(ground,this.water,this.meadow.root,
      groundDetails(l,climate,this.walls),grove(l,climate,this.walls,this.meadow.time))
    if(l.id===0)this.add(bellSquare(l,this.walls))
    for(const [i,lot] of l.lots.entries()){
      const prop=structure(lot.type,lot.roof,l.seed+i)
      prop.root.position.set(lot.x,lot.base,lot.z)
      prop.root.rotation.y=lot.yaw
      this.add(prop)
      this.walls.push(...lotWalls(lot))
    }
    // Bake contact shade locally so small objects stay grounded beyond the shadow frustum.
    const {position,color}=ground.geometry.attributes
    const columns=Math.sqrt(position.count), spacing=124/(columns-1)
    for(const w of this.walls){
      const radius=Math.min(4.5,w.width*.68+.92),steps=Math.ceil(radius/spacing)
      const x0=Math.round((w.x+62)/spacing),z0=Math.round((62-w.z)/spacing)
      for(let z=z0-steps;z<=z0+steps;z++)for(let x=x0-steps;x<=x0+steps;x++) {
        if(x<0||z<0||x>=columns||z>=columns)continue
        const i=z*columns+x,dx=position.getX(i)-w.x,dz=position.getZ(i)-w.z
        const occ=1-.57*Math.max(0,1-(dx*dx+dz*dz)/(radius*radius))**2
        color.setXYZ(i,color.getX(i)*occ,color.getY(i)*occ,color.getZ(i)*Math.sqrt(occ))
      }
    }
  }
  add(prop:Prop) {
    this.root.add(prop.root)
    this.props.push(prop)
  }
  update(t:number,player:T.Vector3,camera:T.PerspectiveCamera,quality:number,dt:number) {
    this.wildlife.update(t,dt,player,quality)
    this.air.update(t,player,camera)
    this.meadow.update(t,player,quality)
    const u=this.water.material.uniforms
    u.time.value=t;u.hero.value.copy(player);u.wake.value=player.y<=this.land.water+.103?1:0
    for(const p of this.props)p.update?.(t)
  }
  dispose() {
    this.wildlife.dispose()
    this.air.light.shadow.dispose()
    disposeTree(this.root)
    disposeTree(this.air.root)
  }
}
