import type * as T from 'three'
import type { Collision } from '../engine/physics.ts'
import type { Pose } from './hero.ts'
import type { Role } from '../game/roster.ts'

export type OtherRole = Exclude<Role,'frog'|'powder'>
export interface Actor {
  root: T.Group
  detail?(compact:boolean):void
  kit?(show:boolean):void
  /** Pose feet or a trailing appendage against the local terrain after movement. */
  conform?(dt:number,world:Pick<Collision,'land'|'solidLength'>,below?:boolean):void
  animate(dt: number, pose: Pose): void
}

export type EnemyKind = 'scout' | 'brute' | 'caster' | 'boss'
export interface EnemyPose {
  speed: number // metres per second
  windup: number // 0..1 anticipation
  attack: number // 0..1 through attack. 0 when idle
  hit: number // 1 flash..0 normal
  contact?: T.Vector3 // world position of a finishing strike
  phase: number // 1 or 2
  stagger: boolean
  death: number // 0..1
}
export interface EnemyArt {
  root: T.Group
  animate(dt: number, pose: EnemyPose): void
}
export interface Prop {
  root: T.Group
  update?: (elapsed: number) => void
  detail?: (distance: number, quality: number) => void
}
export type Roof = 'rust' | 'teal' | 'gold'
export type Structure = 'cottage' | 'mill' | 'shop' | 'shrine' | 'well' | 'gate' | 'bridge' | 'lamp' | 'stall'
export type Landmark = 'monument' | 'ruin' | 'relic' | 'portal' | 'altar'
