import type { Role } from './roster.ts'

export const moves={
  dawn:{title:'雙星破曉',strength:59,guard:73,reach:5.9,color:0xffcd54},
  courier:{title:'風信快遞',strength:74,guard:48,reach:4.5,color:0x76ffe6},
  morning:{title:'破霧長鳴',strength:52,guard:67,reach:7.77,color:0xffffa6},
  compost:{title:'大地開花',strength:51,guard:58,reach:5.13,color:0xc8fc79},
  call:{title:'山谷複誦',strength:43,guard:48,reach:5.21,color:0xffab93},
  patrol:{title:'巡日小隊',strength:46,guard:52,reach:6.4,color:0x7fc3ff},
}
export function together(a:Role,b:Role){
  if(a==='little'||b==='little')return 'call'
  if(a==='trickster'||b==='trickster')return 'compost'
  if(a==='rooster'||b==='rooster')return 'morning'
  if(a==='dog'||b==='dog')return a==='egg'||b==='egg'?'patrol':'courier'
  return 'dawn'
}
