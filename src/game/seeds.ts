import type {Save} from './save.ts'
import {present} from './households.ts'
import {regions} from './roster.ts'

// The names of the pots belong to this story. Indices are the same
// region numbers the original dewdrops used, including old journeys.
export const seeds=[
  {name:'飯粒花',role:'dog',before:'旁邊留了一張小凳子，正好夠一條尾巴垂下來。',color:0xf9ab3d,letter:'奶狗在碗旁坐了整個上午。牠在等這碗飯熟。'},
  {name:'賴床傘',role:'rooster',before:'太陽升起來了。傘翻了個身，朝向沒有太陽的那邊。',color:0xd4604e,letter:'奶雞每天來叫它起床。今天，傘裡傳出一聲比奶雞更準時的「再五分鐘」。'},
  {name:'借日掌',role:'powder',before:'上面有一個小小的掌印。跟太陽差不多燙。',color:0xf78192,letter:'奶粉把手掌貼了上去。她說，要是太陽來討債，這算一張收據。'},
  {name:'潮汐枝',role:'fish',before:'每天傍晚，碗裡都會準時漲潮。',color:0xff8f61,letter:'奶魚只擦乾了左鰭。牠說，右鰭要留著澆花。'},
  {name:'雪信鈴',role:'rabbit',before:'鈴裡藏著一封小小的信。收信的地址在雪線以上。',color:0xb4ecff,letter:'奶兔在每一只小鈴裡都發現了回信。雪一融，字就順著手指流進掌心。'},
  {name:'回春藤',role:'soy',before:'把耳朵湊近去，可以聽見一顆很慢、很小的心臟。',color:0xc08ef2,letter:'豆奶收起聽筒。今天的診斷只有一行。病人要求多曬一會兒太陽。'},
  {name:'曉星蓮',role:'sigma',before:'有個影子在一旁等著。日頭移了幾寸，它還在原來的地方。',color:0xffcf68,letter:'西格瑪奶蛙在花前站了一分鐘。這一次，那一分鐘沒有再來。'},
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
    '七碗花都開了。奶蛋又放了一副筷子。那副是你的。':
    '七碗花都開了。日照祠東邊的竹筒好像有話要說。'):
    '從日照祠的飯桌沿著湯匙往東走，奶蛋留了七碗土。集滿同一地區的八枚晨露，就能替一碗花澆水。'
  const plants=seeds.map(({name},i)=>{
    if(!s.visits.includes(i)&&!inBloom(s,i))return ''
    const state=inBloom(s,i)?'已開花':ripe(s,i)?'可澆水':drops(s,i)+'/8'
    return `<p>${regions[i]}　${name}　${state}</p>`
  }).join('')
  return `<div class="record"><h3>七碗春天　${n}/7</h3><p>${summary}</p>${plants}<p class="dim">每開一碗花，村莊每五分鐘多一枚蛙幣。到白河重建收取。</p></div>`
}
