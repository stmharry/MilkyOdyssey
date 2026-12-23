import { t } from '../../i18n/forest.ts'
import { live } from '../../i18n/core.ts'
import { landmark } from '../../art/landmarks/1.ts'
import { fbm, mix, noise, smooth } from '../../engine/math.ts'
import type { Arena } from '../../game/combat.ts'
import { sculpt, type Grounds, type Pair, type Region, type Site } from '../region.ts'
import type { Route } from '../valley.ts'
import { decorate, ford, giants, shrine } from './forest/grove.ts'

const points=live<Grounds>(()=>({
  back:[0,41,t('villageGate')],
  rooster:[-3,27,t('silentHill')],
  hollow:[-20,23,t('hollowStone')],
  brook:[-14,9,t('brookStone')],
  crown:[13,18,t('crownStone')],
  brink:[10,8.5,t('windCliff')],
  drift:[10,-3,t('featherBank')],
  trickster:[15,-6,t('leafBay')],
  snare:[27,-16,t('windClearing')],
  little:[11,-19,t('frogNest')],
  mimic:[14,-29,t('echoCircle')],
  seal:[-14,-17,t('moonSeal')],
  next:[3,-40,t('mistGate')],
}))
const arena:Arena={
  center:{x:-14,z:-25},radius:10,
  foes:[['scout',31,-19],['caster',-31,12],['brute',28,14],['scout',-30,-9],
    ['brute',-18,-23],['caster',-10,-28]],
  crates:[[-25,18],[19,23],[-16,-6],[31,-10],[6,-28]],
}
const dew=live<Site[]>(()=>[
  [1.4,28,t('mistDew')],[-13,25,t('fernDew')],[-22,9.5,t('pineDew')],[17,13,t('honeyDew')],
  [-6,7.4,t('fordDew')],[22,-9,t('duckweedDew')],[-23,-12,t('mossDew')],[4,-21,t('moonDew')],
])
const secrets=live<Site[]>(()=>[
  [-31,28,t('rootAmber')],[34,9,t('shell')],[-33,-22,t('feathers')],
])

// The elder stands on an island of roots between two branches of the trail.
// The low branch winds back up from the ford to the lip of the glide.
const roads:Route[]=[]
function path(width:number,...via:Pair[]){
  for(let i=1;i<via.length;i++)roads.push([...via[i-1],...via[i],width])
}
path(1.74,[0,41],[0,33],[-1,28],[0,24])
path(1.29,[0,24],[-7,21],[-10,16],[-9,11],[-6,6],[-6,-3],[-5,-7],[-9,-13],[-14,-17])
path(1.17,[-1,28],[-5,24.5],[-11,25],[-16,23],[-20,23],[-25,18],[-22,12],[-14,9],[-9,11])
path(1.48,[0,24],[6,23],[13,18],[12,13],[10,8.5])
path(.99,[10,8.5],[5,8],[-1,7],[-6,6])
path(1.16,[13,18],[19,20],[24,18],[28,14],[31,9])
path(1.14,[-5,-7],[2,-6],[10,-3],[15,-6],[22,-9],[27,-16],[24,-23],[14,-29])
path(1.43,[10,-3],[8,-10],[11,-19],[15,-24],[14,-29],[10,-34],[3,-40])
path(1.22,[-9,-13],[-2,-16],[4,-21],[11,-19])
path(1.14,[-2,-16],[0,-24],[-1,-32],[3,-40])
path(.93,[-9,-13],[-16,-9],[-23,-12],[-30,-9],[-35,-14],[-33,-22])

const bank=(x:number,z:number)=>{
  const t=x-10
  const channel=2.75+1.35*Math.sin(.18*t)+.65*Math.sin(.33*t)
  return Math.abs(z-channel)-(3.1+.52*Math.cos(t*.31)+.29*Math.sin(t*.52))
}
// X, Z, level radius, blend distance, elevation
const terraces:[number,number,number,number,number][]=[
  [0,41,5.2,6,4.5],[3,-40,5.2,6,3.6],[0,15,5.9,5,2.27],[-20,18,3.1,4,4.12],
  [27,-16,5.5,5,1.94],[14,-29,5,5,3.14],[10,-3,2.2,4,.74],[10,8.5,3.3,7,3.74],
]
function height(x:number,z:number){
  const side=bank(x,z)
  const relief=fbm(x*.079+6,z*.077-11,3)
  const rim=smooth(34,55,Math.hypot(x,z))
  let h=1.49+1.15*relief+.19*noise(.23*x,.22*z)+rim*(8+5*relief)
  h+=smooth(13,34,z)*2.54+smooth(12,34,-z)*1.82
  h+=2.89*Math.exp(-((x+24)**2+(z-21)**2)/95)
  h+=2.37*Math.exp(-((x-25)**2+(z+29)**2)/78)
  for(const [u,v,r,fade,y] of terraces){
    const d2=(u-x)**2+(v-z)**2
    if(d2<(r+fade)**2)h=d2<=r*r?y:mix(h,y,smooth(r+fade,r,Math.sqrt(d2)))
  }
  if(side>=4.7)return h
  // A bluff on the launch side, shoals at the other three approaches.
  const bluff=smooth(6,9,x)*smooth(16,12,x)*smooth(3,6,z)
  const rise=mix(4.7,1.45,Math.max(bluff,smooth(5,2,Math.hypot(x-10,z+3))))
  if(side>=rise)return h
  const shore=mix(.14,h,smooth(0,rise,side))
  return mix(-.92+relief*.28,shore,smooth(-1.95,.46,side))
}

const land=sculpt({
  id:1,seed:30179,spawn:{x:0,z:33},roads,water:0,bank,height,arena,arenaY:2.46,points,dew,secrets,
  open:[
    ...giants.map(([x,z,r]):[number,number,number]=>[x,z,r+1]),
    [0,15,7.5],[0,24,6],[-20,18,4],[10,3,5.6],[10,14,2.5],[27,-16,7],[14,-29,6],
    [0,41,5],[3,-40,5],[-31,12,4],[28,14,5],[-30,-9,4],[-14,-37,5],
  ],
  floor(x,z,y){
    if(x>-9&&x< -3&&z>-4&&z<8){
      for(const [u,v,r,top] of ford){
        const d=Math.hypot(x-u,z-v)
        if(d<r)return Math.max(y,top-.07*smooth(.72,1,d/r))
      }
    }
    return Math.max(y,-.48)
  },
})

export const region:Region={
  land,arena,points,dew,secrets,landmark,decorate,
  climate:{
    top:0x12395b,sky:0x60babe,haze:0xffdc96,sun:0xffd48a,
    zenith:0xade8f3,bounce:0xa48289,intensity:3.87,ambient:1.38,fog:0x6eb8b5,
    stone:0x547575,high:0x476685,low:0x123e42,grass:0x237354,grassTip:0xb2cf53,
    road:0xb48148,water:0x78dbdf,foam:0xe2ffff,cloud:0xffedc5,snowline:36,
  },
  labels:live<Site[]>(()=>[
    [0,31,t('mistPath')],[-20,20,t('heartwood')],[...shrine,t('lanternTree')],
    [-6,2,t('silverCreek')],[10,8.5,t('windCliff')],[21,-18,t('echoWoods')],[-14,-25,t('moonGrove')],
  ]),
}
