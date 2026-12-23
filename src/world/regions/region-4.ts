import { live } from '../../i18n/core.ts'
import { t } from '../../i18n/snow.ts'
import { landmark } from '../../art/landmarks/4.ts'
import { fbm, mix, noise, smooth } from '../../engine/math.ts'
import type { Arena } from '../../game/combat.ts'
import { sculpt, type Grounds, type Pair, type Region, type Site } from '../region.ts'
import type { Route } from '../valley.ts'
import { decorate } from './snow/pass.ts'
import { freeze, shore } from './snow/lake.ts'

const points=live<Grounds>(()=>({
  back:[0,40,t('mountainGate')],next:[9,-40,t('cloudPass')],seal:[21,-14,t('yakSeal')],
  rabbit:[-6,25,t('bunnyName')],hare1:[-14,22,t('firstTracks')],hare2:[-21,17,t('pineTracks')],hare3:[-23,10,t('cliffTracks')],
  jump:[-22,5,t('windwardTerrace')],ledge:[-22,-1,t('snowdriftTerrace')],cat:[-24,-5.5,t('catName')],
  foot:[-18,-10,t('iceWallBase')],peak:[-18,-14,t('iceWallTop')],letter:[-22,-21,t('postbox')],
}))
const dew=live<Site[]>(()=>[
  [5,28,t('sunlitSnow')],[-17,15.5,t('mistyPines')],[-30,2,t('windRipples')],[-10,-18,t('sunset')],
  [3,11,t('iceHeart')],[19,17,t('silverBell')],[15,-7,t('frostBloom')],[6,-28,t('cloudSteps')],
])
const secrets=live<Site[]>(()=>[[-31,18,t('lanternChest')],[31,10,t('bellChest')],[-9,-35,t('templeChest')]])
const arena:Arena={
  center:{x:21,z:-22},radius:10,
  foes:[['scout',-12,10],['scout',17,23],['caster',-1,-11],['brute',-31,-13],
    ['brute',17,-20],['caster',25,-24]],
  crates:[[-10,29],[-29,11],[26,13],[10,-23],[-14,-26]],
}

const roads:Route[]=[]
function path(w:number,...p:Pair[]){
  for(let i=1;i<p.length;i++)roads.push([...p[i-1],...p[i],w])
}
// The gap and the climbing wall interrupt the ridge. A longer trail runs
// around both obstacles, then descends to meet the eastern pilgrims' road.
path(1.94,[0,41],[0,31],[-2,27],[-6,25],[-14,22],[-21,17],[-23,10],[-22,5])
path(1.23,[-23,10],[-29,6],[-31,0],[-28,-6],[-24,-5.5])
path(1.57,[-22,-1],[-24,-5.5],[-20,-7],[-18,-10])
path(1.19,[-28,-6],[-32,-11],[-30,-17],[-26,-17],[-22,-17],[-22,-21])
path(1.65,[-18,-14],[-22,-17])
path(1.65,[-22,-17],[-16,-17],[-13,-21],[-7,-19],[0,-21],[7,-17],[15,-13],[21,-14])
path(1.8,[-2,27],[7,24],[13,23],[18,19],[20,12],[18,6],[20,0],[17,-5],[15,-13])
path(1.47,[-14,22],[-14,13],[-15,6],[-13.2,2],[-13,1],[-10,-3],[-7,-4],[1,-6],[6,-11],[7,-17])
path(.83,[-21,2],[-17,2],[-13.2,2])
path(1.49,[0,-21],[3,-24],[7,-27],[9,-32],[9,-40])

// Shorter risers flank the central cirque. The folds run across the
// direction of travel, opening out into a broad saddle at the summit.
function height(x:number,z:number){
  const radius=Math.hypot(x,z)
  const wave=fbm(x*.076,z*.092,3)
  const drift=.73*wave+.16*noise(.31*x,.25*z)
  const run=z+1.8*Math.sin(.23*x)+1.1*wave
  let y=1.78+2.55*smooth(25,9,run)+5.48*smooth(11,-8,run)+4.87*smooth(-4,-23,run)+drift
  // The western spur has a sharp central scarp and walkable shoulders.
  const edge=smooth(3,14,Math.abs(x+18))
  const wall=smooth(-10.87+9*edge,-13.13-7*edge,z)
  const ridge=2+4*smooth(27,6,z)+2.75*smooth(6,-3,z)+.74*smooth(-1,-10,z)+5.8*wall
  y=mix(y,ridge+drift*edge,smooth(-9,-17,x))
  const lip=6-2.55*smooth(4.38,1.99,z)+5.3*smooth(1.52,-.19,z)+.74*smooth(-1,-10,z)
  y=mix(y,lip,smooth(7,2.4,Math.abs(x+22))*smooth(9,5,z)*smooth(-6,-3,z))
  y+=smooth(35,53,radius)*(6+10*wave+3*Math.cos(.36*x+.25*z))*smooth(49,24,z)
  y=mix(-.94+drift*.14,y,smooth(-.38,10,shore(x,z)))
  // A failed leap drains east into the lakeside trail without a scramble.
  const chute=smooth(-21,-18,x)*smooth(-11,-13,x)*smooth(4.2,1.68,Math.abs(z-2))
  y=mix(y,3.45+(1.2-.48*(z-2))*smooth(-20,-13,x),chute)
  // The lee of the eastern moraine carries the procession. Ease the
  // approach before sculpt blends it into the level fight ring.
  const ramp=1.62+4.6*smooth(24,5,z)+7.3*smooth(8,-14,z)
  y=mix(y,ramp+.22*wave,smooth(12,18,x)*smooth(37,27,x)*smooth(-24,-11,z))
  const pad=(u:number,v:number,r:number,h:number)=>{y=mix(y,h,smooth(r+4,r,Math.hypot(x-u,z-v)))}
  pad(0,40,5.6,3.45)
  pad(-1,-35,4.8,14.95)
  pad(9,-40,5.6,14.72)
  pad(-22,-21,4.45,15.29)
  pad(25,9,4.4,5.32)
  return y
}
const land=sculpt({
  id:4,seed:4420,spawn:{x:0,z:32},roads,points,arena,arenaY:13.6,dew,secrets,
  water:0,bank:shore,height,floor:freeze,
  open:[[0,40,6],[9,-40,6],[-1,-35,6],[-22,2,6],[-18,-12,5],[-22,-21,6],[25,9,5],
    [-29,22,4],[-7,2,5],[11,2,5],[0,-8,6],[0,21,5],[0,28,4]],
})

export const region:Region={
  land,points,dew,secrets,arena,landmark,decorate,
  labels:live<Site[]>(()=>[[-21,17,t('bunnyRidge')],[2,10,t('frozenLake')],[25,9,t('bellTower')],[-18,-12,t('frostWall')],
    [-22,-21,t('pinewindStation')],[-1,-35,t('cloudTemple')],[21,-22,t('yakSnowfield')]]),
  climate:{
    top:0x344b8a,sky:0x82bcea,haze:0xffd5bc,sun:0xffdbac,zenith:0xc2dcff,bounce:0xb3a9d9,
    intensity:3.24,ambient:1.42,fog:0x98b7d9,stone:0xd2e1f8,high:0x6d8db9,low:0x163854,
    grass:0xb4cde3,grassTip:0xfff5ea,road:0xa397a3,water:0x57bfe0,foam:0xe0ffff,cloud:0xfff4ef,snowline:5,
  },
}
