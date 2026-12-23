import * as T from 'three'
import { clamp, decay, mix, smooth } from '../engine/math.ts'
import type { Role } from '../game/roster.ts'
import type { Actor } from './contracts.ts'
import type { Pose } from './hero.ts'
import { disposeTree, type Point } from './mesh.ts'
import { rivalGrip,rivalSize } from './gear/impact.ts'
import { weapon } from './gear/weapons.ts'
import { charm } from './gear/charms.ts'
import { collar, hat, type EarFit } from './gear/outfits.ts'

/** Body-local collar (height, radii, forward shift) and charm hook.
 * Crown is relative to the head pivot, or the body on single-piece rigs. */
interface Fit {
  neck:[number,number,number,number?]
  crown:Point
  hook:Point
  size:number
  hat:number
  ears?:EarFit
  butt?:number
  underarm?:boolean
  socket?:[string,Point]
}
const hero:Fit={
  neck:[.347,.397,.366,.058],crown:[0,.503,.105],hook:[-.279,.247,-.421],
  size:.93,hat:.72,socket:['palm.-1',[0,-.064,.026]],
}
const paw:[string,Point]=['hand.-1',[-.147,.086,.074]]
const fits:Record<Role,Fit>={
  frog:hero,
  powder:{...hero,neck:[.354,.39,.352,.044],crown:[0,.49,.11],hook:[-.28,.25,-.456]},
  // Optional outfits sit on the slope, below the little mouth.
  egg:{neck:[.386,.695,.695],crown:[0,1.095,0],hook:[-.342,.32,-.636],size:.8,hat:.68},
  dog:{neck:[.369,.455,.914,.011],crown:[0,.796,.032],hook:[-.397,.283,-.699],size:.83,hat:.6,ears:'floppy',socket:paw},
  rooster:{neck:[.666,.568,.613,.057],crown:[0,.838,.116],hook:[-.432,.399,-.615],size:.9,hat:.95,
    socket:['wing.-1',[-.323,-.377,.198]]},
  fish:{neck:[.198,.532,.68,-.072],crown:[0,1.104,-.061],hook:[-.411,.339,-.68],size:.88,hat:1,
    socket:['paddle.-1',[-.307,-.284,.109]]},
  sigma:{neck:[.913,.527,.446,.025],crown:[0,.778,.141],hook:[-.318,.605,-.621],size:rivalSize,hat:.704,butt:.39,
    socket:['hand.-1',rivalGrip],underarm:true},
  trickster:{neck:[.404,.585,.519],crown:[-.039,1.225,-.034],hook:[-.319,.373,-.584],size:.84,hat:.89},
  // The guard unfolds in front of the free palm. Grip at the wrist itself.
  veil:{neck:[1.758,.23,.236,.016],crown:[0,.403,.063],hook:[-.151,1.361,-.233],size:.81,hat:.47,
    socket:['hand.-1',[-.055,-.062,.031]]},
  mouse:{neck:[.548,.517,.461,.045],crown:[0,.672,.096],hook:[-.228,.454,-.521],size:.79,hat:.38,ears:'upright'},
  little:{neck:[.466,.439,.406,.021],crown:[0,.55,.011],hook:[-.286,.432,-.391],size:.78,hat:.77},
  bean:{neck:[.25,.692,.667],crown:[0,1.013,0],hook:[-.37,.286,-.689],size:.87,hat:.98,
    socket:['hand.-1',[-.059,.017,.196]]},
  cat:{neck:[.325,.67,.965,-.072],crown:[0,.653,.312],hook:[.576,.442,-.404],size:.8,hat:.52,ears:'upright',socket:paw},
  rabbit:{neck:[.495,.423,.386,.015],crown:[0,.643,.197],hook:[-.315,.434,-.359],size:.89,hat:.42,ears:'upright'},
  soy:{neck:[.608,.363,.334],crown:[.05,.737,-.044],hook:[-.266,.494,-.473],size:.92,hat:.79},
  tea:{neck:[.267,.488,.488],crown:[0,1.078,0],hook:[-.221,.262,-.518],size:.9,hat:1.1,butt:.61},
  bottle:{neck:[.469,.483,.481],crown:[0,1.161,.053],hook:[-.248,.367,-.494],size:.88,hat:.74},
}
interface Piece {
  root:T.Object3D
  animate(t:number,pose:Pose,wind:number,tuck:number):void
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
  update(t:number,pose:Pose,wind:number,tuck:number) {
    for(const piece of this.pieces) piece.animate(t,pose,wind,tuck)
  }
  set visible(show:boolean){for(const p of this.pieces)p.root.visible=show}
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
  private tumbles:boolean
  private weapon=new Slot()
  private charm=new Slot()
  private outfit=new Slot()
  private time=0
  private wind=0
  private pose:Pose={}

  constructor(actor:Actor,role:Role) {
    const joint=(name:string)=>actor.root.getObjectByName(name)
    this.tumbles=role!=='egg'&&role!=='dog'&&role!=='cat'&&role!=='fish'&&role!=='veil'
    this.fit=fits[role]
    this.body=joint('chest')??joint('body')!
    this.head=joint('head')??this.body
    // Keep the shield, wave, trap and mortar in the opposite hand.
    const [socket,offset]=this.fit.socket??['hand.-1',[-.032,.009,.044]]
    this.grip=joint(socket)!
    this.offset=offset
  }

  equip(weaponId:string,charmId:string,outfitId:string):void {
    const {body,head,fit}=this
    this.weapon.wear(weaponId,()=>[weapon(weaponId,body,this.grip,this.offset,fit.size,fit.butt,fit.underarm)])
    this.charm.wear(charmId,()=>[charm(charmId,body,fit.hook,fit.size)])
    this.outfit.wear(outfitId,()=>{
      if(outfitId==='scarf') return [collar(body,fit.neck,fit.size)]
      if(outfitId==='straw') return [hat(head,fit.crown,fit.hat,false,fit.ears)]
      if(outfitId==='chef') return [hat(head,fit.crown,fit.hat,true,fit.ears),collar(body,fit.neck,fit.size,true)]
      return []
    })
    this.update(0,this.pose)
  }

  update(dt:number,pose:Pose):void {
    this.pose=pose
    this.time+=dt
    this.wind=mix(this.wind,clamp((pose.speed??0)/6+.67*(pose.air??0)),decay(8,dt))
    // Only the skinned silhouette drives floor contact during a somersault.
    // Fold gear into it for the inverted frames. Dash rigs stay upright.
    const roll=pose.roll??0
    const tuck=this.tumbles?smooth(.055,.285,roll)*smooth(.995,.735,roll):0
    this.weapon.visible=pose.climb===undefined
    this.weapon.update(this.time,pose,this.wind,tuck)
    this.charm.update(this.time,pose,this.wind,tuck)
    this.outfit.update(this.time,pose,this.wind,tuck)
  }

  set visible(show:boolean){
    this.weapon.visible=this.charm.visible=this.outfit.visible=show
  }

  dispose():void {
    this.weapon.clear()
    this.charm.clear()
    this.outfit.clear()
  }
}
