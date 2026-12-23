import type { Role } from './roster.ts'

export const moves={
  sunrise:{title:'借回明天',strength:69,guard:81,reach:8.34,color:0xffeacb},
  dawn:{title:'雙星破曉',strength:59,guard:73,reach:5.9,color:0xffcd54},
  courier:{title:'風信快遞',strength:74,guard:48,reach:4.5,color:0x76ffe6},
  morning:{title:'破霧長鳴',strength:52,guard:67,reach:7.77,color:0xffffa6},
  compost:{title:'大地開花',strength:51,guard:58,reach:5.13,color:0xc8fc79},
  call:{title:'山谷複誦',strength:43,guard:48,reach:5.21,color:0xffab93},
  amber:{title:'落日牽星',strength:79,guard:77,reach:4.64,color:0xff9d94},
  merchant:{title:'利滾利',strength:48,guard:91,reach:6.44,color:0xffbf47},
  dunes:{title:'千層沙浪',strength:62,guard:94,reach:5.87,color:0xffd68e},
  pearls:{title:'滿潮之夜',strength:55,guard:74,reach:8.12,color:0x95faff},
  silk:{title:'天衣無縫',strength:62,guard:84,reach:6.36,color:0xffbeaa},
  lantern:{title:'萬家燈火',strength:48,guard:64,reach:6.38,color:0xffe9a6},
  moon:{title:'望月連環',strength:51,guard:51,reach:6.1,color:0xffdbb6},
  rooftops:{title:'千簷踏雪',strength:84,guard:59,reach:4.32,color:0xb7baff},
  cauldron:{title:'萬藥回春',strength:48,guard:59,reach:6.94,color:0x97ff8c},
  mirage:{title:'海市蜃樓',strength:73,guard:68,reach:6.13,color:0xbac5ff},
  patrol:{title:'巡日小隊',strength:46,guard:52,reach:6.4,color:0x7fc3ff},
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
