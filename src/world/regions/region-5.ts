import { t } from '../../i18n/blight.ts'
import { live } from '../../i18n/core.ts'
import { landmark } from '../../art/landmarks/5.ts'
import { fbm, mix, noise, smooth } from '../../engine/math.ts'
import type { Arena } from '../../game/combat.ts'
import { sculpt, type Grounds, type Pair, type Region, type Site } from '../region.ts'
import type { Route } from '../valley.ts'
import { decorate } from './orchard/scenery.ts'

const points=live<Grounds>(()=>({
  back:[0,40,t('sunsetGate')],next:[-26,-31,t('pass')],seal:[-7,-14,t('seal')],
  soy:[-13,20,t('herbStall')],vat:[-8,19,t('vat')],
  sprig:[-24,23,t('herbBed')],root:[-34,12,t('mulberry')],dewfall:[-26,1,t('stoneBeach')],
  tea:[17,20,t('restStop')],real:[25,19,t('moonPool')],fake:[36,12,t('illusionPool')],
  lure:[29,-9,t('lure')],heart:[-24,-12,t('thornheart')],
}))
const dew=live<Site[]>(()=>[
  [-4,29,t('sunsetDew')],[-19,17,t('herbDew')],[-32,8,t('vineDew')],[-13,-4,t('emberDew')],
  [6,12,t('streamDew')],[32,20,t('twinMoonDew')],[22,-11,t('rockDew')],[-16,-32,t('starDew')],
])
const secrets=live<Site[]>(()=>[
  [-40,-9,t('honeyPot')],[14,35,t('oldBasket')],[6,-37,t('flowerSeed')],
])
const arena:Arena={
  center:{x:-7,z:-22},radius:10,
  foes:[['brute',-11,-21],['caster',-3,-24],['scout',-29,15],['brute',34,-10],
    ['scout',8,0],['caster',-29,-17],['scout',9,-17]],
  crates:[[-18,25],[-23,12],[14,16],[29,6],[2,-34]],
}

const roads:Route[]=[]
function road(w:number,...path:Pair[]){
  for(let i=1;i<path.length;i++)roads.push([...path[i-1],...path[i],w])
}
road(1.68,[0,42],[0,32],[-2,27],[-1,22],[4,15],[4,7],[1,0],[-5,-6],[-7,-14])
road(1.36,[-2,27],[-7,23],[-13,24],[-13,20],[-19,19],[-24,23],[-30,20],[-34,12],[-33,4],[-26,1],
  [-24,-5],[-24,-12],[-21,-18],[-23,-25],[-26,-31])
road(1.14,[-13,20],[-8,19],[-3,19],[-1,22])
road(1.16,[-26,1],[-18,-4],[-12,-3],[-5,-6])
road(1.44,[-7,-14],[-7,-22],[-15,-26],[-19,-27],[-23,-25])
road(1.35,[-1,22],[6,24],[12,23],[17,20],[22,16],[27,12],[30,9],[29,4],[27,-3],[29,-9],
  [24,-15],[18,-16],[11,-12],[6,-6],[1,0])
// The prescription sends the player back to the kettle after the ford.
// Keep the return track clear of the procedurally scattered boulders.
road(1.12,[-26,1],[-21,5],[-17,11],[-10,14],[-7,17],[-8,19])
road(1.03,[4,15],[10,13],[17,14],[22,16])

// A vein draining the northern scarp meets the main stream at the ford.
// The two spring bowls are divided by a saddle of dry ground.
function bank(x:number,z:number){
  const creek=Math.abs(z-3-2.6*Math.sin(.18*x)-.86*Math.cos(.34*x))-2.16-.58*Math.sin(.27*x)
  const fork=Math.max(Math.abs(x-14-2.73*Math.sin(.23*z)-.8*Math.cos(.41*z))-1.66,z-3)
  return Math.min(creek,fork,Math.hypot(x-25,z-19)-3.85,Math.hypot(x-36,z-12)-3.85)
    +.31*noise(x*.46,z*.46)
}

function height(x:number,z:number){
  const side=bank(x,z),rim=Math.hypot(x,z),caldera=Math.hypot(x+7,z+22)
  let h=1.93+1.46*fbm(x*.082,z*.079+3,3)+.23*noise(.28*x,.28*z)
  h+=smooth(38,55,rim)*(7.2+7*fbm(.08*x,.09*z,2))
  h+=smooth(9,36,z)*2.7
  // Cut two passes into the lip, towards the seal and the far gate.
  const pass=Math.max(smooth(5,1,Math.abs(x+7))*smooth(-22,-12,z),
    smooth(5,1,Math.abs(z+26))*smooth(-8,-16,x))
  h+=smooth(22,14,caldera)*(1-pass)*(2.75+1.25*noise(x*.24,z*.24))
  h+=smooth(14,2,Math.hypot(x+37,z-11))*1.4
  h+=smooth(10,2,Math.hypot(x-8,z+23))*3.56
  h=mix(-.44,h,smooth(-1.16,5.3+2.6*smooth(-24,-36,x),side))
  h=mix(h,3.1,smooth(11,6,Math.hypot(x+12,z-20)))
  h=mix(h,1.92,smooth(8,5.14,Math.hypot(x-29,z+9)))
  h=mix(h,4.84,smooth(12,5.65,Math.hypot(x,z-40)))
  return mix(h,4.25,smooth(11,5.65,Math.hypot(x+26,z+31)))
}

const land=sculpt({
  id:5,seed:51973,spawn:{x:0,z:32},roads,water:0,height,bank,arena,arenaY:1.1,points,dew,secrets,
  open:[[0,40,5.5],[-26,-31,5.5],[-13,20,7],[29,-9,5.5],[25,19,4],[36,12,4],[-6,-40,6],
    [10,10,1.28],[12,27,1.8],[-9,35,1.81]],
})

export const region:Region={
  land,arena,points,dew,secrets,landmark,decorate,
  labels:live<Site[]>(()=>[[-13,20,t('sunsetStall')],[-34,8,t('deepGorge')],[3,6,t('creek')],[31,16,t('twinPools')],
    [-24,-12,t('garden')],[-7,-22,t('crater')],[-26,-31,t('pass')]]),
  climate:{
    top:0x392457,sky:0xc35676,haze:0xffbd79,sun:0xffc070,
    zenith:0xb0bfff,bounce:0xe48ba4,intensity:3.82,ambient:1.83,fog:0xa3607c,
    stone:0x4e4967,high:0x855579,low:0x392947,grass:0x58385c,grassTip:0xca706e,road:0xe49868,
    water:0x841634,foam:0xff9888,cloud:0xffb68d,snowline:48,
  },
}
