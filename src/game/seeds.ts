import type {Save} from './save.ts'
import {present} from './households.ts'
import {regions} from './roster.ts'

// The names of the pots belong to this story. Indices are the same
// region numbers the original dewdrops used, including old journeys.
export const seeds=[
  {name:'飯粒花',role:'dog',before:'碗旁有張小凳子。椅面挖了個洞，標著「尾巴」。',color:0xf9ab3d,letter:'奶狗坐了一早上等飯熟。有人說這是土，牠笑到從凳子上掉下去。'},
  {name:'賴床傘',role:'rooster',before:'太陽曬到傘了。傘翻個身，背對太陽繼續睡。',color:0xd4604e,letter:'奶雞每天來叫它。今天才抬起一隻腳，傘裡就喊「再五分鐘」。'},
  {name:'借日掌',role:'powder',before:'有個小掌印。摸了一下，現在兩個了。好燙。',color:0xf78192,letter:'奶粉按了個手印，說是給太陽的收據。紙在旁邊。她按在碗上。'},
  {name:'潮汐枝',role:'fish',before:'每天傍晚準時漲潮。請把抹布墊在碗底。',color:0xff8f61,letter:'奶魚擦乾左鰭，右鰭留著澆花。抖了半天，水全在左鰭上。'},
  {name:'雪信鈴',role:'rabbit',before:'鈴裡有封信。地址只寫「雪線上面一點點」。',color:0xb4ecff,letter:'每個鈴裡都有回信。雪一融，字全印在奶兔手上。得倒著讀。'},
  {name:'回春藤',role:'soy',before:'耳朵貼著碗，等很久才聽到一下心跳。再等一下。又一下。',color:0xc08ef2,letter:'病人想多曬十分鐘太陽。豆奶聽完心跳，才發現自己擋到光。'},
  {name:'曉星蓮',role:'sigma',before:'太陽挪了位置，旁邊那個影子沒挪。有人拿粉筆描了一圈。',color:0xffcf68,letter:'西格瑪奶蛙站了一分鐘。沒倒轉。他不想再打一次剛才那個噴嚏。'},
] as const

export function letter(s:Save,i:number){
  const seed=seeds[i]
  return present(s,seed.role)?seed.letter:seed.before
}

export function drops(s:Save,i:number){
  let total=0
  for(let n=0;n<8;n++)if(s.found.includes(`dew${i}/${n}`))total++
  return total
}
export const flowerKey=(i:number)=>'garden/'+i
export const inBloom=(s:Save,i:number)=>s.found.includes(flowerKey(i))
export const flowerCount=(s:Save)=>seeds.reduce((n,_,i)=>n+Number(inBloom(s,i)),0)
export const ripe=(s:Save,i:number)=>Number.isInteger(i)&&i>=0&&i<seeds.length&&!inBloom(s,i)&&drops(s,i)===8
export const nursery={x:29.51,z:21.67}
export function gardenNotes(s:Save){
  if(!s.flags.includes('chapter0'))return ''
  const n=flowerCount(s)
  const summary=n===7?(s.found.includes('garden/eighth')?
    '七碗花都開了。奶蛋多擺的那雙筷子是你的。飯要自己盛。':
    '七碗花都開了。去日照祠東邊聽竹筒唱歌。'):
    '從日照祠的飯桌沿著湯匙往東走。奶蛋留了七碗土，沒一碗能吃。每碗用對應地區的八枚晨露澆水。'
  const plants=seeds.map(({name},i)=>{
    if(!s.visits.includes(i)&&!inBloom(s,i))return ''
    const state=inBloom(s,i)?'已開花':ripe(s,i)?'可澆水':drops(s,i)+'/8'
    return `<p>${regions[i]}　${name}　${state}</p>`
  }).join('')
  return `<div class="record"><h3>七碗春天　${n}/7</h3><p>${summary}</p>${plants}<p class="dim">每開一碗花，村莊每五分鐘多賺一枚蛙幣。到「白河重建」領錢。</p></div>`
}
