import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, migrate } from '../src/game/save.ts'
import {
  active,buy,chooseTalent,collect,incomeRate,items,locked,price,renovate,reward,train,unclaimed,wear,
} from '../src/game/economy.ts'
import { Trial } from '../src/game/trial.ts'

const spring=1780291000000
const ms=300000
function household(){
  const s=fresh(spring)
  s.flags.push('met','rescued0','chapter0')
  s.party.push('egg','dog')
  s.coins=2500
  return s
}
test('restoration pays at the old rate until the instant a new site opens',()=>{
  const s=household()
  s.flags.pop()
  assert.equal(renovate(s,0,spring),false)
  assert.equal(s.coins,2500)
  s.flags.push('chapter0')
  const lunch=spring+150*ms
  assert.equal(renovate(s,0,lunch),true)
  assert.equal(unclaimed(s,lunch),0)
  assert.equal(incomeRate(s),3)
  assert.equal(renovate(s,1,lunch+ms/2),true)
  assert.equal(incomeRate(s),5)
  assert.equal(s.reserve,ms*1.5)
  const reloaded=migrate(JSON.parse(JSON.stringify(s)),lunch+ms)
  assert.equal(collect(reloaded,lunch+ms),4)
  assert.equal(reloaded.coins,2424)
  assert.equal(collect(reloaded,lunch+ms),0)
  assert.equal(collect(reloaded,lunch-ms),0)
  assert.equal(collect(reloaded,lunch+ms*1.24),1)
  assert.equal(collect(reloaded,lunch+ms*1.4),1)
  assert.equal(collect(reloaded,lunch+ms*400),5*96)
  assert.equal(collect(reloaded,lunch+ms*400),0)
})
test('only three ranks per site and five per discipline, mutually exclusive free talents',()=>{
  const s=household()
  assert.ok(!train(s,-1)&&!renovate(s,3))
  for(let i=0;i<3;i++){
    for(let j=0;j<3;j++)assert.ok(renovate(s,i,spring))
    assert.ok(!renovate(s,i,spring))
    assert.equal(chooseTalent(s,i,1),false)
    assert.ok(train(s,i))
    assert.equal(chooseTalent(s,i,2),false)
    for(let j=0;j<4;j++)assert.ok(train(s,i))
    const before=s.coins
    assert.ok(!train(s,i))
    assert.ok(chooseTalent(s,i,1)&&active(s,i,1))
    assert.ok(chooseTalent(s,i,2)&&active(s,i,2)&&!active(s,i,1))
    assert.equal(s.coins,before)
  }
  assert.equal(incomeRate(s),21)
  assert.deepEqual(migrate(s).talents,[2,2,2])
})
test('shop honours recipe, project, party and coin checks without duplicating a purchase',()=>{
  const s=household()
  assert.ok(!buy(s,'blade')&&!buy(s,'ladle')&&!buy(s,'chef')&&!wear(s,'shell'))
  assert.equal(locked(s,items.find(it=>it.id==='wick')!),'在白河橋放完十七盞河燈')
  assert.equal(buy(s,'wick'),false)
  s.flags.push('rematch','post','allLights')
  s.houses=[3,3,3]
  for(const it of items){
    const n=s.coins
    assert.equal(locked(s,it),'')
    assert.ok(buy(s,it.id))
    assert.equal(s.gear[it.slot],it.id)
    assert.ok(!buy(s,it.id))
    assert.equal(s.coins,n-it.price)
    assert.ok(wear(s,it.id))
    assert.equal(s.gear[it.slot],'')
  }
  assert.deepEqual(s.gear,['','',''])
  assert.equal(reward(s,17),17)
  assert.ok(wear(s,'bell'))
  assert.equal(reward(s,17),20)
  s.gear=['scarf','bell','shell']
  assert.deepEqual(migrate(s).gear,['','bell',''])
  s.inventory=[];s.coins=0;s.region=1
  const staff=items[0]
  assert.ok(locked(s,staff))
  s.party.push('mouse');s.partner='mouse'
  assert.equal(price(s,staff),21)
  assert.ok(!buy(s,staff.id))
  s.coins=21
  assert.ok(buy(s,staff.id))
  assert.equal(s.coins,0)
})
test('chapter one saves keep the last leader and partner with the new progression defaults',()=>{
  const old={...household(),schema:3,lead:'dog',partner:'egg',skills:[1,2,3],
    reserve:undefined,fastest:undefined,talents:undefined,trials:undefined}
  const s=migrate(old)
  for(const key of ['flags','lead','partner','coins','skills'])assert.deepEqual(s[key as keyof typeof s],old[key as keyof typeof old])
  assert.deepEqual(s.talents,[0,0,0])
  assert.equal(s.reserve+s.fastest+s.trials,0)
})
test('an echo victory settles once, with an optional no-damage bonus and personal record',()=>{
  const s=household()
  const one=new Trial()
  one.ticks=960
  assert.equal(one.finish(s),90)
  assert.equal(one.finish(s),0)
  assert.equal(s.trials,1)
  assert.ok(s.flags.includes('rematch'))
  assert.equal(s.fastest,16000)
  const two=new Trial()
  two.hurt=true;two.ticks=1200
  assert.equal(two.finish(s),60)
  assert.equal(s.fastest,16000)
  assert.equal(s.coins,2650)
  const three=new Trial()
  three.ticks=555;three.finish(s)
  assert.equal(s.fastest,9250)
  assert.equal(s.flags.filter(k=>k==='rematch').length,1)
  assert.equal(migrate(s).trials,3)
})
