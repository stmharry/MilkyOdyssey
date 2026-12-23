import { t } from '../i18n/battle.ts'
import type { Role } from './roster.ts'

// Combat compares move objects by identity, even across language changes.
export const moves={
  sunrise:{get title(){return t('sunrise')},strength:69,guard:81,reach:8.34,color:0xffeacb},
  dawn:{get title(){return t('dawn')},strength:59,guard:73,reach:5.9,color:0xffcd54},
  courier:{get title(){return t('courier')},strength:74,guard:48,reach:4.5,color:0x76ffe6},
  morning:{get title(){return t('morning')},strength:52,guard:67,reach:7.77,color:0xffffa6},
  compost:{get title(){return t('compost')},strength:51,guard:58,reach:5.13,color:0xc8fc79},
  call:{get title(){return t('call')},strength:43,guard:48,reach:5.21,color:0xffab93},
  amber:{get title(){return t('amber')},strength:79,guard:77,reach:4.64,color:0xff9d94},
  merchant:{get title(){return t('merchant')},strength:48,guard:91,reach:6.44,color:0xffbf47},
  dunes:{get title(){return t('dunes')},strength:62,guard:94,reach:5.87,color:0xffd68e},
  pearls:{get title(){return t('pearls')},strength:55,guard:74,reach:8.12,color:0x95faff},
  silk:{get title(){return t('silk')},strength:62,guard:84,reach:6.36,color:0xffbeaa},
  lantern:{get title(){return t('lantern')},strength:48,guard:64,reach:6.38,color:0xffe9a6},
  moon:{get title(){return t('moon')},strength:51,guard:51,reach:6.1,color:0xffdbb6},
  rooftops:{get title(){return t('rooftops')},strength:84,guard:59,reach:4.32,color:0xb7baff},
  cauldron:{get title(){return t('cauldron')},strength:48,guard:59,reach:6.94,color:0x97ff8c},
  mirage:{get title(){return t('mirage')},strength:73,guard:68,reach:6.13,color:0xbac5ff},
  patrol:{get title(){return t('patrol')},strength:46,guard:52,reach:6.4,color:0x7fc3ff},
}
export function together(a:Role,b:Role){
  if(a==='sigma'||b==='sigma')return 'sunrise'
  if(a==='tea'||b==='tea')return 'mirage'
  if(a==='soy'||b==='soy')return 'cauldron'
  if(a==='cat'||b==='cat')return 'rooftops'
  if(a==='rabbit'||b==='rabbit')return 'moon'
  if(a==='bottle'||b==='bottle')return 'lantern'
  if(a==='veil'||b==='veil')return 'silk'
  if(a==='fish'||b==='fish')return 'pearls'
  if(a==='powder'||b==='powder')return 'amber'
  if(a==='mouse'||b==='mouse')return 'merchant'
  if(a==='bean'||b==='bean')return 'dunes'
  if(a==='little'||b==='little')return 'call'
  if(a==='trickster'||b==='trickster')return 'compost'
  if(a==='rooster'||b==='rooster')return 'morning'
  if(a==='dog'||b==='dog')return a==='egg'||b==='egg'?'patrol':'courier'
  return 'dawn'
}
