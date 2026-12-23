import { strict as assert } from 'node:assert'
import test, { before, type TestContext } from 'node:test'
import { Vector3 } from 'three'
import { Collision, initPhysics, Motor } from '../src/engine/physics.ts'
import type { Adventure } from '../src/game/adventure.ts'
import { blows, chargeFull, type Blow } from '../src/game/attacks.ts'
import { familyAwards, FamilyAwards } from '../src/game/awards/family.ts'
import { ascend, holds } from '../src/game/climb.ts'
import { Powers } from '../src/game/powers.ts'
import { roles, type Role } from '../src/game/roster.ts'
import { region as city } from '../src/world/regions/region-3.ts'
import { region as snow } from '../src/world/regions/region-4.ts'
import { village, type Land } from '../src/world/valley.ts'

const dt=1/60
const contact=Math.ceil(blows.skill.contact/dt)
const flat={...village,spawn:{x:0,z:0},floor:()=>1}
const noop=()=>{}
before(async()=>{await initPhysics()})

// Run the real movement clock and ability paths without creating a display.
// The fixture supplies Combat's post-step state at windup, contact and recovery.
function scene(t:TestContext,lead:Role,buddy?:Role,land:Land=flat){
  const physics=new Collision(land,[])
  t.after(()=>physics.dispose())
  const motor=new Motor(physics,noop)
  const drive={x:0,z:0,jump:false,jumpHeld:false,dodge:false,speed:6.32,
    canGlide:lead==='rooster',doubleJump:lead==='rabbit'}
  const fight={health:100,maxHP:100,shield:0,charge:0,timeLock:0,immune:0,foes:[],
    active:undefined as Blow|undefined,lure:undefined as Vector3|undefined}
  const party={leadId:lead,buddyId:buddy,cooldown:0,fusion:{active:false},
    has:(r:Role)=>party.leadId===r||party.buddyId===r}
  const game={party,motor,fight,here:land.id,world:{land},village:{active:{id:''}},
    effects:{burst:noop},audio:{play:noop},camera:{reset:noop},display:{scene:{add:noop}},
    input:{held:()=>drive.jumpHeld,pressed:()=>false}}
  const g=game as unknown as Adventure
  const powers=g.party.powers=new Powers(g.party)
  Object.assign(party,{g})
  const awards=new FamilyAwards(),earned:string[]=[]
  const tick=(frames=1)=>{
    for(let i=0;i<frames;i++)awards.tick(g,dt,id=>earned.push(id))
  }
  const move=(frames=1)=>{
    for(let i=0;i<frames;i++){
      if(!powers.move(dt,drive.x,drive.z))motor.update(dt,drive)
      drive.jump=false
      tick()
    }
  }
  const support=(cooldown=7.8)=>{
    party.cooldown=0;tick()
    party.cooldown=cooldown;tick(3)
  }
  const none=()=>assert.deepEqual(earned,[])
  const only=(id:Role)=>assert.deepEqual(earned,['kin-'+id])
  tick()
  return {game,g,m:motor,f:fight,party,powers,drive,tick,move,support,none,only,awards}
}

test('one short family card per role in roster order',()=>{
  assert.deepEqual(familyAwards.map(a=>a.id),roles.map(r=>'kin-'+r))
  for(const a of familyAwards){
    assert.equal(a.group,'family')
    assert.ok(a.title.length>=3&&a.title.length<=8&&a.clue.length<=24&&a.text.length<=32,a.id)
  }
})

test('a full charge beside breakfast, not a nearby heavy attack',t=>{
  const s=scene(t,'frog')
  s.f.charge=chargeFull;s.tick()
  s.game.village.active.id='table'
  s.f.charge=chargeFull-dt;s.tick();s.none()
  s.f.charge=chargeFull;s.tick(40);s.only('frog')
})

test('the river bell needs eight uninterrupted seconds of egg',t=>{
  const s=scene(t,'egg')
  s.game.village.active.id='river'
  s.tick(479);s.none()
  s.m.velocity.x=1;s.tick();s.m.velocity.x=0
  s.tick(479);s.none()
  s.awards.reset();s.tick(479);s.none()
  s.tick(61);s.only('egg')
})

test('dog must actually lunge at half health or below, not sniff or inherit cooldown',t=>{
  const s=scene(t,'frog','dog')
  s.f.health=51;s.support()
  s.f.health=50;s.support(2.5)
  s.awards.reset();s.party.cooldown=6;s.tick(2);s.none()
  s.support(4.8);s.only('dog')
})

test('support must happen at the right sign or family lamp',t=>{
  for(const [role,site] of [['mouse','gear'],['trickster','home/trickster']] as const){
    const s=scene(t,'frog',role)
    s.game.village.active.id='home/mouse';s.support()
    s.game.village.active.id=site;s.tick(8);s.support(.35);s.none()
    s.support()
    if(role==='trickster'){
      s.tick(181);s.m.position.x=3;s.tick();s.none()
      s.support();s.drive.x=1;s.move(26);s.none()
      s.move(20)
    }
    s.only(role)
  }
})

test('an existing egg shield gets imitated, never the first one',t=>{
  const s=scene(t,'egg','little')
  s.f.shield=3.8;s.party.cooldown=8;s.tick();s.none()
  s.party.leadId='veil';s.support();s.none()
  s.party.leadId='egg';s.support();s.only('little')
})

test('the second opinion requires full HP before the heal and a shield',t=>{
  const s=scene(t,'egg','bottle')
  s.support()
  s.f.shield=3;s.f.health=99;s.party.cooldown=0;s.tick()
  s.f.health=100;s.party.cooldown=7;s.tick();s.none()
  s.support();s.only('bottle')
})

test('a held jump leaves time to cast Long Wind and regain altitude',t=>{
  const s=scene(t,'rooster')
  s.drive.jump=s.drive.jumpHeld=true;s.move(35)
  assert.ok(s.m.gliding)
  s.f.active='skill';s.move(contact)
  assert.ok(s.m.gliding);s.none()
  s.m.velocity.y=6.5;s.move(3);s.only('rooster')
})

test('the pearl bed is deep enough for the chicken, even after collecting the pearl',t=>{
  const s=scene(t,'fish','rooster',city.land)
  const [x,z]=city.points.deep1
  s.m.reset({x,z});assert.ok(s.m.plunge())
  s.move(10);s.none()
  s.move(60);s.only('fish')
})

test('the clock must still be stopped when the shoulders finish turning',t=>{
  const s=scene(t,'sigma')
  s.f.active='skill';s.f.timeLock=2.04;s.tick()
  s.f.active=undefined;s.m.facing+=Math.PI/2;s.tick()
  s.f.timeLock=0;s.m.facing+=Math.PI/2;s.tick();s.none()
  s.f.active='skill';s.f.timeLock=2.04;s.tick()
  s.f.active=undefined;s.m.facing-=Math.PI;s.tick(30);s.only('sigma')
})

test('the raincoat has to start dry and stay up until wading',t=>{
  const s=scene(t,'veil')
  s.f.active='skill';s.m.wet=true;s.powers.wall(0);s.tick()
  s.powers.clear();s.tick();s.m.wet=false;s.powers.wall(0);s.tick()
  s.f.active=undefined;s.none()
  s.m.wet=true;s.tick(12);s.only('veil')
})

test('steering can turn a standard bean roll around before it expires',t=>{
  const s=scene(t,'bean')
  s.f.active='skill';s.powers.roll(s.m.facing,1);s.move()
  s.f.active=undefined;s.move(15);s.none()
  s.drive.z=1;s.move(35)
  assert.ok(s.powers.rolling);s.only('bean')
})

test('a six-metre tether lands in time for two seconds with hands on hips',t=>{
  const s=scene(t,'powder')
  s.tick(125);s.none()
  s.f.active='skill';s.powers.hook(new Vector3(0,1,-6.62),1);s.move()
  s.f.active=undefined
  for(let i=0;i<60&&s.powers.swinging;i++)s.move()
  assert.ok(!s.powers.swinging&&s.m.grounded)
  s.move(118);s.none()
  s.move(20);s.only('powder')
})

test('powder gets the full pose after a hook releases just above a slope',t=>{
  const s=scene(t,'powder','frog',village)
  s.m.reset({x:0,z:27})
  s.f.active='skill';s.powers.hook(new Vector3(0,0,27-6.62),1);s.move()
  s.f.active=undefined
  for(let i=0;i<60&&s.powers.swinging;i++)s.move()
  assert.ok(!s.powers.swinging)
  s.move(2);assert.ok(s.m.grounded)
  s.move(115);s.none()
  s.move(6);s.only('powder')
})

test('a cat can stop on the actual ice wall, waiting at the foot does nothing',t=>{
  const s=scene(t,'cat',undefined,snow.land)
  const at=(id:string)=>{
    const [x,z]=snow.points[id]
    return new Vector3(x,snow.land.floor(x,z),z)
  }
  s.powers.climb=ascend(s.g,holds(snow.land,at('foot'),at('peak')),noop)
  s.move(181);s.none()
  s.drive.jumpHeld=true;s.move(80)
  s.drive.jumpHeld=false;s.move(179);s.none()
  s.move(4);s.only('cat')
})

test('rabbit must jump again on descent and still be airborne at dash contact',t=>{
  for(const twice of [false,true]){
    const s=scene(t,'rabbit')
    s.drive.jump=true;s.move(24)
    assert.ok(s.m.velocity.y<0)
    s.drive.jump=twice;s.move()
    s.f.active='skill';s.move(contact-1);s.none()
    s.powers.dash(s.m.facing,1,false);s.move()
    if(twice)s.only('rabbit')
    else s.none()
  }
})

test('leave and revisit the same brew before expiry, ignoring the public vat',t=>{
  const s=scene(t,'soy')
  const p=s.m.position
  s.powers.brew(p,5.22,5.18);s.tick()
  p.x=6;s.tick();p.x=0;s.tick();s.none()
  s.powers.clear();s.tick()
  s.f.active='skill';s.powers.brew(p,4.94);s.tick()
  s.f.active=undefined
  s.drive.x=1;s.move(60);assert.ok(p.x>4.94);s.none()
  s.drive.x=-1;s.move(55);s.only('soy')
})

test('casting a fresh brew after walking out does not count as coming back',t=>{
  const s=scene(t,'soy')
  s.f.active='skill';s.powers.brew(s.m.position,6);s.tick()
  s.f.active=undefined;s.m.position.z=6;s.tick()
  s.f.active='skill';s.powers.brew(s.m.position,6);s.tick();s.none()
})

test('tea must face its own double from the front, not a fusion echo',t=>{
  const s=scene(t,'tea')
  s.f.lure=s.m.position.clone();s.tick()
  s.m.position.z=-3;s.m.facing=0;s.tick();s.none()
  s.f.lure=undefined;s.tick()
  s.f.active='skill';s.f.lure=s.m.position.clone();s.tick()
  s.f.active=undefined;s.m.position.z-=3;s.tick()
  s.m.position.z+=6;s.tick();s.none()
  s.m.facing=Math.PI;s.tick(20);s.only('tea')
})
