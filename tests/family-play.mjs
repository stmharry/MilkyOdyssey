// Run with CHECKPOINTS from voyage.mjs, a dev server and LOGIC_ONLY=1.
// Only spawn positions are shortcuts. All awards must come through simulate.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { withGame } from './harness.mjs'
import { controls } from './overland.mjs'

const save=JSON.parse(readFileSync(join(process.env.CHECKPOINTS||'.','after-home.json'),'utf8'))
assert.ok(save.flags.includes('r6/meal')&&save.party.length===17)
assert.ok(!save.found.some(id=>id.startsWith('award/kin-')),'Use a checkpoint without family awards')

await withGame(async page=>{
  await page.evaluate(controls)
  await page.locator('.begin').tap()
  const result=await page.evaluate(async()=>{
    const g=game,f=g.fight,p=g.party,h=g.input
    const {point,tick,check,hold,press,use}=v
    const kin=()=>g.saveData.found.filter(id=>id.startsWith('award/kin-'))
    const won=[]
    const start=(lead,buddy='frog',at=g.world.land.spawn)=>{
      g.command('return')
      p.select('lead',lead)
      p.select('partner',buddy)
      g.motor.reset(point(at))
      p.place()
      g.camera.reset(0)
      tick(2)
      check(p.leadId===lead&&p.buddyId===buddy,'Formation '+lead+' / '+buddy)
      if(typeof at==='string')check(g.village.active?.id===at,'Expected '+at)
    }
    const run=(z,n)=>{
      h.z=z;tick(n);v.stop()
    }
    const pending=()=>check(kin().length===won.length,'Premature '+kin().at(-1))
    const expect=role=>{
      const key='award/kin-'+role
      check(kin().length===won.length+1&&kin().at(-1)===key,'Expected '+key+' after '+won.join(','))
      won.push(role)
    }

    start('frog','egg',point('table',0,2))
    check(g.village.active?.id==='table','Breakfast')
    hold('attack');tick(55);pending()
    tick(30);hold('attack',false);expect('frog')

    start('egg','frog','river')
    tick(470);pending()
    tick(20);expect('egg')

    start('frog','mouse','gear')
    pending();press('partner');expect('mouse')

    start('frog','trickster','home/trickster')
    press('partner');pending()
    run(1,55);expect('trickster')

    for(const buddy of ['little','bottle']){
      start('egg',buddy)
      press('skill',42);check(f.shield>0&&f.health===f.maxHP,'Egg shield')
      pending();press('partner');expect(buddy)
    }

    start('rooster')
    hold('jump');tick(36);check(g.motor.gliding,'Gliding')
    pending();press('skill',19);hold('jump',false)
    check(g.motor.velocity.y>0,'Second lift');expect('rooster')

    start('rabbit')
    press('jump',24);check(g.motor.velocity.y<0,'Falling')
    press('jump');check(g.motor.velocity.y>0,'Second leap')
    pending();press('skill',19)
    check(p.powers.darting&&!g.motor.grounded,'Air dash');expect('rabbit')

    // Sloped terrain can leave the tether just above the ground at release.
    start('powder','frog',[0,27])
    press('skill',24);check(p.powers.swinging,'Hook extended')
    tick(110);pending()
    tick(90);expect('powder')

    start('sigma')
    press('skill',45);check(f.timeLock>0,'Time stopped')
    pending();run(1,20);expect('sigma')

    start('bean')
    press('skill',29);check(p.powers.rolling,'Rolling')
    pending();run(1,35);expect('bean')

    start('soy')
    press('skill',45);run(-1,65)
    check(v.dist(p.powers.elixir)>4.94,'Left brew');pending()
    run(1,60);expect('soy')

    start('tea')
    press('skill',45);run(-1,40)
    check(f.lure&&v.dist(f.lure)>2,'Walked past double');pending()
    run(1,12);expect('tea')

    start('veil','frog',[7,13])
    check(!g.motor.wet,'Start on shore')
    press('skill',45);check(p.powers.shielding,'Wall up');pending()
    run(-1,68);expect('veil')

    // Take actual damage from the replayable bell, even on a cleared save.
    start('frog','dog','echo')
    use('echo',1)
    check(f.boss?.alive,'Bell rematch')
    for(let i=0;i<1800&&f.health>f.maxHP/2;i++)tick(1)
    check(f.health>0&&f.health<=f.maxHP/2,'Low HP')
    pending();press('partner');expect('dog')

    g.command('return')
    await g.travel.go(3)
    check(g.here===3,'City')
    // The pearl is gone. Dive with the skill, without the old quest prompt.
    start('fish','rooster',point('deep1'))
    press('skill',19)
    check(g.motor.diving,'Dive from surface');pending()
    tick(60);expect('fish')

    await g.travel.go(4)
    check(g.here===4,'Snow')
    start('cat','frog','foot')
    press('interact');hold('jump');tick(80)
    check(p.powers.climb&&g.motor.position.y>p.powers.climb.base.y+1,'Hanging on wall')
    hold('jump',false);tick(175);pending()
    tick(10);expect('cat')
    await Promise.resolve() // Let the queued achievement save finish.
    return {won,stored:JSON.parse(localStorage.getItem(g.book.key)).found.filter(id=>id.startsWith('award/kin-'))}
  })
  assert.deepEqual(result.won.slice().sort(),save.party.slice().sort())
  assert.deepEqual(result.stored,result.won.map(role=>'award/kin-'+role))
  console.log('Family awards saved',result.won.join(' '))
},{save})
