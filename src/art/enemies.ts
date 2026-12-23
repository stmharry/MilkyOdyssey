import type { EnemyArt, EnemyKind } from './contracts.ts'
import { Rig } from './enemies/rig.ts'
import { scout, brute, caster } from './enemies/creatures.ts'
import { bellBeast, yak } from './enemies/beasts.ts'
import { owl, scorpion } from './enemies/wild.ts'
import { jellyfish, orchid, clock } from './enemies/spirits.ts'

const bosses = [
  ['白河馱鐘獸', bellBeast], ['霧林角鴞', owl], ['流沙日蠍', scorpion],
  ['沉宮水母', jellyfish], ['霜峰氂牛', yak], ['噬夢魔蘭', orchid], ['斷刻守衛', clock],
] as const

export const bossNames:string[] = bosses.map(([name])=>name)

export function enemyArt(kind:EnemyKind, region:number):EnemyArt {
  const rig = new Rig(kind==='boss')
  if (kind==='boss') {
    const [name, build] = bosses[region]
    rig.root.name = name
    build(rig)
  } else {
    rig.root.name = kind
    const build = {scout, brute, caster}[kind]
    build(rig,region)
  }
  rig.animate(0,{speed:0,windup:0,attack:0,hit:0,stagger:false,death:0,phase:1})
  return rig
}
