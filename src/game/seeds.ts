import {t} from '../i18n/family.ts'
import {live} from '../i18n/core.ts'
import type {Save} from './save.ts'
import {present} from './households.ts'
import {regions} from './roster.ts'

// The names of the pots belong to this story. Indices are the same
// region numbers the original dewdrops used, including old journeys.
export const seeds=live(()=>[
  {name:t('riceFlower'),role:'dog',before:t('riceStool'),color:0xf9ab3d,letter:t('riceLetter')},
  {name:t('sleepCap'),role:'rooster',before:t('sleepSun'),color:0xd4604e,letter:t('sleepLetter')},
  {name:t('sunPalm'),role:'powder',before:t('sunPrint'),color:0xf78192,letter:t('sunLetter')},
  {name:t('tideTwig'),role:'fish',before:t('tideCloth'),color:0xff8f61,letter:t('tideLetter')},
  {name:t('snowBell'),role:'rabbit',before:t('snowAddress'),color:0xb4ecff,letter:t('snowLetter')},
  {name:t('pulseVine'),role:'soy',before:t('pulseBeat'),color:0xc08ef2,letter:t('pulseLetter')},
  {name:t('dawnLotus'),role:'sigma',before:t('dawnShadow'),color:0xffcf68,letter:t('dawnLetter')},
] as const)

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
    t('gardenMeal'):
    t('gardenSong')):
    t('gardenStart')
  const plants=seeds.map(({name},i)=>{
    if(!s.visits.includes(i)&&!inBloom(s,i))return ''
    const state=inBloom(s,i)?t('inBloom'):ripe(s,i)?t('canWater'):drops(s,i)+'/8'
    return `<p>${regions[i]}　${name}　${state}</p>`
  }).join('')
  return `<div class="record"><h3>${t('gardenTitle',{n})}</h3><p>${summary}</p>${plants}<p class="dim">${t('gardenIncome')}</p></div>`
}
