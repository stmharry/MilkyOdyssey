import type { Prop } from '../../../art/contracts.ts'
import { landmark } from '../../../art/landmarks/3.ts'
import { Craft, cos, finish, PI, sin, TAU } from '../../../art/landmarks/craft.ts'
import type { Wall } from '../../valley.ts'

const brass=0xffbd68,ink=0x113751,pearl=0xd6fffc

// The old clock reads lunar tides. Two counterweighted needles travel
// over the pearl and its twelve satellites on independent bearings.
export function clockTower(walls:Wall[]):Prop[]{
  const tower=landmark('monument')
  tower.root.name='珠光鐘樓'
  tower.root.scale.setScalar(.81)
  tower.root.position.set(-1,-2.6,-14.8)
  walls.push({x:-1,z:-14.8,y:6,width:8.62,depth:8.62,height:24,round:true})
  for(const sign of [-1,1])walls.push({x:-1+sign*3.78,z:-12.7,y:2.5,width:1.78,depth:1.78,height:14,round:true})

  const b=new Craft(),l=new Craft()
  b.pillar([0,0,-.49],3.19,3.4,1.04,ink,40,[PI/2,0,0])
  b.hoop([0,0,.04],3.3,.22,brass,40)
  b.hoop([0,0,.05],2.36,.09,0xcd8553)
  l.hoop([0,0,.074],2.23,.05,0x80f7e6)
  for(let i=0;i<12;i++){
    const a=i*TAU/12,s=sin(a),c=cos(a),major=i%3===0
    b.box([s*3.01,c*3.01,.12],[major?.32:.125,.41,.23],brass,[0,0,-a])
    l.oval([s*2.69,c*2.69,.16],major?[.19,.19,.16]:[.119,.119,.1],major?pearl:0xffcd80,undefined,6)
    const t=a+PI/12
    b.box([3.34*sin(t),3.34*cos(t),0],[.25,.49,.37],0xa55c47,[0,0,-t])
    b.box([1.33*s,1.33*c,.086],[.085,1.59,.07],0x2d8897,[0,0,-a])
  }
  b.hoop([0,0,.18],.97,.21,brass,24)
  l.oval([0,0,.32],[.83,.83,.52],pearl,undefined,16)
  const hand=(length:number,rate:number,phase:number,z:number)=>{
    const shape=new Craft()
    shape.box([0,length*.31,z],[.095,length*1.22,.09],brass)
    shape.jewel([0,length*.82,z],.18,.73,0xffec9f)
    shape.oval([0,-length*.3,z],[.14,.14,.14],brass,undefined,6)
    return {shape,glow:true,motion:(mesh:{rotation:{z:number}},t:number)=>{mesh.rotation.z=phase-t*rate}}
  }
  const dial=finish(b,l,hand(2.63,.086,-.97,.92),hand(1.93,.0072,1.1,1.05))
  dial.root.position.set(-1,9.93,-10.91)
  dial.root.name='潮汐盤'
  return [tower,dial]
}
