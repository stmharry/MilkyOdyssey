import { familyAwards } from './family.ts'
import { fightAwards } from './fight.ts'
import { photoAwards } from './photo.ts'
import { keys,record } from '../trial.ts'
import type { Save } from '../save.ts'

type Award={
  id:string;group:'family'|'field'|'fight'|'home'|'play'
  title:string;clue:string;text:string;secret?:boolean
}

export const awards:readonly Award[]=[
  {id:'play-before',group:'play',secret:true,title:'還沒開始就玩起來了',clue:'標題畫面那位好像站得有點累。讓他走兩步，再耍個帥。',text:'「可以開始了嗎？」「我剛剛那場算輸喔？」'},
  {id:'play-map',group:'play',title:'我再確認一下',clue:'看過地圖後留在原地，再打開兩次。',text:'紅點還在那裡。紅點就是你。'},
  {id:'play-gravity',group:'play',title:'等一下再摔',clue:'從空中往下掉時打開手札。',text:'地板在下面等你按繼續。'},
  {id:'play-float',group:'play',secret:true,title:'這裡有路嗎',clue:'在水面下攤開一張紙。',text:'藍色那一塊是水。剩下的也是。'},
  {id:'play-repeat',group:'play',title:'按錯了嗎',clue:'在旅裝舖試著卸下一件旅裝，馬上把它穿回去。',text:'脫下來的時候覺得穿起來比較好看。'},
  {id:'play-dinner',group:'play',title:'吃飯了',clue:'在風鈴架上，手動把同一個已取得的音敲三下。',text:'沒有人來。再敲就要自己煮了。'},
  {id:'play-reverse',group:'play',secret:true,title:'散會',clue:'有七個音以後，親手把風鈴從右往左掃一遍。',text:'才剛坐好。椅子可以搬回去了。'},
  ...photoAwards,...familyAwards,...fightAwards,
  {id:'field-bridge',group:'field',title:'有橋耶',clue:'貼著白河橋的側面，在水裡走過整條河。',text:'從這邊看得很清楚。橋蓋得很好。'},
  {id:'field-rinse',group:'field',title:'洗第二次',clue:'跳進水裡，馬上再跳一次，還是落在水裡。',text:'先泡水。拿起來看看。再泡水。'},
  {id:'field-edge',group:'field',title:'這邊沒有',clue:'一直走到霧裡的山徑盡頭。',text:'「另一頭呢？」「我從另一頭過來的。」'},
  {id:'field-turn',group:'field',secret:true,title:'我看一下後面',clue:'站在白河橋正中間，原地把鏡頭轉一整圈。',text:'你剛剛背對的地方，現在又背對了。'},
  {id:'field-return',group:'field',title:'東西忘在空中',clue:'起跳後往前飛出兩公尺，落回起跳的地方。',text:'沒拿到。再上去一次。'},
  {id:'field-guest',group:'field',title:'算人頭的',clue:'替奶屎辦個展，讓綠圈收到第一位觀眾。',text:'一位。含入場的兩隻腳。'},
  {id:'field-eight',group:'field',title:'八分鐘很快',clue:'回迷霧森林，把八分鐘都送到。',text:'太快了。早餐店的鐵門才拉到膝蓋。'},
  {id:'field-mail',group:'field',title:'限時專牛',clue:'在凝乳雪山寄出一封給山上那位的信。',text:'「請問有掛號嗎？」「有，牠脖子上有掛。」'},
  {id:'field-late',group:'field',secret:true,title:'明天再來',clue:'在神域裡，試一次一個人站兩個地方。',text:'你到了。你沒到。兩張簽到表都有道理。'},
  {id:'home-stick',group:'home',title:'輪到我撿了',clue:'去白河邊找奶狗，看牠要你怎麼玩樹枝。',text:'牠坐好了。換你去。'},
  {id:'home-scent',group:'home',title:'信收到了',clue:'在奶蛙村挖出三個藏信的陶罐。',text:'內容都一樣。正面寫字，背面有味道。'},
  {id:'home-bloom',group:'home',title:'多長了一個',clue:'種完七畦，再去看花圃中間。',text:'買了七個花盆。現在有個碗不能用了。'},
  {id:'home-supper',group:'home',title:'椅子剛好',clue:'在村裡把十六盞河燈全都點亮。',text:'大家都坐下來了。你先站一下。'},
  {id:'home-camera',group:'home',title:'等等我也要拍',clue:'用三腳架集滿七枚郵戳。',text:'架好相機，跑回去，才發現沒按。'},
  {id:'home-flute',group:'home',title:'你們有聽到嗎',clue:'從七位守護者手上各帶一個音回來。',text:'全村都聽到了。最後一個有點大聲。'},
  {id:'home-paper',group:'home',title:'這張也要留',clue:'收好七個地方的二十一段回憶。',text:'背面還能寫。'},
  {id:'home-seat',group:'home',title:'自己加一副',clue:'把桌邊最後一個位子留給山上的他，吃完早飯。',text:'「這是我的筷子。」「也是我的。」'},
  {id:'home-again',group:'home',secret:true,title:'又睡過頭了',clue:'吃完早飯，再過一次那個早上。',text:'「早。」「你昨天有講過了。」'},
]

export const stamps=new Map(awards.map(a=>[a.id,a]))

// Only things recorded by the game, never a guess based on chapter number.
// In particular, no portrait proves which way a subject was facing.
export function recorded(s:Save,earn:(id:string)=>void){
  const flags=s.flags,found=new Set(s.found)
  if(flags.includes('r1/sprung'))earn('field-guest')
  if(flags.includes('r1/dawn-reply'))earn('field-eight')
  if(flags.includes('r4/post'))earn('field-mail')
  if(flags.includes('r6/missed'))earn('field-late')
  if(flags.includes('twigBack'))earn('home-stick')
  if([0,1,2].every(i=>found.has('nose0/'+i)))earn('home-scent')
  if(found.has('garden/eighth'))earn('home-bloom')
  if(flags.includes('allLights'))earn('home-supper')
  if(found.has('photo/set'))earn('home-camera')
  if(keys.every(i=>record(s,i)>0))earn('home-flute')
  if(keys.every(i=>[0,1,2].every(j=>found.has('memory'+i+'/'+j))))earn('home-paper')
  if(flags.includes('r6/meal'))earn('home-seat')
  if(s.run>1)earn('home-again')
}
