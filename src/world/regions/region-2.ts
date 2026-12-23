import { t } from '../../i18n/desert.ts'
import { live } from '../../i18n/core.ts'
import { landmark } from '../../art/landmarks/2.ts'
import { clamp, mix, noise, smooth } from '../../engine/math.ts'
import type { Arena } from '../../game/combat.ts'
import { sculpt, type Grounds, type Pair, type Region, type Site } from '../region.ts'
import type { Route } from '../valley.ts'
import { sandstone, powderWind } from './desert/sand.ts'
import { sanctuary } from './desert/sanctuary.ts'
import { caravan } from './desert/caravan.ts'

const points=live<Grounds>(()=>({
  back:[0,41,t('mistwoodGate')], next:[10,-39.3,t('cityGate')], seal:[13.6,-15.2,t('scorpionSeal')],
  powder:[-1.5,24,t('stuckPowder')], west:[-17,18,t('duskMirror')], east:[17,18,t('dawnMirror')],
  hook:[0,12,t('southBank')], landing:[0,-2,t('landing')],
  mouse:[-9,-16,t('teaStall')], purse:[-17,-32,t('grovePurse')], ledger:[-36,-7,t('ledger')],
  bean:[-7,-6,t('startLine')], run1:[-18,-6,t('windSlope')], run2:[-28,-12,t('crescentBend')], run3:[-33,-22,t('finishLine')],
}))
const arena:Arena={
  center:{x:20,z:-20},radius:10,
  foes:[['brute',22,-17],['caster',16,-24],['scout',-22,13],['brute',17,24],['caster',29,4],['scout',-24,-30]],
  crates:[[-10,23],[12,24],[24,10],[-2,-17],[-26,-25]],
}
const dew=live<Site[]>(()=>[
  [8,22,t('sandSteps')],[-12,12,t('ruinedStele')],[24,15,t('dawnCourt')],[-6,5,t('underBridge')],
  [8,4,t('redCanyon')],[-23,-13.5,t('spring')],[-30,-4,t('tradeRoad')],[7,-28,t('sunTower')],
])
const secrets=live<Site[]>(()=>[[-29,23,t('incenseBurner')],[36,-9,t('caves')],[-8,-36,t('carving')]])

const roads:Route[]=[]
function road(w:number,...knots:(Pair|Site)[]){
  for(let i=1;i<knots.length;i++){
    const [x,z]=knots[i-1],[u,v]=knots[i]
    roads.push([x,z,u,v,w])
  }
}
const p=points
road(2.1,p.back,[0,32],p.powder,[0,15],p.hook)
for(const s of [-1,1])road(1.44,p.powder,[10*s,22],[17*s,18],[9*s,15],[0,15])
road(1.42,p.east,[17,11],[24,7],[22,0],[13,-4],[5,-5],[2,-5],p.landing)
road(1.75,p.landing,[2,-10],[1,-18],[0,-22])
// A broad sandy clearing keeps the shared meadow out from under the dais.
road(10.5,[20,-20],[20,-20.1])
road(1.66,[2,-10],p.seal,[20,-20],[17,-30],p.next)
road(1.25,[0,-22],[7.5,-21],[8,-33],p.next)
road(1.54,p.landing,p.bean,p.mouse,[-4,-14],[1,-18])
const raceStart=roads.length
road(2.65,p.bean,p.run1,p.run2,p.run3)
const race=roads.slice(raceStart)
road(1.2,p.run3,[-25,-30],p.purse,[-13,-37],[-6,-39],[5,-38.8],[8,-35],[8,-33])
road(1.16,p.run2,p.ledger,[-30,-4],[-22,3],[-17,10],p.west)

const passes=[
  [-17,-32,2.7,-13,-37,3.1],[-13,-37,3.1,-6,-39,3.45],
  [10,22,4.6,15,19,3.2],[-10,22,4.6,-15,19,3.65],
  [20,-1,3.6,12,-4,5.5],[12,-4,5.5,5,-5,7.32],
  [2,-10,6.48,12,-14.5,2.8],
  [-30,-4,2.8,-22,3,2.57],[-22,3,2.57,-17,10,3.52],
  [-32,-24,1.7,-25,-30,3.21],[-25,-30,3.21,-17,-32,2.7],
  [-4,-14,3.16,1,-18,4.9],[-9,-16,1.28,-4,-14,3.16],[-7,-6,6.85,-9,-16,1.28],
]

// A hooked shore with a narrow inlet between the palms.
function bank(x:number,z:number){
  const u=x+16,v=z+22
  return Math.hypot(u+.18*v+.84*Math.sin(v*.6),v*.91)-6.1+.54*noise(x*.37,z*.34)
}
function height(x:number,z:number){
  const {sin,cos,hypot,abs}=Math
  const swell=x+.41*z+3.7*sin(z*.22+x*.08)+1.5*cos(.33*x)
  const ripple=.082*sin(swell*2.36+sin(z*.45))
  const dunes=1.63*(.5+.5*sin(swell*.58))**2+.84*cos(.26*z-.17*x)+.5*noise(.18*x,.17*z)+ripple
  let y=2.55+dunes+smooth(35,55,hypot(x,z))*(6+2*sin(x*.2+z*.25))
  const blend=(level:number,w:number)=>{y=mix(y,level,w)}

  // Start on the crest looking across a collapsed causeway. The hollow
  // drains east and west so there is always a way out after a missed jump.
  blend(3.55+6.15*smooth(15,34,z)+.15*ripple,smooth(18,3,abs(x))*smooth(7,11,z))
  blend(7.45-.21*Math.max(0,-z-6)+.21*ripple,smooth(16,4,abs(x))*smooth(4,0,z)*smooth(-25,-14,z))
  blend(.53+.35*ripple,smooth(15,5,abs(x))*smooth(10,6.7,z)*smooth(.1,3.2,z))
  blend(3.55,smooth(4.5,2,hypot(x,z-12)))
  // Tuck the lip below the straight hook-to-landing line.
  blend(7.45-.34*Math.max(0,z+2),smooth(3.3,2.3,hypot(x,z+2)))
  if(z>-2&&z<2)blend(Math.min(y,7.45-.34*(z+2)),smooth(3,1.5,abs(x)))
  for(const s of [-1,1])blend(s===1?3.2:3.65,smooth(9.5,5,hypot(x-s*17,z-18)))
  blend(6.35+.25*(z-24),smooth(6,1.4,hypot(x+1.5,z-24)))
  blend(9.7,smooth(12,5.5,hypot(x,z-41)))
  blend(3.45,smooth(11,7.2,hypot(x,z+32)))
  blend(3.2,smooth(10,5.5,hypot(x-10,z+39.3)))
  blend(1.28,smooth(10,4,hypot(x+9,z+17)))
  blend(2.7,smooth(6,2,hypot(x+17,z+32)))
  const shore=bank(x,z)
  blend(mix(-1.56,1.28,smooth(-2,2,shore)),smooth(6,1,shore))

  // Low passes through the larger dune ridges along the caravan routes.
  for(const [u,v,h,a,b,k] of passes){
    if(x<Math.min(u,a)-5||x>Math.max(u,a)+5||z<Math.min(v,b)-5||z>Math.max(v,b)+5)continue
    const dx=a-u,dz=b-v
    const t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz))
    blend(mix(h,k,t),smooth(5,1.18,hypot(x-u-t*dx,z-v-t*dz)))
  }
  // One continuous tilted plane through all three bends. Use the raw
  // distance, independent of the noisy trail pigment, to bank the shoulders.
  if(x<1&&z<2){
    let dist=Infinity
    for(const [u,v,a,b] of race){
      const dx=a-u,dz=b-v
      const t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz))
      dist=Math.min(dist,hypot(x-u-t*dx,z-v-t*dz))
    }
    blend(6.85+.138*(x+7)+.106*(z+6),smooth(7.5,2.95,dist))
  }
  // Ease down the spur to the tea sail without pinching the race lane.
  if(z<-7.5&&z>-21&&x<-3&&x>-14){
    const t=clamp((-.2*(x+7)-(z+6))/1.04,0,10)
    const d=hypot(x+7+.2*t,z+6+t)
    blend(mix(6.85,1.28,t/10),smooth(4,1,d)*smooth(1.5,7,-z-6))
  }
  blend(1.28,smooth(3.6,.85,hypot(x+9,z+16)))
  return y
}

const land=sculpt({
  id:2,seed:29341,spawn:{x:0,z:33},roads,water:0,bank,height,points,dew,secrets,arena,arenaY:2.75,
  open:[[0,-32,8],[0,5,9],[0,41,6],[10,-39.3,6],[-10,-18,6],[-17,18,7],[17,18,7],
    [-6,30,4],[6,30,4],[-16,-22,9],[0,-38,7],[0,-23,7],[6,-19,5],[-23,-32,5],[34,-7,6],[-36,-7,4],[-17,-32,5]],
})

export const region:Region={
  points,land,arena,dew,secrets,landmark,
  labels:live<Site[]>(()=>[[-17,18,t('duskHall')],[17,18,t('dawnHall')],[0,5,t('sunBridge')],[-16,-22,t('spring')],
    [-32,-18,t('whiteSandRoad')],[0,-32,t('sunTemple')],[20,-20,t('scorpionNest')]]),
  climate:{
    top:0x2362a0,sky:0x67c9df,haze:0xffdfad,sun:0xffe1ae,zenith:0xb7dcff,bounce:0xffad75,
    intensity:3.74,ambient:1.51,fog:0xd6987b,stone:0xe19e69,high:0xc16a48,low:0x447d71,
    grass:0xe78b49,grassTip:0xffd983,road:0xffcf83,water:0x24bdbf,foam:0x7cf3ed,cloud:0xfff7dc,snowline:77,
  },
  decorate(land,walls){
    return [...sanctuary(land,walls),...caravan(land,walls),sandstone(land,walls),powderWind(land)]
  },
}
