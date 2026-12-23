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
  egg:'誰先起床，幫我把被子蓋回去。眼睛留在外面。',
  dog:'再丟一次。這次手要放開。',
  rooster:'太陽明天自己起來。起來不用叫我。',
  trickster:'每個坑都種蔥。踩下去順便拔兩根。',
  little:'我要第一個講。後面那個才是學我的。',
  mouse:'明年帳也不要平。我買了新算盤。',
  powder:'冬天前湊齊一雙手套。左手的已經有八隻了。',
  bean:'看日落的時候，拿兩塊磚頭卡住我。',
  fish:'湯留在碗裡好嗎？河還要去看海。海已經夠鹹了。',
  veil:'麻煩從裡面開門。我在氣窗這邊。',
  bottle:'咳嗽的瓶子全拿去插花。記得先倒乾淨。',
  rabbit:'明年生日我要在家等信。拜託派別人送。',
  cat:'不給摸。你可以。先把手伸過來給我聞。',
  soy:'白河明年不用回診。我的鍋子還要煮飯。',
  tea:'茶還熱。你哪天訂的？',
  sigma:'明天，換我去敲你的門。你睡靠門一點。',
}

// Each of these conversations ends with its own handwritten slip. Several
// of the replies only make sense if this journey took the corresponding fork.
export function doorstep(s:Save,r:Kin):[string,string,string]{
  const has=(k:string)=>s.flags.includes(k)
  switch(r){
    case 'egg':return has('faucet')?
      ['家裡有七個水龍頭。一個睡著才會漏。','只有六個吧？','第七個醒了。枕頭拿去曬。']:
      ['准假了。枕頭有蓋章。','枕頭怎麼蓋章？','我坐上去。']
    case 'dog':return has('post')?
      ['汪！','我在這裡等。去撿吧。欸，我還沒丟。','汪汪汪汪汪！']:
      ['汪汪！','這根樹枝是掛號喔？簽哪一面？','汪。']
    case 'rooster':return has('r1/forhim')?
      ['山上那個，我排他星期八值班。','哪來的星期八？','小聲一點啦。他在補眠。']:
      ['我明天請假。留紙條了。','太陽看得到嗎？','貼東邊了。啊。我寫「明天」。']
    case 'trickster':return ['門口那個坑被填平了。還長了蔥。','那你要重挖嗎？','等一下。我要看誰來拔。']
    case 'little':return ['我今天都沒學你說話。','喔。','喔。']
    case 'mouse':return has('r2/shared')?
      ['你分我的三十蛙幣，全拿去買燈紙了。','一張多少？','你看。你一問價錢，我手就伸出來了。']:
      ['燈紙免費，限本人來領。','我就是本人啊。','好。請本人簽名。不要寫「本人」。']
    case 'powder':return ['你寄來的冬天我還沒拆完。','還沒融喔？','練完拳剪一片來冰敷。信封黏在手上了。幫我撕。']
    case 'bean':return ['我在坡頂坐了一個下午。','這次沒滾下去耶。','腳卡在樹根裡。你先拉左邊那隻。']
    case 'fish':return has('r6/meal')?
      ['剛剛游過橋下，看到你下巴有一粒飯。','這邊？','你不要動。我游回去看。']:
      ['我查到白河從哪裡來了。','山上？','早餐那鍋。誰沒關火？']
    case 'veil':return ['我把門縫寬了。現在兩個人可以一起進去。','那你進去了嗎？','下面進去了。']
    case 'bottle':return ['你上次那聲謝謝還在瓶子裡。','放給我聽一下。','嘴巴張開。早安也跑出來的話，麻煩接一下。']
    case 'rabbit':return has('r4/table')?
      ['你畫的餐桌送到了。我第一次送桌子。','有摺到嗎？','有。靠門那位現在坐你腿上。']:
      ['「我醒了」送達。對方在背面寫了「早安」。','幾點送的？','晚上九點。敲很久他才醒。']
    case 'cat':return ['西邊第二片瓦鬆了。你一回來就會響。','我去修。','不行。我要有時間把頭從罐子裡拔出來。']
    case 'soy':return has('r6/meal')?
      ['白河頭一次自己醒了。我停了藥，改煮粥。','煮多少？','你去通知下游帶碗。']:
      ['白河的第二帖煮好了。','這一鍋要怎麼餵？','你去上游說「啊」。看它會不會跟著做。']
    case 'tea':return s.houses[1]>0?
      ['我那個倒影從開店坐到現在，只點一杯水。','你去收杯子啊。','我一伸手，他就要跟我握手。']:
      ['橋頭那間店，我叫倒影先去排了。','那間還沒修好耶。','我知道。我去上個廁所，他也跟來了。']
    case 'sigma':return has('r6/five')?
      ['哥，你多給我的五分鐘，我都在聽你打呼。','所以你沒睡？','快睡著了。你突然停了，我得起來看。']:
      ['哥，昨天你叫了我兩次。','第一次沒聽到喔？','有。我想再聽一次。你幹嘛掀被子？']
  }
}

export function familyNotes(s:Save){
  const here=addresses.filter(h=>present(s,h.role))
  if(!here.length)return ''
  return `<div class="record"><h3>白河家書　·　河燈　${lights(s).length}/16</h3><p>每過一章就有家人回村。到燈旁找他們聊天，記下心願。</p></div>`+
    here.map(({role,place})=>`<div class="record"><h3>${names[role]}　·　${place}</h3>${lit(s,role)?
      `<p>「${wishes[role]}」</p>`:'<p class="dim">還沒寫。</p>'}</div>`).join('')
}
