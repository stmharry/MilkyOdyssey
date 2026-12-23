import {t} from '../i18n/family.ts'
import {live} from '../i18n/core.ts'
import type { Save } from './save.ts'
import { chapters,names,type Role } from './roster.ts'

export type Kin=Exclude<Role,'frog'>
export interface Address {role:Kin;x:number;z:number;place:string;color:number}

// The little stands stay put even if their owners come along on a walk.
// Guests arrive by chapter in this journey, independently of the NG+ album.
export const addresses:Address[]=[
  {role:'egg',x:-1.44,z:16.52,get place(){return t('southSlope')},color:0xffc855},
  {role:'dog',x:-9.06,z:13.41,get place(){return t('potPath')},color:0xfca05d},
  {role:'rooster',x:-2.55,z:28.14,get place(){return t('breezyHill')},color:0xff6549},
  {role:'trickster',x:-21.74,z:-7.34,get place(){return t('westBell')},color:0x95d679},
  {role:'little',x:-9.07,z:21.62,get place(){return t('eastWindow')},color:0xfa8eaa},
  {role:'mouse',x:-3.22,z:-13.49,get place(){return t('outfitters')},color:0xefb448},
  {role:'powder',x:-31.52,z:-26.26,get place(){return t('dojoSlope')},color:0xff8eae},
  {role:'bean',x:-7.45,z:28.01,get place(){return t('westHill')},color:0x87d682},
  {role:'fish',x:5.35,z:15.59,get place(){return t('eastSlope')},color:0x67d1dd},
  {role:'veil',x:-11.44,z:-13.4,get place(){return t('redAlley')},color:0xd1abff},
  {role:'bottle',x:12.2,z:23.33,get place(){return t('shrineFront')},color:0x71dcca},
  {role:'rabbit',x:13.14,z:-32.43,get place(){return t('gateRoad')},color:0xe7e5ff},
  {role:'cat',x:3.85,z:-15.49,get place(){return t('goldEaves')},color:0x83b0ef},
  {role:'soy',x:-29.45,z:-9.4,get place(){return t('herbPlot')},color:0xb3d25b},
  {role:'tea',x:2.1,z:-9.56,get place(){return t('bridgeDiner')},color:0xef9169},
  {role:'sigma',x:5.23,z:23.83,get place(){return t('eastHill')},color:0xffce70},
]

export const present=(s:Save,role:Kin)=>s.party.includes(role)&&
  s.flags.includes('chapter'+chapters.findIndex(c=>c.includes(role)))&&
  (role!=='sigma'||s.flags.includes('r6/meal'))
export const lit=(s:Save,role:Kin)=>s.found.includes('wish/'+role)
export const lights=(s:Save)=>addresses.filter(h=>present(s,h.role)&&lit(s,h.role))
export const unlit=(s:Save)=>addresses.filter(h=>present(s,h.role)&&!lit(s,h.role))

export const wishes=live<Record<Kin,string>>(()=>({
  egg:t('eggWish'),
  dog:t('dogWish'),
  rooster:t('roosterWish'),
  trickster:t('tricksterWish'),
  little:t('littleWish'),
  mouse:t('mouseWish'),
  powder:t('powderWish'),
  bean:t('beanWish'),
  fish:t('fishWish'),
  veil:t('veilWish'),
  bottle:t('bottleWish'),
  rabbit:t('rabbitWish'),
  cat:t('catWish'),
  soy:t('soyWish'),
  tea:t('teaWish'),
  sigma:t('sigmaWish'),
}))

// Each of these conversations ends with its own handwritten slip. Several
// of the replies only make sense if this journey took the corresponding fork.
export function doorstep(s:Save,r:Kin):[string,string,string]{
  const has=(k:string)=>s.flags.includes(k)
  switch(r){
    case 'egg':return has('faucet')?
      [t('eggTaps'),t('eggSix'),t('eggAwake')]:
      [t('eggLeave'),t('eggStamp'),t('eggSit')]
    case 'dog':return has('post')?
      [t('bark'),t('dogWait'),t('dogSprint')]:
      [t('dogMail'),t('dogSign'),t('barkFlat')]
    case 'rooster':return has('r1/forhim')?
      [t('roosterRota'),t('roosterEighth'),t('roosterNap')]:
      [t('roosterLeave'),t('roosterSun'),t('roosterNote')]
    case 'trickster':return [t('tricksterPit'),t('tricksterDig'),t('tricksterPick')]
    case 'little':return [t('littleCopy'),t('littleEcho'),t('littleEcho')]
    case 'mouse':return has('r2/shared')?
      [t('mouseShare'),t('mousePrice'),t('mouseHand')]:
      [t('mouseFree'),t('mouseHere'),t('mouseSignature')]
    case 'powder':return [t('powderWinter'),t('powderMelt'),t('powderIce')]
    case 'bean':return [t('beanHill'),t('beanRoll'),t('beanRoots')]
    case 'fish':return has('r6/meal')?
      [t('fishRice'),t('fishHere'),t('fishCheck')]:
      [t('fishSource'),t('fishMountain'),t('fishPot')]
    case 'veil':return [t('veilDoor'),t('veilInside'),t('veilHalf')]
    case 'bottle':return [t('bottleThanks'),t('bottleListen'),t('bottleCatch')]
    case 'rabbit':return has('r4/table')?
      [t('rabbitTable'),t('rabbitFold'),t('rabbitLap')]:
      [t('rabbitAwake'),t('rabbitTime'),t('rabbitKnock')]
    case 'cat':return [t('catTile'),t('catRepair'),t('catJar')]
    case 'soy':return has('r6/meal')?
      [t('soyAwake'),t('soyHowMuch'),t('soyBowls')]:
      [t('soyDose'),t('soyFeed'),t('soyOpen')]
    case 'tea':return s.houses[1]>0?
      [t('teaWater'),t('teaGlass'),t('teaShake')]:
      [t('teaQueue'),t('teaClosed'),t('teaFollow')]
    case 'sigma':return has('r6/five')?
      [t('sigmaSnore'),t('sigmaSleep'),t('sigmaCheck')]:
      [t('sigmaTwice'),t('sigmaFirst'),t('sigmaAgain')]
  }
}

export function familyNotes(s:Save){
  const here=addresses.filter(h=>present(s,h.role))
  if(!here.length)return ''
  return `<div class="record"><h3>${t('familyTitle',{n:lights(s).length})}</h3><p>${t('familyHint')}</p></div>`+
    here.map(({role,place})=>`<div class="record"><h3>${names[role]}　·　${place}</h3>${lit(s,role)?
      `<p>${t('wishQuote',{wish:wishes[role]})}</p>`:`<p class="dim">${t('wishPending')}</p>`}</div>`).join('')
}
