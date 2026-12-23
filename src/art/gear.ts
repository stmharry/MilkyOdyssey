import * as T from 'three'
import { clamp, decay, mix } from '../engine/math.ts'
import type { Role } from '../game/roster.ts'
import type { Actor } from './contracts.ts'
import type { Pose } from './hero.ts'
import { disposeTree, type Point } from './mesh.ts'
import { weapon } from './gear/weapons.ts'
import { charm } from './gear/charms.ts'
import { collar, hat } from './gear/outfits.ts'

/** Local measurements from the chest/body and head pivots. The back hook
 * clears native equipment like the mouse's pack and the archivist's clock. */
interface Fit {
  neck:Point // height and two radii
  crown:Point
  hook:Point
  size:number
  hat:number
}
const frog:Fit={neck:[.346,.482,.449],crown:[0,.436,.026],hook:[-.235,.265,-.492],size:1,hat:1}
const fits:Record<Role,Fit>={
  frog,
  powder:{...frog,hook:[-.235,.265,-.54]},
  egg:{neck:[.321,.549,.546],crown:[0,1.006,0],hook:[-.124,.251,-.687],size:.82,hat:.86},
  dog:{neck:[.569,.568,.487],crown:[0,.706,.043],hook:[-.31,.487,-.426],size:.96,hat:1.11},
  rooster:{neck:[.642,.439,.494],crown:[0,.729,.116],hook:[-.311,.513,-.615],size:.9,hat:.98},
  fish:{neck:[.162,.524,.683],crown:[0,1.104,-.061],hook:[-.361,.339,-.563],size:.88,hat:1.04},
  sigma:{neck:[.667,.513,.474],crown:[0,.699,-.059],hook:[-.268,.605,-.63],size:1,hat:1.12},
  trickster:{neck:[.404,.532,.512],crown:[.019,1.102,0],hook:[-.275,.339,-.512],size:.84,hat:.99},
  veil:{neck:[.669,.456,.432],crown:[0,.71,0],hook:[-.16,.593,-.481],size:.93,hat:1.03},
  mouse:{neck:[.467,.329,.324],crown:[0,.607,.046],hook:[-.196,.491,-.593],size:.79,hat:.876},
  little:{neck:[.506,.437,.408],crown:[0,.539,0],hook:[-.174,.448,-.423],size:.78,hat:.935},
  bean:{neck:[.277,.704,.668],crown:[.11,.935,0],hook:[-.279,.242,-.728],size:.87,hat:1.04},
  cat:{neck:[.612,.42,.373],crown:[0,.662,.038],hook:[-.159,.536,-.322],size:.96,hat:1.052},
  rabbit:{neck:[.537,.391,.361],crown:[0,.592,.041],hook:[-.21,.479,-.429],size:.94,hat:1},
  soy:{neck:[.608,.398,.399],crown:[0,.682,0],hook:[-.218,.494,-.449],size:.92,hat:1},
  tea:{neck:[.291,.471,.471],crown:[0,1.124,0],hook:[-.183,.221,-.435],size:.9,hat:1.136},
  bottle:{neck:[.331,.497,.499],crown:[0,1.292,0],hook:[-.181,.271,-.482],size:.91,hat:.889},
}
interface Piece {
  root:T.Object3D
  animate(t:number,pose:Pose,wind:number):void
}

class Slot {
  private id=''
  private pieces:Piece[]=[]
  wear(id:string,make:()=>Array<Piece|undefined>) {
    if(id===this.id) return
    this.clear()
    this.id=id
    if(id) for(const piece of make()) if(piece) {
      piece.root.name='gear.'+id
      this.pieces.push(piece)
    }
  }
  update(t:number,pose:Pose,wind:number) {
    for(const piece of this.pieces) piece.animate(t,pose,wind)
  }
  clear(){
    for(const piece of this.pieces) disposeTree(piece.root)
    this.pieces.length=0
    this.id=''
  }
}

/** Call update after Actor.animate so the wrist target includes this frame's IK. */
export class Wardrobe {
  private body:T.Object3D
  private head:T.Object3D
  private grip:T.Object3D
  private offset:Point
  private fit:Fit
  private weapon=new Slot()
  private charm=new Slot()
  private outfit=new Slot()
  private time=0
  private wind=0
  private pose:Pose={}

  constructor(actor:Actor,role:Role) {
    const joint=(name:string)=>actor.root.getObjectByName(name)
    this.fit=fits[role]
    this.body=joint('chest')??joint('body')!
    this.head=joint('head')??this.body
    // Most native hand props occupy +X. Use the opposite hand or a wingtip.
    this.grip=joint('palm.-1')??joint('hand.-1')??joint('wing.-1')??joint('paddle.-1')!
    this.offset=role==='rooster'?[-.279,-.424,.147]:role==='fish'?[-.249,-.259,.088]:
      this.grip.name==='palm.-1'?[0,-.067,.019]:[-.018,-.023,.018]
  }

  equip(weaponId:string,charmId:string,outfitId:string):void {
    const {body,head,fit}=this
    this.weapon.wear(weaponId,()=>[weapon(weaponId,body,this.grip,this.offset,fit.size)])
    this.charm.wear(charmId,()=>[charm(charmId,body,fit.hook,fit.size)])
    this.outfit.wear(outfitId,()=>{
      if(outfitId==='scarf') return [collar(body,fit.neck,fit.size)]
      if(outfitId==='straw') return [hat(head,fit.crown,fit.hat,false)]
      if(outfitId==='chef') return [hat(head,fit.crown,fit.hat,true),collar(body,fit.neck,fit.size,true)]
      return []
    })
    this.update(0,this.pose)
  }

  update(dt:number,pose:Pose):void {
    this.pose=pose
    this.time+=dt
    this.wind=mix(this.wind,clamp((pose.speed??0)/6+.67*(pose.air??0)),decay(8,dt))
    this.weapon.update(this.time,pose,this.wind)
    this.charm.update(this.time,pose,this.wind)
    this.outfit.update(this.time,pose,this.wind)
  }

  dispose():void {
    this.weapon.clear()
    this.charm.clear()
    this.outfit.clear()
  }
}
