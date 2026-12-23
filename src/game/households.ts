import type { Save } from './save.ts'
import { chapters,names,type Role } from './roster.ts'

export type Kin=Exclude<Role,'frog'>
export interface Address {role:Kin;x:number;z:number;place:string;color:number}

// The little stands stay put even if their owners come along on a walk.
// Guests arrive by chapter in this journey, independently of the NG+ album.
export const addresses:Address[]=[
  {role:'egg',x:-1.44,z:16.52,place:'橋南坡上',color:0xffc855},
  {role:'dog',x:-9.06,z:13.41,place:'陶罐小徑',color:0xfca05d},
  {role:'rooster',x:-2.55,z:28.14,place:'風起坡',color:0xff6549},
  {role:'trickster',x:-21.74,z:-7.34,place:'河鈴以西',color:0x95d679},
  {role:'little',x:-9.07,z:21.62,place:'竹窗東邊',color:0xfa8eaa},
  {role:'mouse',x:-3.22,z:-13.49,place:'旅裝舖',color:0xefb448},
  {role:'powder',x:-31.52,z:-26.26,place:'道場後坡',color:0xff8eae},
  {role:'bean',x:-7.45,z:28.01,place:'風起坡西邊',color:0x87d682},
  {role:'fish',x:5.35,z:15.59,place:'橋東坡下',color:0x67d1dd},
  {role:'veil',x:-11.44,z:-13.4,place:'紅簷後巷',color:0xd1abff},
  {role:'bottle',x:12.2,z:23.33,place:'日照祠前',color:0x71dcca},
  {role:'rabbit',x:13.14,z:-32.43,place:'山門驛道',color:0xe7e5ff},
  {role:'cat',x:3.85,z:-15.49,place:'金瓦簷下',color:0x83b0ef},
  {role:'soy',x:-29.45,z:-9.4,place:'上游藥圃',color:0xb3d25b},
  {role:'tea',x:2.1,z:-9.56,place:'橋頭食堂',color:0xef9169},
  {role:'sigma',x:5.23,z:23.83,place:'風起坡東邊',color:0xffce70},
]

export const present=(s:Save,role:Kin)=>s.party.includes(role)&&
  s.flags.includes('chapter'+chapters.findIndex(c=>c.includes(role)))&&
  (role!=='sigma'||s.flags.includes('r6/meal'))
export const lit=(s:Save,role:Kin)=>s.found.includes('wish/'+role)
export const lights=(s:Save)=>addresses.filter(h=>present(s,h.role)&&lit(s,h.role))
export const unlit=(s:Save)=>addresses.filter(h=>present(s,h.role)&&!lit(s,h.role))

export const wishes:Record<Kin,string>={
  egg:'誰先起床，誰就把被子蓋回去。',
  dog:'再丟一次。我一定撿得回來。',
  rooster:'明天太陽可不可以自己起來？',
  trickster:'願每一個坑底下都有春天。',
  little:'我要有一句跟別人不一樣的話。',
  mouse:'希望明年的帳，也對不起來。',
  powder:'入冬以前，把家裡的手套湊成雙。',
  bean:'今天想在同一個地方看完日落。',
  fish:'請把湯留在碗裡。河要去看海。',
  veil:'願每一扇門都有人從裡頭開。',
  bottle:'願所有裝咳嗽的瓶子都拿來插花。',
  rabbit:'希望明年生日，能在家等信。',
  cat:'願全村都知道我不喜歡被摸。除了你。',
  soy:'白河，明年不用回診。',
  tea:'讓遲到的人也喝得到熱茶。',
  sigma:'明天，換我去敲你的門。',
}

// Each of these conversations ends with its own handwritten slip. Several
// of the replies only make sense if this journey took the corresponding fork.
export function doorstep(s:Save,r:Kin):[string,string,string]{
  const has=(k:string)=>s.flags.includes(k)
  switch(r){
    case 'egg':return has('faucet')?
      ['我查過了。我們家一共七個水龍頭。','我記得只有六個。','第七個是你。現在不用關了。']:
      ['你的假單批下來了。','誰批的？','枕頭。它蓋了一個很深的章。']
    case 'dog':return has('post')?
      ['汪。','我在這裡等你。你去撿吧。','汪！']:
      ['汪汪。','這根樹枝是掛號信？','汪。']
    case 'rooster':return has('r1/forhim')?
      ['我把山上的那位也寫進了輪值表。','他負責哪一天？','星期八。我想讓他睡久一點。']:
      ['明天我請假。','那太陽怎麼辦？','我留了紙條。在牠東邊。']
    case 'trickster':return ['有個人把我的新作品填平了。','哪一件？','門口那個。今天早上，長出一棵蔥。']
    case 'little':return ['我今天忍住了，一整天都沒學你說話。','真了不起。','真了不……真難。']
    case 'mouse':return has('r2/shared')?
      ['我把你分給我的三十蛙幣拿去買了燈紙。','一盞多少錢？','別問。你一問，我就得跟你收錢了。']:
      ['燈紙今天免費。','有什麼條件？','得親自回來領。你合格了。']
    case 'powder':return ['你寄來的冬天，我一直沒拆完。','不會融掉嗎？','剩下的那一點，每次練完拳，剛好夠敷手。']
    case 'bean':return ['我在坡頂坐了一個下午。','進步了。','你能不能幫我把腳底的樹根拔一下？']
    case 'fish':return has('r6/meal')?
      ['我剛才游過橋底，看見你的臉了。','看得清楚嗎？','很清楚。下巴有一粒飯。']:
      ['河從哪裡來的，我查清楚了。','山上？','是一碗忘了關火的早晨。']
    case 'veil':return ['我把大門縫寬了一點。','是誰長胖了？','兩個人同時回來，也可以同時進門。']
    case 'bottle':return ['上次你說的那聲謝謝，現在還聽得見。','能借我聽聽嗎？','好。瓶口朝下，別把早安也倒出來。']
    case 'rabbit':return has('r4/table')?
      ['你畫的那張餐桌，我還是第一次送。','弄皺了嗎？','沒有。摺起來以後，大家離得更近了。']:
      ['我把寫著「我醒了」的明信片送到了。','有人簽收嗎？','有人在背面補了兩個字。早安。']
    case 'cat':return ['西邊第二片瓦，會響。','要我修好嗎？','不用。你回來的時候，我喜歡先知道。']
    case 'soy':return has('r6/meal')?
      ['今天早上，白河第一次自己醒了。','藥還要喝嗎？','不用了。我改煮粥。分量一時還沒調過來。']:
      ['這是白河的第二帖。','這麼大一鍋，怎麼餵？','你能不能請上游張一下嘴？']
    case 'tea':return s.houses[1]>0?
      ['食堂裡多了一位老客人。','誰？','我的倒影。從開張坐到現在，才點了一杯水。']:
      ['我在橋頭等一間店開門。','那裡還沒整修好。','沒關係。我的倒影已經替我排隊了。']
    case 'sigma':return has('r6/five')?
      ['你多給我的五分鐘，我用掉了。','睡得好嗎？','沒睡。我聽你在隔壁打呼。整整五分鐘。']:
      ['哥，你昨天叫了我兩次。','第一次沒聽見？','聽見了。我想再聽一次。']
  }
}

export function familyNotes(s:Save){
  const here=addresses.filter(h=>present(s,h.role))
  if(!here.length)return ''
  return `<div class="record"><h3>白河家書　·　河燈　${lights(s).length}/16</h3><p>每過一章，村裡就多幾盞紙燈。到燈旁和家人說說話，替他們寫下心願。</p></div>`+
    here.map(({role,place})=>`<div class="record"><h3>${names[role]}　·　${place}</h3>${lit(s,role)?
      `<p>「${wishes[role]}」</p>`:'<p class="dim">燈紙還是空白的。</p>'}</div>`).join('')
}
