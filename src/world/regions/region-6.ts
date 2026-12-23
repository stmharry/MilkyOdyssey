import { t } from '../../i18n/sigma.ts'
import { live } from '../../i18n/core.ts'
import { landmark } from '../../art/landmarks/6.ts'
import { mix, noise, smooth } from '../../engine/math.ts'
import type { Arena } from '../../game/combat.ts'
import { sculpt, type Grounds, type Pair, type Region, type Site } from '../region.ts'
import type { Route } from '../valley.ts'
import { heavens, orrery } from './domain/heavens.ts'
import { clockSites, ledgeClearings, patinate, terrace } from './domain/terrace.ts'

const points=live<Grounds>(()=>({
  back:[0,40,t('back')], next:[0,-39,t('home')], seal:[-12,-17,t('seal')],
  sigma:[0,18,t('rival')], before:[-18,22,t('pastBell')], now:[-32,5,t('nowBell')], after:[-9,1,t('tomorrowBell')],
  first:[10,9,t('midnight')], second:[20,4,t('noon')], mirror:[33,-6,t('starStone')], feast:[14,-30,t('terrace')],
}))
const arena:Arena={
  center:{x:-12,z:-25},radius:10,
  foes:[['brute',-16,-23],['caster',-8,-27],['scout',-28,16],['brute',-25,-6],
    ['caster',26,11],['scout',9,-13]],
  crates:[[-14,28],[-35,11],[-18,-6],[22,17],[28,-16]],
}
const dew=live<Site[]>(()=>[
  [-8,24,t('stepsDew')],[-29,10,t('bellDew')],[-17,-2,t('stringDew')],[-6,-9,t('bridgeDew')],
  [12,20,t('lightDew')],[29,2,t('sphereDew')],[25,-18,t('mirrorDew')],[5,-28,t('sunriseDew')],
])
const secrets=live<Site[]>(()=>[[-37,-6,t('sand')],[20,29,t('unsent')],[-29,-21,t('hour')]])

const roads:Route[]=[]
function path(width:number,...nodes:Pair[]){
  for(let i=1;i<nodes.length;i++)roads.push([...nodes[i-1],...nodes[i],width])
}
// The two circuits share the overlook. Wide paving keeps the meadow out of the mosaics.
path(2.1,[0,41],[0,31],[2,25],[0,18])
path(5.35,[0,18],[0,18.1])
path(1.6,[0,18],[-9,23],[-18,22],[-26,18],[-32,5],[-29,-2],[-22,-4],[-9,1],[-10,13],[-18,22])
path(1.9,[-9,1],[-7,-7],[-12,-17],[-12,-25],[-6,-34],[0,-39])
path(10.5,[-12,-25],[-12,-24.9])
path(1.75,[0,18],[7,14],[10,9],[20,4],[28,2],[33,-6],[29,-14],[19,-19],[14,-30],[7,-36],[0,-39])
path(6.6,[14,-30],[14,-30.1])
path(3.13,[33,-6],[33,-6.1])
path(1.45,[10,9],[8,-2],[5,-10],[-4,-12],[-7,-7])
path(1.42,[5,-10],[12,-16],[19,-19])
path(1.33,[2,25],[13,24],[25,16],[28,2])

// Two flooded fractures cut into a single sloping shelf. The southern lip
// is high enough to see over the first landing to the lake and the dial.
function shore(x:number,z:number) {
  const rim=40.2-Math.hypot(x,z)+1.7*Math.sin(.31*x+.19*z)+1.4*Math.sin(.42*z-.08*x)
  const west=Math.hypot(x*1.16,(z-2)*.68)-5.2
  const east=Math.hypot((x-20)*.81,z+7)-7.1
  return Math.min(rim,west,east)+.84*noise(x*.27,z*.27)+.31*noise(x*.69,z*.69)
}
const foundations=[
  // centre, level radius, elevation, falloff
  [0,40,5.4,4.4,6],[0,-39,5.4,3.6,6],[0,18,5.2,3.25,6],[14,-30,6.8,3.6,6],
  [-21,7,6.45,2,4],[33,-6,3.2,1.4,3],[-18,22,2.8,2.54,4],[-32,5,2.8,1.8,3],
  [-9,1,2.6,1.6,3],[-34,17,3,1.6,4],[30,22,3,1.9,4],
]
function height(x:number,z:number){
  const rock=shore(x,z)
  let y=1.68+2.75*smooth(7,35,z)+1.96*smooth(5,30,-z)
  y+=.48*noise(x*.114,z*.12)+.19*noise(x*.32,z*.32)
  y=mix(-.88,y,smooth(-1.7,4.7,rock))
  // One level slab under both clock pads, including their run-up.
  const t=Math.min(1,Math.max(0,((x-10)*2-(z-9))/25))
  y=mix(y,1.52,smooth(6.4,3,Math.hypot(x-10-10*t,z-9+5*t)))
  for(const [u,v,r,level,fade] of foundations){
    if(Math.abs(x-u)>r+fade||Math.abs(z-v)>r+fade)continue
    const d=Math.hypot(x-u,z-v)
    if(d<=r)return level
    y=mix(y,level,smooth(r+fade,r,d))
  }
  return y
}

export const region:Region={
  points,dew,secrets,arena,
  landmark:(kind,seed)=>patinate(landmark(kind,seed)),
  labels:live<Site[]>(()=>[[0,18,t('landing')],[-21,7,t('tower')],[20,-7,t('sea')],[-12,-25,t('square')],
    [14,-30,t('garden')],[0,-39,t('home')]]),
  climate:{
    top:0x161c52,sky:0x776fa4,haze:0xffc698,sun:0xffcf97,zenith:0xb9c4ff,bounce:0xbd849c,
    intensity:2.92,ambient:1.54,fog:0xc9b6ce,stone:0x6d6f89,high:0x8376aa,low:0x36305c,
    grass:0x234f5d,grassTip:0x8db7c4,road:0xd0beab,water:0x67569b,foam:0xffedd7,
    cloud:0xfacfd0,snowline:13,
  },
  land:sculpt({
    id:6,seed:621371,spawn:{x:0,z:33},roads,water:0,arena,arenaY:3.6,points,dew,secrets,height,
    bank:(x,z)=>height(x,z)*2.2,
    open:[...ledgeClearings,...foundations.map(([x,z,r]):[number,number,number]=>[x,z,r+1]),[15,6.5,8]],
  }),
  decorate(land,walls){
    const props=[terrace(land,walls),orrery(),heavens(land.seed)]
    for(const [x,z,kind] of clockSites){
      const tower=kind==='monument'
      const prop=landmark(kind,land.seed+x)
      prop.root.name=tower?'三世鐘樓':'殘晷'
      const y=land.floor(x,z)
      prop.root.position.set(x,y,z)
      props.push(prop)
      if(tower){
        walls.push({x,y:y+2.4,z,width:11.9,height:5,depth:11.9,round:true})
      }else{
        walls.push({x:x-1.36,y:y+3,z:z-.24,width:1.38,height:6,depth:1.38,round:true},
          {x:x+1.11,y:y+.1,z:z+.38,width:2.82,height:.4,depth:2.82,round:true})
      }
    }
    return props.map(patinate)
  },
}
