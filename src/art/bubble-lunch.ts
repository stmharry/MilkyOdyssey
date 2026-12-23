import * as T from 'three'
import { Craft, TAU, sin, cos } from './landmarks/craft.ts'
import { smooth } from '../engine/math.ts'

// A lacquered lunch tin with the lid tucked beneath it. The empty
// passenger's chopsticks hinge at the hand end and close on the meat.
export function lunch(){
  const root=new T.Group(),table=new Craft(),food=new Craft()
  const wood=0x994231,rim=0xffb761
  for(let i=-4;i<=4;i++){
    table.box([i*.333,.166,0],[.321,.27,1.47],i%2?0xba6443:0xc37e52)
    for(const s of [-1,1])table.pillar([i*.333,.301,s*.61],.027,.027,.009,rim,6)
  }
  for(const s of [-1,1])table.box([0,.049,.537*s],[3.19,.27,.268],0x305567)
  table.stack(.62,.028,[[.31,.62,wood],[.344,.62,rim],[.381,.59,wood],[.38,.496,0x442735],
    [.537,.521,wood],[.557,.529,rim],[.579,.51,wood],[.579,.48,0x4f322b],[.52,.45,0x4f322b]],24)
  table.oval([.62,.536,.022],[.459,.093,.452],0xffeacc)
  for(let i=0;i<54;i++){
    const a=i*2.39996,r=.421*Math.sqrt(i/54)
    table.oval([.62+r*sin(a),.628-.16*r*r,.02+r*cos(a)],[.059,.025,.034],i%2?0xffefce:0xfffad7,[0,a,0],6)
  }
  for(let i=0;i<6;i++){
    const a=TAU*i/6
    table.oval([.93+.091*sin(a),.638,.17+.092*cos(a)],[.075,.05,.049],0x689640,[0,a,0],6)
  }
  table.oval([.395,.655,.224],[.094,.068,.097],0xc83927)
  food.beam([0,0,0],[.376,.196,0],.046,0xfff2cd)
  for(const s of [-1,1])food.oval([.375,.2,.036*s],[.065,.06,.056],0xfff1cf)
  food.oval([0,0,0],[.255,.146,.177],(_,y)=>y>.04?0xe99539:0x99411a,[0,0,.47],14)
  for(let i=0;i<7;i++)food.oval([.139*sin(i*4),.04+.092*cos(i*4),.147],[.019,.012,.017],0xffc570,undefined,5)
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.65})
  const leg=food.mesh(mat,false)
  root.add(table.mesh(mat,false),leg)
  const pair=[-1,1].map(s=>{
    const b=new Craft()
    b.beam([0,.96,0],[0,0,0],.028,wood,.015)
    for(const h of [.764,.828])b.beam([0,h,0],[0,h+.032,0],.03,rim)
    const stick=b.mesh(mat,false)
    root.add(stick)
    return {s,stick}
  })
  function lift(t:number){
    const liftSticks=smooth(0,.146,t)
    const raise=smooth(.48,1.096,t),retreat=smooth(1.12,1.67,t)
    leg.position.set(.571+.186*raise+.378*retreat,.774+.438*raise+.086*retreat,-.041)
    leg.rotation.z=.29*raise-.46*retreat
    for(const {s,stick} of pair){
      const spread=.078*(1-smooth(.28,.466,t))
      stick.position.copy(leg.position)
      stick.position.x+=.039-.47*(1-liftSticks)
      stick.position.y+=-.19+.361*liftSticks-.17*smooth(.168,.314,t)
      stick.position.z+=s*(.144+spread)*(.23+.77*liftSticks)+.396*(1-liftSticks)
      stick.rotation.set(-s*(.099+spread)*liftSticks,0,-1.571+.624*liftSticks-.305*raise-.071*s*liftSticks,'ZXY')
    }
  }
  return {root,lift}
}
