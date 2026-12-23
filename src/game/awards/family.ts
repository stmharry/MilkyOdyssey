import { t } from '../../i18n/honours.ts'
import { distance, heading } from '../../engine/math.ts'
import type { Adventure } from '../adventure.ts'
import { chargeFull } from '../attacks.ts'
import type { Role } from '../roster.ts'

export const familyAwards = [
  {id:'kin-frog',group:'family',
    get title(){return t('kinFrogTitle')},
    get clue(){return t('kinFrogClue')},
    get text(){return t('kinFrogText')}},
  {id:'kin-egg',group:'family',
    get title(){return t('kinEggTitle')},
    get clue(){return t('kinEggClue')},
    get text(){return t('kinEggText')}},
  {id:'kin-dog',group:'family',
    get title(){return t('kinDogTitle')},
    get clue(){return t('kinDogClue')},
    get text(){return t('kinDogText')}},
  {id:'kin-rooster',group:'family',
    get title(){return t('kinRoosterTitle')},
    get clue(){return t('kinRoosterClue')},
    get text(){return t('kinRoosterText')}},
  {id:'kin-fish',group:'family',
    get title(){return t('kinFishTitle')},
    get clue(){return t('kinFishClue')},
    get text(){return t('kinFishText')}},
  {id:'kin-sigma',group:'family',
    get title(){return t('kinSigmaTitle')},
    get clue(){return t('kinSigmaClue')},
    get text(){return t('kinSigmaText')}},
  {id:'kin-trickster',group:'family',
    get title(){return t('kinTricksterTitle')},
    get clue(){return t('kinTricksterClue')},
    get text(){return t('kinTricksterText')}},
  {id:'kin-veil',group:'family',
    get title(){return t('kinVeilTitle')},
    get clue(){return t('kinVeilClue')},
    get text(){return t('kinVeilText')}},
  {id:'kin-mouse',group:'family',
    get title(){return t('kinMouseTitle')},
    get clue(){return t('kinMouseClue')},
    get text(){return t('kinMouseText')}},
  {id:'kin-little',group:'family',
    get title(){return t('kinLittleTitle')},
    get clue(){return t('kinLittleClue')},
    get text(){return t('kinLittleText')}},
  {id:'kin-bean',group:'family',
    get title(){return t('kinBeanTitle')},
    get clue(){return t('kinBeanClue')},
    get text(){return t('kinBeanText')}},
  {id:'kin-powder',group:'family',
    get title(){return t('kinPowderTitle')},
    get clue(){return t('kinPowderClue')},
    get text(){return t('kinPowderText')}},
  {id:'kin-cat',group:'family',
    get title(){return t('kinCatTitle')},
    get clue(){return t('kinCatClue')},
    get text(){return t('kinCatText')}},
  {id:'kin-rabbit',group:'family',
    get title(){return t('kinRabbitTitle')},
    get clue(){return t('kinRabbitClue')},
    get text(){return t('kinRabbitText')}},
  {id:'kin-soy',group:'family',
    get title(){return t('kinSoyTitle')},
    get clue(){return t('kinSoyClue')},
    get text(){return t('kinSoyText')}},
  {id:'kin-tea',group:'family',
    get title(){return t('kinTeaTitle')},
    get clue(){return t('kinTeaClue')},
    get text(){return t('kinTeaText')}},
  {id:'kin-bottle',group:'family',
    get title(){return t('kinBottleTitle')},
    get clue(){return t('kinBottleClue')},
    get text(){return t('kinBottleText')}},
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
