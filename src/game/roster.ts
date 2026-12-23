import {live} from '../i18n/core.ts'
import {t} from '../i18n/roster.ts'

// Role order also sets the album order, animation seeds and family seating.
export const roles=[
  'frog','egg','dog','rooster','fish','sigma','trickster','veil','mouse',
  'little','bean','powder','cat','rabbit','soy','tea','bottle',
] as const satisfies readonly string[]
export type Role=typeof roles[number]
export const names=live(()=>Object.fromEntries(roles.map(id=>[id,t(id)])) as Record<Role,string>)
// Debug labels in exported scenes are stable across language switches.
export const modelName=(id:Role)=>t.messages[id][0]
export const fieldKits:Partial<Record<Role,string>>=live(()=>({
  fish:t('lamp'),mouse:t('pack'),cat:t('strap'),rabbit:t('bag'),
}))
export const regions=live(()=>[
  t('village'),t('forest'),t('desert'),t('city'),t('snow'),t('orchard'),t('domain'),
] as const)
export const chapters: Role[][] = [
  ['egg','dog'], ['rooster','trickster','little'], ['powder','mouse','bean'],
  ['fish','veil','bottle'], ['rabbit','cat'], ['soy','tea'], ['sigma'],
]
