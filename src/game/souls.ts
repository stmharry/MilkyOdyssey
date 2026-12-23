import { live } from '../i18n/core.ts'
import { t } from '../i18n/shop.ts'
import { stature } from './stature.ts'
import { Hero } from '../art/hero.ts'
import { companionArt } from '../art/companions.ts'
import type { Actor } from '../art/contracts.ts'
import type { Role } from './roster.ts'
import type { Save } from './save.ts'

export function createActor(role:Role):Actor {
  if(role==='frog'||role==='powder')return new Hero(role==='powder')
  const actor=companionArt(role)
  actor.root.scale.setScalar(stature[role])
  actor.kit?.(false)
  return actor
}

// Composition marks from each rig's standing pose, in metres above the
// terrain. Keep combs, bottle necks and ears below the top letterbox bar.
const eyes:Record<Role,number>={
  frog:1.62,egg:1.08,dog:1.51,rooster:1.69,fish:1.39,sigma:1.82,
  trickster:1.294,veil:3.05,mouse:1.275,little:1.1,bean:1.041,powder:1.59,
  cat:1.31,rabbit:1.82,soy:1.46,tea:1.421,bottle:1.39,
}
export const taller=(role:Role)=>eyes[role]*stature[role]

/** Bond points are shared between travelling on foot and fighting together. */
export function bondLevel(s:Save,role:Role) {
  if(!s.party.includes(role))return 0
  const value=s.bonds[role]??0
  return value>=36?5:value>=21?4:value>=10?3:value>=4?2:1
}
export function befriend(s:Save,role:Role,amount=1) {
  if(!s.party.includes(role))return false
  const level=bondLevel(s,role)
  s.bonds[role]=Math.min(100,(s.bonds[role]??0)+amount)
  return bondLevel(s,role)>level
}
export function chooseRole(s:Save,slot:'lead'|'partner',role:Role) {
  if(!s.party.includes(role)||s.party.length<2||s[slot]===role)return false
  const other=slot==='lead'?'partner':'lead'
  if(s[other]===role)s[other]=s[slot]
  s[slot]=role
  return true
}

type Sheet={epithet:string;skill:string;about:string;use:string;remark:string}
const page=(epithet:string,skill:string,about:string,use:string,remark:string):Sheet=>({epithet,skill,about,use,remark})

export const souls=live<Record<Role,Sheet>>(()=>({
  frog:page(t('frogTitle'),t('frogSkill'),t('frogBio'),t('frogUse'),t('frogReply')),
  egg:page(t('eggTitle'),t('eggSkill'),t('eggBio'),t('eggUse'),t('eggReply')),
  dog:page(t('dogTitle'),t('dogSkill'),t('dogBio'),t('dogUse'),t('dogReply')),
  rooster:page(t('roosterTitle'),t('roosterSkill'),t('roosterBio'),t('roosterUse'),t('roosterReply')),
  fish:page(t('fishTitle'),t('fishSkill'),t('fishBio'),t('fishUse'),t('fishReply')),
  sigma:page(t('sigmaTitle'),t('sigmaSkill'),t('sigmaBio'),t('sigmaUse'),t('sigmaReply')),
  trickster:page(t('tricksterTitle'),t('tricksterSkill'),t('tricksterBio'),t('tricksterUse'),t('tricksterReply')),
  veil:page(t('veilTitle'),t('veilSkill'),t('veilBio'),t('veilUse'),t('veilReply')),
  mouse:page(t('mouseTitle'),t('mouseSkill'),t('mouseBio'),t('mouseUse'),t('mouseReply')),
  little:page(t('littleTitle'),t('littleSkill'),t('littleBio'),t('littleUse'),t('littleReply')),
  bean:page(t('beanTitle'),t('beanSkill'),t('beanBio'),t('beanUse'),t('beanReply')),
  powder:page(t('powderTitle'),t('powderSkill'),t('powderBio'),t('powderUse'),t('powderReply')),
  cat:page(t('catTitle'),t('catSkill'),t('catBio'),t('catUse'),t('catReply')),
  rabbit:page(t('rabbitTitle'),t('rabbitSkill'),t('rabbitBio'),t('rabbitUse'),t('rabbitReply')),
  soy:page(t('soyTitle'),t('soySkill'),t('soyBio'),t('soyUse'),t('soyReply')),
  tea:page(t('teaTitle'),t('teaSkill'),t('teaBio'),t('teaUse'),t('teaReply')),
  bottle:page(t('bottleTitle'),t('bottleSkill'),t('bottleBio'),t('bottleUse'),t('bottleReply')),
}))
