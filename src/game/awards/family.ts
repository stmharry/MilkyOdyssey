import { distance, heading } from '../../engine/math.ts'
import type { Adventure } from '../adventure.ts'
import { chargeFull } from '../attacks.ts'
import type { Role } from '../roster.ts'

export const familyAwards = [
  {id:'kin-frog',group:'family',title:'飯要趁熱打',clue:'奶蛙在日照祠的早餐桌旁蓄滿力',text:'這碗飯結成一塊了。你們先退後。'},
  {id:'kin-egg',group:'family',title:'再等一下',clue:'奶蛋在村裡的河鈴旁站著不動八秒',text:'河鈴等奶蛋敲。奶蛋等河鈴先講。'},
  {id:'kin-dog',group:'family',title:'你還笑得出來',clue:'血剩一半以下，叫奶狗支援撲向敵人',text:'「我快不行了。」「汪！」牙齒全露出來了。'},
  {id:'kin-rooster',group:'family',title:'降落取消',clue:'奶雞滑翔時用長風振翅再往上飛',text:'先不要。還沒想好哪隻腳要先下去。'},
  {id:'kin-fish',group:'family',title:'落湯雞',clue:'奶魚帶奶雞在沉沒奶城潛到水下兩公尺',text:'奶雞說牠會飛。奶魚說底下也很空。'},
  {id:'kin-sigma',group:'family',title:'借過一下',clue:'西格瑪奶蛙使出停刻，趁機轉身朝後',text:'時間停了。另一邊的肩膀還在過。'},
  {id:'kin-trickster',group:'family',title:'本人留的',clue:'在奶屎的河燈旁叫牠支援，三秒內走開三公尺',text:'門口那一坨有簽名。麻煩從旁邊走。'},
  {id:'kin-veil',group:'family',title:'領口進水',clue:'奶皮子在岸上架起層雲壁，趁它還在就下水',text:'雨衣試穿到這裡，裁縫還有半截在外面。'},
  {id:'kin-mouse',group:'family',title:'有聽到就好',clue:'在村裡的旅裝舖招牌旁叫奶鼠支援',text:'老闆，錢有響喔。袋子我就拿回去了。'},
  {id:'kin-little',group:'family',title:'我也怕',clue:'奶蛋的盾還在時，叫小奶蛙支援學一遍',text:'「有我在，不用怕。」「有我在，不用怕。」'},
  {id:'kin-bean',group:'family',title:'瓦斯沒關',clue:'奶豆使出滾石，滾到一半掉頭',text:'腳已經回到家了。肚子還在路口。'},
  {id:'kin-powder',group:'family',title:'你繼續講',clue:'奶粉用牽星索落地後，原地叉腰兩秒',text:'剛才講到哪？喔，你說我脾氣很好。'},
  {id:'kin-cat',group:'family',title:'卡得剛好',clue:'奶貓爬飛霜壁，半路放開跳躍鍵三秒',text:'沒有下不來。這裡本來就是我的位子。'},
  {id:'kin-rabbit',group:'family',title:'樓上也有信',clue:'奶兔往下掉時再跳一次，落地前使出逐月步',text:'樓上那戶沒人。信夾在雲底下了。'},
  {id:'kin-soy',group:'family',title:'忘了拿湯匙',clue:'豆奶跑出百味釜的藥霧，再跑回正中央',text:'跑了這麼遠，一滴都沒灑。鍋還在原地。'},
  {id:'kin-tea',group:'family',title:'你先請',clue:'奶茶走到分身正前方，轉身跟它對看',text:'兩個都讓了一下。又擋住了。'},
  {id:'kin-bottle',group:'family',title:'再量一次',clue:'滿血又有護盾時，請奶瓶支援',text:'醫生把了兩次脈。第二次是自己的。'},
] as const

/** These are live performances. Neither a recruited role nor a cleared
 * chapter tells us what the player actually did with that character. */
export class FamilyAwards {
  private trapX=0
  private trapZ=0
  private retreat=0
  private lead?:Role
  private buddy?:Role
  private region=-1
  private cooldown=0
  private shield=0
  private health=0
  private falling=false
  private gliding=false
  private doubleJump=false
  private swung=false
  private idle=0
  private angle=0
  private outside=false
  private effect=false
  private anchorX=0
  private anchorZ=0
  private own=false
  private matched=false

  reset(){
    this.lead=undefined
    this.cooldown=Infinity
    this.shield=this.health=this.idle=this.retreat=0
    this.falling=this.gliding=this.doubleJump=this.swung=false
    this.outside=this.effect=this.own=this.matched=false
  }

  tick(g:Adventure,dt:number,earn:(id:string)=>void){
    const {party,motor:m,fight:f}=g
    const {leadId:lead,buddyId:buddy,powers}=party
    if(this.lead!==lead||this.buddy!==buddy||this.region!==g.here){
      this.reset()
      this.lead=lead
      this.buddy=buddy
      this.region=g.here
    }
    const p=m.position
    const site=g.here===0?g.village.active?.id:undefined
    // Input edges are consumed by Combat. Party.cast starts a new support
    // cooldown even on buffered casts. Sniffing and blocked underwater
    // actions cap it at 2.5 s or less. Use pre-heal HP for the doctor.
    if(this.cooldown<=dt&&party.cooldown>2.5){
      switch(buddy){
        case 'dog':
          if(!g.village.fetch?.active&&this.health>0&&this.health<=f.maxHP/2)earn('kin-dog')
          break
        case 'mouse':
          if(site==='gear')earn('kin-mouse')
          break
        case 'trickster':
          if(site==='home/trickster'){
            this.trapX=p.x
            this.trapZ=p.z
            this.retreat=3
          }
          break
        case 'little':
          if(lead==='egg'&&this.shield>0&&f.shield>0)earn('kin-little')
          break
        case 'bottle':
          if(this.health===f.maxHP&&this.shield>0)earn('kin-bottle')
          break
      }
    }
    if(this.retreat>0){
      if(Math.hypot(p.x-this.trapX,p.z-this.trapZ)>=3){
        this.retreat=0
        earn('kin-trickster')
      }else this.retreat-=dt
    }
    this.cooldown=party.cooldown
    this.shield=f.shield
    this.health=f.health

    const still=m.grounded&&!m.roll&&m.speed<.05&&!f.active&&!f.charge&&!f.flinch&&
      !powers.moving&&!party.fusion.active
    const skill=f.active==='skill'
    let matched=false
    // Story props and fusions can produce the same effects. Only follow
    // one which appeared during this lead's skill, through its expiry.
    const anchor=lead==='soy'?powers.elixir:lead==='tea'?f.lure:undefined
    const effect=lead==='sigma'?f.timeLock>0:lead==='veil'?powers.shielding:
      lead==='bean'?powers.rolling:!!anchor
    // A recast can move the same object while its previous timer is live.
    if(effect!==this.effect||anchor&&(anchor.x!==this.anchorX||anchor.z!==this.anchorZ)){
      if(anchor){this.anchorX=anchor.x;this.anchorZ=anchor.z}
      this.own=effect&&skill
      this.angle=m.facing
      this.outside=lead==='veil'&&m.grounded&&!m.wet
      this.effect=effect
    }
    switch(lead){
      case 'frog':
        matched=site==='table'&&f.charge>=chargeFull
        break
      case 'egg':
        this.idle=site==='river'&&still?this.idle+dt:0
        matched=this.idle>=8-1e-8
        break
      case 'rooster':
        matched=this.gliding&&skill&&m.velocity.y>0
        this.gliding=m.gliding
        break
      case 'fish':
        matched=g.here===3&&buddy==='rooster'&&m.diving&&p.y<=g.world.land.water-2
        break
      case 'veil':
        matched=this.own&&this.outside&&m.wet&&m.grounded
        break
      case 'sigma':
      case 'bean':
        matched=this.own&&Math.cos(m.facing-this.angle)<-.85
        break
      case 'powder':
        if(powers.swinging){
          if(skill)this.swung=true
          this.idle=0
        }else if(this.swung){
          // The swept hook can release a fraction above sloping terrain.
          // Count from first ground contact, then require an unbroken pose.
          if(!this.idle&&!m.grounded&&m.velocity.y<=0&&!m.roll&&!f.active&&!powers.moving)break
          if(!still)this.swung=false
          else this.idle+=dt
          matched=this.swung&&this.idle>=2-1e-8
        }
        break
      case 'cat':
        this.idle=powers.climb&&p.y>powers.climb.base.y+1&&!g.input.held('jump')?this.idle+dt:0
        matched=this.idle>=3-1e-8
        break
      case 'rabbit':
        if(m.grounded||m.diving)this.doubleJump=false
        else if(this.falling&&m.velocity.y>0&&!powers.moving)this.doubleJump=true
        this.falling=!m.grounded&&!m.diving&&!powers.moving&&m.coyote<=0&&m.velocity.y<0
        matched=this.doubleJump&&powers.darting&&skill
        break
      case 'soy':
        if(this.own&&anchor){
          const d=distance(p,anchor)
          if(d>4.94)this.outside=true
          matched=this.outside&&d<2
        }
        break
      case 'tea':
        if(this.own&&anchor){
          const side=heading(anchor,p)
          matched=distance(anchor,p)>1.5&&Math.cos(side-this.angle)>.85&&Math.cos(side-m.facing)<-.85
        }
        break
    }
    if(matched&&!this.matched)earn('kin-'+lead)
    this.matched=matched
  }
}
