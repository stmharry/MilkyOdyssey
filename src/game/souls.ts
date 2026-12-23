import { stature } from './stature.ts'
import { Hero } from '../art/hero.ts'
import { companionArt } from '../art/companions.ts'
import type { Actor } from '../art/contracts.ts'
import type { Role } from './roster.ts'
import type { Save } from './save.ts'

export function createActor(role:Role):Actor {
  if(role==='frog'||role==='powder')return new Hero(role==='powder')
  const actor=companionArt(role)
  actor.root.scale.setScalar(stature[role])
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
export const taller=(role:Role)=>eyes[role]*stature[role]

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
  frog:page('白河守夜人','天墜拳','托著下巴想了半天。早餐店老闆還按著吐司。','伸縮拳連打後高高躍起，震碎周圍敵人的架勢。','我在想，切一半，哪一半比較大？'),
  egg:page('第一個醒來的','朝陽盾','請奶蛋看一下門。門拆掉三年了，牠還在看。','召喚護盾吸收攻擊。和奶蛋同行，瀕死時可由牠救起一次。','……'),
  dog:page('嗅風的信差','追風嗅跡','拍證件照笑到整張糊掉。只有牙齒很清楚。','向敵人飛撲破勢。沒有敵人時嗅出埋藏的祕密、晨露與木匣。','汪。……噗。哈哈哈哈哈哈哈！'),
  rooster:page('不眠的晨星','長風振翅','每天啼完都抬著一隻腳，等山那頭回一聲。','掀起風浪。同行時在空中按住跳躍可以滑翔。','聽到了吧。山上也有一隻。'),
  fish:page('倒游的引路人','潮汐','上岸先側著眼看地板，再用肚子試一下水溫。','引來冰潮減速。同行時能在深水中潛游。','這一帶的水很乾。'),
  sigma:page('七度晨光','停刻','進門先過一邊肩膀。停住時間，想另一邊怎麼辦。','讓周遭時間緩流，趁隙發動強力反擊。','門再開大一點。牆那邊。'),
  trickster:page('泥地的藝術家','伏地香','埋好陷阱，自己蹲在旁邊當記號。','留下會引爆的陷阱，震暈並持續傷害敵人。','剛才有人插了根小旗子在我頭上。'),
  veil:page('聽牆的裁縫','層雲壁','替自己做雨衣。從領口往上縫，縫到換季。','築起防壁，擊退靠近的敵人並抵擋傷害。','樓上的，幫我看一下帽子有沒有歪。'),
  mouse:page('流沙雜貨商','聚寶袋','先招兩下手。你揮回去，牠又招兩下。','拋出一把響錢，破壞敵人架勢。同行時購物打折。','你先停，不然我沒空算錢。'),
  little:page('回聲練習生','有樣學樣','學奶蛙跨過水溝。奶蛙都到家了，腳還舉著。','模仿隊伍另一位的招式，能在兩次冷卻之間再用一次。','剛才放下來的是哪一隻？'),
  bean:page('停不下的種子','滾石','坐車也在跑。兩隻小腳剛好搆不到地。','捲起身體向前猛衝，沿路撞飛敵人。','司機說上坡了，我有加快。'),
  powder:page('一拳入雲','牽星索','把人摔出去，兩手一叉，等對方把話講完。','以長索勾住敵人或金色索環，飛身接近後重擊。','你剛剛飛過去那句，我沒聽清楚。'),
  cat:page('夜簷上的客人','踏影','盯著牆，慢慢把杯子推到桌邊。','閃到敵人背後突襲。同行時能攀上有貓爪印的峭壁。','奇怪，桌子剛才有到這裡。'),
  rabbit:page('落雪前一步','逐月步','送掛號跳過兩道牆，按了門鈴才發現人在屋裡。','急速衝刺。同行時可以在空中再跳一次，閃避更快。','不好意思，你可以出去幫我開門嗎？'),
  soy:page('熬夜的藥師','百味釜','端湯滑倒，湯一滴都沒灑。人還躺在那裡。','煉製藥霧，使敵人中毒並回復自己的生命。','可以先拿一下嗎？很燙。'),
  tea:page('倒影戲法師','空杯戲','變出分身去排隊。兩個都排在對方後面。','放出能吸引敵人攻擊的分身，取得喘息空間。','前面那個說他也是最後一個。'),
  bottle:page('深海的燈','滿溢','幫奶蛋把了兩次脈。診間好安靜。','釋出暖流，回復大量生命並獲得短暫保護。','請問我摸到的是左手還是右手？'),
}
