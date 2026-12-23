import { t } from '../i18n/battle.ts'
import { clamp, distance, type XZ } from '../engine/math.ts'
import type { EnemyKind } from '../art/contracts.ts'

export const evadeWindow=.218
// Leave room for the guardian's muzzle, horns and arms. A close hero
// remains inside the shortest guardian windup (crush, 2.85 m).
export const bossSpace=2.76
export type Pattern = 'bite'|'hook'|'crush'|'charge'|'quake'|'seal'|'bolt'|'circle'|'nova'|'echo'
export interface Strike {
  name:string
  radius:number
  depth:number
  wind:number
  active:number
  recovery:number
  power:number
  shape:'cone'|'disk'|'lane'|'ring'
  range:number
  air:boolean
}
const attack=(name:()=>string,shape:Strike['shape'],radius:number,depth:number,wind:number,active:number,recovery:number,power:number,range:number,air=false):Strike=>
  ({get name(){return name()},shape,radius,depth,wind,active,recovery,power,range,air})

/** Radius is the full attack radius (the half width for a lane).
 * Depth is the cone half-angle, inner ring radius, or lane length. */
export const attacks:Record<Pattern,Strike>={
  bite:attack(()=>t('bite'),'cone',2.65,1.04,.59,.19,1.08,9,2.25),
  hook:attack(()=>t('hook'),'cone',4.62,1.36,.86,.29,1.15,17,4.12),
  crush:attack(()=>t('crush'),'disk',3.42,0,.97,.28,1.34,15,2.85,true),
  charge:attack(()=>t('charge'),'lane',1.83,10.2,1.12,.47,1.54,21,9.5),
  quake:attack(()=>t('quake'),'disk',5.22,0,1.21,.34,1.49,19,4.26,true),
  seal:attack(()=>t('seal'),'disk',2.77,0,1.16,.25,1,16,16),
  bolt:attack(()=>t('bolt'),'lane',.84,12.5,.92,.22,1.32,12,10.6),
  circle:attack(()=>t('circle'),'cone',5.07,2.18,.88,.41,.86,17,4.3),
  nova:attack(()=>t('nova'),'ring',8.7,3.13,1.22,.32,1.34,23,8.16,true),
  echo:attack(()=>t('echo'),'disk',3.26,0,.81,.27,.73,19,17),
}
const bossMoves:Pattern[][]=[
  ['hook','charge','quake','seal'],
  ['seal','hook','circle','charge'],
  ['charge','quake','bolt','circle'],
  ['nova','seal','circle','quake'],
  ['crush','charge','quake','circle'],
  ['seal','bolt','charge','nova'],
  ['charge','circle','seal','quake','nova'],
]
export function nextPattern(kind:EnemyKind,region:number,phase:number,n:number,d:number):Pattern {
  if(kind==='scout')return 'bite'
  if(kind==='brute')return n%2?'hook':'crush'
  if(kind==='caster')return n%2?'seal':'bolt'
  const list=bossMoves[region]
  if(phase===2&&n%3===1)return region===0?'nova':'echo'
  const attack=list[n%list.length]
  if(d>7.2&&attacks[attack].range<6&&n%2)return 'charge'
  return attack
}
export interface Zone{
  origin:XZ
  yaw:number
  strike:Strike
}
// Effective ground footprint, including the player allowance. A cone
// also connects in every direction immediately around its origin.
export const laneBack=.22,coneCore=.32
export const hitRadius=(s:Strike)=>s.radius+(s.shape==='lane'?.09:.19)
export const laneEnd=(s:Strike)=>s.depth+laneBack
export const ringHole=(s:Strike)=>s.depth-.12

export function inside(zone:Zone,p:XZ,altitude:number) {
  const {origin,yaw,strike:s}=zone
  if(s.air&&altitude>.78)return false
  const dx=p.x-origin.x,dz=p.z-origin.z
  const forward=dx*Math.sin(yaw)+dz*Math.cos(yaw)
  if(s.shape==='lane')return forward>=-laneBack&&forward<=laneEnd(s)&&Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<=hitRadius(s)
  const d=distance(p,origin)
  if(d>hitRadius(s))return false
  if(s.shape==='ring')return d>ringHole(s)
  if(s.shape==='cone'&&d>coneCore)return forward/d>=Math.cos(s.depth)
  return true
}

export type Blow='jab'|'cross'|'wheel'|'rise'|'heavy'|'air'|'skill'|'finish'
export const blows={
  jab:{duration:.294,contact:.087,power:10,poise:12,reach:3.25,arc:.97,travel:3.8},
  cross:{duration:.307,contact:.109,power:11,poise:13,reach:3.47,arc:1.08,travel:4.2},
  wheel:{duration:.391,contact:.158,power:15,poise:17,reach:3.41,arc:2.91,travel:4},
  rise:{duration:.49,contact:.211,power:23,poise:24,reach:3.86,arc:1.58,travel:5.9},
  heavy:{duration:.52,contact:.186,power:33,poise:39,reach:4.26,arc:1.23,travel:7.5},
  air:{duration:.481,contact:.111,power:26,poise:31,reach:4.58,arc:Math.PI,travel:0},
  skill:{duration:.675,contact:.27,power:31,poise:32,reach:5.65,arc:Math.PI,travel:0},
  finish:{duration:.658,contact:.32,power:60,poise:1,reach:4.82,arc:1.37,travel:0},
} as const
export const chain:Blow[]=['jab','cross','wheel','rise']
export const chargeReady=.396,chargeFull=1.02
export function targetScore(from:XZ,yaw:number,to:XZ,limit:number,steered=false) {
  const d=distance(from,to)
  if(d>limit)return Infinity
  const dot=((to.x-from.x)*Math.sin(yaw)+(to.z-from.z)*Math.cos(yaw))/Math.max(.001,d)
  // A deliberate aiming gesture takes precedence over a closer target
  // behind the player. Keep the usual generous assist on a quick tap.
  if(steered&&dot<.711&&d>.5)return Infinity
  return d*(1+clamp(1-dot)*.68)+Math.max(0,-dot)*1.84
}
export const hpFor=(kind:EnemyKind,region:number,run:number)=>
  Math.round(({scout:39,caster:46,brute:80,boss:330})[kind]*(1+.165*region)*(1+(run-1)*.46))
export const guardFor=(kind:EnemyKind,phase:number)=>({scout:29,caster:36,brute:52,boss:phase===1?92:115})[kind]
