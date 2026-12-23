import { Hero } from '../art/hero.ts'
import { companionArt } from '../art/companions.ts'
import type { Actor } from '../art/contracts.ts'
import type { Role } from './roster.ts'
import type { Save } from './save.ts'

export function createActor(role:Role):Actor {
  if(role==='frog'||role==='powder')return new Hero(role==='powder')
  const actor=companionArt(role)
  actor.kit?.(false)
  return actor
}

// Composition marks from each rig's standing pose, in metres above the
// terrain. Keep combs, bottle necks and ears below the top letterbox bar.
const eyes:Record<Role,number>={
  frog:1.62,egg:1.08,dog:1.51,rooster:1.69,fish:1.39,sigma:1.82,
  trickster:1.294,veil:3.05,mouse:1.275,little:1.1,bean:1.041,powder:1.59,
  cat:1.31,rabbit:1.82,soy:1.46,tea:1.421,bottle:1.39,
}
export const taller=(role:Role)=>eyes[role]

/** Bond points are shared between travelling on foot and fighting together. */
export function bondLevel(s:Save,role:Role) {
  if(!s.party.includes(role))return 0
  const value=s.bonds[role]??0
  return value>=36?5:value>=21?4:value>=10?3:value>=4?2:1
}
export function befriend(s:Save,role:Role,amount=1) {
  if(!s.party.includes(role))return false
  const level=bondLevel(s,role)
  s.bonds[role]=Math.min(100,(s.bonds[role]??0)+amount)
  return bondLevel(s,role)>level
}
export function chooseRole(s:Save,slot:'lead'|'partner',role:Role) {
  if(!s.party.includes(role)||s.party.length<2||s[slot]===role)return false
  const other=slot==='lead'?'partner':'lead'
  if(s[other]===role)s[other]=s[slot]
  s[slot]=role
  return true
}

type Sheet={epithet:string;skill:string;about:string;use:string;remark:string}
const page=(epithet:string,skill:string,about:string,use:string,remark:string):Sheet=>({epithet,skill,about,use,remark})

export const souls:Record<Role,Sheet>={
  frog:page('白河守夜人','天墜拳','每天早上負責把大家叫醒。今天例外。','伸縮拳連打後高高躍起，震碎周圍敵人的架勢。','我喜歡最後一個坐下來。這樣就能確認大家都在。'),
  egg:page('第一個醒來的','朝陽盾','第一份工作是看住早餐。第二份工作是看住你。','召喚護盾吸收攻擊。和奶蛋同行，瀕死時可由牠救起一次。','我一直都在。你睡得很熟，還翻了一次面。'),
  dog:page('嗅風的信差','追風嗅跡','有一百七十三種叫聲。只有一種意思是汪。','向敵人飛撲破勢。沒有敵人時嗅出埋藏的祕密、晨露與木匣。','汪。　〔這是「我等到你了」的意思。〕'),
  rooster:page('不眠的晨星','長風振翅','牠睡過頭的日子，太陽會晚到八分鐘。','掀起風浪。同行時在空中按住跳躍可以滑翔。','我試過不打鳴。第二天的太陽敲了我家的門。'),
  fish:page('倒游的引路人','潮汐','水流記得的每件事，牠都能逆著讀一遍。','引來冰潮減速。同行時能在深水中潛游。','海很大。但家裡的湯，總是正好裝滿一碗。'),
  sigma:page('七度晨光','停刻','藏起名字的人，一直在等有人把它唸對。','讓周遭時間緩流，趁隙發動強力反擊。','明天見。這一次，我只說一次。'),
  trickster:page('泥地的藝術家','伏地香','堅持在每一個坑旁邊留下藝術家的署名。','留下會引爆的陷阱，震暈並持續傷害敵人。','我的作品很難保存。所幸大家的記性很好。'),
  veil:page('聽牆的裁縫','層雲壁','全村的圍巾都出自牠手。自己那條，去年冬天才繞完第一圈。','築起防壁，擊退靠近的敵人並抵擋傷害。','牆有兩面。總有一面能替你擋雨。'),
  mouse:page('流沙雜貨商','聚寶袋','從來不忘記誰欠了誰的錢，偶爾會裝作忘記。','拋出一把響錢，破壞敵人架勢。同行時購物打折。','我送你的那些東西，全都記在帳上。帳名叫禮物。'),
  little:page('回聲練習生','有樣學樣','學會的第一句話是別學我。','模仿隊伍另一位的招式，能在兩次冷卻之間再用一次。','你怎麼知道哪一個是我？我知道你一定知道。'),
  bean:page('停不下的種子','滾石','下坡時常常比自己的聲音還要快。','捲起身體向前猛衝，沿路撞飛敵人。','每次停下來，腳底都會長出小小的根。'),
  powder:page('一拳入雲','牽星索','在風沙裡練習出拳。沙丘是非常有耐心的對手。','以長索勾住敵人或金色索環，飛身接近後重擊。','你寄來的冬天漏了一點。入夜以後才看得見。'),
  cat:page('夜簷上的客人','踏影','所有人都以為牠不在。牠通常在屋頂。','閃到敵人背後突襲。同行時能攀上有貓爪印的峭壁。','桌下那隻手是你的吧？我只是剛好把頭放在那裡。'),
  rabbit:page('落雪前一步','逐月步','送信只走直線。偶爾經過天空。','急速衝刺。同行時可以在空中再跳一次，閃避更快。','最早送到的那封信，是我寫給自己的生日卡。'),
  soy:page('熬夜的藥師','百味釜','能從一鍋水裡嚐出七種昨天。','煉製藥霧，使敵人中毒並回復自己的生命。','藥方的最後一行是慢慢喝。那也是我最難做到的一行。'),
  tea:page('倒影戲法師','空杯戲','茶涼以前，總能讓屋裡多出一個人。','放出能吸引敵人攻擊的分身，取得喘息空間。','倒影總是先喝完。它知道杯子裡其實沒有茶。'),
  bottle:page('深海的燈','滿溢','把治好的每一聲咳嗽都封進了玻璃裡。','釋出暖流，回復大量生命並獲得短暫保護。','透明不是空的。裡面還有你剛才對我說的那句謝謝。'),
}
