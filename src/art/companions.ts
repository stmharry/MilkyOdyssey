import type { Actor, OtherRole } from './contracts.ts'
import { eggArt } from './companions/egg.ts'
import { dogArt } from './companions/hound.ts'
import { catArt, mouseArt, rabbitArt } from './companions/travelers.ts'
import { fishArt, roosterArt } from './companions/tide.ts'
import { littleArt, sigmaArt } from './companions/echoes.ts'
import { beanArt, tricksterArt, veilArt } from './companions/grove.ts'
import { bottleArt, soyArt, teaArt } from './companions/brewers.ts'

const makers:Record<OtherRole,()=>Actor> = {
  egg:eggArt, dog:dogArt, rooster:roosterArt, fish:fishArt,
  mouse:mouseArt, cat:catArt, rabbit:rabbitArt,
  little:littleArt, sigma:sigmaArt, bean:beanArt, trickster:tricksterArt, veil:veilArt,
  soy:soyArt, tea:teaArt, bottle:bottleArt,
}
export function companionArt(role:OtherRole):Actor {
  return makers[role]()
}
