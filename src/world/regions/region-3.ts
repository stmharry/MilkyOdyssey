import { live } from '../../i18n/core.ts'
import { t } from '../../i18n/city.ts'
import { landmark } from '../../art/landmarks/3.ts'
import { mix, noise, smooth } from '../../engine/math.ts'
import type { Arena } from '../../game/combat.ts'
import { sculpt, type Grounds, type Pair, type Region, type Site } from '../region.ts'
import type { Route } from '../valley.ts'
import { city, precincts } from './city/stone.ts'
import { reef } from './city/reef.ts'

export { landmark }

const points=live<Grounds>(()=>({
  back:[0,40,t('tideGate')],next:[0,-39,t('frostGate')],seal:[19,-16,t('palaceSeal')],
  fish:[-10,19,t('shelterBay')],line:[-18,18,t('mooringStone')],net:[-6.5,23,t('netRack')],
  deep1:[-4,8,t('stepsEnd')],deep2:[5,6,t('coralLane')],deep3:[-1,-2,t('towerCourt')],
  veil:[-32,-5,t('clothLane')],breach:[-28,-13,t('brokenSeawall')],bottle:[27,10,t('glassWharf')],lamp:[-15,-2,t('loneLanternIsle')],
}))

const dew=live<Site[]>(()=>[
  [1,27,t('gateDew')],[-23,22,t('fishingDew')],[-35,5,t('saltDew')],[-25,-24,t('arcadeDew')],
  [-5,-29,t('lookoutDew')],[12.5,-14,t('shellDew')],[32,16,t('copperDew')],[16,25,t('surfDew')],
])
const secrets=live<Site[]>(()=>[[-23,31,t('oldChart')],[-14,-35,t('clockLetter')],[36,-13,t('coralCrown')]])
const arena:Arena={
  center:{x:19,z:-24},radius:10,
  foes:[['scout',15,-26],['brute',24,-22],['caster',33,0],['scout',22,23],
    ['brute',-19,-27],['scout',-31,16]],
  crates:[[-13,28],[-34,-11],[-11,-26],[25,17],[31,-11]],
}

function street(w:number,...path:Pair[]):Route[]{
  return path.slice(1).map(([x,z],i)=>[...path[i],x,z,w])
}

const roads=[
  ...street(2.32,[0,40],[0,28],[0,19],[0,9],[-1,2],[-1,-9]),
  ...street(1.58,[0,28],[-6,25],[-12,23],[-18,18],[-26,15],[-31,9],[-32,-5],
    [-28,-13],[-25,-21],[-18,-27],[-10,-29],[-4,-28],[2,-31],[0,-39]),
  ...street(1.38,[0,28],[7,25],[16,25],[24,19],[27,10],[29,4],[29,-5],
    [25,-10],[19,-16],[19,-24],[12,-29],[6,-32],[2,-31]),
  ...street(1.12,[-32,-5],[-27,-2],[-21,-2],[-15,-2]),
  ...street(1.05,[-12,23],[-10,19],[-6.5,23],[0,19]),
  ...street(1.04,[25,-10],[30,-12],[36,-13]),
  ...street(1.15,[-18,18],[-21,25],[-23,31]),
  ...street(1.1,[-18,-27],[-14,-35]),
  ...street(9.94,[19,-24],[19,-24.1]),
]

// Signed distance in metres to the scalloped inner harbour. The western
// breakwater has sunk to ankle depth but still connects the beacon to land.
function shore(x:number,z:number){
  return Math.hypot((x+1)*.81,z)-21+.86*Math.sin(x*.29+z*.18)+.55*Math.sin(z*.53-x*.17)
}
function bank(x:number,z:number){
  return Math.max(shore(x,z),3.42-Math.hypot(x+15,z+2))
}
function height(x:number,z:number){
  const edge=shore(x,z)
  const swell=noise(x*.113,z*.121)
  const shelf=1.45+.55*swell+.19*noise(x*.26,z*.26)+2.65*smooth(21,36,Math.abs(z))
  const terrace=shelf+(6+3*swell)*smooth(40,56,Math.hypot(x,z))
  const sand=-5.35+.31*swell+.12*noise(x*.53,z*.58)
  let y=mix(sand,-.48,smooth(-9,-2,edge))
  y=mix(y,terrace,smooth(-2.6,3.9,edge))
  if(x<-8){
    const reach=smooth(-11,-17,x)*smooth(3.9,1.55,Math.abs(z+2))
    const beacon=Math.hypot(x+15,z+2)
    y=mix(y,.89,smooth(6,2.35,beacon))
    y=mix(y,Math.max(y,mix(-.32,.89,smooth(4.4,2.35,beacon))),reach)
    y=mix(y,1.42,smooth(9.1,5.6,Math.hypot(x+28,z+13)))
  }
  // The processional way continues below the tide. Its sunken steps
  // follow the same ramp so a diver can swim right up the old street.
  if(z>7){
    const ramp=mix(-5.34,-.42,smooth(9,19,z))+4.67*smooth(19,36,z)
    y=mix(y,ramp,smooth(5.6,2.7,Math.abs(x))*smooth(7,10,z))
    y=mix(y,.58,smooth(5.4,1.45,Math.hypot(x+18,z-18)))
    const cove=Math.hypot(x+10,z-19)
    y=mix(y,Math.min(y,-.32+.36*Math.max(0,cove-.9)),smooth(7,3,cove))
    y=mix(y,-.32,smooth(2.5,1,cove))
    y=mix(y,4.25,smooth(9,5.5,Math.hypot(x,z-40)))
  }else if(z<-28){
    y=mix(y,3.84,smooth(9,5.5,Math.hypot(x,z+39)))
  }
  return y
}

export const region:Region={
  land:sculpt({
    id:3,seed:30347,water:0,spawn:{x:0,z:33},roads,bank,height,points,arena,arenaY:2.15,dew,secrets,
    open:[[0,40,6],[0,-39,6],[-28,-13,6.3],[-15,-2,5],[0,23,7],...precincts],
  }),
  climate:{
    top:0x17204d,sky:0x416a9e,haze:0xffb497,sun:0xffbb8e,zenith:0x92c4ff,bounce:0x9c87ad,
    intensity:2.72,ambient:1.61,fog:0x6386a7,stone:0x728699,high:0x9899c3,low:0x233956,
    grass:0x175764,grassTip:0x61c295,road:0xddac77,water:0x126b87,foam:0xd5fffc,cloud:0xf2b7b3,snowline:31,
  },
  arena,points,dew,secrets,landmark,
  labels:live<Site[]>(()=>[[0,28,t('cityName')],[-12,21,t('shelterBay')],[-15,-2,t('loneLanternIsle')],[-28,-13,t('tidebreak')],
    [-1,-14,t('pearlTower')],[27,10,t('glassWharf')],[19,-24,t('jellyfishPalace')]]),
  decorate(land,walls){return [...city(land,walls),reef(land,walls)]},
}
